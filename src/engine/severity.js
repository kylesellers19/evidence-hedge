// ─────────────────────────────────────────────────────────────────────────────
// severityOf(claim) → { level, central, large, steps, cause } | null
//
// Not every overstatement matters alike. A claim that does not hold (a flag, or
// causal overreach) gets one of three levels, from two things the engine has
// already measured on it:
//
//   CENTRAL  it is the document's own result, its reading of its results, or
//            its advice: claim function own-result, interpretation or
//            recommendation, the functions analyze() checks against the
//            study design's limits
//   LARGE    it goes LARGE_STEPS or more steps past what its evidence allows on
//            a scale the engine measures:
//              · how firmly it is stated: tier weight − the ceiling for its
//                evidence (a plain sentence citing nothing is one step; "proves"
//                or "always" citing nothing, two or three)
//              · how much cause, or how firm the advice: causal-overreach
//                distance (a direct cause from a survey is two steps; advice
//                past a survey is one)
//              · citing nothing, a cause stated outright (direct-causal register)
//
//   central and large → serious · one of the two → moderate · neither → minor
//
// Read-only: the flags, the verdicts, the counts and the score never read it
// (the score test, scripts/severity-calibrate.mjs, weighs candidate rules that
// would). A claim with two flags gets one level. Rubric-invariant apart from
// the ceiling the rubric's flag already carries. PROVISIONAL — not ratified.
// ─────────────────────────────────────────────────────────────────────────────

/** @typedef {'serious'|'moderate'|'minor'} SeverityLevel */

/** The levels, most serious first. */
export const LEVELS = /** @type {SeverityLevel[]} */ (['serious', 'moderate', 'minor'])
export const levelRank = (level) => {
  const i = LEVELS.indexOf(level)
  return i < 0 ? LEVELS.length : i
}

// Claim functions that carry the document's own case. The same set analyze()
// checks against the design ceiling (CEILING_FUNCTIONS).
export const CENTRAL_FUNCTIONS = new Set(['own-result', 'interpretation', 'recommendation'])
export const LARGE_STEPS = 2 // PROVISIONAL — not ratified

/**
 * @param {{ flag?:string|null, overreach?:{distance:number}|null, explanation?:{tierAsserted?:{weight:number}, ceiling?:number}|null,
 *           function?:string, register?:{register:string} }} c  a judged claim
 */
export function severityOf(c) {
  if (!c || (!c.flag && !c.overreach)) return null
  const ex = c.explanation
  const steps = ex && ex.tierAsserted && typeof ex.ceiling === 'number' ? ex.tierAsserted.weight - ex.ceiling : 0
  const distance = c.overreach ? c.overreach.distance : 0
  const cause = c.flag === 'unsupported-assertion' && c.register?.register === 'direct-causal'
  const central = CENTRAL_FUNCTIONS.has(c.function)
  const large = steps >= LARGE_STEPS || distance >= LARGE_STEPS || cause
  const level = central && large ? 'serious' : central || large ? 'moderate' : 'minor'
  return { level, central, large, steps: Math.max(steps, distance), cause }
}

/** Counts by level over a list of claims (each carrying `severity`). */
export function levelCounts(claims) {
  const n = { serious: 0, moderate: 0, minor: 0 }
  for (const c of claims) if (c.severity) n[c.severity.level]++
  return n
}

/** A comparator: most serious first, then document order. */
export const bySeverity = (a, b) => levelRank(a.severity?.level) - levelRank(b.severity?.level)
