// ─────────────────────────────────────────────────────────────────────────────
// Claim-level evidence (claim-unit Part D) and the two outputs that replace the
// 0–10 score (Part F).
//
// Part D, per claim (an identity unit), from its statements' judgments, which
// it reads and never changes (acceptance standard 1):
//   · rung: the best rung any statement reaches
//   · tier: the strongest statement's (Gate 1); the spread is identity's
//   · overreach: the largest of the statements' design overreach
//   · the evidence ceiling: the rubric's detectMismatch on that tier and rung,
//     at the posture every sentence is judged at. A method statement is never
//     an assertion (as for sentences), a disclosed absence the rubric lets
//     pass passes (as for sentences), and a prescriptive claim is exempt from
//     the evidence ceiling and judged on design alone (Gate 1).
//   A claim of one statement clears exactly when its sentence carries no flag
//   (prescriptive claims aside); counts.consistency holds that on every run.
//
// Part F, per document:
//   · the argument: how many key claims (salience.js) clear their ceilings,
//     as share supported (s of N), with the weakest key claim named. Version 1
//     also read GRADE's weakest-outcome rule (Guyatt et al. 2008; 2011); it
//     failed 97% of the corpus and was dropped (Kyle, Dec. 19). The weakest key
//     claim stays named, as a pointer, not a verdict.
//   · the background: the share of the other claims that do not clear,
//     labeled as context
//
// Advice with no study (evidence-detection Part 2, Kyle, Dec. 20): a claim
// that recommends action (sorted prescriptive), in a document that reports no
// study (design none reported, or inherited from a source it cites), and cites
// no external evidence for it, is a third outcome: neither holds nor fails. It
// is not an overreach against a design that does not exist, and it is not
// supported. It is counted and named on its own, in the argument and in the
// background; the share that holds is over the claims that can hold or fail.
// Sentence flags are not touched: this is the claim's outcome, not a
// reclassification of any sentence.
// No single number. The legacy 0–10 score (scoreDocument.js) is still computed
// for The List's write path until Part G restamps it; nothing on the brief
// shows it.
// ─────────────────────────────────────────────────────────────────────────────

import { LEVELS } from '../severity.js'
import { detectMismatch } from '../detectMismatch.js'

export const ARGUMENT = {
  version: 3,
}
export const OUTCOMES = ['holds', 'fails', 'advice-no-study']

// External evidence a claim's statement cites: a marker, footnote or hyperlink,
// a "Source:" caption naming someone else, or a citation token in the sentence
// its attribution did not route (a proximity link). PROVISIONAL — not ratified.
const EXTERNAL_TOKENS = new Set(['numeric', 'author-year', 'doi', 'url', 'phrase'])
export const citesExternal = (c) => (c.evidence?.links || []).some((l) =>
  ['marker', 'hyperlink', 'footnote'].includes(l.basis) ||
  (l.basis === 'caption' && l.target?.kind === 'source') ||
  (l.basis === 'proximity' && EXTERNAL_TOKENS.has(l.target?.type)))

/**
 * Part D: each claim's evidence, from its statements.
 * @param {object[]} units  identity units
 * @param {object[]} claims judged statements (k, tier, rung, flag, overreach, disclosed, function)
 * @param {{ tolerance:object, posture:string, gate?:boolean, noStudy?:boolean }} ctx
 *   noStudy: the document reports no study of its own (Part 2's advice outcome)
 * @returns {Map<string, object>}
 */
export function claimEvidence(units, claims, { tolerance, posture, gate = false, noStudy = false }) {
  const byK = new Map(claims.map((c) => [c.k, c]))
  const table = tolerance.ceilings[posture] ?? tolerance.ceilings.default
  const out = new Map()
  for (const u of units) {
    const members = u.members.map((m) => byK.get(m.k)).filter(Boolean)
    const asserted = members.filter((c) => c.function !== 'method')
    const pool = asserted.length ? asserted : members
    const strongest = pool.reduce((b, c) => (c.tier.weight > b.tier.weight ? c : b), pool[0])
    const best = members.reduce((b, c) => (c.rung.rank > b.rung.rank ? c : b), members[0])
    const tier = strongest.tier
    const rung = best.rung
    const ceiling = table[rung.rank] ?? table[table.length - 1]
    const steps = tier.weight - ceiling
    const mismatch = asserted.length ? detectMismatch({ tier, rung }, tolerance, posture) : null
    const exempt = u.sort === 'prescriptive'
    // A disclosed absence the rubric lets pass, on every statement at the claim's tier.
    const disclosed = mismatch?.flag === 'unsupported-assertion' &&
      asserted.filter((c) => c.tier.weight === tier.weight).every((c) => c.disclosed && !c.flag)
    const evidenceClear = gate || exempt || !mismatch || disclosed
    const reach = members.map((c) => c.overreach?.distance ?? null).filter((d) => d != null)
    const overreach = reach.length ? Math.max(...reach) : null
    const designClear = gate || overreach == null
    const shortfall = Math.max(evidenceClear ? 0 : steps, designClear ? 0 : overreach, 0)
    // Advice with no study and no source: its own outcome (Part 2).
    const adviceNoStudy = !gate && exempt && noStudy && !members.some(citesExternal)
    const outcome = adviceNoStudy ? 'advice-no-study' : evidenceClear && designClear ? 'holds' : 'fails'
    out.set(u.id, {
      id: u.id, sort: u.sort, statements: u.statements, canonical: u.canonical,
      // A claim whose every statement describes a method is not judged (analyze.js).
      judged: asserted.length > 0,
      tier: tier.key, tierWeight: tier.weight, tierSpread: u.tierSpread,
      rung: rung.key, rungRank: rung.rank, ceiling, steps,
      mismatch: evidenceClear ? null : mismatch.flag,
      exempt, disclosed, overreach, evidenceClear, designClear,
      outcome, supported: outcome === 'holds', shortfall,
      // How much room a claim that clears has (its ceiling less its tier); 0 at the edge.
      margin: evidenceClear && !exempt ? ceiling - tier.weight : null,
    })
  }
  return out
}

/** A claim of one statement clears exactly when its sentence carries no flag. */
export function consistencyOf(units, claims, evidence) {
  const byK = new Map(claims.map((c) => [c.k, c]))
  let singletons = 0
  const disagree = []
  for (const u of units) {
    if (u.statements !== 1 || u.sort !== 'claim') continue
    const c = byK.get(u.members[0].k)
    singletons++
    if (evidence.get(u.id).supported !== !(c.flag || c.overreach)) disagree.push(u.members[0].k)
  }
  return { singletons, disagree: disagree.length, at: disagree.slice(0, 10) }
}

// The weakest key claim: the furthest past its ceiling; among those that clear,
// the least room; then the more salient.
const weaker = (a, b) => b.shortfall - a.shortfall || (a.margin ?? Infinity) - (b.margin ?? Infinity) || a.rank - b.rank

/**
 * Part F: the argument and the background.
 * @param {ReturnType<import('./salience.js').rankClaims>} salience
 * @param {Map<string, object>} evidence  claimEvidence's result
 */
export function argumentOf(salience, evidence) {
  if (!salience.counts.eligible) {
    return { version: ARGUMENT.version, eligible: false, reason: `its claim set holds ${salience.counts.claims} ${salience.counts.claims === 1 ? 'claim' : 'claims'}, fewer than the three an argument needs`, keyClaims: [] }
  }
  const keyClaims = salience.ranked.filter((r) => r.key).map((r) => ({
    ...evidence.get(r.id), rank: r.rank, score: r.score, filled: r.filled, reason: r.reason,
  }))
  const n = keyClaims.length
  const supported = keyClaims.filter((c) => c.outcome === 'holds').length
  const advice = keyClaims.filter((c) => c.outcome === 'advice-no-study').length
  const judged = n - advice
  // The weakest key claim among those that can hold or fail: a pointer, not a verdict.
  const weakest = [...keyClaims].filter((c) => c.outcome !== 'advice-no-study').sort(weaker)[0] || null
  return {
    version: ARGUMENT.version, eligible: true,
    share: { supported, of: judged, value: judged ? supported / judged : null, keyClaims: n, adviceNoStudy: advice },
    weakest: weakest ? { id: weakest.id, k: weakest.canonical, rank: weakest.rank, steps: weakest.shortfall } : null,
    keyClaims,
  }
}

/** The background: how the claims outside the argument fare. Context, not a verdict. */
export function backgroundOf(salience, evidence) {
  const rest = salience.ranked.filter((r) => !r.key).map((r) => evidence.get(r.id))
  const advice = rest.filter((c) => c.outcome === 'advice-no-study').length
  const judged = rest.length - advice
  const notClear = rest.filter((c) => c.outcome === 'fails').length
  return { label: 'context', claims: judged, notClear, adviceNoStudy: advice, rate: judged ? notClear / judged : null }
}

/**
 * Every claim counted once (Kyle, Dec. 20, 2026), for the brief's headline,
 * its stats row and its lead: a claim said several ways is one claim. A claim
 * whose every statement describes a method is not judged and not counted;
 * advice with no study is counted apart (adviceNoStudy). A claim that fails
 * takes the most serious level of any of its statements (severity.js), and
 * one that fails both tests counts under both, as a sentence with two flags
 * does. unleveled counts failing claims with no flagged statement, which
 * should not happen (check:severity holds it at zero). Read-only; The List's
 * write path keeps the sentence counts in summary until Part G.
 */
export function claimCountsOf(units, evidence, claims, { strongWeight }) {
  const byK = new Map(claims.map((c) => [c.k, c]))
  const n = { claims: 0, strong: 0, flagged: 0, unsupported: 0, overconfident: 0, overreach: 0, twoFlags: 0, serious: 0, moderate: 0, minor: 0, unleveled: 0, adviceNoStudy: 0, methods: 0 }
  // A method statement: function 'method', or a design-bearing statement that
  // asserts nothing past the method (gap-score Part A, analyze.js).
  const isMethod = (c) => !c || c.function === 'method' || c.designMethod
  for (const u of units) {
    const e = evidence.get(u.id)
    if (!e.judged || u.members.every((m) => isMethod(byK.get(m.k)))) { n.methods++; continue }
    if (e.outcome === 'advice-no-study') { n.adviceNoStudy++; continue }
    n.claims++
    if (e.tierWeight >= strongWeight) n.strong++
    if (e.outcome !== 'fails') continue
    n.flagged++
    if (!e.evidenceClear) n[e.mismatch === 'overconfident' ? 'overconfident' : 'unsupported']++
    if (!e.designClear) n.overreach++
    if (!e.evidenceClear && !e.designClear) n.twoFlags++
    const levels = u.members.map((m) => byK.get(m.k)?.severity?.level).filter(Boolean)
    const level = LEVELS.find((l) => levels.includes(l))
    if (level) n[level]++
    else { n.unleveled++; n.minor++ }
  }
  return n
}

/**
 * The share of every claim that holds (Kyle, Dec. 20, 2026: the brief leads
 * with it, the argument underneath as the explanation; evidence-detection
 * Part 5), from claimCountsOf: the headline's claims, less those that fail.
 * Read with the argument's eligibility: a claim set under the floor has no
 * reading.
 * @returns {{ held:number, of:number, adviceNoStudy:number, value:?number }}
 */
export function wholeOf(counts) {
  const held = counts.claims - counts.flagged
  return { held, of: counts.claims, adviceNoStudy: counts.adviceNoStudy, value: counts.claims ? held / counts.claims : null }
}
