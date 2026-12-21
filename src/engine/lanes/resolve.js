// ─────────────────────────────────────────────────────────────────────────────
// Ceiling resolution (claim-lanes Part D): one function, resolveCeiling(claim,
// lane, document), with four branches and no shared fallthrough. Each returns
// what the claim needs, what it is given, the distance between them, and the
// reason in plain words.
//
//   academic    the study design sets the limit: the gap as gap.js reads it,
//               the design-to-limit table unchanged
//   corporate   disclosure sets it (AACODS): a claim whose basis the document
//               discloses (its stated design, a source it cites) is held to
//               that; a claim whose document never says how it was found is
//               `undetermined`, not a low limit, and is never averaged with
//               numbers
//   marketing   the claim sets its own requirement (requirements.js, the FTC's
//               substantiation doctrine): it needs the higher of its row's
//               floor and what it asserts; the document supplies its stated
//               design or the work it cites, and an unnamed "studies show"
//               supplies nothing; general praise needs nothing and is exempt
//   journalism  attribution sets it: attributed, the claim is the source's,
//               reported; unattributed, nothing stands behind it
//
// Every claim keeps lane, ceilingSource, ceiling, asserted and gap, beside
// required, supplied, status and reason. `ceiling` is the level the lane holds
// the claim against: what it is given, or for marketing what it needs.
//
// What this measures is the distance between a claim and what stands behind
// it in the document. It never says whether a claim is true (check:gap,
// check:lanes). Read-only: nothing in the analysis reads it.
// PROVISIONAL — not ratified.
// ─────────────────────────────────────────────────────────────────────────────

import { CLAIM_LEVELS, ADVICE_LEVELS } from '../design/ceilings.js'
import { buildGap } from '../gap.js'
import { citesExternal } from '../claims/argument.js'
import { AACODS, LANES } from '../lexicons/lanes.js'
import { classifyMarketing, requiredLevel } from './requirements.js'
import { documentPrior, blockContext, assignLane } from './assign.js'
import { scopeOf } from './scope.js'
import { reasonOf } from './copy.js'

export const LANES_VERSION = 1
export const STATUSES = ['scored', 'undetermined', 'exempt']

const AACODS_RES = Object.fromEntries(Object.entries(AACODS).map(([k, src]) => [k, new RegExp(src, 'i')]))
const noneOf = (axis) => (axis === 'advice' ? ADVICE_LEVELS.none : CLAIM_LEVELS.none)
const gapOf = (required, supplied) => (required == null || supplied == null ? null : Math.max(0, required - supplied))
const sourceKey = (e) => (!e || e.source == null ? null : e.source === 'own-study' ? `design:${e.weakest ? 'weakest' : e.sourceDesign || 'own'}` : e.source === 'none' ? 'nothing' : `citation:${e.source}${e.sourceDesign ? ':' + e.sourceDesign : ''}`)

/**
 * What the document discloses, item by item (AACODS; Tyndall 2010).
 * Significance needs a reader's judgment and is not read.
 * @param {string} body
 * @param {{ designRead:object, profile:object }} result
 */
export function aacodsOf(body, result) {
  const text = body || ''
  return {
    authority: (result.profile?.provenance?.publisher || []).length > 0 || AACODS_RES.authority.test(text),
    method: (result.designRead?.designBearing || 0) > 0,
    coverage: AACODS_RES.coverage.test(text),
    objectivity: AACODS_RES.objectivity.test(text),
    date: AACODS_RES.date.test(text),
  }
}

// The attribution a journalism claim has: named, unnamed, or none.
function attributionOf(members, designBearing) {
  let best = 'none'
  for (const c of members) {
    const a = c.attribution || {}
    const named = a.label === 'quoted' || a.label === 'own-prior' || (a.label === 'cited-other' && a.confidence === 'high') || citesExternal(c) ||
      (a.label === 'own-current' && a.confidence === 'high' && designBearing > 0)
    if (named) return 'named'
    if (a.label === 'cited-other') best = 'unnamed'
  }
  return best
}

/**
 * @param {{ id:string, members:object[], statement:object, academic:object, marketing:object }} claim
 *   academic   the claim's entry in buildGap(result) (the primary reading)
 *   marketing  its entry in buildGap(result, { unnamed: 'none' })
 *   statement  the statement that sets its asserted level
 * @param {'academic'|'corporate'|'marketing'|'journalism'} lane
 * @param {{ design:object, aacods:object, readings?:{ corporateStrict?:boolean, journalismNamedOnly?:boolean, marketingRctOnly?:boolean } }} document
 */
export function resolveCeiling(claim, lane, document) {
  const e = claim.academic
  const axis = e.axis
  const asserted = { reading: e.asserted, level: e.assertedLevel, axis }
  const base = { lane, axis, asserted: e.asserted, assertedLevel: e.assertedLevel }
  const readings = document.readings || {}
  switch (lane) {
    case 'academic': {
      const status = e.gap == null ? 'undetermined' : 'scored'
      const given = status === 'scored' ? e.ceiling : null
      const r = { ...base, status, required: e.assertedLevel, supplied: given, ceiling: given, ceilingSource: sourceKey(e), gap: e.gap, source: e.source, sourceDesign: e.sourceDesign, weakest: e.weakest }
      return { ...r, reason: reasonOf(r) }
    }
    case 'corporate': {
      // Nothing discloses the claim's basis: no source, and no study of its own.
      const undisclosed = e.ceiling === noneOf(axis) && (e.source === 'none' || e.source === 'own-study')
      // Second reading: the document's own study counts only when it also says what the work covered.
      const strictUndisclosed = readings.corporateStrict && e.source === 'own-study' && !document.aacods?.coverage
      if (undisclosed || e.gap == null || strictUndisclosed) {
        const r = { ...base, status: 'undetermined', undisclosed: undisclosed || strictUndisclosed, required: e.assertedLevel, supplied: null, ceiling: null, ceilingSource: undisclosed || strictUndisclosed ? 'disclosure:none' : 'disclosure:undescribed-study', gap: null, source: e.source, sourceDesign: e.sourceDesign, weakest: e.weakest }
        return { ...r, reason: reasonOf(r, document) }
      }
      const r = { ...base, status: 'scored', required: e.assertedLevel, supplied: e.ceiling, ceiling: e.ceiling, ceilingSource: `disclosure:${sourceKey(e)}`, gap: e.gap, source: e.source, sourceDesign: e.sourceDesign, weakest: e.weakest }
      return { ...r, reason: reasonOf(r, document) }
    }
    case 'marketing': {
      const m = claim.marketing || e
      const kind = classifyMarketing(claim.statement?.text || '', asserted)
      if (kind.row === 'puffery') {
        const r = { ...base, status: 'exempt', row: kind.row, rowSpan: kind.span, required: null, supplied: null, ceiling: null, ceilingSource: 'requirement:puffery', gap: 0, source: m.source, sourceDesign: m.sourceDesign }
        return { ...r, reason: reasonOf(r) }
      }
      const required = requiredLevel(kind, asserted)
      let supplied = m.ceiling
      // Second reading: a health benefit is met only by a randomized trial.
      if (readings.marketingRctOnly && kind.row === 'health-safety' && axis === 'claim' && m.sourceDesign !== 'rct' && supplied != null) supplied = Math.min(supplied, CLAIM_LEVELS.change)
      // The document's own study could not be read, and nothing determined meets the need.
      const undetermined = (m.ownUndetermined && (supplied == null || supplied < required)) || supplied == null
      const r = {
        ...base, status: undetermined ? 'undetermined' : 'scored', row: kind.row, rowSpan: kind.span, ...(kind.named ? { named: kind.named } : {}), ...(kind.general ? { general: true } : {}),
        required, supplied: undetermined ? null : supplied, ceiling: required, ceilingSource: `requirement:${kind.row}`, gap: undetermined ? null : gapOf(required, supplied),
        source: m.source, sourceDesign: m.sourceDesign, weakest: m.weakest,
      }
      return { ...r, reason: reasonOf(r) }
    }
    case 'journalism': {
      let attribution = attributionOf(claim.members, document.design?.designBearing || 0)
      if (readings.journalismNamedOnly && attribution === 'unnamed') attribution = 'none'
      const supplied = attribution === 'none' ? noneOf(axis) : e.assertedLevel
      const r = { ...base, status: 'scored', attribution, required: e.assertedLevel, supplied, ceiling: supplied, ceilingSource: `attribution:${attribution === 'none' ? 'absent' : attribution}`, gap: gapOf(e.assertedLevel, supplied), source: e.source, sourceDesign: e.sourceDesign }
      return { ...r, reason: reasonOf(r) }
    }
    default:
      throw new Error(`no lane ${lane}`)
  }
}

// The flag a lane resolution raises: a scored claim past its limit, or one
// that cannot be appraised. An exempt claim (general praise) raises none, and
// neither does a claim within its limit.
export const LANE_FLAGS = ['past-limit', 'cannot-be-appraised']
export const flagOf = (r) => (r.status === 'scored' && r.gap > 0 ? 'past-limit' : r.status === 'undetermined' ? 'cannot-be-appraised' : null)

/**
 * A document's lane figures. The share is over scored claims only: a claim
 * that cannot be appraised is counted beside it, never averaged in as a
 * number, and general praise (exempt) is out of both.
 * @param {{ claims:object[] }} lanes  buildLanes' result
 */
export function laneSummary(lanes) {
  const claims = lanes?.claims || []
  const scored = claims.filter((c) => c.status === 'scored')
  const unmet = scored.filter((c) => c.gap > 0).length
  return {
    claims: claims.length,
    scored: scored.length,
    unmet,
    undetermined: claims.filter((c) => c.status === 'undetermined').length,
    exempt: claims.filter((c) => c.status === 'exempt').length,
    share: scored.length ? unmet / scored.length : null,
  }
}

// What one resolution is, compactly: status, required, supplied, gap.
const compact = (r) => [r.status === 'scored' ? 's' : r.status === 'exempt' ? 'x' : 'u', r.required, r.supplied, r.gap]
// Today's gap for a claim: the academic rule, as resolveCeiling's academic branch reads it.
const todayOf = (e) => ({ status: e.gap == null ? 'undetermined' : 'scored', required: e.assertedLevel, supplied: e.gap == null ? null : e.ceiling })
// The lane holds the claim against something else than today's gap does: what
// it needs, what it is given, or whether it is scored (L-P2's reading).
const sameAs = (r, e) => { const t = todayOf(e); return r.status === t.status && (r.required ?? null) === (t.required ?? null) && (r.supplied ?? null) === (t.supplied ?? null) }

/**
 * Every claim's lane and limit, read from analyze()'s result.
 * @param {object} result  analyze()'s result, with gap
 * @param {{ rubric:object, body:string, sentences?:string[], where?:object[] }} ctx
 */
/**
 * resolveCeiling's input for every gap-scored claim unit: its statements (not
 * method statements), the statement that sets its asserted level, and its
 * entries in both gap readings.
 * @param {object} result  analyze()'s result, with gap
 */
export function claimInputs(result) {
  const marketing = new Map(buildGap(result, { unnamed: 'none' }).claims.map((x) => [x.id, x]))
  const byK = new Map((result.claims || []).map((c) => [c.k, c]))
  const units = new Map((result.units || []).map((u) => [u.id, u]))
  const out = []
  for (const e of result.gap?.claims || []) {
    const u = units.get(e.id)
    if (!u) continue
    const members = u.members.map((m) => byK.get(m.k)).filter(Boolean).filter((c) => c.function !== 'method' && !c.designMethod)
    if (!members.length) continue
    out.push({ id: e.id, members, statement: byK.get(e.assertedK) || members[0], academic: e, marketing: marketing.get(e.id) })
  }
  return out
}

/** The document resolveCeiling reads: its design reading and what it discloses. */
export const documentOf = (result, body) => ({ design: result.designRead || { status: 'design_undetermined', designBearing: 0 }, aacods: aacodsOf(body, result) })

export function buildLanes(result, ctx) {
  const prior = documentPrior(ctx.rubric)
  const document = documentOf(result, ctx.body)
  const { design, aacods } = document
  const signalCtx = { publisher: result.profile?.provenance?.publisher || [], cta: blockContext(ctx.sentences, ctx.where).cta, noDesign: (design.designBearing || 0) === 0, prior: prior.lane }

  const claims = []
  for (const claim of claimInputs(result)) {
    const { id, members, statement, academic: e } = claim
    const assigned = assignLane(members, prior, signalCtx)
    // Second reading: the corporate signal over every document lane (D9).
    const literal = signalCtx.noDesign && !['academic', 'corporate'].includes(prior.lane) ? assignLane(members, prior, { ...signalCtx, literal: true }).lane : assigned.lane
    const r = resolveCeiling(claim, assigned.lane, document)
    const under = Object.fromEntries(LANES.map((l) => [l, l === assigned.lane ? r : resolveCeiling(claim, l, document)]))
    const second = {
      corporateStrict: compact(resolveCeiling(claim, 'corporate', { ...document, readings: { corporateStrict: true } })),
      journalismNamedOnly: compact(resolveCeiling(claim, 'journalism', { ...document, readings: { journalismNamedOnly: true } })),
      marketingRctOnly: compact(resolveCeiling(claim, 'marketing', { ...document, readings: { marketingRctOnly: true } })),
    }
    claims.push({
      id, canonical: e.canonical, k: statement.k, statements: e.statements, sort: e.sort,
      lane: assigned.lane, by: assigned.by, confidence: assigned.confidence, best: assigned.best, signalK: assigned.k, spans: assigned.spans, literalLane: literal,
      ...r,
      flag: flagOf(r),
      // The flag today's analysis gave the claim's statement (read, never changed).
      todayFlag: statement.flag || null,
      // Today's gap (the academic rule for every claim), and whether this lane moves it.
      academic: { status: e.gap == null ? 'undetermined' : 'scored', required: e.assertedLevel, supplied: e.ceiling, gap: e.gap, source: e.source, sourceDesign: e.sourceDesign },
      changed: !sameAs(r, e),
      changedGap: r.status !== (e.gap == null ? 'undetermined' : 'scored') || (r.gap ?? null) !== (e.gap ?? null),
      changedVsPrior: JSON.stringify(compact(r)) !== JSON.stringify(compact(under[prior.lane])),
      under: Object.fromEntries(LANES.map((l) => [l, compact(under[l])])),
      readings: second,
      scope: scopeOf(statement, e, design),
    })
  }

  // Every judged statement's own lane (claim records carry it), the same signals read one statement at a time.
  const statements = (result.claims || []).map((c) => { const a = assignLane([c], prior, signalCtx); return { k: c.k, lane: a.lane, by: a.by, confidence: a.confidence, spans: a.spans } })

  const count = (f) => claims.filter(f).length
  const byLane = Object.fromEntries(LANES.map((l) => [l, count((c) => c.lane === l)]))
  return {
    version: LANES_VERSION,
    prior,
    aacods,
    claims,
    statements,
    counts: {
      claims: claims.length,
      byLane,
      lanes: LANES.filter((l) => byLane[l] > 0).length,
      bySignal: count((c) => c.by === 'signal'),
      byPrior: count((c) => c.by === 'prior'),
      changed: count((c) => c.changed),
      changedGap: count((c) => c.changedGap),
      scored: count((c) => c.status === 'scored'),
      undetermined: count((c) => c.status === 'undetermined'),
      exempt: count((c) => c.status === 'exempt'),
      unmet: count((c) => c.status === 'scored' && c.gap > 0),
      flagged: count((c) => c.flag != null),
    },
  }
}
