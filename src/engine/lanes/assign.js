// ─────────────────────────────────────────────────────────────────────────────
// Lane per claim (claim-lanes Part B). Lexicon and structure only, no model.
//
// The document's lane, from the standard it was held to, is the prior. A
// statement's own signals (lexicons/lanes.js), read in the statement and its
// paragraph, can override it:
//   marketing   a named product or service as the subject of a benefit claim;
//               an imperative call to action in the same paragraph; a
//               promotional superlative with no comparator; the reader
//               addressed as "you"; a performance claim against competitors
//               nobody names
//   academic    the statement's subject is the document's own study, in a
//               results or discussion region
//   journalism  an attribution verb binds it to a named party
//   corporate   a stated finding in a document that describes no design
//               anywhere, where the document's lane is academic or corporate
//               (a journalism or marketing document keeps its own rule;
//               ctx.literal reads it over every lane, the second reading)
// Within a lane the signals combine as a noisy-or of their weights; the lane
// with the highest confidence wins, ties by LANE_TIE_ORDER. Below
// LANE_CONFIDENCE_MIN the prior wins and the claim is counted as
// prior-assigned. Every assignment keeps the spans that produced it.
//
// A lane names the rule a claim is held to;
// it never says whether a claim is true.
// Read-only: nothing in the analysis reads a lane. PROVISIONAL — not ratified.
// ─────────────────────────────────────────────────────────────────────────────

import {
  OWN_PRODUCT, publisherProduct, BENEFIT_VERB, SUBJECT_WORDS, CALL_TO_ACTION, PROMO_SUPERLATIVE, COMPARATOR, SECOND_PERSON,
  UNNAMED_COMPARISON, ATTRIBUTION_VERB, NAMED_PARTY_CUES, OWN_STUDY_CUES, RESULTS_REGIONS, SIGNAL_WEIGHTS, LANE_CONFIDENCE_MIN,
  LANE_TIE_ORDER, PRIOR_BY_STANDARD, PROMOTIONAL_PRIOR, NO_DESIGN_OVERRIDES,
} from '../lexicons/lanes.js'

const re = (src, flags = 'i') => new RegExp(src, flags)
const escape = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
const OWN_PRODUCT_RE = re(OWN_PRODUCT)
const BENEFIT_RE = re(BENEFIT_VERB)
const CTA_RE = re(CALL_TO_ACTION)
const SUPERLATIVE_RE = re(PROMO_SUPERLATIVE)
const COMPARATOR_RE = re(COMPARATOR)
const SECOND_RE = re(SECOND_PERSON)
const COMPARISON_RE = re(UNNAMED_COMPARISON)
const ATTRIBUTION_RE = re(ATTRIBUTION_VERB)
const QUOTED_SPANS = /[“"][^”"]*[”"]/g
const NAMED = new Set(NAMED_PARTY_CUES)
const OWN_CUES = new Set(OWN_STUDY_CUES)
const REGIONS = new Set(RESULTS_REGIONS)
const STATED_FINDING = new Set(['own-result', 'background', 'interpretation', 'other'])

/**
 * The document's lane, from the standard its claims were held to.
 * @param {{ id?:string, base?:string, promotional?:boolean, hybrid?:{ standard:string } }} rubric
 */
export function documentPrior(rubric = {}) {
  const standard = rubric.base || rubric.hybrid?.standard || rubric.id || 'general'
  const lane = rubric.promotional ? PROMOTIONAL_PRIOR : (PRIOR_BY_STANDARD[standard] || 'corporate')
  return { lane, standard, promotional: !!rubric.promotional, rubric: rubric.id || null }
}

/** What the paragraph-level context offers: each paragraph's first call to action. */
export function blockContext(sentences = [], where = []) {
  const cta = new Map()
  sentences.forEach((s, i) => {
    const p = where[i]?.paragraph
    if (p == null || cta.has(p)) return
    const m = s.match(CTA_RE)
    if (m) cta.set(p, m[0].trim())
  })
  return { cta }
}

const hit = (r, text) => { const m = text.match(r); return m ? m[0] : null }
const span = (s) => String(s).slice(0, 120)

/**
 * The lane signals one statement carries.
 * @param {object} c  a judged statement (text, function, sort, attribution)
 * @param {{ publisher:string[], cta:Map<number,string>, noDesign:boolean, prior?:string, literal?:boolean }} ctx
 * @returns {{ lane:string, signal:string, span:string, weight:number }[]}
 */
export function statementSignals(c, ctx) {
  const text = c.text || ''
  const out = []
  const add = (lane, signal, s) => { if (s) out.push({ lane, signal, span: span(s), weight: SIGNAL_WEIGHTS[signal] }) }
  const a = c.attribution || {}
  const cues = new Set((a.cues || []).map((x) => x.cue))

  // marketing ──
  const benefit = text.match(BENEFIT_RE)
  if (benefit) {
    const subject = text.slice(0, benefit.index)
    if (subject.trim().split(/\s+/).filter(Boolean).length <= SUBJECT_WORDS) {
      const own = hit(OWN_PRODUCT_RE, subject)
      const pub = !own && (ctx.publisher || []).filter((n) => n && n.length > 2)
        .map((n) => hit(re(publisherProduct(escape(n))), subject) || hit(re(`^(?:\\W*\\w+\\W+){0,2}?${escape(n)}(?:['’]s)?\\s*$`), subject.trim()))
        .find(Boolean)
      if (own || pub) add('marketing', 'product-benefit', `${(own || pub).trim()} … ${benefit[0]}`)
    }
  }
  const sup = hit(SUPERLATIVE_RE, text)
  if (sup && !COMPARATOR_RE.test(text)) add('marketing', 'promo-superlative', sup)
  add('marketing', 'unnamed-comparison', hit(COMPARISON_RE, text))
  const paragraph = a.paragraph
  if (paragraph != null && ctx.cta?.has(paragraph)) add('marketing', 'call-to-action', ctx.cta.get(paragraph))
  add('marketing', 'second-person', hit(SECOND_RE, text.replace(QUOTED_SPANS, ' ')))

  // academic ──
  const ownStudy = (a.label === 'own-current' && [...cues].some((x) => OWN_CUES.has(x))) || c.function === 'own-result'
  if (ownStudy && REGIONS.has(a.section)) add('academic', 'own-study-results', `${a.section}: ${(a.cues || []).find((x) => OWN_CUES.has(x.cue))?.span || c.function}`)

  // journalism ──
  if (a.label === 'quoted' && a.speaker) add('journalism', 'quoted-speaker', a.speaker)
  if (a.label === 'cited-other' && [...cues].some((x) => NAMED.has(x))) {
    const verb = hit(ATTRIBUTION_RE, text)
    if (verb) add('journalism', 'named-attribution', `${(a.cues || []).find((x) => NAMED.has(x.cue))?.span || ''} … ${verb}`)
  }

  // corporate ──
  if (ctx.noDesign && (ctx.literal || NO_DESIGN_OVERRIDES.includes(ctx.prior)) && c.sort !== 'prescriptive' && STATED_FINDING.has(c.function)) add('corporate', 'no-design-finding', 'no design described anywhere in the document')
  return out
}

/** The winning lane among a statement's signals, with its confidence. */
export function bestLane(signals) {
  const by = {}
  for (const s of signals) by[s.lane] = 1 - (1 - (by[s.lane] || 0)) * (1 - s.weight)
  const ranked = Object.entries(by).sort((x, y) => y[1] - x[1] || LANE_TIE_ORDER.indexOf(x[0]) - LANE_TIE_ORDER.indexOf(y[0]))
  return ranked.length ? { lane: ranked[0][0], confidence: Math.round(ranked[0][1] * 1000) / 1000 } : { lane: null, confidence: 0 }
}

/**
 * One claim's lane, from its statements' signals and the document's prior.
 * The statement with the strongest signal decides.
 * @param {object[]} members  the claim's judged statements
 * @param {{ lane:string }} prior
 * @param {object} ctx  statementSignals' context
 * @param {number} [min]
 */
export function assignLane(members, prior, ctx, min = LANE_CONFIDENCE_MIN) {
  let top = { lane: null, confidence: 0, k: null, signals: [] }
  for (const c of members) {
    const signals = statementSignals(c, ctx)
    const b = bestLane(signals)
    if (b.confidence > top.confidence) top = { ...b, k: c.k, signals: signals.filter((s) => s.lane === b.lane) }
  }
  const bySignal = top.lane && top.confidence >= min
  return {
    lane: bySignal ? top.lane : prior.lane,
    by: bySignal ? 'signal' : 'prior',
    confidence: top.confidence,
    // The strongest signal even below the threshold, for the threshold's sweep.
    best: top.lane ? { lane: top.lane, confidence: top.confidence } : null,
    k: top.k,
    spans: top.signals.map((s) => ({ signal: s.signal, span: s.span, weight: s.weight })),
  }
}
