// ─────────────────────────────────────────────────────────────────────────────
// Reader copy for the gap (gap-score Part E): the brief's headline, its top
// box, the gap section and the Method page all build their words here.
// PROVISIONAL — not ratified (templates).
//
// The gap is the distance between what a claim asserts and the strongest thing
// its evidence design could show. It NEVER says whether a claim is true: a
// true claim can go far past what its study shows, and a false one can stay
// inside it. No string built here may read as a challenge to a claim's truth.
// check:gap holds every string this file produces, over the corpus and the
// fixtures, against TRUTH_WORDS, with DISCLAIMER the one exception, and holds
// DISCLAIMER on the brief and on the Method page.
//
// Words never shown to readers (docs/evidence-section.md) apply here too:
// no "ceiling", "reach", "carry", "ground", "grade", "tier", "rung".
// ─────────────────────────────────────────────────────────────────────────────

import { PERMITS } from './design/ceilings.js'

export const DISCLAIMER = 'This measures how far a claim goes past what its evidence could show. It does not say whether the claim is true.'

// Words that would put a claim's truth in question. The disclaimer is the one
// string allowed to say "true", and only to say the gap does not judge it.
export const TRUTH_WORDS = /\b(?:true|truth|truthful|untrue|false|falsely|falsehood|wrong|wrongly|incorrect|correct|correctly|accurate|accurately|inaccurate|misleading|mislead|misleads|lie|lies|lying|mistaken|debunk\w*|disprov\w*|refut\w*|fake|bogus|deceptive|dishonest|fabricat\w*)\b/i

// The designs, as a reader would say them.
export const DESIGN_NAMES = {
  rct: { a: 'a randomized trial', its: 'its randomized trial', plain: 'Randomized trial' },
  quasi_experimental: { a: 'a controlled comparison', its: 'its controlled comparison', plain: 'Controlled comparison' },
  cohort_longitudinal: { a: 'a study over time', its: 'its study over time', plain: 'Study over time' },
  cross_sectional_survey: { a: 'a one-time survey', its: 'its one-time survey', plain: 'One-time survey' },
  case_single_site: { a: 'a single case', its: 'its single case', plain: 'Single case' },
  simulation_model: { a: 'a model', its: 'its model', plain: 'Model' },
  review_synthesis: { a: 'a review of other studies', its: 'its review of other studies', plain: 'Review of other studies' },
  no_own_study: { a: 'no study of its own', its: 'no study of its own', plain: 'No study of its own' },
  design_undetermined: { a: 'a study it does not describe', its: 'a study it does not describe', plain: 'Not stated clearly enough to read' },
}

// What a claim asserts, by level, for the headline.
const ASSERTS = {
  claim: { describe: 'states a finding', associate: 'asserts a link between two things', change: 'asserts a change over time', cause: 'asserts a cause' },
  advice: { weak: 'is a suggestion', strong: 'is firm advice' },
}
const ASSERTS_SHORT = { describe: 'a finding', associate: 'a link', change: 'a change over time', cause: 'a cause', weak: 'a suggestion', strong: 'firm advice' }

/** A distance in steps, in words. */
export function stepsWords(g) {
  if (g == null) return null
  const whole = ['no distance', 'one step', 'two steps', 'three steps', 'four steps']
  if (Number.isInteger(g)) return whole[g] ?? `${g} steps`
  const n = Math.floor(g)
  return n === 0 ? 'half a step' : `${['', 'one', 'two', 'three'][n]} and a half steps`
}
const cap = (s) => s.charAt(0).toUpperCase() + s.slice(1)

/** What sets a claim's limit, as a phrase ("its one-time survey", "a source of unstated design"). */
export function sourcePhrase(source, design, weakest = false) {
  if (source === 'own-study') {
    const d = DESIGN_NAMES[design]
    if (!d) return 'its own study'
    return weakest ? `the weakest of its studies, ${d.a}` : d.its
  }
  if (source === 'design_stated' || source === 'design_inferable') return DESIGN_NAMES[design] ? `${DESIGN_NAMES[design].a} it cites` : 'a source it cites'
  if (source === 'design_unknown') return 'a source of unstated design'
  if (source === 'self') return 'its publisher’s own earlier work'
  return 'nothing'
}

/** What a document's design permits, in Part B's plain terms. */
export function permitsOf(design) {
  if (!design) return null
  const p = PERMITS[design.class]
  if (typeof p === 'string') return p
  if (design.class === 'quasi_experimental') return p[design.assumption ? 'with-assumption' : 'without-assumption']
  if (design.class === 'cohort_longitudinal') return p[design.controls ? 'with-controls' : 'without-controls']
  if (design.class === 'simulation_model') return `${p.model}; ${p.world}`
  if (design.class === 'review_synthesis') return design.strongestReviewed ? `what ${DESIGN_NAMES[design.strongestReviewed]?.a || 'the studies it reviews'} can show, the strongest kind it says it reviewed` : p.unstated
  return null
}

/** The line that states the document's design and what it permits. */
export function designLine(gap) {
  const d = gap?.design
  if (!d) return null
  if (d.status === 'design_undetermined') return 'It reports work of its own but never says clearly how that work was done, so what its study could show can’t be read.'
  if (d.status === 'no_own_study') return 'It reports no study of its own, so each claim needs a source.'
  const first = d.studies[0]
  const name = DESIGN_NAMES[first.class]
  const more = d.studies.length > 1 ? ` It reports ${d.studies.length} studies; a claim tied to none of them is held to the weakest.` : ''
  return `Its own study is ${name.a}, which can show ${permitsOf(first)}.${more}`
}

/** The brief's headline, from the gap (one sentence; the claim is quoted under it). */
export function gapHeadline(gap, { noun = 'document', gateHeadline = null } = {}) {
  if (!gap) return null
  if (gap.status !== 'scored') {
    if (/experience/.test(gap.why || '')) return gateHeadline
    if (/fewer than three/.test(gap.why || '')) return 'It makes fewer than three claims, too few to read an argument from.'
    if (/does not say how/.test(gap.why || '')) return 'It reports work of its own but never says how that work was done.'
    return 'We could not read the study behind one of its key claims.'
  }
  const w = gap.worst
  if (w.gap === 0) {
    const d = gap.design
    const what = d.status === 'no_own_study' ? 'its sources' : DESIGN_NAMES[d.class]?.its || 'its study'
    return `Every key claim stays within what ${what} can show.`
  }
  const asserts = ASSERTS[w.axis][w.asserted]
  const can = w.axis === 'advice' ? 'support' : 'show'
  if (w.source === 'none' || w.source == null) return `Its furthest claim ${asserts} with nothing behind it, ${stepsWords(w.gap)} past its evidence.`
  return `Its furthest claim ${asserts}, ${stepsWords(w.gap)} past what ${sourcePhrase(w.source, w.sourceDesign, w.weakest)} can ${can}.`
}

/**
 * The median beside the worst, on the headline's line (consolidation Part E):
 * whether the furthest claim is the exception or the pattern is answered where
 * the furthest is named, or not at all. Four wordings are offered for Kyle to
 * choose from; MEDIAN_WORDING is the one shown until he does. "count" is not
 * the median: it says how many key claims go as far as the furthest.
 * PROVISIONAL — not ratified, not chosen.
 */
const medianWith = (subject, verb) => (g) => {
  const m = g.median
  return m === 0 ? `${subject} stays within its evidence` : m === g.worst.gap ? `${subject} goes as far` : `${subject} ${verb} ${stepsWords(m)} past`
}
export const MEDIAN_WORDINGS = {
  median: medianWith('the median key claim', 'goes'),
  half: (g) => (g.median === 0 ? 'half its key claims stay within their evidence' : g.median === g.worst.gap ? 'half its key claims go as far' : `half its key claims go no more than ${stepsWords(g.median)} past`),
  typical: medianWith('a typical key claim', 'goes'),
  count: (g) => {
    const n = g.keyGaps.filter((k) => k.gap === g.worst.gap).length
    return n === 1 ? `it is the only one of its ${g.keyGaps.length} key claims to go that far` : `${n} of its ${g.keyGaps.length} key claims go that far`
  },
}
export const MEDIAN_WORDING = 'median'

/** The median's clause, or null when there is nothing beside the worst to say. */
export function medianClause(gap, wording = MEDIAN_WORDING) {
  if (!gap || gap.status !== 'scored' || !gap.worst || gap.worst.gap === 0 || gap.median == null) return null
  return MEDIAN_WORDINGS[wording](gap)
}

/** The headline with the median joined to it: one sentence. */
export function gapHeadlineWithMedian(gap, opts = {}, wording = MEDIAN_WORDING) {
  const h = gapHeadline(gap, opts)
  const c = medianClause(gap, wording)
  return h && c ? `${h.replace(/\.$/, '')}; ${c}.` : h
}

/** The top box: the worst gap as the score, the share as a description. The median is on the headline's line. */
export function gapBox(gap, whole) {
  if (!gap) return null
  // The share of claims that hold, retired as a verdict, kept as a description.
  const share = whole && whole.of > 0 ? `${whole.held} of ${whole.of} ${whole.of === 1 ? 'claim stays' : 'claims stay'} within what their evidence shows.` : ''
  if (gap.status !== 'scored') return { score: 'Not measured', summary: `${cap(gap.why)}.${share ? ` ${share}` : ''}`, worst: null }
  const w = gap.worst
  const score = w.gap === 0 ? 'Within its evidence' : `${cap(stepsWords(w.gap))} past`
  return { score, summary: share || null, worst: w.gap > 0 ? w : null }
}

/** One key claim's line in the gap section. */
export function keyClaimLine(k) {
  if (k.gap == null) return 'It rests on its own study, whose design can’t be read.'
  const asserted = ASSERTS_SHORT[k.asserted]
  const verb = k.axis === 'advice' ? 'Gives' : 'Asserts'
  const on = sourcePhrase(k.source, k.sourceDesign, k.weakest)
  if (k.gap === 0) return `${verb} ${asserted}, within what ${on === 'nothing' ? 'its evidence' : on} can ${k.axis === 'advice' ? 'support' : 'show'}.`
  if (on === 'nothing') return `${verb} ${asserted} with nothing behind it: ${stepsWords(k.gap)} past.`
  return `${verb} ${asserted} on ${on}: ${stepsWords(k.gap)} past.`
}

/** Every scored claim's gap, as counts by distance. */
export function distributionOf(gap) {
  const out = new Map()
  for (const c of gap?.claims || []) {
    if (c.gap == null) continue
    const key = `${c.axis}:${c.gap}`
    out.set(key, (out.get(key) || 0) + 1)
  }
  return [...out.entries()].map(([key, n]) => { const [axis, g] = key.split(':'); return { axis, gap: Number(g), n, label: stepsWords(Number(g)) } })
    .sort((a, b) => (a.axis === b.axis ? a.gap - b.gap : a.axis === 'claim' ? -1 : 1))
}

// The scales, for the Method page.
export const SCALE_LINES = {
  claim: ['A finding: what was observed in the study’s own case, sample or model.', 'A link: two things go together.', 'A change over time: something rose, fell or came first.', 'A cause: one thing makes another happen.'],
  advice: ['A suggestion: “consider”, “could”, “may want to”.', 'Firm advice: “should”, “must”, an instruction.'],
}
