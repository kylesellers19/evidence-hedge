// ─────────────────────────────────────────────────────────────────────────────
// Claim lanes, read from the one corpus run's rows (claim-lanes Parts A, B to
// E, and G). No corpus run, no model, no text, no document ids in the report:
// counts, shares, bounds and AUCs.
//
//   node scripts/lanes-read.mjs --tag cl-A --control gs-F1c --shipped ed-lead
//
//   Part A    against the control run (same corpus, the engine before Part A):
//             design readings moved, claim counts moved (the hard stop: any
//             count moved on a document whose design reading did not), gaps
//             moved, and sentences passed over as other work's
//   Parts B–E the lane distribution per document type; signal- against
//             prior-assigned; the threshold swept (information only); the
//             marketing rows; corporate's cannot-be-appraised; the scope
//             features by lane; each second reading
//   L-P1, L-P2 (and its hard stop), L-P6, read as SESSION_LOG.md fixed them
//   Part G    one table: the per-claim measure, the retired share, the old
//             score, the method-disclosure rate, the gap (the verdict now),
//             with document length (statements) as the null, each with its
//             bounds; and the negative control, long against short firm
//             reports (L-P5)
//
// Every AUC is the probability that a random peer paper reads better than a
// random firm report, ties half, values oriented so higher reads better.
// Intervals: 2,000 bootstrap resamples, seed 20261221. AEC documents are
// deduplicated by text, as in gap-read.mjs. Constants: consolidation's
// BOUND_WIDTH_UNREPORTABLE (0.20) and NULL_MARGIN (0.05), reused, not re-chosen.
// Writes checks/reports/claim-lanes/lanes.json.
//
// Every figure that rests on a claim's support rests on Stage 4's proximity
// linker as it stands (unchanged in this change set).
// ─────────────────────────────────────────────────────────────────────────────
import { readFileSync, readdirSync, writeFileSync, mkdirSync, existsSync } from 'node:fs'
import { join } from 'node:path'
import { ROOT } from '../checks/lib/corpus.mjs'

const arg = (name, dflt = null) => { const i = process.argv.indexOf(`--${name}`); return i < 0 ? dflt : process.argv[i + 1] }
const TAG = arg('tag', 'cl-A')
const CONTROL = arg('control', 'gs-F1c')
const SHIPPED = arg('shipped', 'ed-lead')
const OUT = join(ROOT, 'checks', 'data', 'audit')
const REPORTS = join(ROOT, arg('out', 'checks/reports/claim-lanes'))
const SEED = 20261221
const B = 2000
const BOUND_WIDTH_UNREPORTABLE = 0.2 // consolidation C2, reused
const NULL_MARGIN = 0.05 // consolidation C3, reused
const LANES = ['academic', 'corporate', 'marketing', 'journalism']
const HARD_STOP_SHARE = 0.6 // the prompt's
const LP2_RANGE = [0.1, 0.4]
const LP5_RANGE = [0.45, 0.55]
const SWEEP = [0.3, 0.4, 0.5, 0.6, 0.7, 0.8, 0.9]
const THRESHOLD = 0.5 // LANE_CONFIDENCE_MIN as built

// ── Small tools (as consolidation-read.mjs) ─────────────────────────────────
function rng(seed) {
  let a = seed >>> 0
  return () => { a = (a + 0x6d2b79f5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296 }
}
const r3 = (x) => (Number.isFinite(x) ? Math.round(x * 1000) / 1000 : null)
const r4 = (x) => (Number.isFinite(x) ? Math.round(x * 10000) / 10000 : null)
const sum = (xs) => xs.reduce((s, x) => s + x, 0)
const fin = (x) => x != null && Number.isFinite(x)
function ranks(values) {
  const ix = values.map((v, i) => [v, i]).sort((a, b) => a[0] - b[0])
  const r = new Array(values.length)
  for (let i = 0; i < ix.length;) {
    let j = i
    while (j + 1 < ix.length && ix[j + 1][0] === ix[i][0]) j++
    for (let t = i; t <= j; t++) r[ix[t][1]] = (i + j) / 2 + 1
    i = j + 1
  }
  return r
}
function auc(a, b) {
  if (!a.length || !b.length) return null
  const r = ranks([...a, ...b])
  return (sum(r.slice(0, a.length)) - (a.length * (a.length + 1)) / 2) / (a.length * b.length)
}
const pct = (out) => { out.sort((x, y) => x - y); return out.length ? [r4(out[Math.floor(0.025 * out.length)]), r4(out[Math.min(out.length - 1, Math.floor(0.975 * out.length))])] : [null, null] }
const draw = (xs, rand) => { const o = new Array(xs.length); for (let i = 0; i < xs.length; i++) o[i] = xs[Math.floor(rand() * xs.length)]; return o }
function boot2(stat, a, b) {
  const rand = rng(SEED), out = []
  for (let i = 0; i < B; i++) { const v = stat(draw(a, rand), draw(b, rand)); if (Number.isFinite(v)) out.push(v) }
  return pct(out)
}
function wilson(k, n, z = 1.96) {
  if (!n) return [null, null]
  const p = k / n, d = 1 + (z * z) / n
  const c = (p + (z * z) / (2 * n)) / d, h = (z * Math.sqrt((p * (1 - p)) / n + (z * z) / (4 * n * n))) / d
  return [r3(c - h), r3(c + h)]
}
const share = (k, n) => ({ k, n, share: n ? r3(k / n) : null, interval: wilson(k, n) })
const median = (xs) => { const s = xs.filter(fin).sort((a, b) => a - b); if (!s.length) return null; const m = s.length / 2; return s.length % 2 ? s[(s.length - 1) / 2] : (s[m - 1] + s[m]) / 2 }
const tally = (xs) => xs.reduce((m, k) => { m[k] = (m[k] || 0) + 1; return m }, {})

// ── Rows ─────────────────────────────────────────────────────────────────────
const shards = (prefix) => readdirSync(OUT).filter((f) => f.startsWith(`${prefix}.shard-`))
  .flatMap((f) => readFileSync(join(OUT, f), 'utf8').split('\n').filter((l) => l.trim()).map((l) => JSON.parse(l)))
function rowsOf(tag) {
  const seen = new Set()
  const aec = shards(`argument-${tag}`).filter((d) => d.id.startsWith('aec:') && !seen.has(d.textSha) && seen.add(d.textSha))
  const peer = shards(`argument-${tag}-peer`).filter((d) => d.id.startsWith('peer:'))
  return { aec, peer }
}
const now = rowsOf(TAG)
if (!now.aec.length || !now.aec.every((d) => d.lanes)) { console.error(`no lanes rows for ${TAG}`); process.exit(1) }
const control = rowsOf(CONTROL)
const shipped = rowsOf(SHIPPED)
const sentencesNow = shards(`sentences-${TAG}`)
const sentencesControl = shards(`sentences-${CONTROL}`).length ? shards(`sentences-${CONTROL}`) : (existsSync(join(OUT, `sentences-${CONTROL}.jsonl`)) ? readFileSync(join(OUT, `sentences-${CONTROL}.jsonl`), 'utf8').split('\n').filter((l) => l.trim()).map((l) => JSON.parse(l)) : [])
const claimsOf = (rows) => rows.flatMap((d) => d.lanes.claims.map((c) => ({ ...c, doc: d })))
const AEC_CLAIMS = claimsOf(now.aec)
const PEER_CLAIMS = claimsOf(now.peer)

// ── Part A: against the control ──────────────────────────────────────────────
function partA() {
  const ctl = new Map([...control.aec, ...control.peer].map((d) => [d.id, d]))
  const rows = [...now.aec, ...now.peer].filter((d) => ctl.has(d.id))
  const classOf = (d) => (d.designRead?.status === 'determined' ? d.designRead.class : d.designRead?.status)
  const movedClass = [], movedCounts = [], hardStop = [], movedGap = [], movedBearing = []
  for (const d of rows) {
    const c = ctl.get(d.id)
    const classMoved = classOf(d) !== classOf(c)
    const countsMoved = d.judged !== c.judged || d.units !== c.units || JSON.stringify(d.counts || null) !== JSON.stringify(c.counts || null)
    if (classMoved) movedClass.push([classOf(c), classOf(d), d.id.startsWith('aec:') ? 'aec' : 'peer'])
    if (countsMoved) movedCounts.push(d.id)
    if (countsMoved && !classMoved) hardStop.push(d.id)
    if ((d.designRead?.bearing ?? null) !== (c.designRead?.bearing ?? null)) movedBearing.push([c.designRead?.bearing, d.designRead?.bearing])
    const g = d.gap?.primary, h = c.gap?.primary
    if (g && h && (g.st !== h.st || g.worst !== h.worst || g.med !== h.med)) movedGap.push([h.st ? `${h.worst}/${h.med}` : 'unscored', g.st ? `${g.worst}/${g.med}` : 'unscored'])
  }
  // Every sentence's tier and rung against the control's (the sentence rows).
  const sc = new Map(sentencesControl.map((r) => [r.id, r]))
  let sentenceDocs = 0, sentenceMoved = 0
  for (const r of sentencesNow) {
    const c = sc.get(r.id)
    if (!c || r.status !== 'ok' || c.status !== 'ok') continue
    sentenceDocs++
    const key = (x) => JSON.stringify((x.s || []).map((s) => [s[0], s[1], s[2]]))
    if (key(r) !== key(c)) sentenceMoved++
  }
  const others = [...now.aec, ...now.peer].filter((d) => (d.designRead?.othersWork || 0) > 0)
  return {
    documents: rows.length,
    control: CONTROL,
    designMoved: { documents: movedClass.length, transitions: tally(movedClass.map(([a, b, s]) => `${s}: ${a} → ${b}`)) },
    designBearingMoved: movedBearing.length,
    othersWork: { documents: others.length, aec: others.filter((d) => d.id.startsWith('aec:')).length, peer: others.filter((d) => d.id.startsWith('peer:')).length, sentences: sum(others.map((d) => d.designRead.othersWork)) },
    claimCountsMoved: movedCounts.length,
    hardStop: { documents: hardStop.length, tripped: hardStop.length > 0 },
    gapMoved: { documents: movedGap.length, transitions: tally(movedGap.map(([a, b]) => `${a} → ${b}`)) },
    sentences: { documents: sentenceDocs, tierOrRungMoved: sentenceMoved },
  }
}

// ── Lanes: what each claim would be under a threshold ────────────────────────
// The lane at threshold t: the strongest signal's lane when its confidence is
// at least t, else the document's prior. The resolution under that lane is the
// row's `u` (every lane's resolution is recorded).
const laneAt = (c, t) => (c.bl && c.bc >= t ? c.bl : c.doc.lanes.prior)
const todayOf = (c) => [c.a[0], c.a[1], c.a[0] === 's' ? c.a[2] : null]
const changedUnder = (c, r) => { const t = todayOf(c); return r[0] !== t[0] || (r[1] ?? null) !== (t[1] ?? null) || (r[2] ?? null) !== (t[2] ?? null) }
const gapChangedUnder = (c, r) => r[0] !== c.a[0] || (r[3] ?? null) !== (c.a[3] ?? null)
const resolutionAt = (c, t) => c.u[laneAt(c, t)]

function laneTables(claims, docs) {
  const byType = {}
  for (const d of docs) {
    const t = d.rubric || 'unknown'
    const e = (byType[t] ||= { documents: 0, claims: 0, lanes: Object.fromEntries(LANES.map((l) => [l, 0])), bySignal: 0, byPrior: 0, changed: 0, undetermined: 0, exempt: 0 })
    e.documents++
    for (const c of d.lanes.claims) { e.claims++; e.lanes[c.l]++; if (c.by === 's') e.bySignal++; else e.byPrior++; if (c.ch) e.changed++; if (c.st === 'u') e.undetermined++; if (c.st === 'x') e.exempt++ }
  }
  const types = Object.fromEntries(Object.entries(byType).sort((a, b) => b[1].claims - a[1].claims).map(([t, e]) => [t, {
    documents: e.documents, claims: e.claims,
    lanes: Object.fromEntries(LANES.map((l) => [l, r3(e.lanes[l] / (e.claims || 1))])),
    bySignal: r3(e.bySignal / (e.claims || 1)), changed: r3(e.changed / (e.claims || 1)), undetermined: r3(e.undetermined / (e.claims || 1)), exempt: e.exempt,
  }]))
  const n = claims.length
  const lanes = Object.fromEntries(LANES.map((l) => {
    const xs = claims.filter((c) => c.l === l)
    return [l, { claims: xs.length, share: r3(xs.length / n), bySignal: xs.filter((c) => c.by === 's').length, byPrior: xs.filter((c) => c.by === 'p').length,
      scored: xs.filter((c) => c.st === 's').length, undetermined: xs.filter((c) => c.st === 'u').length, exempt: xs.filter((c) => c.st === 'x').length,
      unmet: xs.filter((c) => c.st === 's' && c.g > 0).length, steps: sum(xs.filter((c) => c.st === 's' && c.g > 0).map((c) => c.g)) }]
  }))
  const signals = tally(claims.filter((c) => c.by === 's').flatMap((c) => c.sig))
  const priors = tally(docs.map((d) => d.lanes.prior))
  return {
    claims: n, documents: docs.length, priors, lanes,
    split: { bySignal: share(claims.filter((c) => c.by === 's').length, n), byPrior: share(claims.filter((c) => c.by === 'p').length, n), signalAgreesWithPrior: claims.filter((c) => c.by === 's' && c.l === c.doc.lanes.prior).length, signalOverridesPrior: claims.filter((c) => c.by === 's' && c.l !== c.doc.lanes.prior).length },
    signals,
    byDocumentType: types,
  }
}

function sweep(claims) {
  return SWEEP.map((t) => {
    const lanes = tally(claims.map((c) => laneAt(c, t)))
    const changed = claims.filter((c) => changedUnder(c, resolutionAt(c, t))).length
    const scored = claims.filter((c) => resolutionAt(c, t)[0] === 's')
    return { threshold: t, bySignal: r3(claims.filter((c) => c.bl && c.bc >= t).length / claims.length), lanes: Object.fromEntries(LANES.map((l) => [l, r3((lanes[l] || 0) / claims.length)])), changed: r3(changed / claims.length), unmetOfScored: r3(scored.filter((c) => resolutionAt(c, t)[3] > 0).length / scored.length), undetermined: r3(claims.filter((c) => resolutionAt(c, t)[0] === 'u').length / claims.length) }
  })
}

// ── Predictions ─────────────────────────────────────────────────────────────
function lp1() {
  const docs = now.aec.filter((d) => d.lanes.claims.length)
  const lanesIn = (d, f = () => true) => new Set(d.lanes.claims.filter(f).map((c) => c.l)).size
  const counts = docs.map((d) => lanesIn(d))
  const signalOnly = docs.map((d) => lanesIn(d, (c) => c.by === 's'))
  return {
    documents: docs.length, median: median(counts), distribution: tally(counts.map(String)), atLeastTwo: share(counts.filter((x) => x >= 2).length, docs.length),
    holds: median(counts) >= 2,
    // Information: the lanes signals alone name (the prior's lane left out unless a signal names it).
    signalLanesMedian: median(signalOnly),
    // Firm reports proper: the firm-research types only.
    firmResearchMedian: median(docs.filter((d) => /firm-research/.test(d.rubric || '')).map((d) => lanesIn(d))),
  }
}
function lp2(claims, label) {
  const n = claims.length
  const k = claims.filter((c) => c.ch).length
  const g = claims.filter((c) => c.cg).length
  const literal = claims.filter((c) => changedUnder(c, c.u[c.ll])).length
  const s = k / n
  return {
    label, claims: n, primary: share(k, n), secondaryGap: share(g, n), literalLane: share(literal, n),
    holds: s >= LP2_RANGE[0] && s <= LP2_RANGE[1], below10: s < LP2_RANGE[0], hardStop: s > HARD_STOP_SHARE,
    byLane: Object.fromEntries(LANES.map((l) => { const xs = claims.filter((c) => c.l === l); return [l, share(xs.filter((c) => c.ch).length, xs.length)] })),
    how: tally(claims.filter((c) => c.ch).map((c) => `${c.l}: ${c.a[0]}→${c.st}${c.st === 's' && c.a[0] === 's' ? (c.rq !== c.a[1] ? ' required' : '') + ((c.sp ?? null) !== (c.a[2] ?? null) ? ' supplied' : '') : ''}`)),
  }
}
const ASSERT = { D: 'describe', A: 'associate', G: 'change', C: 'cause', w: 'weak advice', s: 'strong advice' }
const designOf = (src, sd) => (src === 'design_unknown' || src === 'self' ? 'unknown' : src === 'none' || src == null ? 'none' : sd || 'unknown')
function lp6() {
  const cells = {}, counts = {}
  for (const c of AEC_CLAIMS) {
    if (c.st !== 's' || !(c.g > 0)) continue
    const cell = c.l === 'marketing' ? 'marketing (every claim)' : `${c.l} | ${ASSERT[c.as]} | ${designOf(c.a[4], c.a[5])}`
    cells[cell] = (cells[cell] || 0) + c.g
    counts[cell] = (counts[cell] || 0) + 1
  }
  const total = sum(Object.values(cells))
  const ranked = Object.entries(cells).sort((a, b) => b[1] - a[1])
  const mk = cells['marketing (every claim)'] || 0
  // Causal claims on surveys, every non-marketing lane pooled.
  const causalSurvey = sum(Object.entries(cells).filter(([k]) => /\| cause \| cross_sectional_survey$/.test(k)).map(([, v]) => v))
  const top = ranked[0]
  const byCount = Object.entries(counts).sort((a, b) => b[1] - a[1])
  return {
    totalSteps: total,
    marketing: { steps: mk, share: r3(mk / total), claims: counts['marketing (every claim)'] || 0 },
    causalOnSurveysPooled: { steps: causalSurvey, share: r3(causalSurvey / total) },
    largest: ranked.slice(0, 8).map(([k, v]) => [k, v, r3(v / total), counts[k]]),
    holds: !!top && top[0] === 'marketing (every claim)' && mk > causalSurvey,
    secondaryByCount: { largest: byCount.slice(0, 5), holds: byCount[0]?.[0] === 'marketing (every claim)' },
    // Marketing's rows, and what the requirement table did.
    marketingRows: tally(AEC_CLAIMS.filter((c) => c.l === 'marketing').map((c) => `${c.row}:${c.st}`)),
  }
}

// ── Parts C to E ────────────────────────────────────────────────────────────
function partsCE(claims, docs) {
  const mk = claims.filter((c) => c.l === 'marketing')
  const puffery = claims.filter((c) => c.row === 'puffery' && c.l === 'marketing')
  const corp = claims.filter((c) => c.l === 'corporate')
  const scope = Object.fromEntries(LANES.map((l) => {
    const xs = claims.filter((c) => c.l === l)
    return [l, { claims: xs.length, generic: r3(xs.filter((c) => c.sc[0]).length / (xs.length || 1)), presentPast: r3(xs.filter((c) => c.sc[1]).length / (xs.length || 1)), actionGuiding: r3(xs.filter((c) => c.sc[2]).length / (xs.length || 1)) }]
  }))
  const readings = {
    corporateStrict: claims.filter((c) => c.l === 'corporate' && JSON.stringify(c.rd.corporateStrict) !== JSON.stringify(c.u.corporate)).length,
    journalismNamedOnly: claims.filter((c) => c.l === 'journalism' && JSON.stringify(c.rd.journalismNamedOnly) !== JSON.stringify(c.u.journalism)).length,
    marketingRctOnly: claims.filter((c) => c.l === 'marketing' && JSON.stringify(c.rd.marketingRctOnly) !== JSON.stringify(c.u.marketing)).length,
    literalLane: claims.filter((c) => c.ll !== c.l).length,
  }
  return {
    marketing: {
      claims: mk.length, rows: tally(mk.map((c) => c.row)), statuses: tally(mk.map((c) => c.st)),
      puffery: { claims: puffery.length, flagged: puffery.filter((c) => c.f).length, todayFlagged: puffery.filter((c) => c.tf).length, todayFlags: tally(puffery.filter((c) => c.tf).map((c) => c.tf)) },
      requiredAboveToday: mk.filter((c) => c.st === 's' && c.a[0] === 's' && c.rq > c.a[1]).length,
      namedSupport: tally(mk.filter((c) => c.nm).map((c) => c.nm)), generalEnvironmental: mk.filter((c) => c.gen).length,
    },
    corporate: {
      claims: corp.length, undetermined: corp.filter((c) => c.st === 'u').length, sources: tally(corp.map((c) => c.cs)),
      documentsAllUndetermined: docs.filter((d) => d.lanes.claims.length && d.lanes.claims.every((c) => c.st === 'u')).length,
      aacods: Object.fromEntries(['authority', 'method', 'coverage', 'objectivity', 'date'].map((k) => [k, share(docs.filter((d) => d.lanes.aacods[k]).length, docs.length)])),
    },
    journalism: { claims: claims.filter((c) => c.l === 'journalism').length, attribution: tally(claims.filter((c) => c.l === 'journalism').map((c) => c.att)) },
    scope,
    secondReadings: { note: 'claims whose resolution differs under the second reading, in the lane it applies to', ...readings },
  }
}

// ── Part G ──────────────────────────────────────────────────────────────────
const shipById = new Map([...shipped.aec, ...shipped.peer].map((d) => [d.id, d]))
const leadShareOf = (s) => (s && s.argument?.eligible !== false && s.counts && s.counts.claims > 0 ? (s.counts.claims - s.counts.flagged) / s.counts.claims : null)
const laneShare = (d) => { const xs = d.lanes.claims.filter((c) => c.st === 's'); return xs.length ? xs.filter((c) => c.g > 0).length / xs.length : null }
// Candidates oriented higher = better. value(d) is the point (null when the
// document cannot be read on it); bounds put such a document at the scale's
// worst (0) or best (1).
const CANDIDATES = {
  perClaim: { label: 'the per-claim measure (share of scored claims past their lane\'s limit)', value: (d) => { const s = laneShare(d); return fin(s) ? 1 - s : null } },
  retiredShare: { label: 'the retired share (claims that hold, as shipped at cc9b745)', value: (d) => { const v = leadShareOf(shipById.get(d.id)); return fin(v) ? v : null } },
  oldScore: { label: 'the old score (0–10, as legacy rows hold it)', value: (d) => (fin(d.legacy?.score) ? d.legacy.score / 10 : null) },
  methodDisclosure: { label: 'method disclosure (the document says how its own work was done)', value: (d) => (d.designRead ? ((d.designRead.bearing || 0) > 0 ? 1 : 0) : null) },
  gapNow: { label: 'the gap, the brief\'s verdict now (worst key claim, 0–4)', value: (d) => (d.gap?.primary?.st ? 1 - d.gap.primary.worst / 4 : null) },
}
// The per-claim measure with every claim that cannot be appraised counted:
// at its worst (past its limit) or its best (within it). The point leaves them
// out (never averaged); these are its claim-level bounds.
const laneShareAt = (d, side) => { const s = d.lanes.claims.filter((c) => c.st === 's'), u = d.lanes.claims.filter((c) => c.st === 'u').length; const n = s.length + u; if (!n) return null; const k = s.filter((c) => c.g > 0).length; return (side === 'worst' ? k + u : k) / n }
const LENGTH = (d) => d.judged
const valuesAt = (rows, f, side) => rows.map((d) => { const p = f(d); return fin(p) ? p : side === 'point' ? null : side === 'worst' ? 0 : 1 }).filter(fin)
function partG() {
  const P = now.peer, A = now.aec
  const orient = (a) => (a == null ? null : Math.max(a, 1 - a))
  const lengthRaw = auc(P.map(LENGTH).filter(fin), A.map(LENGTH).filter(fin))
  // "shorter reads worse": longer is better, so length itself is the value.
  const length = { auc: r4(lengthRaw), best: r4(orient(lengthRaw)), direction: lengthRaw >= 0.5 ? 'shorter reads worse' : 'longer reads worse', interval: boot2((p, a) => orient(auc(p.map(LENGTH), a.map(LENGTH))), P, A) }
  const table = {}
  for (const [id, { label, value }] of Object.entries(CANDIDATES)) {
    const point = auc(valuesAt(P, value, 'point'), valuesAt(A, value, 'point'))
    const lower = auc(valuesAt(P, value, 'worst'), valuesAt(A, value, 'best'))
    const upper = auc(valuesAt(P, value, 'best'), valuesAt(A, value, 'worst'))
    const missing = { peer: P.filter((d) => !fin(value(d))).length, aec: A.filter((d) => !fin(value(d))).length }
    const width = upper - lower
    // Length on the candidate's own scored documents (C3 as consolidation reads it).
    const ownP = P.filter((d) => fin(value(d))), ownA = A.filter((d) => fin(value(d)))
    const lenOwn = orient(auc(ownP.map(LENGTH), ownA.map(LENGTH)))
    table[id] = {
      label, point: r4(point), interval: boot2((p, a) => auc(p.map(value).filter(fin), a.map(value).filter(fin)), P, A), lower: r4(lower), upper: r4(upper), width: r3(width),
      withheld: width > BOUND_WIDTH_UNREPORTABLE, missing,
      lengthOnSameDocuments: r4(lenOwn),
      lengthWithinMargin: lenOwn >= point - NULL_MARGIN,
      lengthWithinMarginAllDocuments: length.best >= point - NULL_MARGIN,
    }
  }
  // The per-claim measure's claim-level bounds: firms' undetermined claims at
  // their worst and papers' at their best give the upper; the reverse the lower.
  {
    const at = (side) => (d) => { const v = laneShareAt(d, side); return fin(v) ? 1 - v : null }
    const lower = auc(valuesAt(P, at('worst'), 'worst'), valuesAt(A, at('best'), 'best'))
    const upper = auc(valuesAt(P, at('best'), 'best'), valuesAt(A, at('worst'), 'worst'))
    table.perClaim.claimLevel = { lower: r4(lower), upper: r4(upper), width: r3(upper - lower), withheld: upper - lower > BOUND_WIDTH_UNREPORTABLE,
      undetermined: { peer: sum(P.map((d) => d.lanes.claims.filter((c) => c.st === 'u').length)), aec: sum(A.map((d) => d.lanes.claims.filter((c) => c.st === 'u').length)) } }
  }
  const everyWithin = Object.values(table).every((r) => r.lengthWithinMargin)
  const beats = Object.entries(table).filter(([, r]) => !r.lengthWithinMargin && !r.withheld).map(([id]) => id)
  // Negative control (L-P5): long against short firm reports, split at the median statement count.
  const med = median(A.map(LENGTH))
  const long = A.filter((d) => LENGTH(d) > med), short = A.filter((d) => LENGTH(d) <= med)
  const control = {}
  for (const [id, { value }] of Object.entries(CANDIDATES)) {
    const point = auc(valuesAt(long, value, 'point'), valuesAt(short, value, 'point'))
    control[id] = { point: r4(point), interval: boot2((l, s) => auc(l.map(value).filter(fin), s.map(value).filter(fin)), long, short), lower: r4(auc(valuesAt(long, value, 'worst'), valuesAt(short, value, 'best'))), upper: r4(auc(valuesAt(long, value, 'best'), valuesAt(short, value, 'worst'))) }
  }
  return {
    documents: { peer: P.length, aec: A.length },
    length,
    table,
    headline: { lengthWithinMarginOfEvery: everyWithin, beatLength: beats, perClaimBeatsLength: beats.includes('perClaim'), rule: 'ship no headline if length lands within NULL_MARGIN of every candidate (on the candidate\'s own documents)' },
    negativeControl: { split: med, long: long.length, short: short.length, byCandidate: control, lp5: { auc: control.perClaim.point, holds: control.perClaim.point >= LP5_RANGE[0] && control.perClaim.point <= LP5_RANGE[1] } },
    // The per-claim measure itself, for orientation.
    perClaimMedian: { peer: r3(median(P.map(laneShare))), aec: r3(median(A.map(laneShare))) },
    unscoreable: { peer: P.filter((d) => !fin(laneShare(d))).length, aec: A.filter((d) => !fin(laneShare(d))).length },
  }
}

// ── The run ──────────────────────────────────────────────────────────────────
const a = partA()
const report = {
  _comment: 'Claim lanes, read from the one corpus run (scripts/lanes-read.mjs). Counts only, no text, no document ids. Every figure resting on a claim\'s support rests on Stage 4\'s proximity linker, unchanged.',
  tag: TAG, control: CONTROL, shipped: SHIPPED, engine: now.aec[0]?.engine, seed: SEED, bootstrap: B,
  constants: { BOUND_WIDTH_UNREPORTABLE, NULL_MARGIN, HARD_STOP_SHARE, LP2_RANGE, LP5_RANGE, THRESHOLD },
  rows: { aec: now.aec.length, peer: now.peer.length, aecClaims: AEC_CLAIMS.length, peerClaims: PEER_CLAIMS.length },
  partA: a,
  lanes: { aec: laneTables(AEC_CLAIMS, now.aec), peer: laneTables(PEER_CLAIMS, now.peer) },
  sweep: { note: 'information only; LANE_CONFIDENCE_MIN is not re-chosen', aec: sweep(AEC_CLAIMS), peer: sweep(PEER_CLAIMS) },
  predictions: { lp1: lp1(), lp2: lp2(AEC_CLAIMS, 'aec'), lp2Peer: lp2(PEER_CLAIMS, 'peer'), lp6: lp6() },
  partsCE: { aec: partsCE(AEC_CLAIMS, now.aec), peer: partsCE(PEER_CLAIMS, now.peer) },
  partG: partG(),
}
report.hardStops = { partA: a.hardStop.tripped, lanes60: report.predictions.lp2.hardStop }
mkdirSync(REPORTS, { recursive: true })
writeFileSync(join(REPORTS, 'lanes.json'), JSON.stringify(report, null, 1) + '\n')
console.log(JSON.stringify({ rows: report.rows, hardStops: report.hardStops, partA: a, lp1: report.predictions.lp1, lp2: report.predictions.lp2, lp2Peer: { primary: report.predictions.lp2Peer.primary }, lp6: report.predictions.lp6, partG: { length: report.partG.length, table: report.partG.table, headline: report.partG.headline, lp5: report.partG.negativeControl.lp5 } }, null, 1))
