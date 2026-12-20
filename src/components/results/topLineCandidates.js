// ─────────────────────────────────────────────────────────────────────────────
// Candidate top lines for the brief (brief-headline Part B). CANDIDATES ONLY:
// nothing on the page reads this module, and the live headline stays as it is
// until Kyle picks one. Each reports how badly the worst failures fail, never
// how many claims fail or hold: the box says that, and a top line that
// restated it, directly or as its complement, would add nothing.
//
// Three emphases:
//   breadth   how many claims fail at the most serious level present
//   worst     the single worst claim, quoted, with its level
//   distance  how far the furthest claim goes past its evidence, in steps
//
// Read-only. Claim outcomes are recomputed with the engine's own
// claimEvidence, from the inputs analyze() gives it (checks/top-line.test.mjs
// holds the recomputation to summary.claimCounts, field by field), so no
// engine file changes for a line that is not shown.
// PROVISIONAL — not ratified (every template here).
// ─────────────────────────────────────────────────────────────────────────────

import { claimEvidence } from '../../engine/claims/argument.js'
import { LEVELS, levelRank } from '../../engine/severity.js'
import { quotable, vocabularyOf } from '../../engine/evidenceSection.js'

const STEP_WORDS = ['no', 'one', 'two', 'three', 'four', 'five']

/** The claim evidence analyze() built, rebuilt from the result and its rubric. */
export function claimEvidenceOf(result, rubric) {
  const design = result.profile?.design || {}
  return claimEvidence(result.units || [], result.claims || [], {
    tolerance: rubric.tolerance,
    posture: rubric.strictestPosture || rubric.defaultPosture,
    gate: (result.signals || []).some((s) => s.gate),
    noStudy: !!design.inherited || design.design === 'none-reported',
  })
}

/**
 * Every claim that fails, with its level. A claim's level is the most serious
 * level among its sentences (the roll-up claimCountsOf already uses for the
 * counts; PROVISIONAL — not ratified). `steps` is the furthest any of its
 * flagged sentences goes past its evidence (severity.js's steps).
 * @returns {{ id:string, level:string, steps:number, central:boolean, key:boolean, k:number, text:string }[]}
 */
export function failingClaims(result, rubric, evidence = claimEvidenceOf(result, rubric)) {
  const byK = new Map((result.claims || []).map((c) => [c.k, c]))
  const keyIds = new Set((result.salience?.ranked || []).filter((r) => r.key).map((r) => r.id))
  const out = []
  for (const u of result.units || []) {
    const e = evidence.get(u.id)
    if (!e || !e.judged || e.outcome !== 'fails') continue
    const sev = u.members.map((m) => byK.get(m.k)?.severity).filter(Boolean)
    // A failing claim with no flagged sentence counts as minor, as in claimCountsOf.
    const level = LEVELS.find((l) => sev.some((s) => s.level === l)) || 'minor'
    const text = byK.get(u.canonical)?.text ?? byK.get(u.members[0].k)?.text ?? ''
    out.push({
      id: u.id, level,
      steps: sev.reduce((m, s) => Math.max(m, s.steps || 0), 0),
      central: sev.some((s) => s.central),
      key: keyIds.has(u.id),
      k: Math.min(...u.members.map((m) => m.k)),
      text,
    })
  }
  return out
}

/** Worst first: level, then steps, then a key claim before a context one, then document order. */
export const byWorst = (a, b) => levelRank(a.level) - levelRank(b.level) || b.steps - a.steps || (b.key - a.key) || a.k - b.k

const n1 = (n, one, many) => (n === 1 ? one : many)

/**
 * The candidates, as text, with the one quantity each shows (for the
 * restatement check). Null when nothing fails, or when the posture gate fired:
 * then severity has nothing to report, and anything said would restate the box.
 */
export function topLineCandidates(result, rubric) {
  if ((result.signals || []).some((s) => s.gate)) return null
  const failing = failingClaims(result, rubric)
  const f = failing.length
  if (!f) return null
  const at = (l) => failing.filter((c) => c.level === l).length
  const top = LEVELS.find((l) => at(l) > 0)
  const nTop = at(top)
  // The worst claim is quoted, so it is taken from the claims that read as one
  // clean sentence (the evidence section's quotable(), as "Check these first"
  // does), and from all of them only when none does.
  const vocab = vocabularyOf((result.claims || []).map((c) => c.text))
  const clean = failing.filter((c) => quotable(c.text, vocab))
  const worst = [...(clean.length ? clean : failing)].sort(byWorst)[0]
  const far = Math.max(...failing.map((c) => c.steps))

  // breadth: the number shown is the count at the top level, never the number
  // that fail. When every failing claim is at the top level that count IS the
  // number that fail, so the line drops it.
  let breadth
  let breadthShows = null
  if (top === 'serious') {
    if (nTop < f) { breadth = `${nTop} ${n1(nTop, 'claim goes', 'claims go')} seriously past ${n1(nTop, 'its', 'their')} evidence.`; breadthShows = nTop }
    else breadth = 'Every claim that does not hold goes seriously past its evidence.'
  } else if (top === 'moderate') {
    if (nTop < f) { breadth = `No claim goes seriously past its evidence; ${nTop} ${n1(nTop, 'goes', 'go')} moderately past it.`; breadthShows = nTop }
    else breadth = 'No claim goes seriously past its evidence; each that does not hold goes moderately past it.'
  } else {
    breadth = 'Every claim that does not hold is a minor overstatement.'
  }

  const worstLine = `Its worst overstatement is ${worst.level}: “${worst.text.trim()}”`
  const distance = far > 0
    ? `At worst, a claim goes ${STEP_WORDS[far] ?? far} ${n1(far, 'step', 'steps')} past what its evidence allows.`
    : 'At worst, a claim goes past what its evidence allows.'

  return {
    breadth: { text: breadth, shows: breadthShows, level: top },
    worst: { text: worstLine, shows: null, level: worst.level, claim: worst.id, key: worst.key },
    distance: { text: distance, shows: null, steps: far },
    failing: f,
  }
}
