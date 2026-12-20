// ─────────────────────────────────────────────────────────────────────────────
// What is at the other end of each citation (gap-score Part C; design-ceilings
// Part F, docs/design-ceilings/SESSION_LOG.md D10).
//
// Per link, whether the cited work's design is known, and from what:
//   design_stated     the citing document says it ("a randomized trial found
//                     (Smith 2019)"; the study a news piece reports)
//   design_inferable  the reference entry, note or source line names a
//                     journal or document type that fixes it ("Cochrane
//                     Database of Systematic Reviews", "A cohort study of …",
//                     "Workplace Survey 2024")
//   design_unknown    nothing
// and, beside them:
//   own-study         the document's own study (its ceiling comes from Part A)
//   self              the publisher's own earlier work: no independence
//                     credit, whatever its design (the flags the engine
//                     already records: an own-site URL, an own-prior
//                     attribution, a citation naming the publisher). It is
//                     never counted as independent support, and it takes the
//                     unknown-design ceiling whatever design it states, since
//                     only the publisher says what that design was. A second
//                     reading gives it nothing (ctx.self 'none', D10).
//   none              nothing at all
//
// An unknown design gets less credit than a known one and more than none: its
// ceiling sits UNKNOWN_TARGET_DISCOUNT steps below `associate` on the claim
// scale and below `weak` on the advice scale. A known design gets its own
// ceiling (ceilings.js), read at its most permissive variant, since the
// assumptions and controls of a cited study cannot be seen from here (rule 4).
//
// Not built, and logged as a gap: whether the cited work says what it is
// cited for. The engine cannot see the cited work, and nothing here or in any
// output may imply that it can.
// ─────────────────────────────────────────────────────────────────────────────

import { CUES } from '../profile/design.js'
import { READER_CUES, RANDOMIZATION, REVIEWED_DESIGNS } from '../lexicons/design.js'
import { PRIMARY_MAP } from './classes.js'
import { CLAIM_LEVELS, ADVICE_LEVELS, ceilingOf } from './ceilings.js'
import { NAMED_STUDY_CUES } from '../evidenceMap.js'

// PROVISIONAL — not ratified. Stated default: no validation signal exists
// (separating papers from reports says nothing about how much a citation of
// unknown design is worth). Sensitivity at 0, 0.5 and 1 is reported, not
// chosen from. Session log, D17.
export const UNKNOWN_TARGET_DISCOUNT = 0.5
export const unknownCeiling = (discount = UNKNOWN_TARGET_DISCOUNT) => ({ claim: CLAIM_LEVELS.associate - discount, advice: ADVICE_LEVELS.weak - discount })
export const NONE_CEILING = { claim: CLAIM_LEVELS.none, advice: ADVICE_LEVELS.none }

const ALL_CUES = Object.entries(CUES).map(([d, res]) => [d, [...res, ...(READER_CUES[d] || []).map((src) => new RegExp(src, 'i'))]])
const RANDOM_RE = new RegExp(RANDOMIZATION, 'i')
const REVIEWED_RES = Object.entries(REVIEWED_DESIGNS).map(([cls, src]) => [cls, new RegExp(src, 'i')])

// Journal names and document types that fix a design. PROVISIONAL — not ratified.
const FIXED_TYPE = [
  [/\bCochrane\s+Database\s+(?:of\s+)?Syst(?:ematic)?\.?\s*Rev/i, 'review_synthesis'],
  [/\bsystematic\s+(?:literature\s+)?review\b|\bmeta-?analys[ie]s\b|\bumbrella\s+review\b/i, 'review_synthesis'],
  [/\brandomi[sz]ed\s+(?:controlled\s+|clinical\s+|crossover\s+)?trial\b/i, 'rct'],
  [/\bquasi-?experiment(?:al)?\b|\bdifference-in-differences\b|\bnatural\s+experiment\b/i, 'quasi_experimental'],
  [/\b(?:prospective|retrospective)?\s*cohort\s+study\b|\blongitudinal\s+(?:study|analysis)\b|\bpanel\s+study\b/i, 'cohort_longitudinal'],
  [/\bcross-?sectional\s+(?:study|survey|analysis)\b|\b(?:workplace|employee|occupant|national|annual|global)\s+survey\b/i, 'cross_sectional_survey'],
  [/\bcase\s+study\b/i, 'case_single_site'],
  [/\b(?:simulation|modell?ing)\s+study\b/i, 'simulation_model'],
]

const classOfDesign = (design, text) => {
  const c = PRIMARY_MAP[design]
  if (c !== 'controlled-experiment') return c
  return RANDOM_RE.test(text) ? 'rct' : 'quasi_experimental'
}

/** The design a sentence says the work it cites used, or null. */
export function statedDesign(text) {
  for (const [design, res] of ALL_CUES) {
    if (res.some((re) => re.test(text))) return classOfDesign(design, text)
  }
  return null
}

/** The design a reference entry, note or source line fixes, or null. */
export function inferredDesign(text) {
  if (!text) return null
  for (const [re, cls] of FIXED_TYPE) if (re.test(text)) return cls
  return null
}

/** A cited study, read at its most permissive variant. */
export function citedStudy(cls, text = '') {
  return {
    class: cls,
    identifyingAssumption: cls === 'quasi_experimental' ? { kind: 'cited' } : null,
    controls: cls === 'cohort_longitudinal' ? { cited: true } : null,
    strongestReviewed: cls === 'review_synthesis' ? (['rct', 'quasi_experimental', 'cohort_longitudinal', 'cross_sectional_survey'].find((c) => REVIEWED_RES.find(([k]) => k === c)[1].test(text)) || null) : null,
  }
}

const isSelf = (claim, link) =>
  (link && link.basis === 'hyperlink' && (claim.citations || []).some((t) => t.type === 'url-own' && t.raw.slice(0, 120) === link.anchor)) ||
  (claim.attribution?.cues || []).some((c) => c.cue === 'target-names-publisher')

/**
 * Every support a statement has, one per link, plus the sentence-level ones
 * when it has no link. Own-study supports carry no ceiling here (gap.js reads
 * it from the design).
 * @param {object} claim   a judged statement from analyze()
 * @param {{ inherited:boolean, described:string|null, unnamed:'unknown'|'none', discount:number, self?:'unknown'|'none' }} ctx
 * @returns {{ basis:string, source:string, designClass:string|null, ceiling:{claim:number, advice:number}|null }[]}
 */
export function supportsOf(claim, ctx) {
  const unknown = unknownCeiling(ctx.discount)
  const selfCeiling = ctx.self === 'none' ? NONE_CEILING : unknown
  const known = (cls, text) => { const c = ceilingOf(citedStudy(cls, text), { scope: 'world' }); return c ? { claim: c.claim, advice: c.advice } : unknown }
  const stated = statedDesign(claim.text)
  const ownCurrent = claim.attribution?.label === 'own-current'
  const out = []
  for (const link of claim.evidence?.links || []) {
    const t = link.target || {}
    if (t.kind === 'own-study' || t.kind === 'figure') { out.push({ basis: link.basis, source: 'own-study', designClass: null, ceiling: null }); continue }
    if (isSelf(claim, link)) { out.push({ basis: link.basis, source: 'self', designClass: null, ceiling: selfCeiling }); continue }
    if (stated && !ownCurrent) { out.push({ basis: link.basis, source: 'design_stated', designClass: stated, ceiling: known(stated, claim.text) }); continue }
    const text = t.kind === 'reference' ? t.text : t.kind === 'note' ? t.text : t.kind === 'source' ? t.text : null
    const inferred = inferredDesign(text)
    if (inferred) { out.push({ basis: link.basis, source: 'design_inferable', designClass: inferred, ceiling: known(inferred, text) }); continue }
    out.push({ basis: link.basis, source: 'design_unknown', designClass: null, ceiling: unknown })
  }
  if (out.length) return out
  // No link: what the sentence itself names.
  const cues = claim.attribution?.cues || []
  const label = claim.attribution?.label
  if (claim.inDocument) return [{ basis: 'in-document', source: 'own-study', designClass: null, ceiling: null }]
  if (ctx.inherited && ctx.described && (label === 'cited-other' || label === 'own-current') && cues.some((c) => NAMED_STUDY_CUES.has(c.cue))) {
    return [{ basis: 'described-study', source: 'design_stated', designClass: ctx.described, ceiling: known(ctx.described, claim.text) }]
  }
  if (label === 'own-prior') return [{ basis: 'own-prior', source: 'self', designClass: null, ceiling: selfCeiling }]
  if (claim.rung?.rank > 0) {
    return stated && !ownCurrent
      ? [{ basis: 'keyword', source: 'design_stated', designClass: stated, ceiling: known(stated, claim.text) }]
      : [{ basis: 'keyword', source: 'design_unknown', designClass: null, ceiling: unknown }]
  }
  if (cues.some((c) => c.cue === 'unnamed-source')) {
    return [{ basis: 'unnamed', source: ctx.unnamed === 'none' ? 'none' : 'design_unknown', designClass: null, ceiling: ctx.unnamed === 'none' ? NONE_CEILING : unknown }]
  }
  return [{ basis: 'none', source: 'none', designClass: null, ceiling: NONE_CEILING }]
}
