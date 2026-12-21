// ─────────────────────────────────────────────────────────────────────────────
// readDesign(body, options) → the document's own study design, read from the
// sentences that say how the work was done (gap-score Part A).
//
// The method sentences stay out of every claim count and denominator (cc9b745);
// here they are read, not dropped. A design cue counts in a sentence that
// frames the document's own study, or sits in its own abstract or methods
// section, cites no other work and does not deny the design (profile/design.js
// supplies the cues, the frame and the denial test). Each such sentence votes
// for every class it cues (classes.js). A class stated in two or more
// sentences is a study; with none, the top class is the only candidate. A
// study's confidence is s / (s + k + o): s its sentences, k the pseudo-count,
// o the design-bearing sentences that vote for no study. Below
// DESIGN_CONFIDENCE_MIN it is not determined.
//
//   status   determined | design_undetermined | no_own_study
//   studies  each determined study: class, confidence, its matched spans as
//            the evidence, and for a quasi-experiment the identifying
//            assumption it names, for a cohort what it controlled for, for a
//            review the strongest design it says it reviewed
//
// no_own_study: no design-bearing sentence and no sign of work of its own
// (options.ownWork false), or a derivative document reporting someone else's
// study (options.inherited). design_undetermined: work of its own, no study
// determined. The two are never collapsed. Rubric-invariant; read-only.
//
// Version 3 (claim-lanes Part A): a sentence the attribution layer gives to
// another named party (a named source, or carried over from a named study
// earlier in its paragraph), outside the document's own abstract and methods
// section, reports another's work: it casts no
// vote for the document's design and does not count as the document saying
// how its work was done. It still marks a method statement (bearingAt), so no
// claim count moves: whose method a statement describes does not decide
// whether it asserts anything past a method.
// options.scope 'section' reads a passage that is all one abstract or one
// methods section (the validation in scripts/design-validate.mjs).
// PROVISIONAL — not ratified.
// ─────────────────────────────────────────────────────────────────────────────

import { CUES, FRAME, OTHER_WORK, NEGATED_BEFORE, BY_NAME_DESIGNS } from '../profile/design.js'
import { RANDOMIZATION, IDENTIFYING_ASSUMPTION, CONTROLS_STATED, REVIEWED_DESIGNS, REVIEW_CONTEXT, READER_CUES, LISTING, CAPABILITY_AFTER, CAPABILITY_LEAD_WORDS } from '../lexicons/design.js'
import { attributeSentence, attributeSentences, documentLayout } from '../attribution.js'
import { readSalienceSections } from '../claims/sections.js'
import { PRIMARY_MAP, SECONDARY_MAP, CLASS_PRECEDENCE, DESIGN_CONFIDENCE_MIN, DESIGN_PSEUDO_COUNT, DESIGN_READER_VERSION, UNDETERMINED } from './classes.js'

const RANDOM_RE = new RegExp(RANDOMIZATION, 'i')
const ASSUMPTION_RES = Object.entries(IDENTIFYING_ASSUMPTION).map(([kind, src]) => [kind, new RegExp(src, 'i')])
const CONTROLS_RE = new RegExp(CONTROLS_STATED, 'i')
const REVIEWED_RES = Object.entries(REVIEWED_DESIGNS).map(([cls, src]) => [cls, new RegExp(src, 'i')])
const REVIEW_CONTEXT_RE = new RegExp(REVIEW_CONTEXT, 'i')
const LISTING_RE = new RegExp(LISTING, 'i')
const CAPABILITY_RE = new RegExp(CAPABILITY_AFTER, 'i')
const PLURAL_DESIGN = /(?:trials|studies|RCTs|surveys|cohorts|experiments)\b/i
const REVIEWED_ORDER = ['rct', 'quasi_experimental', 'cohort_longitudinal', 'cross_sectional_survey']
const SPAN = 200
// The attribution cues that give a sentence to another named party's work
// (v3): "researchers at X", a named organization with a research verb,
// "according to X", "a study by X", "published in X" (attribution.js). A
// citation marker is already passed over (OTHER_WORK); the attribution
// layer's wider marker cues also catch software and figure references ("…
// using DesignBuilder (2013)"), and its quotation cue catches headings with a
// colon, so neither is used here. own-prior, the authors' own earlier work, is
// not other work (claim-lanes session log D3, D4). PROVISIONAL — not ratified.
export const OTHERS_WORK_CUES = new Set(['named-source', 'according-to', 'study-by', 'published-in'])
// The profile's cues and the reader's own vocabulary, by profile design.
const READ_CUES = Object.fromEntries(Object.entries(CUES).map(([d, res]) => [d, [...res, ...(READER_CUES[d] || []).map((src) => new RegExp(src, 'i'))]]))
// The bare verb "we modeled" / "we simulated" is the one modeling cue that
// does not name a model: an experiment that stages conditions says it too
// ("We simulated indoor environmental quality conditions"). Rule 4: an
// ambiguous verb states no design here (the profile keeps it).
const AMBIGUOUS = new Set(['\\bwe\\s+(?:model(?:l)?ed|simulated)\\b'])

/** Whether a statement names a design in its own words (a method statement's test, analyze.js). */
export const namesDesign = (text) => Object.values(READ_CUES).some((res) => res.some((re) => !AMBIGUOUS.has(re.source) && re.test(text)))

const negatedAt = (text, index) => NEGATED_BEFORE.test(text.slice(0, index))
const firstHit = (re, text) => { const m = text.match(re); return m && !negatedAt(text, m.index) ? m : null }
// A cue that opens its sentence and is the subject of what such a method can
// do states a capability, not a design the work used (lexicons/design.js).
const capabilityAt = (text, m) => text.slice(0, m.index).trim().split(/\s+/).filter(Boolean).length <= CAPABILITY_LEAD_WORDS && CAPABILITY_RE.test(text.slice(m.index + m[0].length))

function sentencesOf(norm) {
  const out = []
  const re = /(?<=[.!?])\s+(?=[A-Z0-9"“(])/g
  let last = 0
  let m
  while ((m = re.exec(norm))) { out.push({ text: norm.slice(last, m.index), at: last }); last = m.index + m[0].length }
  out.push({ text: norm.slice(last), at: last })
  return out.filter((s) => s.text.trim())
}

/**
 * @param {string} body
 * @param {{ publisher?: string[], ownWork?: boolean, inherited?: boolean, described?: string|null, scope?: 'document'|'section', min?: number, layout?: object, superscriptMarkers?: boolean, othersWork?: boolean }} [options]
 *   othersWork  false reads as version 2 did (a sentence given to someone else still votes); the default, true, is version 3
 */
export function readDesign(body, { publisher = [], ownWork = true, inherited = false, described = null, scope = 'document', min = DESIGN_CONFIDENCE_MIN, layout: given = null, superscriptMarkers = false, othersWork = true } = {}) {
  // The analysis passes the layout it already built: a second build of a very
  // long body can exhaust memory.
  const layout = given || documentLayout(body || '')
  const headings = [...layout.headings].sort((a, b) => a.start - b.start)
  const sectionAt = (at) => { let k = null; for (const h of headings) { if (h.start <= at) k = h.kind; else break } return k }
  const abstracts = scope === 'section' ? [] : readSalienceSections(layout).filter((s) => s.kind === 'abstract').map((s) => [s.start, s.end])
  const names = publisher.filter((n) => n && n.length > 2).map((n) => new RegExp(`\\b${n.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}(?:['’]s)?\\b`, 'i'))

  const bearing = [] // { at, span, designs:[{design, signal}], where }
  const methodBearing = [] // v3: design-bearing sentences given to someone else, kept for method statements only
  let othersPassed = 0
  const assumptions = []
  const controls = []
  const reviewed = new Set()
  let randomized = null
  const sentences = sentencesOf(layout.norm)
  // Whose work each sentence reports, with the paragraph's carryover (a "the
  // researchers surveyed…" after a sentence naming another study is theirs).
  // Not in section scope: a passage that is all one abstract or one methods
  // section is the document's own (below).
  const attributed = othersWork && scope !== 'section'
    ? attributeSentences(body, sentences.map((s) => s.text), { publisher, superscriptMarkers }, sentences.map((s) => ({ paragraph: layout.paragraphAt(s.at), section: sectionAt(s.at), offset: s.at })))
    : null
  sentences.forEach((s, i) => {
    const inAbstract = abstracts.some(([a, b]) => s.at >= a && s.at < b)
    const inMethods = sectionAt(s.at) === 'methods'
    const a = attributeSentence(s.text, { publisher })
    const ownCurrent = a.label === 'own-current' && a.strength === 'strong'
    if (!ownCurrent && OTHER_WORK.test(s.text)) return
    // A web address lists another organization's work, as a citation does.
    if (!ownCurrent && LISTING_RE.test(s.text)) return
    // v3: the attribution layer gives the sentence to another named party's
    // work, by its own cues or carried over from a sentence that named one in
    // its paragraph. An unnamed appeal ("adopted from prior research") is not
    // enough, and the document's own abstract and methods section are its
    // own: a named source there is its instrument or partner ("the
    // questionnaire developed by the WHO"). Rule 4: pass over only what is
    // clearly someone else's.
    const given = attributed?.[i]
    const others = !ownCurrent && !inAbstract && !inMethods && given?.label === 'cited-other' &&
      given.cues.some((c) => OTHERS_WORK_CUES.has(c.cue) || c.cue === 'carryover')
    const framed = scope === 'section' || ownCurrent || FRAME.test(s.text) || inAbstract || inMethods
    const byName = !framed && s.text.split(/\s+/).length <= 60 && names.some((re) => re.test(s.text))
    if (!framed && !byName) return
    const span = s.text.slice(0, SPAN)
    if (framed && !others) {
      if (!randomized && firstHit(RANDOM_RE, s.text)) randomized = { span }
      for (const [kind, re] of ASSUMPTION_RES) if (firstHit(re, s.text)) assumptions.push({ kind, span })
      if (firstHit(CONTROLS_RE, s.text)) controls.push({ span })
    }
    const reviewCtx = REVIEW_CONTEXT_RE.test(s.text)
    if (framed && !others) for (const [cls, re] of REVIEWED_RES) if (firstHit(re, s.text)) reviewed.add(cls)
    const designs = []
    for (const [design, res] of Object.entries(READ_CUES)) {
      if (byName && !BY_NAME_DESIGNS.has(design)) continue
      const m = res.filter((re) => !AMBIGUOUS.has(re.source)).map((re) => s.text.match(re)).find((x) => x && !negatedAt(s.text, x.index))
      if (!m) continue
      if (capabilityAt(s.text, m)) continue
      // A review's own search or selection sentence names, in the plural, the
      // designs it took in; it did not run them.
      if (reviewCtx && design !== 'systematic-review' && design !== 'narrative-review' && PLURAL_DESIGN.test(m[0])) continue
      designs.push({ design, signal: m[0] })
    }
    if (!designs.length) return
    const entry = { at: s.at, len: s.text.length, span, designs, where: inMethods ? 'methods' : inAbstract ? 'abstract' : byName ? 'by-name' : 'framed' }
    if (others) { methodBearing.push(entry); othersPassed++ } else bearing.push(entry)
  })

  const resolve = (map) => (design) => {
    const c = map[design]
    if (c !== 'controlled-experiment') return c
    return randomized ? 'rct' : 'quasi_experimental'
  }
  const primary = reading(bearing, resolve(PRIMARY_MAP), min)
  const secondary = reading(bearing, resolve(SECONDARY_MAP), min)
  const detail = (st) => {
    const out = { class: st.class, confidence: round(st.confidence), sentences: st.sentences, evidence: st.evidence.slice(0, 5) }
    if (st.class === 'quasi_experimental') {
      const fromExperiment = st.sources.has('controlled-experiment') && !randomized
      out.identifyingAssumption = fromExperiment
        ? { kind: 'controlled-exposure', span: st.evidence.find((e) => e.design === 'controlled-experiment')?.span || null }
        : assumptions[0] || null
    }
    if (st.class === 'cohort_longitudinal') out.controls = controls[0] || null
    if (st.class === 'review_synthesis') out.strongestReviewed = REVIEWED_ORDER.find((c) => reviewed.has(c)) || null
    if (st.class === 'rct') out.randomization = randomized
    out.from = [...st.sources]
    return out
  }

  const statusOf = (r) => {
    if (inherited) return { status: 'no_own_study', class: 'no_own_study', reason: 'it reports another’s study (a derivative document)' }
    if (r.determined.length) return { status: 'determined', class: r.determined[0].class, reason: null }
    if (!bearing.length && !ownWork) return { status: 'no_own_study', class: 'no_own_study', reason: 'no sentence states a design and nothing reports work of its own' }
    return {
      status: UNDETERMINED, class: UNDETERMINED,
      reason: bearing.length ? `no design reaches the confidence of ${min}` : 'it reports work of its own and no sentence states its design',
    }
  }
  const p = statusOf(primary)
  const q = statusOf(secondary)
  return {
    version: DESIGN_READER_VERSION,
    status: p.status,
    class: p.class,
    confidence: p.status === 'determined' ? round(primary.determined[0].confidence) : null,
    reason: p.reason,
    studies: p.status === 'determined' ? primary.determined.map(detail) : [],
    candidates: primary.candidates.filter((c) => c.confidence < min).map((c) => ({ class: c.class, confidence: round(c.confidence), sentences: c.sentences })),
    designBearing: bearing.length,
    // v3: design-bearing sentences passed over because they report someone else's work.
    othersWork: othersPassed,
    // Where the design-bearing sentences sit (offsets into the layout's text,
    // never their words): analyze() keeps the method statements among them out
    // of the claim count. Those given to someone else stay here (v3), in order.
    bearingAt: [...bearing, ...methodBearing].sort((x, y) => x.at - y.at).map((b) => [b.at, b.len]),
    methodsSection: headings.some((h) => h.kind === 'methods'),
    ownWork,
    inherited,
    described: inherited ? described : null,
    secondary: {
      status: q.status, class: q.class,
      studies: q.status === 'determined' ? secondary.determined.map((st) => ({ class: st.class, confidence: round(st.confidence) })) : [],
      detail: q.status === 'determined' ? secondary.determined.map((st) => { const { evidence, ...rest } = detail(st); return rest }) : [],
    },
  }
}

function reading(bearing, classOf, min) {
  const votes = bearing.map((b) => ({ b, classes: [...new Set(b.designs.map((d) => classOf(d.design)))] }))
  const count = {}
  const sources = {}
  const evidence = {}
  for (const v of votes) {
    for (const c of v.classes) count[c] = (count[c] || 0) + 1
    for (const d of v.b.designs) {
      const c = classOf(d.design)
      ;(sources[c] ||= new Set()).add(d.design)
      ;(evidence[c] ||= []).push({ design: d.design, signal: d.signal, span: v.b.span, where: v.b.where })
    }
  }
  const ranked = Object.keys(count).sort((a, b) => count[b] - count[a] || CLASS_PRECEDENCE.indexOf(a) - CLASS_PRECEDENCE.indexOf(b))
  // A second class is a second study only when two or more of its sentences
  // name no study already taken: a design restated inside the first study's
  // own sentences is the same study.
  const studies = []
  for (const c of ranked) {
    const own = votes.filter((v) => v.classes.includes(c) && !v.classes.some((x) => studies.includes(x))).length
    if (own >= 2) studies.push(c)
  }
  if (!studies.length && ranked.length) studies.push(ranked[0])
  const stray = votes.filter((v) => !v.classes.some((c) => studies.includes(c))).length
  const candidates = studies.map((c) => ({ class: c, sentences: count[c], confidence: count[c] / (count[c] + DESIGN_PSEUDO_COUNT + stray), sources: sources[c], evidence: evidence[c] }))
  return { candidates, determined: candidates.filter((c) => c.confidence >= min) }
}

const round = (x) => Math.round(x * 1000) / 1000
