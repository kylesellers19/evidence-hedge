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
//     under two rules reported side by side: share supported (s of N), and
//     GRADE's weakest-outcome rule (Guyatt et al. 2008; 2011): the argument is
//     as strong as its weakest key claim, which is named
//   · the background: the share of the other claims that do not clear,
//     labeled as context
// No single number. The legacy 0–10 score (scoreDocument.js) is still computed
// for The List's write path until Part G restamps it; nothing on the brief
// shows it.
// ─────────────────────────────────────────────────────────────────────────────

import { detectMismatch } from '../detectMismatch.js'

export const ARGUMENT = {
  version: 1,
  // GRADE levels by the weakest key claim's steps past its ceiling. PROVISIONAL — not ratified.
  levels: [
    { key: 'holds', label: 'holds', maxSteps: 0 },
    { key: 'one-step', label: 'one step short', maxSteps: 1 },
    { key: 'two-or-more', label: 'two or more steps short', maxSteps: Infinity },
  ],
}

/**
 * Part D: each claim's evidence, from its statements.
 * @param {object[]} units  identity units
 * @param {object[]} claims judged statements (k, tier, rung, flag, overreach, disclosed, function)
 * @param {{ tolerance:object, posture:string, gate?:boolean }} ctx
 * @returns {Map<string, object>}
 */
export function claimEvidence(units, claims, { tolerance, posture, gate = false }) {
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
    out.set(u.id, {
      id: u.id, sort: u.sort, statements: u.statements, canonical: u.canonical,
      tier: tier.key, tierWeight: tier.weight, tierSpread: u.tierSpread,
      rung: rung.key, rungRank: rung.rank, ceiling, steps,
      mismatch: evidenceClear ? null : mismatch.flag,
      exempt, disclosed, overreach, evidenceClear, designClear,
      supported: evidenceClear && designClear, shortfall,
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

const levelOf = (steps) => ARGUMENT.levels.find((l) => steps <= l.maxSteps)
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
  const supported = keyClaims.filter((c) => c.supported).length
  const weakest = [...keyClaims].sort(weaker)[0]
  const level = levelOf(weakest.shortfall)
  return {
    version: ARGUMENT.version, eligible: true,
    // Rule 1: share supported.
    share: { supported, of: n, value: supported / n },
    // Rule 2: GRADE's weakest key claim.
    grade: { holds: supported === n, level: level.key, label: level.label, weakestSteps: weakest.shortfall, weakest: { id: weakest.id, k: weakest.canonical, rank: weakest.rank } },
    keyClaims,
  }
}

/** The background: how the claims outside the argument fare. Context, not a verdict. */
export function backgroundOf(salience, evidence) {
  const rest = salience.ranked.filter((r) => !r.key).map((r) => evidence.get(r.id))
  const notClear = rest.filter((c) => !c.supported).length
  return { label: 'context', claims: rest.length, notClear, rate: rest.length ? notClear / rest.length : null }
}
