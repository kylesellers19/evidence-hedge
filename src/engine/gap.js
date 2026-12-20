// ─────────────────────────────────────────────────────────────────────────────
// buildGap(result, options) → the distance between what each claim asserts and
// the strongest thing its evidence design permits (gap-score Part D;
// design-ceilings Part G, docs/design-ceilings/SESSION_LOG.md).
//
// For each claim (a claim unit: one claim however many statements say it):
//   asserted   the level its strongest statement asserts, on the claim scale
//              (describe, associate, change, cause) or, for advice, on the
//              advice scale (weak, strong); design/ceilings.js
//   ceiling    the most its evidence permits: its own study's design (Part A,
//              the ceiling table of Part B) for a claim the document makes
//              from its own work, the cited work's design for a citation
//              (Part C), nothing for a claim with nothing behind it. The most
//              permissive support a claim has counts (rule 4).
//   gap        asserted less ceiling, in steps, never below zero
//
// The document's verdict is the largest gap among its key claims (the claims
// that make its argument, claims/argument.js), with that claim named, beside
// the median and every key claim's gap. The share of key claims that hold is
// no longer a verdict, only a description, and the 0–10 number is not this
// engine's verdict (it is still computed for The List until the claim-unit
// Part G re-run). It is NOT INTERPRETABLE, and says why,
// when the design is undetermined, when there is no argument (fewer than three
// claims), or when the document speaks from experience (the posture gate).
//
// What this measures is the distance between an assertion and what the study
// behind it can support. It never challenges whether a claim is true, and no
// output built from it may read as if it did (check:gap holds the copy).
//
// Read-only, after every judgment: no flag, count, score or entry on The List
// reads it. Method statements (function 'method') and unsupportable statements
// are not scored, and stay out of every denominator here as in the counts.
// Defensible second readings are computed beside the primary, never pooled
// (options; session log D15 to D20). PROVISIONAL — not ratified.
// ─────────────────────────────────────────────────────────────────────────────

import { CLAIM_LEVELS, ADVICE_LEVELS, CLAIM_MAX_GAP, ADVICE_MAX_GAP, ceilingOf } from './design/ceilings.js'
import { supportsOf, NONE_CEILING, UNKNOWN_TARGET_DISCOUNT } from './design/targets.js'
import { STUDY_TIES } from './lexicons/design.js'
import { CHANGE_ROOTS } from './lexicons/causal-register.js'
import { CENTRAL_FUNCTIONS } from './severity.js'

export const GAP_VERSION = 1
export const NOT_INTERPRETABLE = 'NOT INTERPRETABLE'

const TIES = Object.entries(STUDY_TIES).map(([cls, src]) => [cls, new RegExp(src, 'i')])
// A simulation's statement about its own model or scenario, or a conditional
// one ("would", "under the scenario"). Rule 4: when unsure, about the model.
const MODEL_SCOPE = new RegExp(`${STUDY_TIES.simulation_model}|\\b(?:would|could|if|assum(?:e|es|ing|ption))\\b|\\bunder\\s+(?:the\\s+|a\\s+|an\\s+|these\\s+)?(?:\\w+\\s+){0,2}(?:scenarios?|assumptions?|conditions)\\b`, 'i')

// Change over time, read where the causal register would call a change verb a
// cause. The verb is used without an object when a figure, a time phrase or
// the end of the clause follows it ("costs increased 5% in 2024", "occupancy
// has declined since 2019"); with an object it stays a cause ("the layout
// reduced absenteeism"). PROVISIONAL — not ratified.
const CHANGE_ROOT_SET = new Set(Object.keys(CHANGE_ROOTS))
const INTRANSITIVE_ONLY = /\b(?:rose|risen|rising|fell|fallen|falling|grew|grown|climbed|climbing|jumped|surged|soared|plummeted|plunged|shrank|shrunk|slipped|dipped|rebounded|peaked|tumbled|spiked)\b/i
const CHANGE_THEN = /\b(?:increas|decreas|declin|reduc|lower|rais|improv|enhanc|elevat|boost|doubl|halv|drop|expand|contract|grow)\w*\s+(?:by\s+)?(?:\d|about\s+\d|nearly\s+\d|almost\s+\d|more\s+than\s+\d|over\s+\d|since|over\s+the|from|to\s+\d|in\s+(?:19|20)\d\d|during|between|year|annually|each\s+year|per\s+year|compared|significantly\s+(?:since|over)|sharply|steadily|slightly|dramatically|substantially|rapidly|[.,;]|$)/i
const FUTURE_CHANGE = /\b(?:will|is\s+(?:expected|projected|forecast|set|likely)\s+to|are\s+(?:expected|projected|forecast|set|likely)\s+to)\s+(?:\w+\s+)?(?:rise|grow|increase|decrease|decline|fall|drop|reach|exceed|double|triple|surpass|climb|expand|shrink|slow|accelerate)\b|\bforecasts?\b|\bprojected\b/i
const TIME_FRAME = /\b(?:since\s+(?:19|20)\d\d|over\s+the\s+(?:past|last|next)\s+\w+|year[- ]over[- ]year|from\s+(?:19|20)\d\d\s+to|compared\s+(?:with|to)\s+(?:last\s+year|the\s+previous|(?:19|20)\d\d)|trend(?:s|ed|ing)?\b)/i

/** What one statement asserts. */
export function assertedOf(c, sort) {
  if (sort === 'prescriptive') {
    const s = c.recommendation?.strength || 'none'
    return { axis: 'advice', level: ADVICE_LEVELS[s === 'none' ? 'weak' : s], reading: s === 'none' ? 'weak' : s, hedged: false }
  }
  const r = c.register?.register || 'none'
  const cues = c.register?.cues || []
  const changeOnly = cues.length > 0 && cues.every((x) => CHANGE_ROOT_SET.has(x.root))
  const changeUse = INTRANSITIVE_ONLY.test(c.text) || CHANGE_THEN.test(c.text) || FUTURE_CHANGE.test(c.text)
  let reading
  if ((r === 'direct-causal' || r === 'conditional-causal') && !(changeOnly && changeUse)) reading = 'cause'
  else if (changeUse || (r !== 'none' && changeOnly && TIME_FRAME.test(c.text)) || ((r === 'direct-causal' || r === 'conditional-causal') && changeOnly)) reading = 'change'
  else if (r === 'correlational') reading = 'associate'
  else reading = 'describe'
  return { axis: 'claim', level: CLAIM_LEVELS[reading], reading, hedged: r === 'conditional-causal' || c.certainty?.tier === 'hedged' }
}

const axisMax = (axis) => (axis === 'advice' ? ADVICE_MAX_GAP : CLAIM_MAX_GAP)

/**
 * @param {object} result  analyze()'s result
 * @param {{ reading?: 'primary'|'secondary', unattributed?: 'own'|'none', hedgeLowered?: boolean, literalMax?: boolean, unnamed?: 'unknown'|'none', discount?: number, self?: 'unknown'|'none' }} [options]
 *   reading        the design mapping (classes.js PRIMARY_MAP or SECONDARY_MAP)
 *   unattributed   a statement that names no source, in a document with a
 *                  study of its own: rests on that study (primary, D19) or on
 *                  nothing
 *   hedgeLowered   a hedged statement asserts one step less (D16, secondary)
 *   literalMax     an uncited claim in a document with no study of its own is
 *                  at the scale's maximum, whatever it asserts (D18, secondary)
 *   unnamed        "studies show": credit as an unknown citation (primary) or none
 *   discount       UNKNOWN_TARGET_DISCOUNT (sensitivity only)
 *   self           the publisher's own earlier work: the unknown-design
 *                  ceiling (primary) or nothing (D10)
 */
export function buildGap(result, { reading = 'primary', unattributed = 'own', hedgeLowered = false, literalMax = false, unnamed = 'unknown', discount = UNKNOWN_TARGET_DISCOUNT, self = 'unknown' } = {}) {
  const d = result.designRead
  const units = result.units || []
  const byK = new Map((result.claims || []).map((c) => [c.k, c]))
  const gated = (result.signals || []).some((s) => s.gate)
  const status = !d ? 'design_undetermined' : reading === 'secondary' ? d.secondary.status : d.status
  const studies = !d ? [] : reading === 'secondary' ? (d.secondary.detail || d.secondary.studies) : d.studies
  const ctx = { inherited: !!d?.inherited, described: d?.described ? describedClass(d.described) : null, unnamed, discount, self }

  // The ceiling one study gives one statement.
  const ownCeiling = (c) => {
    if (status === 'no_own_study') return NONE_CEILING
    if (status !== 'determined' || !studies.length) return null
    const scope = MODEL_SCOPE.test(c.text) ? 'model' : 'world'
    const tied = studies.filter((st) => TIES.find(([cls]) => cls === st.class)?.[1].test(c.text))
    const pool = tied.length === 1 ? tied : studies // untied, or tied to more than one: the weakest for this claim
    const cs = pool.map((st) => ({ st, c: ceilingOf(st, { scope }) })).filter((x) => x.c)
    if (!cs.length) return null
    // The weakest: the lowest claim limit, then the lowest advice limit.
    const low = cs.reduce((b, x) => (x.c.claim < b.c.claim || (x.c.claim === b.c.claim && x.c.advice < b.c.advice) ? x : b), cs[0])
    return { claim: Math.min(...cs.map((x) => x.c.claim)), advice: Math.min(...cs.map((x) => x.c.advice)), study: low.st.class, weakest: pool.length > 1, assumption: low.c.assumption || null, bound: low.c.bound }
  }

  const scored = []
  // Every support each scored statement has, by what is known of its design
  // (Part F's per-link reading, counted).
  const supportTally = {}
  for (const u of units) {
    if (u.sort === 'unsupportable') continue
    const members = u.members.map((m) => byK.get(m.k)).filter(Boolean).filter((c) => c.function !== 'method')
    if (!members.length) continue
    let asserted = null
    let ceiling = -Infinity
    let undetermined = false
    let best = null
    let uncitedNoStudy = true
    for (const c of members) {
      const a = assertedOf(c, u.sort)
      const level = hedgeLowered && a.hedged ? Math.max(a.level - 1, a.axis === 'advice' ? ADVICE_LEVELS.weak : CLAIM_LEVELS.describe) : a.level
      if (!asserted || level > asserted.level) asserted = { ...a, level, k: c.k }
      const label = c.attribution?.label || 'undetermined'
      const own = CENTRAL_FUNCTIONS.has(c.function) || c.inDocument || c.evidence?.ownStudy || label === 'own-current' ||
        (unattributed === 'own' && (label === 'unattributed' || label === 'undetermined') && !(c.evidence?.links || []).length)
      const supports = supportsOf(c, ctx)
      if (own && !supports.some((s) => s.source === 'own-study')) supports.push({ basis: 'own-claim', source: 'own-study', designClass: null, ceiling: null })
      for (const s of supports) { const key = `${s.basis}:${s.source}`; supportTally[key] = (supportTally[key] || 0) + 1 }
      for (const s of supports) {
        let cl = s.ceiling
        if (s.source === 'own-study') {
          const oc = ownCeiling(c)
          if (!oc) { undetermined = true; continue }
          cl = oc
          s.designClass = oc.study
          s.weakest = oc.weakest
          s.assumption = oc.assumption
        }
        if (s.source !== 'none' && !(s.source === 'own-study' && status === 'no_own_study')) uncitedNoStudy = false
        const v = u.sort === 'prescriptive' ? cl.advice : cl.claim
        // On a tie with nothing, a determined own study is named: a model's
        // claim about the world is past what the model can show (a label
        // only; the gap is the same: gap-score's D25, design-ceilings D12).
        if (v > ceiling || (v === ceiling && best?.source === 'none' && s.source === 'own-study' && status === 'determined')) { ceiling = v; best = { ...s, ceiling: v, k: c.k } }
      }
    }
    const axis = asserted.axis
    let gap = ceiling === -Infinity ? null : Math.max(0, asserted.level - ceiling)
    // The own study is undetermined: unless another support already covers the
    // claim, its gap cannot be read.
    if (undetermined && (gap == null || gap > 0)) gap = null
    if (gap != null && literalMax && status === 'no_own_study' && uncitedNoStudy) gap = axisMax(axis)
    scored.push({
      id: u.id, canonical: u.canonical, statements: u.statements, sort: u.sort, axis,
      asserted: asserted.reading, assertedLevel: asserted.level, assertedK: asserted.k,
      ceiling: ceiling === -Infinity ? null : ceiling, gap, max: axisMax(axis),
      source: best ? best.source : null, sourceDesign: best ? best.designClass || null : null, weakest: !!best?.weakest, sourceBasis: best ? best.basis : null,
      assumption: best?.assumption || null,
    })
  }

  const byId = new Map(scored.map((s) => [s.id, s]))
  const keys = (result.argument?.keyClaims || []).map((kc) => ({ ...byId.get(kc.id), rank: kc.rank })).filter((x) => x.id != null)
  const interpretable = keys.filter((k) => k.gap != null)
  const gaps = interpretable.map((k) => k.gap).sort((a, b) => a - b)
  const median = gaps.length ? (gaps.length % 2 ? gaps[(gaps.length - 1) / 2] : (gaps[gaps.length / 2 - 1] + gaps[gaps.length / 2]) / 2) : null
  let why = null
  if (gated) why = 'it speaks from experience, so no claim in it owes a source'
  else if (!result.argument?.eligible) why = 'it has fewer than three claims, so no argument to read'
  else if (status === 'design_undetermined') why = 'it reports work of its own and does not say how the work was done clearly enough to read its design'
  else if (!keys.length) why = 'no key claim could be scored'
  else if (interpretable.length < keys.length) why = 'a key claim rests on its own study, whose design could not be read'
  const worst = why ? null : [...keys].sort((a, b) => b.gap - a.gap || a.rank - b.rank)[0]
  return {
    version: GAP_VERSION,
    reading, options: { unattributed, hedgeLowered, literalMax, unnamed, discount, self },
    status: why ? NOT_INTERPRETABLE : 'scored',
    why,
    design: { status, class: status === 'determined' ? (studies[0]?.class ?? null) : status, studies: studies.map((s) => ({ class: s.class, assumption: s.identifyingAssumption || null, controls: !!s.controls, strongestReviewed: s.strongestReviewed || null })) },
    worst: worst ? { gap: worst.gap, max: worst.max, axis: worst.axis, id: worst.id, canonical: worst.canonical, asserted: worst.asserted, ceiling: worst.ceiling, source: worst.source, sourceDesign: worst.sourceDesign, weakest: worst.weakest, assumption: worst.assumption } : null,
    median: why ? null : median,
    keyGaps: keys.map((k) => ({ id: k.id, rank: k.rank, canonical: k.canonical, gap: k.gap, max: k.max, axis: k.axis, asserted: k.asserted, ceiling: k.ceiling, source: k.source, sourceDesign: k.sourceDesign, weakest: k.weakest })),
    claims: scored,
    supports: supportTally,
  }
}

// The design of the study a derivative document reports, as a class.
function describedClass(design) {
  const map = { rct: 'rct', 'controlled-experiment': 'quasi_experimental', 'quasi-experimental': 'quasi_experimental', 'cohort-longitudinal': 'cohort_longitudinal', 'repeated-cross-sectional': 'cohort_longitudinal', 'cross-sectional': 'cross_sectional_survey', 'pre-post-uncontrolled': 'cohort_longitudinal', 'case-qualitative': 'case_single_site', modeling: 'simulation_model', 'systematic-review': 'review_synthesis', 'narrative-review': 'review_synthesis' }
  return map[design] || null
}
