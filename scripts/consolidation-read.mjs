// ─────────────────────────────────────────────────────────────────────────────
// Consolidation (gap-score's second change set), Parts B, C, D and F, read
// from a corpus run's recorded rows. No corpus run, no model, no weights, no
// imputation, no text: counts, shares, bounds and AUCs.
//
//   Part B  who cannot be scored, against who can, on every field the rows hold
//   Part C  each headline figure of COMPLETION_REPORT.md that is computed on
//           the scored documents, bounded: every unscoreable document at its
//           worst, then at its best; withheld above BOUND_WIDTH_UNREPORTABLE
//   Part D  whether the candidates measure length: length alone as the null,
//           every candidate on length-matched papers and firm reports, and
//           each candidate's correlation with length
//   Part F  the share of documents that never say how the work was done,
//           stratified, with its bounds
//   Gate 3  the figures the pre-run fix (D23) moved, before and after,
//           reconstructed exactly from the rows (SESSION_LOG.md, Step 0)
//
//   node scripts/consolidation-read.mjs --tag gs-D --shipped ed-lead --before gs-A
//
// --tag      the run whose argument rows carry `gap` (scripts/sentence-baseline.mjs)
// --shipped  the run whose rows hold the retired shares as shipped (cc9b745)
// --before   the run before D23's fix, to find the documents it moved
//
// Constants and readings are set in docs/gap-score/SESSION_LOG.md, section C
// (C2–C9), before any of these figures was computed; none is tuned here.
// Every AUC is the probability that a random firm report reads worse than a
// random peer paper, ties half. Intervals: 2,000 bootstrap resamples, seed
// 20261220. AEC documents are deduplicated by text, as in gap-read.mjs.
// Writes checks/reports/gap-score/consolidation.json.
// ─────────────────────────────────────────────────────────────────────────────
import { readFileSync, readdirSync, writeFileSync, mkdirSync } from 'node:fs'
import { join } from 'node:path'
import { ROOT } from '../checks/lib/corpus.mjs'
import { listDocuments } from './audit-corpus.mjs'

const arg = (name, dflt = null) => { const i = process.argv.indexOf(`--${name}`); return i < 0 ? dflt : process.argv[i + 1] }
const TAG = arg('tag', 'gs-D')
const SHIPPED = arg('shipped', 'ed-lead')
const BEFORE = arg('before', 'gs-A')
const OUT = join(ROOT, 'checks', 'data', 'audit')
// --out <dir>: write elsewhere (claim-lanes Part A keeps gap-score's recorded report as it is).
const REPORTS = arg('out') ? join(ROOT, arg('out')) : join(ROOT, 'checks', 'reports', 'gap-score')
const SEED = 20261220
const B = 2000

// ── Constants (SESSION_LOG.md, C2–C9; PROVISIONAL — not ratified) ────────────
export const BOUND_WIDTH_UNREPORTABLE = 0.2 // C2: a fifth of the figure's scale
const WIDTH_INFO = [0.1, 0.3] // printed beside it, for information; nothing chosen from them
export const NULL_MARGIN = 0.05 // C3: AUC
const CALIPER = 0.1 // C8: log length
const KIND = { minDocs: 30, points: 0.15, length: 0.25 } // C9

// ── Small tools ─────────────────────────────────────────────────────────────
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
// P(a random value of a > a random value of b), ties half. With peer values as
// a and AEC values as b, oriented so higher reads better, it is P(firm worse).
function auc(a, b) {
  if (!a.length || !b.length) return null
  const r = ranks([...a, ...b])
  return (sum(r.slice(0, a.length)) - (a.length * (a.length + 1)) / 2) / (a.length * b.length)
}
const pct = (out) => { out.sort((x, y) => x - y); return [r4(out[Math.floor(0.025 * out.length)]), r4(out[Math.min(out.length - 1, Math.floor(0.975 * out.length))])] }
const draw = (xs, rand) => { const o = new Array(xs.length); for (let i = 0; i < xs.length; i++) o[i] = xs[Math.floor(rand() * xs.length)]; return o }
// Resample within each group; stat(peerRows, aecRows).
function boot2(stat, peer, aec) {
  const rand = rng(SEED), out = []
  for (let b = 0; b < B; b++) { const v = stat(draw(peer, rand), draw(aec, rand)); if (Number.isFinite(v)) out.push(v) }
  return pct(out)
}
function boot1(stat, xs) {
  const rand = rng(SEED), out = []
  for (let b = 0; b < B; b++) { const v = stat(draw(xs, rand)); if (Number.isFinite(v)) out.push(v) }
  return pct(out)
}
function wilson(k, n, z = 1.96) {
  if (!n) return [null, null]
  const p = k / n, d = 1 + (z * z) / n
  const c = (p + (z * z) / (2 * n)) / d, h = (z * Math.sqrt((p * (1 - p)) / n + (z * z) / (4 * n * n))) / d
  return [r3(c - h), r3(c + h)]
}
const median = (xs) => { const s = xs.filter(fin).sort((a, b) => a - b); if (!s.length) return null; const m = s.length / 2; return s.length % 2 ? s[(s.length - 1) / 2] : (s[m - 1] + s[m]) / 2 }
const quantile = (xs, q) => { const s = xs.filter(fin).sort((a, b) => a - b); if (!s.length) return null; const p = (s.length - 1) * q, lo = Math.floor(p), hi = Math.ceil(p); return s[lo] + (s[hi] - s[lo]) * (p - lo) }
const share = (k, n) => ({ k, n, share: n ? r3(k / n) : null, interval: wilson(k, n) })
function spearman(xs, ys) {
  const pairs = xs.map((x, i) => [x, ys[i]]).filter(([x, y]) => fin(x) && fin(y))
  if (pairs.length < 3) return null
  const rx = ranks(pairs.map((p) => p[0])), ry = ranks(pairs.map((p) => p[1]))
  const mx = sum(rx) / rx.length, my = sum(ry) / ry.length
  let sxy = 0, sxx = 0, syy = 0
  for (let i = 0; i < rx.length; i++) { const a = rx[i] - mx, b = ry[i] - my; sxy += a * b; sxx += a * a; syy += b * b }
  return sxx && syy ? sxy / Math.sqrt(sxx * syy) : null
}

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
now.aec = now.aec.filter((d) => d.gap)
now.peer = now.peer.filter((d) => d.gap)
const shipped = rowsOf(SHIPPED)
const before = rowsOf(BEFORE)
const manifest = listDocuments().filter((d) => d.corpus === 'aec')
const meta = new Map(manifest.map((d) => [d.id, d]))
const unreadable = shards(`sentences-${TAG}`).filter((r) => r.id.startsWith('aec:') && r.status !== 'ok')
const ALL = [...now.peer, ...now.aec]

const scored = (d) => !!d.gap.primary.st
const yearOf = (id) => { const y = String(meta.get(id)?.published ?? '').match(/^(\d{4})/); return y ? Number(y[1]) : null }
const yearBin = (y) => (y == null ? 'none' : y <= 2015 ? '≤2015' : y <= 2017 ? '2016–2017' : y <= 2019 ? '2018–2019' : String(y))
const YEAR_ORDER = ['≤2015', '2016–2017', '2018–2019', '2020', '2021', '2022', '2023', '2024', '2025', '2026', 'none']
const FIELDS = {
  documentType: (d) => d.rubric || 'unknown',
  publisherClass: (d) => meta.get(d.id)?.segment || 'unknown',
  year: (d) => yearBin(yearOf(d.id)),
  engine: (d) => d.engine || 'unknown',
}
const LENGTH = { statements: (d) => d.judged, claims: (d) => d.counts?.claims }

// ── The gap, read and bounded (C4) ──────────────────────────────────────────
const LEVEL = { D: 0, A: 1, G: 2, C: 3, w: 1, s: 2 }
const NONE = { c: -1, a: 0 }
const MAX = { c: 4, a: 2 }
const axisOfLetter = (l) => (l === 'w' || l === 's' ? 'a' : 'c')
// One key claim, [gap, axis, asserted, ceiling, source, design]. Read: its
// gap. Unread, at worst: what it asserts less the best limit it has apart
// from its own study (nothing, if none), which is the no_own_study reading.
// Unread, at best: 0.
function keyGap(k, side) {
  if (k[0] != null) return k[0]
  if (side === 'best') return 0
  return Math.max(0, LEVEL[k[2]] - Math.max(k[3] ?? NONE[k[1]], NONE[k[1]]))
}
// A document's worst and median key-claim gap. side: point | worst | best;
// reading: data (primary) | scale (the scale's maximum, whatever it asserts).
function gapOf(d, side = 'point', reading = 'data', v = 'primary') {
  const p = d.gap[v]
  if (p.st) return { worst: p.worst, axis: p.axis === 'a' ? 'a' : 'c', max: p.max, med: p.med }
  if (side === 'point') return null
  const keys = p.keys || []
  if (side === 'worst' && (reading === 'scale' || !keys.length)) return { worst: MAX.c, axis: 'c', max: MAX.c, med: MAX.c }
  if (!keys.length) return { worst: 0, axis: 'c', max: MAX.c, med: 0 }
  const gs = keys.map((k, i) => ({ g: keyGap(k, side), axis: k[1] === 'a' ? 'a' : 'c', i }))
  const top = [...gs].sort((a, b) => b.g - a.g || a.i - b.i)[0]
  return { worst: top.g, axis: top.axis, max: MAX[top.axis], med: median(gs.map((x) => x.g)) }
}
const near = (g) => (g.axis === 'a' ? g.worst >= g.max : g.worst >= g.max - 1)

// The retired shares, from the shipped run, joined by id (as gap-read.mjs).
const shipById = new Map([...shipped.aec, ...shipped.peer].map((d) => [d.id, d]))
const leadShareOf = (s) => (s && s.argument?.eligible !== false && s.counts && s.counts.claims > 0 ? (s.counts.claims - s.counts.flagged) / s.counts.claims : null)
const argShareOf = (s) => { const a = s?.argument; if (!a || a.eligible === false) return null; const den = a.n - (a.a || 0); return den > 0 ? a.s / den : null }
const lead = (d) => leadShareOf(shipById.get(d.id))
const argShare = (d) => argShareOf(shipById.get(d.id))

// The candidates, oriented so higher reads better. value(d, side): side
// 'point' gives a value only where the document is scored; 'worst'/'best'
// give the bound's value for an unscoreable document (C4, C6 primary).
function gapCandidate(field, reading = 'data', v = 'primary') {
  return (d, side) => { const g = gapOf(d, side, reading, v); return g ? -g[field] : null }
}
function shareCandidate(f) {
  return (d, side) => {
    const v = f(d)
    if (side === 'point') return scored(d) && fin(v) ? v : null
    if (scored(d) && fin(v)) return v
    return side === 'worst' ? 0 : 1
  }
}
const CANDIDATES = {
  worstGap: gapCandidate('worst'),
  medianKeyGap: gapCandidate('med'),
  argumentShare: shareCandidate(argShare),
  retiredShare: shareCandidate(lead),
}
const CANDIDATES_SCALE = { worstGap: gapCandidate('worst', 'scale'), medianKeyGap: gapCandidate('med', 'scale') }

// ── Part C: bounds ───────────────────────────────────────────────────────────
// A figure's value under a side: point (scored documents only, as reported),
// or every document with the unscoreable at that side.
const valuesAt = (rows, f, side) => rows.map((d) => { const p = f(d, 'point'); return fin(p) ? p : side === 'point' ? null : f(d, side) }).filter(fin)
function aucBounds(f) {
  const P = now.peer, A = now.aec
  return {
    point: r4(auc(valuesAt(P, f, 'point'), valuesAt(A, f, 'point'))),
    // C5 primary, the sharp bounds: firms at their worst and papers at their
    // best give the upper; the reverse the lower.
    lower: r4(auc(valuesAt(P, f, 'worst'), valuesAt(A, f, 'best'))),
    upper: r4(auc(valuesAt(P, f, 'best'), valuesAt(A, f, 'worst'))),
    // C5 secondary, literally as written: everyone at worst, everyone at best.
    literal: { allWorst: r4(auc(valuesAt(P, f, 'worst'), valuesAt(A, f, 'worst'))), allBest: r4(auc(valuesAt(P, f, 'best'), valuesAt(A, f, 'best'))) },
  }
}
function nearBounds(rows, reading = 'data', v = 'primary') {
  const sc = (d) => !!d.gap[v].st
  const s = rows.filter(sc), u = rows.filter((d) => !sc(d))
  const k = s.filter((d) => near(gapOf(d, 'point', reading, v))).length
  const kw = u.filter((d) => near(gapOf(d, 'worst', reading, v))).length
  const kb = u.filter((d) => near(gapOf(d, 'best', reading, v))).length
  return { point: r3(k / s.length), lower: r3((k + kb) / rows.length), upper: r3((k + kw) / rows.length), scored: s.length, unscoreable: u.length }
}
function medianBounds(rows, field, reading = 'data', v = 'primary') {
  const at = (side) => median(rows.map((d) => gapOf(d, side, reading, v)).filter(Boolean).map((g) => g[field]))
  return { point: at('point'), lower: at('best'), upper: at('worst') }
}
// P2b: where the steps come from, every claim with a recorded tally (as
// gap-read.mjs). An unread claim is tallied with 0 steps; at worst its steps
// are what it asserts less nothing (cells whose source is nothing). Unread
// claims cited to a work of unknown design cannot be told from read claims
// with 0 steps in the tally, so the worst leaves them at 0 (it understates).
const ASSERT = { D: 'describe', A: 'associate', G: 'change', C: 'cause', w: 'weak advice', s: 'strong advice' }
const designOf = (src, sd) => (src === 'design_unknown' || src === 'self' ? 'unknown' : src === 'none' || src == null || src === 'null' ? 'none' : sd || 'unknown')
function cellsOf(rows, mode) {
  const t = {}
  for (const d of rows) {
    if (!d.gap?.tally) continue
    const unread = !scored(d)
    if (mode === 'scoredOnly' && unread) continue
    for (const [key, [n, steps]] of Object.entries(d.gap.tally)) {
      const [as, rest] = key.split('|')
      const [src, sd] = rest.split(':')
      const cell = `${ASSERT[as]} | ${designOf(src, sd === '-' ? null : sd)}`
      let st = steps
      if (unread && (mode === 'worst' || mode === 'beforeFix') && (src === 'none' || src === 'null') && steps === 0) {
        if (mode === 'worst' || d.__moved) st = n * (LEVEL[as] - NONE[axisOfLetter(as)])
      }
      t[cell] = (t[cell] || 0) + st
    }
  }
  const all = sum(Object.values(t))
  return Object.fromEntries(Object.entries(t).map(([k, v]) => [k, r3(v / all)]))
}
const P2B = ['describe | none', 'cause | none', 'cause | cross_sectional_survey']
function p2bBounds() {
  const reported = cellsOf(now.aec, 'reported'), scoredOnly = cellsOf(now.aec, 'scoredOnly'), worst = cellsOf(now.aec, 'worst')
  const largest = (c) => Object.entries(c).sort((a, b) => b[1] - a[1])[0][0]
  return {
    note: 'The report computed these over every tally, unread claims at 0 steps: that is the best reading. The scored documents alone are shown beside it.',
    cells: Object.fromEntries(P2B.map((c) => {
      const v = [reported[c] ?? 0, worst[c] ?? 0]
      return [c, { point: reported[c] ?? 0, scoredOnly: scoredOnly[c] ?? 0, lower: Math.min(...v), upper: Math.max(...v) }]
    })),
    largest: { reported: largest(reported), scoredOnly: largest(scoredOnly), worst: largest(worst) },
  }
}

// The headline figures (SESSION_LOG.md C2): computed on the scored documents.
// scale: the figure's span (1 for shares and AUCs; the claim scale's 4 steps
// for a gap); landmark: the value its question turns on (C2's second reading).
function headline() {
  const p2b = p2bBounds()
  const H = [
    ['H1', 'AEC: share near the maximum gap (P1)', nearBounds(now.aec), 1, 0.5],
    ['H2', 'Peer: share near the maximum gap', nearBounds(now.peer), 1, 0.5],
    ['H3', 'AEC: median worst gap', medianBounds(now.aec, 'worst'), 4, null],
    ['H4', 'Peer: median worst gap', medianBounds(now.peer, 'worst'), 4, null],
    ['H5', 'AEC: median of the median key-claim gap', medianBounds(now.aec, 'med'), 4, null],
    ['H6', 'Peer: median of the median key-claim gap', medianBounds(now.peer, 'med'), 4, null],
    ['H7', 'P2b: share of steps, descriptions with nothing behind them', p2b.cells['describe | none'], 1, 'largest'],
    ['H8', 'P2b: share of steps, causal claims with nothing behind them', p2b.cells['cause | none'], 1, 'largest'],
    ['H9', 'P2b: share of steps, causal claims on a one-time survey', p2b.cells['cause | cross_sectional_survey'], 1, 'largest'],
    ['H10', 'P4: worst-gap AUC', aucBounds(CANDIDATES.worstGap), 1, 0.5],
    ['H11', 'Median key-claim gap AUC', aucBounds(CANDIDATES.medianKeyGap), 1, 0.5],
    ['H12', 'Argument share AUC, on the scored documents', aucBounds(CANDIDATES.argumentShare), 1, 0.5],
    ['H13', 'Retired all-claims share AUC, on the scored documents', aucBounds(CANDIDATES.retiredShare), 1, 0.5],
  ]
  const rows = H.map(([id, label, b, scale, landmark]) => {
    const width = r3((b.upper - b.lower) / scale)
    const straddles = landmark === 'largest'
      ? p2b.largest.reported !== p2b.largest.worst
      : landmark == null ? null : b.lower <= landmark && b.upper >= landmark
    return { id, label, ...b, scale, width, withheld: width > BOUND_WIDTH_UNREPORTABLE, landmark, straddles }
  })
  const count = (w) => rows.filter((r) => r.width > w).length
  return {
    rows,
    withheld: count(BOUND_WIDTH_UNREPORTABLE),
    of: rows.length,
    moreThanHalf: count(BOUND_WIDTH_UNREPORTABLE) > rows.length / 2,
    atOtherWidths: Object.fromEntries(WIDTH_INFO.map((w) => [w, count(w)])),
    straddleReading: { withheld: rows.filter((r) => r.straddles === true).length, undecided: rows.filter((r) => r.straddles == null).length },
    p2b,
    scaleReading: {
      note: 'C4 secondary: every unscoreable document at the scale maximum, whatever it asserts.',
      H1: nearBounds(now.aec, 'scale'), H2: nearBounds(now.peer, 'scale'),
      H3: medianBounds(now.aec, 'worst', 'scale'), H5: medianBounds(now.aec, 'med', 'scale'),
      H10: aucBounds(CANDIDATES_SCALE.worstGap), H11: aucBounds(CANDIDATES_SCALE.medianKeyGap),
    },
  }
}
// The by-type and by-publisher tables, bounded row by row.
function strata(rows, keyOf) {
  const by = {}
  for (const d of rows) (by[keyOf(d)] ||= []).push(d)
  return Object.fromEntries(Object.entries(by).sort((a, b) => b[1].length - a[1].length).map(([k, xs]) => {
    const n = nearBounds(xs), m = medianBounds(xs, 'worst')
    return [k, { documents: xs.length, scored: n.scored, nearMax: { ...n, width: r3(n.upper - n.lower), withheld: n.upper - n.lower > BOUND_WIDTH_UNREPORTABLE }, medianWorst: { ...m, width: r3((m.upper - m.lower) / 4), withheld: (m.upper - m.lower) / 4 > BOUND_WIDTH_UNREPORTABLE } }]
  }))
}
// The second readings (COMPLETION_REPORT.md's table), bounded as the primary.
const VARIANTS = Object.keys(now.aec[0].gap).filter((k) => k !== 'tally' && k !== 'scored')
function variants() {
  return Object.fromEntries(VARIANTS.map((v) => {
    const n = nearBounds(now.aec, 'data', v), m = medianBounds(now.aec, 'worst', 'data', v), p = nearBounds(now.peer, 'data', v)
    const P = now.peer, A = now.aec, f = gapCandidate('worst', 'data', v)
    const au = { point: r4(auc(valuesAt(P, f, 'point'), valuesAt(A, f, 'point'))), lower: r4(auc(valuesAt(P, f, 'worst'), valuesAt(A, f, 'best'))), upper: r4(auc(valuesAt(P, f, 'best'), valuesAt(A, f, 'worst'))) }
    const w = (b, scale = 1) => ({ ...b, width: r3((b.upper - b.lower) / scale), withheld: (b.upper - b.lower) / scale > BOUND_WIDTH_UNREPORTABLE })
    return [v, { aecNearMax: w(n), aecMedianWorst: w(m, 4), peerNearMax: w(p), auc: w(au) }]
  }))
}

// C6 secondary: each share on every document where it exists (no bound).
const ownDocuments = {
  retiredShare: r4(auc(shipped.peer.map(leadShareOf).filter(fin), shipped.aec.map(leadShareOf).filter(fin))),
  argumentShare: r4(auc(shipped.peer.map(argShareOf).filter(fin), shipped.aec.map(argShareOf).filter(fin))),
}

// ── Gate 3: what D23's fix moved, reconstructed ──────────────────────────────
// Under no_own_study an own claim's limit is nothing (gap.js, ownCeiling), so
// a moved document's gap before the fix is its worst reading under C4's data
// reading, exactly.
function beforeFix() {
  const statusBefore = new Map([...before.aec, ...before.peer].map((d) => [d.id, d.designRead?.status]))
  const moved = (d) => statusBefore.get(d.id) === 'no_own_study' && d.designRead?.status === 'design_undetermined'
  for (const d of ALL) d.__moved = moved(d)
  const at = (d) => (scored(d) ? gapOf(d) : d.__moved ? gapOf(d, 'worst', 'data') : null)
  const set = (rows) => rows.filter((d) => at(d))
  const nearShare = (rows) => { const s = set(rows); return { k: s.filter((d) => near(at(d))).length, n: s.length, share: r3(s.filter((d) => near(at(d))).length / s.length) } }
  const val = (f) => (d) => { const g = at(d); return g ? -g[f] : null }
  const shareOnSet = (f) => (d) => (at(d) && fin(f(d)) ? f(d) : null)
  const a = (f) => r4(auc(now.peer.map(f).filter(fin), now.aec.map(f).filter(fin)))
  const cellsB = cellsOf(now.aec.filter((d) => scored(d) || d.__moved), 'beforeFix')
  return {
    moved: { aec: now.aec.filter((d) => d.__moved).length, peer: now.peer.filter((d) => d.__moved).length },
    figures: {
      noOwnStudy: { before: now.aec.filter((d) => d.designRead?.status === 'no_own_study' || d.__moved).length, after: now.aec.filter((d) => d.designRead?.status === 'no_own_study').length },
      undetermined: { before: now.aec.filter((d) => d.designRead?.status === 'design_undetermined' && !d.__moved).length, after: now.aec.filter((d) => d.designRead?.status === 'design_undetermined').length, n: now.aec.length },
      coverage: { aec: { before: set(now.aec).length, after: now.aec.filter(scored).length }, peer: { before: set(now.peer).length, after: now.peer.filter(scored).length } },
      nearMaxAEC: { before: nearShare(now.aec), after: nearBounds(now.aec).point },
      nearMaxPeer: { before: nearShare(now.peer), after: nearBounds(now.peer).point },
      medianWorstAEC: { before: median(set(now.aec).map((d) => at(d).worst)), after: medianBounds(now.aec, 'worst').point },
      medianKeyAEC: { before: median(set(now.aec).map((d) => at(d).med)), after: medianBounds(now.aec, 'med').point },
      medianKeyPeer: { before: median(set(now.peer).map((d) => at(d).med)), after: medianBounds(now.peer, 'med').point },
      aucWorst: { before: a(val('worst')), after: aucBounds(CANDIDATES.worstGap).point },
      aucMedian: { before: a(val('med')), after: aucBounds(CANDIDATES.medianKeyGap).point },
      aucArgumentSameDocs: { before: a(shareOnSet(argShare)), after: aucBounds(CANDIDATES.argumentShare).point },
      aucRetiredSameDocs: { before: a(shareOnSet(lead)), after: aucBounds(CANDIDATES.retiredShare).point },
      p2b: { note: 'approximate: unread claims cited to works of unknown design stay at 0 steps', before: Object.fromEntries(P2B.map((c) => [c, cellsB[c] ?? 0])), after: Object.fromEntries(P2B.map((c) => [c, cellsOf(now.aec, 'reported')[c] ?? 0])) },
    },
  }
}

// ── Part B: who is missing ───────────────────────────────────────────────────
function partB() {
  const describe = (rows) => {
    const s = rows.filter(scored), u = rows.filter((d) => !scored(d))
    const overall = u.length / rows.length
    const cats = {}
    for (const [name, f] of Object.entries(FIELDS)) {
      const t = {}
      for (const d of rows) { const k = f(d); const e = (t[k] ||= { scored: 0, unscoreable: 0, short: 0 }); if (scored(d)) e.scored++; else { e.unscoreable++; if (d.argument?.eligible === false) e.short++ } }
      const order = name === 'year' ? (a, b) => YEAR_ORDER.indexOf(a[0]) - YEAR_ORDER.indexOf(b[0]) : (a, b) => (b[1].scored + b[1].unscoreable) - (a[1].scored + a[1].unscoreable)
      cats[name] = Object.fromEntries(Object.entries(t).sort(order).map(([k, e]) => [k, { ...e, documents: e.scored + e.unscoreable, unscoreableShare: r3(e.unscoreable / (e.scored + e.unscoreable)) }]))
    }
    const lengths = {}
    for (const [name, f] of Object.entries(LENGTH)) {
      const q = (xs) => ({ n: xs.length, p10: quantile(xs, 0.1), p25: quantile(xs, 0.25), median: median(xs), p75: quantile(xs, 0.75), p90: quantile(xs, 0.9), mean: r3(sum(xs) / xs.length) })
      const bins = name === 'statements' ? [0, 50, 100, 200, 400, 800] : [0, 25, 50, 100, 200, 400]
      const binOf = (v) => { let k = bins[0]; for (const b of bins) if (v >= b) k = b; const i = bins.indexOf(k); return i === bins.length - 1 ? `${k}+` : `${k}–${bins[i + 1] - 1}` }
      const bt = {}
      for (const d of rows) { const v = f(d); if (!fin(v)) continue; const k = binOf(v); const e = (bt[k] ||= { scored: 0, unscoreable: 0 }); scored(d) ? e.scored++ : e.unscoreable++ }
      lengths[name] = { scored: q(s.map(f).filter(fin)), unscoreable: q(u.map(f).filter(fin)), undeterminedOnly: q(u.filter((d) => d.argument?.eligible !== false).map(f).filter(fin)), bins: bt }
    }
    return { documents: rows.length, scored: s.length, unscoreable: u.length, unscoreableShare: r3(overall), categories: cats, lengths }
  }
  const aec = describe(now.aec), peer = describe(now.peer)
  // C9: the call.
  const flagged = []
  for (const name of ['documentType', 'publisherClass', 'year']) {
    for (const [k, e] of Object.entries(aec.categories[name])) if (e.documents >= KIND.minDocs && Math.abs(e.unscoreableShare - aec.unscoreableShare) > KIND.points) flagged.push({ field: name, category: k, documents: e.documents, unscoreableShare: e.unscoreableShare })
  }
  const lengthFlags = Object.entries(aec.lengths).map(([name, l]) => ({ length: name, scoredMedian: l.scored.median, unscoreableMedian: l.unscoreable.median, relative: r3((l.unscoreable.median - l.scored.median) / l.scored.median) }))
    .map((x) => ({ ...x, differs: Math.abs(x.relative) > KIND.length }))
  const particular = flagged.length > 0 || lengthFlags.some((x) => x.differs)
  // The documents with no readable text never reach a row: manifest fields only.
  const unread = { documents: unreadable.length, byStatus: unreadable.reduce((m, r) => ({ ...m, [r.status]: (m[r.status] || 0) + 1 }), {}), publisherClass: unreadable.reduce((m, r) => { const k = meta.get(r.id)?.segment || 'unknown'; return { ...m, [k]: (m[k] || 0) + 1 } }, {}), year: unreadable.reduce((m, r) => { const k = yearBin(yearOf(r.id)); return { ...m, [k]: (m[k] || 0) + 1 } }, {}) }
  return { aec, peer, unreadable: unread, call: { rule: KIND, flaggedCategories: flagged, lengths: lengthFlags, particularKind: particular } }
}

// ── Part D: is it length ─────────────────────────────────────────────────────
function partD() {
  const sameDocs = (rows) => rows.filter((d) => Object.values(CANDIDATES).every((f) => fin(f(d, 'point'))))
  const S = { peer: sameDocs(now.peer), aec: sameDocs(now.aec) }
  const point = (f) => (d) => f(d, 'point')
  const lengthAuc = (rows, L) => auc(rows.peer.map(L).filter(fin), rows.aec.map(L).filter(fin))
  const orient = (a) => (a == null ? null : Math.max(a, 1 - a))
  const out = { documents: { peer: S.peer.length, aec: S.aec.length }, length: {}, candidates: {}, versusLength: {}, gate2: {} }
  for (const [name, L] of Object.entries(LENGTH)) {
    const raw = lengthAuc(S, L)
    out.length[name] = {
      // P(a firm report is shorter than a paper), ties half: "shorter reads worse".
      shorterReadsWorse: r4(raw), best: r4(orient(raw)), direction: raw >= 0.5 ? 'shorter reads worse' : 'longer reads worse',
      interval: boot2((p, a) => orient(auc(p.map(L).filter(fin), a.map(L).filter(fin))), S.peer, S.aec),
      allDocuments: r4(orient(auc(now.peer.map(L).filter(fin), now.aec.map(L).filter(fin)))),
    }
  }
  for (const [c, f] of Object.entries(CANDIDATES)) {
    const v = point(f)
    out.candidates[c] = { auc: r4(auc(S.peer.map(v), S.aec.map(v))), interval: boot2((p, a) => auc(p.map(v), a.map(v)), S.peer, S.aec) }
  }
  // Each candidate against length (C3): within NULL_MARGIN (primary), and the
  // paired bootstrap of candidate less length (secondary). Length's direction
  // is fixed from the whole sample.
  for (const [name, L] of Object.entries(LENGTH)) {
    const flip = lengthAuc(S, L) < 0.5
    const la = (p, a) => { const x = auc(p.map(L), a.map(L)); return flip ? 1 - x : x }
    out.versusLength[name] = Object.fromEntries(Object.entries(CANDIDATES).map(([c, f]) => {
      const v = point(f)
      const diff = (p, a) => auc(p.map(v), a.map(v)) - la(p, a)
      const d = diff(S.peer, S.aec), iv = boot2(diff, S.peer, S.aec)
      return [c, { difference: r4(d), interval: iv, withinMargin: out.length[name].best >= out.candidates[c].auc - NULL_MARGIN, pairedIncludesZero: iv[0] <= 0 && iv[1] >= 0 }]
    }))
    out.gate2[name] = Object.values(out.versusLength[name]).every((x) => x.withinMargin)
  }
  // Length-matched subsamples (C8).
  function match(peer, aec, L) {
    const rand = rng(SEED)
    const order = peer.map((d) => [d, rand()]).sort((a, b) => a[1] - b[1]).map((x) => x[0])
    const pool = aec.map((d) => ({ d, l: Math.log(L(d)) })).filter((x) => Number.isFinite(x.l)).sort((a, b) => a.l - b.l)
    const used = new Uint8Array(pool.length)
    const pairs = []
    for (const p of order) {
      const lp = Math.log(L(p))
      if (!Number.isFinite(lp)) continue
      let lo = 0, hi = pool.length
      while (lo < hi) { const m = (lo + hi) >> 1; if (pool[m].l < lp) lo = m + 1; else hi = m }
      let best = -1, bd = Infinity
      for (let i = lo - 1; i >= 0 && lp - pool[i].l <= CALIPER; i--) if (!used[i]) { if (lp - pool[i].l < bd) { bd = lp - pool[i].l; best = i } break }
      for (let i = lo; i < pool.length && pool[i].l - lp <= CALIPER; i++) if (!used[i]) { if (pool[i].l - lp < bd) { bd = pool[i].l - lp; best = i } break }
      if (best >= 0) { used[best] = 1; pairs.push([p, pool[best].d]) }
    }
    return pairs
  }
  const onPairs = (pairs, v) => {
    const a = (ps) => auc(ps.map((x) => v(x[0])), ps.map((x) => v(x[1])))
    return { auc: r4(a(pairs)), interval: boot1(a, pairs) }
  }
  out.matched = {}
  for (const [name, L] of Object.entries(LENGTH)) {
    const pairs = match(S.peer, S.aec, L)
    const m = { pairs: pairs.length, ofPapers: S.peer.length, lengthAfter: r4(auc(pairs.map((x) => L(x[0])), pairs.map((x) => L(x[1])))) }
    m.sameDocuments = Object.fromEntries(Object.entries(CANDIDATES).map(([c, f]) => [c, onPairs(pairs, point(f))]))
    // C8 second set: each candidate on its own documents.
    m.ownDocuments = Object.fromEntries(Object.entries(CANDIDATES).map(([c, f]) => {
      const own = (rows) => rows.filter((d) => fin(c.endsWith('Share') ? (c === 'retiredShare' ? lead(d) : argShare(d)) : f(d, 'point')))
      const v = c.endsWith('Share') ? (d) => (c === 'retiredShare' ? lead(d) : argShare(d)) : point(f)
      const pp = match(own(now.peer), own(now.aec), L)
      return [c, { pairs: pp.length, ...onPairs(pp, v) }]
    }))
    out.matched[name] = m
  }
  // Restatement, statements per claim: computed for Part G after the checks
  // above were read; it decides nothing. Restatement alone as a null, and every
  // candidate on restatement-matched pairs, as for length.
  const R = (d) => (fin(d.judged) && d.counts?.claims > 0 ? d.judged / d.counts.claims : null)
  {
    const raw = lengthAuc(S, R)
    const pairs = match(S.peer, S.aec, R)
    out.restatement = {
      note: 'computed for Part G after Part D was read; decides nothing',
      alone: { moreRestatementReadsWorse: r4(1 - raw), best: r4(orient(raw)) },
      medians: { peer: r3(median(S.peer.map(R))), aec: r3(median(S.aec.map(R))) },
      matched: { pairs: pairs.length, restatementAfter: r4(auc(pairs.map((x) => R(x[0])), pairs.map((x) => R(x[1])))), ...Object.fromEntries(Object.entries(CANDIDATES).map(([c, f]) => [c, onPairs(pairs, point(f))])) },
    }
  }
  // Correlation with length: Spearman, each candidate on its own documents,
  // read as "worse" (a gap, or the share of claims that fail), so a positive
  // value means longer documents read worse.
  const worse = {
    worstGap: (d) => (scored(d) ? d.gap.primary.worst : null),
    medianKeyGap: (d) => (scored(d) ? d.gap.primary.med : null),
    argumentShare: (d) => { const v = argShare(d); return fin(v) ? 1 - v : null },
    retiredShare: (d) => { const v = lead(d); return fin(v) ? 1 - v : null },
  }
  out.correlation = {}
  for (const [c, w] of Object.entries(worse)) {
    out.correlation[c] = {}
    for (const [name, L] of Object.entries(LENGTH)) {
      const rho = (rows) => { const xs = rows.filter((d) => fin(w(d)) && fin(L(d))); return spearman(xs.map(L), xs.map(w)) }
      const row = (rows) => ({ rho: r3(rho(rows)), n: rows.filter((d) => fin(w(d)) && fin(L(d))).length, interval: boot1((xs) => rho(xs), rows).map(r3) })
      out.correlation[c][name] = { aec: row(now.aec), peer: row(now.peer), pooled: { rho: r3(rho(ALL)), n: ALL.filter((d) => fin(w(d)) && fin(L(d))).length } }
    }
  }
  return out
}

// ── Part F: the method-disclosure figure ─────────────────────────────────────
function partF() {
  const none = (d) => (d.designRead?.bearing || 0) === 0
  const strat = (rows, f) => {
    const t = {}
    for (const d of rows) { const k = f(d); const e = (t[k] ||= { k: 0, n: 0 }); e.n++; if (none(d)) e.k++ }
    const order = f === FIELDS.year ? (a, b) => YEAR_ORDER.indexOf(a[0]) - YEAR_ORDER.indexOf(b[0]) : (a, b) => b[1].n - a[1].n
    return Object.fromEntries(Object.entries(t).sort(order).map(([k, e]) => [k, share(e.k, e.n)]))
  }
  const k = now.aec.filter(none).length, n = now.aec.length, m = unreadable.length
  return {
    aec: share(k, n),
    peer: share(now.peer.filter(none).length, now.peer.length),
    byDocumentType: strat(now.aec, FIELDS.documentType),
    byPublisherClass: strat(now.aec, FIELDS.publisherClass),
    byYear: strat(now.aec, FIELDS.year),
    peerByDocumentType: strat(now.peer, FIELDS.documentType),
    bySet: { scored: share(now.aec.filter((d) => scored(d) && none(d)).length, now.aec.filter(scored).length), unscoreable: share(now.aec.filter((d) => !scored(d) && none(d)).length, now.aec.filter((d) => !scored(d)).length) },
    // Part C's bounds: every row has a value, the gap's unscoreable included;
    // only the documents with no readable text lack one.
    bounds: { missing: m, lower: r3(k / (n + m)), upper: r3((k + m) / (n + m)), width: r3(m / (n + m)), withheld: m / (n + m) > BOUND_WIDTH_UNREPORTABLE },
  }
}

// ── The run ──────────────────────────────────────────────────────────────────
const gate3 = beforeFix()
// ── F2: citation habit (Part G's computed test; SESSION_LOG.md, section F, F2) ─
// Does the retired share still separate papers from firm reports once the two
// are matched on how often their statements cite anything? A document's
// citation rate is its judged statements citing outside evidence over all its
// judged statements (run rows' `cites`, scripts/sentence-baseline.mjs).
// Readings: primary, citesExternal on the share's own documents; second, any
// rung above the floor; second, Part D's same documents. Rule and predictions
// were committed before this ran (a4421a4). PROVISIONAL — not ratified.
export const CITE_CALIPER = 0.02 // absolute, on the citation rate
const CITE_CALIPER_INFO = [0.01, 0.05] // printed for information; nothing chosen from them
export const MIN_PAIRS = 30
const LENGTH_ALONE_BAR = 0.7 // what length alone reaches (0.699): F2's rule 2
function partCitation() {
  if (!now.aec.some((d) => d.cites)) return null
  const RATE = {
    external: (d) => (d.cites && d.judged > 0 ? d.cites.external / d.judged : null),
    anySource: (d) => (d.cites && d.judged > 0 ? d.cites.anySource / d.judged : null),
  }
  const orient = (a) => (a == null ? null : Math.max(a, 1 - a))
  // Each paper, in a seeded random order, takes the nearest unused firm report
  // within the caliper (Part D's match, on the rate itself, not its log).
  function matchAbs(peer, aec, X, caliper) {
    const rand = rng(SEED)
    const order = peer.map((d) => [d, rand()]).sort((a, b) => a[1] - b[1]).map((x) => x[0])
    const pool = aec.map((d) => ({ d, x: X(d) })).filter((e) => fin(e.x)).sort((a, b) => a.x - b.x)
    const used = new Uint8Array(pool.length)
    const pairs = []
    for (const p of order) {
      const xp = X(p)
      if (!fin(xp)) continue
      let lo = 0, hi = pool.length
      while (lo < hi) { const m = (lo + hi) >> 1; if (pool[m].x < xp) lo = m + 1; else hi = m }
      let best = -1, bd = Infinity
      for (let i = lo - 1; i >= 0 && xp - pool[i].x <= caliper; i--) if (!used[i]) { if (xp - pool[i].x < bd) { bd = xp - pool[i].x; best = i } break }
      for (let i = lo; i < pool.length && pool[i].x - xp <= caliper; i++) if (!used[i]) { if (pool[i].x - xp < bd) { bd = pool[i].x - xp; best = i } break }
      if (best >= 0) { used[best] = 1; pairs.push([p, pool[best].d]) }
    }
    return pairs
  }
  const sameDocs = (rows) => rows.filter((d) => Object.values(CANDIDATES).every((f) => fin(f(d, 'point'))))
  const describeRate = (rows, X) => { const xs = rows.map(X).filter(fin); return { n: xs.length, median: r3(median(xs)), p25: r3(quantile(xs, 0.25)), p75: r3(quantile(xs, 0.75)), zero: xs.filter((x) => x === 0).length } }
  function reading(rows, X) {
    const peer = rows.peer.filter((d) => fin(lead(d)) && fin(X(d))), aec = rows.aec.filter((d) => fin(lead(d)) && fin(X(d)))
    const shareAuc = auc(peer.map(lead), aec.map(lead))
    const raw = auc(peer.map(X), aec.map(X)) // P(a paper cites more than a firm report)
    const alone = { papersCiteMore: r4(raw), best: r4(orient(raw)), interval: boot2((p, a) => orient(auc(p.map(X), a.map(X))), peer, aec) }
    const onPairs = (pairs) => {
      const a = (ps) => auc(ps.map((x) => lead(x[0])), ps.map((x) => lead(x[1])))
      return {
        pairs: pairs.length, ofPapers: peer.length,
        auc: r4(a(pairs)), interval: pairs.length ? boot1(a, pairs) : [null, null],
        rateAfter: r4(auc(pairs.map((x) => X(x[0])), pairs.map((x) => X(x[1])))),
        matchedRate: { peer: describeRate(pairs.map((x) => x[0]), X), aec: describeRate(pairs.map((x) => x[1]), X) },
        matchedShare: { peer: r3(median(pairs.map((x) => lead(x[0])))), aec: r3(median(pairs.map((x) => lead(x[1])))) },
      }
    }
    const matched = onPairs(matchAbs(peer, aec, X, CITE_CALIPER))
    const atOther = Object.fromEntries(CITE_CALIPER_INFO.map((c) => { const m = onPairs(matchAbs(peer, aec, X, c)); return [c, { pairs: m.pairs, auc: m.auc, interval: m.interval }] }))
    const enough = matched.pairs >= MIN_PAIRS
    const rule = {
      enoughPairs: enough,
      separatesMatched: enough ? matched.interval[0] > 0.5 && matched.auc >= LENGTH_ALONE_BAR : null,
      aloneOutsideMargin: alone.best < shareAuc - NULL_MARGIN,
    }
    rule.verdict = !enough ? 'NOT INTERPRETABLE' : rule.separatesMatched && rule.aloneOutsideMargin ? 'R1 stands' : 'R1 withdrawn'
    // Within each group, for information: does the share rise with the rate?
    const within = { peer: r3(spearman(peer.map(X), peer.map(lead))), aec: r3(spearman(aec.map(X), aec.map(lead))) }
    return {
      documents: { peer: peer.length, aec: aec.length },
      rate: { peer: describeRate(peer, X), aec: describeRate(aec, X) },
      share: { auc: r4(shareAuc), interval: boot2((p, a) => auc(p.map(lead), a.map(lead)), peer, aec) },
      alone, matched, atOtherCalipers: atOther, rule, withinGroupSpearman: within,
    }
  }
  const own = { peer: now.peer, aec: now.aec }
  const same = { peer: sameDocs(now.peer), aec: sameDocs(now.aec) }
  return {
    note: 'F2: rule, readings and predictions committed before this ran (a4421a4); the primary decides R1, the second readings decide nothing',
    constants: { CITE_CALIPER, CITE_CALIPER_INFO, MIN_PAIRS, NULL_MARGIN, LENGTH_ALONE_BAR },
    primary: reading(own, RATE.external),
    anySource: reading(own, RATE.anySource),
    sameDocuments: reading(same, RATE.external),
  }
}

const report = {
  _comment: 'Consolidation Parts B, C, D and F, gate 3, and F2 (the citation-habit test) (scripts/consolidation-read.mjs). Counts only, no text, no document ids.',
  tag: TAG, shipped: SHIPPED, before: BEFORE, seed: SEED, bootstrap: B,
  engine: now.aec[0]?.engine ?? null,
  constants: { BOUND_WIDTH_UNREPORTABLE, NULL_MARGIN, CALIPER, KIND },
  rows: { aec: now.aec.length, peer: now.peer.length, unreadable: unreadable.length },
  partB: partB(),
  partC: { headline: headline(), variants: variants(), byDocumentType: strata(now.aec, FIELDS.documentType), byPublisherClass: strata(now.aec, FIELDS.publisherClass), sharesOnTheirOwnDocuments: ownDocuments },
  partD: partD(),
  partF: partF(),
  gate3,
  citationHabit: partCitation(),
}
report.gates = {
  gate1: { particularKind: report.partB.call.particularKind, moreThanHalfWithheld: report.partC.headline.moreThanHalf, tripped: report.partB.call.particularKind && report.partC.headline.moreThanHalf },
  gate2: { tripped: report.partD.gate2.statements, byLength: report.partD.gate2 },
}
mkdirSync(REPORTS, { recursive: true })
writeFileSync(join(REPORTS, 'consolidation.json'), JSON.stringify(report, null, 1) + '\n')
const h = report.partC.headline
console.log(JSON.stringify({
  rows: report.rows,
  partB: { unscoreable: report.partB.aec.unscoreableShare, call: report.partB.call },
  partC: h.rows.map((r) => [r.id, r.point, r.lower, r.upper, r.width, r.withheld ? 'WITHHELD' : 'ok', r.straddles]),
  withheld: [h.withheld, h.of, h.atOtherWidths],
  partD: { length: report.partD.length, candidates: report.partD.candidates, gate2: report.partD.gate2 },
  partF: { aec: report.partF.aec, bounds: report.partF.bounds },
  gate3: gate3.figures, gates: report.gates,
  citationHabit: report.citationHabit && Object.fromEntries(Object.entries(report.citationHabit).filter(([k]) => !['note', 'constants'].includes(k)).map(([k, r]) => [k, { docs: r.documents, share: r.share.auc, alone: r.alone.best, matched: [r.matched.pairs, r.matched.auc, r.matched.interval, r.matched.rateAfter], other: r.atOtherCalipers, verdict: r.rule.verdict }])),
}, null, 0))
