// ─────────────────────────────────────────────────────────────────────────────
// Reads the Part C repair's runs and writes checks/reports/claim-unit-repair.json
// (no text): the section reader's coverage, key claims and the floor, the
// share supported (GRADE dropped) against the Parts C, D and F run and by
// report type, the peer-reviewed partition against the AEC reports, the
// advice-with-no-study split, the sort's consequence (sort on against off),
// the held-out summary test and the abstract-to-body pairs, and P10 to P14
// read by the measures committed before the repair (5645ba6).
//
//   node scripts/repair-read.mjs [--tag claimunit-C2] [--old claimunit-CDF]
//
// Runs read: argument-<tag> (AEC, sort on), argument-<tag>-sortoff,
// argument-<tag>-peer, validate-<tag> and validate-<tag>-peer, and the SPICED
// scores the research repo wrote for the pairs (--ims <file>).
// ─────────────────────────────────────────────────────────────────────────────
import { readFileSync, writeFileSync, readdirSync, existsSync } from 'node:fs'
import { join } from 'node:path'
import { ROOT } from '../checks/lib/corpus.mjs'

const arg = (name, dflt = null) => { const i = process.argv.indexOf(`--${name}`); return i < 0 ? dflt : process.argv[i + 1] }
const TAG = arg('tag', 'claimunit-C2')
const OLD = arg('old', 'claimunit-CDF')
// The SPICED scores the research repo wrote for the pairs (claimunit/pairs.py), one file per partition.
const IMS_DIR = arg('ims', join(ROOT, '..', '..', '..', '..', 'evidence-hedge-research', 'data', 'claimunit'))
const IMS = [`abstract-pairs-ims-${TAG}.jsonl`, `abstract-pairs-ims-${TAG}-peer.jsonl`].map((f) => join(IMS_DIR, f))
const OUT = join(ROOT, 'checks', 'data', 'audit')
const B = 2000
const SEED = 20261219
const THRESHOLD = 4
const LINK = 4.0

function rng(seed) {
  let a = seed >>> 0
  return () => { a = (a + 0x6d2b79f5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296 }
}
const r4 = (x) => (Number.isFinite(x) ? Math.round(x * 10000) / 10000 : null)
const mean = (xs) => (xs.length ? xs.reduce((s, x) => s + x, 0) / xs.length : null)
const sum = (xs) => xs.reduce((s, x) => s + x, 0)
function quantile(sorted, q) {
  if (!sorted.length) return null
  const pos = (sorted.length - 1) * q, lo = Math.floor(pos), hi = Math.ceil(pos)
  return sorted[lo] + (sorted[hi] - sorted[lo]) * (pos - lo)
}
const median = (xs) => quantile([...xs].sort((a, b) => a - b), 0.5)
function shape(xs) {
  const s = [...xs].sort((a, b) => a - b)
  return { n: s.length, min: r4(s[0]), p10: r4(quantile(s, 0.1)), p25: r4(quantile(s, 0.25)), median: r4(quantile(s, 0.5)), p75: r4(quantile(s, 0.75)), p90: r4(quantile(s, 0.9)), max: r4(s[s.length - 1]), mean: r4(mean(s)) }
}
function wilson(k, n, z = 1.96) {
  if (!n) return [null, null]
  const p = k / n, d = 1 + (z * z) / n, c = p + (z * z) / (2 * n), h = z * Math.sqrt((p * (1 - p)) / n + (z * z) / (4 * n * n))
  return [r4((c - h) / d), r4((c + h) / d)]
}
const count = (xs, f) => xs.filter(f).length
const tally = (xs, f) => xs.reduce((m, x) => { const k = f(x); m[k] = (m[k] || 0) + 1; return m }, {})
const bins = (xs) => ({
  'exactly 0': count(xs, (x) => x === 0), '(0, 0.25)': count(xs, (x) => x > 0 && x < 0.25), '[0.25, 0.5)': count(xs, (x) => x >= 0.25 && x < 0.5),
  '[0.5, 0.75)': count(xs, (x) => x >= 0.5 && x < 0.75), '[0.75, 1)': count(xs, (x) => x >= 0.75 && x < 1), 'exactly 1': count(xs, (x) => x === 1),
})
function interval(stat, rows, groups = null) {
  // Percentile bootstrap: resample rows (or rows within each group).
  const rand = rng(SEED), out = []
  for (let b = 0; b < B; b++) {
    let draw
    if (groups) { draw = []; for (const g of groups) { const xs = rows.filter((r) => r.__g === g); for (let i = 0; i < xs.length; i++) draw.push(xs[Math.floor(rand() * xs.length)]) } } else { draw = []; for (let i = 0; i < rows.length; i++) draw.push(rows[Math.floor(rand() * rows.length)]) }
    const v = stat(draw)
    if (Number.isFinite(v)) out.push(v)
  }
  out.sort((a, b) => a - b)
  return [r4(out[Math.floor(0.025 * out.length)]), r4(out[Math.min(out.length - 1, Math.floor(0.975 * out.length))])]
}
function ranks(values) {
  const ix = values.map((v, i) => [v, i]).sort((a, b) => a[0] - b[0])
  const r = new Array(values.length)
  let ties = 0
  for (let i = 0; i < ix.length;) {
    let j = i
    while (j + 1 < ix.length && ix[j + 1][0] === ix[i][0]) j++
    const avg = (i + j) / 2 + 1
    for (let t = i; t <= j; t++) r[ix[t][1]] = avg
    const n = j - i + 1
    ties += n * n * n - n
    i = j + 1
  }
  return { r, ties }
}
// Kruskal-Wallis epsilon-squared, H / (n - 1), ties corrected.
function epsilon2(rows, f, g) {
  const vals = rows.map(f)
  const { r, ties } = ranks(vals)
  const N = rows.length
  const byG = new Map()
  rows.forEach((row, i) => { const k = g(row); if (!byG.has(k)) byG.set(k, []); byG.get(k).push(r[i]) })
  let H = 0
  for (const rs of byG.values()) H += rs.length * (mean(rs) - (N + 1) / 2) ** 2
  H *= 12 / (N * (N + 1))
  const c = 1 - ties / (N ** 3 - N)
  return c > 0 ? H / c / (N - 1) : null
}
// AUC: P(x from a > x from b), ties half.
function auc(a, b) {
  const { r } = ranks([...a, ...b])
  const ra = sum(r.slice(0, a.length))
  return (ra - (a.length * (a.length + 1)) / 2) / (a.length * b.length)
}
function spearman(xs, ys) {
  const rx = ranks(xs).r, ry = ranks(ys).r
  const mx = mean(rx), my = mean(ry)
  let sxy = 0, sxx = 0, syy = 0
  for (let i = 0; i < xs.length; i++) { const a = rx[i] - mx, b = ry[i] - my; sxy += a * b; sxx += a * a; syy += b * b }
  return sxy / Math.sqrt(sxx * syy)
}
function pearson(xs, ys) {
  const n = xs.length, mx = mean(xs), my = mean(ys)
  let sxy = 0, sxx = 0, syy = 0
  for (let i = 0; i < n; i++) { const a = xs[i] - mx, b = ys[i] - my; sxy += a * b; sxx += a * a; syy += b * b }
  return sxx && syy ? sxy / Math.sqrt(sxx * syy) : null
}

// ── Rows ─────────────────────────────────────────────────────────────────────
const read = (prefix) => readdirSync(OUT).filter((f) => f.startsWith(`${prefix}.shard-`))
  .flatMap((f) => readFileSync(join(OUT, f), 'utf8').split('\n').filter((l) => l.trim()).map((l) => JSON.parse(l)))
const types = JSON.parse(readFileSync(join(OUT, readdirSync(OUT).filter((f) => f.startsWith('list-report-types-')).sort().pop()), 'utf8')).types
function aecOf(rows) {
  const seen = new Set()
  const out = rows.filter((d) => d.id.startsWith('aec:') && !seen.has(d.textSha) && seen.add(d.textSha))
  for (const d of out) d.type = types[d.textSha] || 'not on The List'
  return out
}
const K = { rank: 0, score: 1, supported: 2, exempt: 7, filled: 8, statements: 9, fn: 10, positions: 11, evidenceClear: 12, designClear: 13, sort: 14, titleTerm: 15 }
const now = aecOf(read(`argument-${TAG}`))
const old = aecOf(read(`argument-${OLD}`))
const off = aecOf(read(`argument-${TAG}-sortoff`))
const peerRows = read(`argument-${TAG}-peer`).filter((d) => d.id.startsWith('peer:'))
const el = (xs) => xs.filter((d) => d.argument.eligible !== false)
const share = (d) => d.argument.s / d.argument.n
const docs = el(now)
const peer = el(peerRows)
const N = docs.length

// ── Coverage ─────────────────────────────────────────────────────────────────
const cov = (xs) => ({
  document: tally(xs, (d) => d.salience.coverage?.document ?? 'n/a'),
  summary: tally(xs, (d) => d.salience.coverage?.summary ?? 'n/a'),
  conclusion: tally(xs, (d) => d.salience.coverage?.conclusion ?? 'n/a'),
  headedByKind: tally(xs.flatMap((d) => [...new Set(d.salience.sections.filter((s) => !s.endsWith(':fallback')).map((s) => s.split(':')[0]))]), (k) => k),
})
const okNow = now.filter((d) => d.salience?.coverage)
const coverage = {
  documents: okNow.length, ...cov(okNow),
  oldHeadingShare: r4(count(old, (d) => d.salience.sections.length > 0) / old.length),
  peer: cov(peerRows),
}

// ── Key claims, the floor, P10 ───────────────────────────────────────────────
const keys = docs.flatMap((d) => d.key.map((k) => ({ d, k })))
const POS = (k) => (k[K.positions] ? k[K.positions].split('+') : [])
const headedPos = (p) => p.includes('summary') || p.includes('conclusion')
const fallbackPos = (p) => p.includes('summaryFallback') || p.includes('conclusionFallback')
const byPosition = keys.filter(({ k }) => k[K.score] >= THRESHOLD && POS(k).length > 0)
const p10share = byPosition.length / keys.length
const p10docs = docs.map((d) => ({ n: d.key.length, hit: count(d.key, (k) => k[K.score] >= THRESHOLD && POS(k).length > 0) }))
const keyClaims = {
  perDocument: { ...shape(docs.map((d) => d.argument.n)), counts: tally(docs, (d) => (d.argument.n >= 12 ? '12' : String(d.argument.n))) },
  floorBinds: { documents: count(docs, (d) => d.salience.floorBound), share: r4(count(docs, (d) => d.salience.floorBound) / N) },
  capBinds: { documents: count(docs, (d) => d.salience.capBound), share: r4(count(docs, (d) => d.salience.capBound) / N) },
  noneAboveThreshold: count(docs, (d) => d.salience.aboveThreshold === 0),
  filled: { keyClaims: count(keys, ({ k }) => k[K.filled]), of: keys.length, share: r4(count(keys, ({ k }) => k[K.filled]) / keys.length) },
  chosenBy: {
    'heading-found section': count(keys, ({ k }) => !k[K.filled] && headedPos(POS(k))),
    'positional fallback (no heading)': count(keys, ({ k }) => !k[K.filled] && !headedPos(POS(k)) && fallbackPos(POS(k))),
    'other position only (title block, section lead, opening)': count(keys, ({ k }) => !k[K.filled] && !headedPos(POS(k)) && !fallbackPos(POS(k)) && POS(k).length > 0),
    'no position (function and title term)': count(keys, ({ k }) => !k[K.filled] && POS(k).length === 0),
    'filled to the floor': count(keys, ({ k }) => k[K.filled]),
  },
  functionInKeyClaims: tally(keys, ({ k }) => k[K.fn]),
  old: { floorBinds: r4(count(el(old), (d) => d.salience.floorBound) / el(old).length), filledShare: r4(count(el(old).flatMap((d) => d.key), (k) => k[8]) / el(old).flatMap((d) => d.key).length), threeKeyClaims: r4(count(el(old), (d) => d.argument.n === 3) / el(old).length) },
}
const P10 = {
  measured: { keyClaims: keys.length, byPositionAtThreshold: byPosition.length, share: r4(p10share), wilson: wilson(byPosition.length, keys.length), documentBootstrap: interval((xs) => sum(xs.map((x) => x.hit)) / sum(xs.map((x) => x.n)), p10docs) },
}
{
  const [lo, hi] = P10.measured.wilson
  P10.result = p10share > 0.5 && lo > 0.5 ? 'supported' : p10share <= 0.5 ? 'contradicted' : 'not resolved'
}

// ── Share supported, against the old run and by type ─────────────────────────
const dist = (xs) => { const sh = xs.map(share); return { documents: xs.length, share: shape(sh), bins: bins(sh), zeroOfN: { documents: count(sh, (x) => x === 0), share: r4(count(sh, (x) => x === 0) / sh.length), wilson: wilson(count(sh, (x) => x === 0), sh.length) }, allOfN: r4(count(sh, (x) => x === 1) / sh.length), keyClaims: shape(xs.map((d) => d.argument.n)) } }
const TYPES = Object.entries(tally(docs, (d) => d.type)).filter(([t, n]) => n >= 19 && t !== 'not on The List').map(([t]) => t)
const byType = Object.fromEntries(Object.entries(tally(docs, (d) => d.type)).sort((a, b) => b[1] - a[1]).map(([t]) => {
  const xs = docs.filter((d) => d.type === t)
  const o = el(old).filter((d) => d.type === t)
  return [t, { documents: xs.length, share: { mean: r4(mean(xs.map(share))), median: r4(median(xs.map(share))) }, zeroOfN: r4(count(xs, (d) => share(d) === 0) / xs.length), keyClaims: { mean: r4(mean(xs.map((d) => d.argument.n))), median: median(xs.map((d) => d.argument.n)) }, background: r4(median(xs.filter((d) => d.background.rate != null).map((d) => d.background.rate))), old: { share: r4(mean(o.map(share))), zeroOfN: r4(count(o, (d) => share(d) === 0) / o.length) } }]
}))

// P11
const typed = docs.filter((d) => TYPES.includes(d.type)).map((d) => ({ ...d, __g: d.type }))
const eCount = epsilon2(typed, (d) => d.argument.n, (d) => d.type)
const eShare = epsilon2(typed, share, (d) => d.type)
const P11 = {
  measured: {
    types: TYPES, documents: typed.length, epsilon2Count: r4(eCount), epsilon2Share: r4(eShare), difference: r4(eCount - eShare),
    interval: interval((xs) => epsilon2(xs, (d) => d.argument.n, (d) => d.type) - epsilon2(xs, share, (d) => d.type), typed, TYPES),
    marketingVsResearchAUC: (() => { const m = typed.filter((d) => d.type === 'Marketing material'), r = typed.filter((d) => d.type === 'Research report'); return { count: r4(auc(m.map((d) => d.argument.n), r.map((d) => d.argument.n))), share: r4(auc(m.map(share), r.map(share))) } })(),
  },
}
P11.result = P11.measured.difference > 0 && P11.measured.interval[0] > 0 ? 'supported' : P11.measured.difference <= 0 ? 'contradicted' : 'not resolved'

// P12: peer-reviewed against AEC
const pShare = peer.map(share), aShare = docs.map(share)
const both = [...peer.map((d) => ({ ...d, __g: 'peer' })), ...docs.map((d) => ({ ...d, __g: 'aec' }))]
const P12 = {
  measured: {
    peer: { documents: peer.length, of: peerRows.length, median: r4(median(pShare)), mean: r4(mean(pShare)), zeroOfN: r4(count(pShare, (x) => x === 0) / pShare.length) },
    aec: { documents: docs.length, median: r4(median(aShare)), mean: r4(mean(aShare)) },
    auc: r4(auc(pShare, aShare)),
    interval: interval((xs) => auc(xs.filter((d) => d.__g === 'peer').map(share), xs.filter((d) => d.__g === 'aec').map(share)), both, ['peer', 'aec']),
  },
}
P12.result = P12.measured.peer.median > P12.measured.aec.median && P12.measured.auc >= 0.8 ? 'supported'
  : (P12.measured.peer.median <= P12.measured.aec.median || P12.measured.auc < 0.7) ? 'contradicted' : 'not resolved'
const peerDetail = {
  distribution: dist(peer), byTheme: Object.fromEntries(Object.entries(tally(peer, (d) => d.theme ?? 'n/a'))),
  background: { peer: r4(median(peer.filter((d) => d.background.rate != null).map((d) => d.background.rate))), aec: r4(median(docs.filter((d) => d.background.rate != null).map((d) => d.background.rate))) },
  backgroundAUC: r4(auc(peer.filter((d) => d.background.rate != null).map((d) => 1 - d.background.rate), docs.filter((d) => d.background.rate != null).map((d) => 1 - d.background.rate))),
  legacyScore: { peer: r4(median(peer.map((d) => d.legacy.score).filter((x) => x != null))), aec: r4(median(docs.map((d) => d.legacy.score).filter((x) => x != null))) },
  legacyAUC: r4(auc(peer.map((d) => d.legacy.score).filter((x) => x != null), docs.map((d) => d.legacy.score).filter((x) => x != null))),
  flagRateAUC: r4(auc(peer.map((d) => 1 - d.legacy.flagRate), docs.map((d) => 1 - d.legacy.flagRate))),
  overlap: { peerAboveAecMedian: r4(count(pShare, (x) => x > median(aShare)) / pShare.length), aecAbovePeerMedian: r4(count(aShare, (x) => x > median(pShare)) / aShare.length) },
  rubric: tally(peer, (d) => d.rubric), coverage: tally(peer, (d) => d.salience.coverage?.document),
  keyFailures: (() => { const ks = peer.flatMap((d) => d.key); const fail = ks.filter((k) => !k[K.supported]); return { keyClaims: ks.length, supported: r4(count(ks, (k) => k[K.supported]) / ks.length), evidenceOnly: count(fail, (k) => !k[K.evidenceClear] && k[K.designClear]), designOnly: count(fail, (k) => k[K.evidenceClear] && !k[K.designClear]), both: count(fail, (k) => !k[K.evidenceClear] && !k[K.designClear]), byFunction: tally(ks, (k) => k[K.fn]) } })(),
}

// ── Advice with no study ─────────────────────────────────────────────────────
const noStudy = (d) => !d.design || d.design.inherited || d.design.design === 'none-reported'
function adviceSplit(xs) {
  let A = 0, Bc = 0, C = 0
  const per = xs.map((d) => {
    let b = 0
    for (const k of d.key) {
      if (k[K.supported]) continue
      if (k[K.exempt] && !k[K.designClear] && noStudy(d)) { Bc++; b++ } else if (!k[K.designClear] && !noStudy(d)) A++
      else C++
    }
    return { d, b }
  })
  const shipped = xs.map(share)
  const removed = per.filter(({ d, b }) => d.argument.n - b > 0).map(({ d, b }) => d.argument.s / (d.argument.n - b))
  const counted = per.map(({ d, b }) => (d.argument.s + b) / d.argument.n)
  return {
    failures: { 'design ceiling, study exists': A, 'advice, no study': Bc, 'everything else': C },
    documentsWithNoStudy: count(xs, noStudy),
    shipped: { ...shape(shipped), zeroOfN: r4(count(shipped, (x) => x === 0) / shipped.length), bins: bins(shipped) },
    withoutAdviceNoStudy: { documents: removed.length, noKeyClaimLeft: per.length - removed.length, ...shape(removed), zeroOfN: r4(count(removed, (x) => x === 0) / removed.length), bins: bins(removed) },
    adviceNoStudyCountedHolding: { ...shape(counted), zeroOfN: r4(count(counted, (x) => x === 0) / counted.length), bins: bins(counted) },
  }
}
const advice = { aec: adviceSplit(docs), peer: adviceSplit(peer), design: tally(docs, (d) => (noStudy(d) ? 'no study' : d.design.design)) }

// ── The sort's consequence ───────────────────────────────────────────────────
const offById = new Map(off.map((d) => [d.id, d]))
const pairsOn = now.filter((d) => offById.has(d.id))
const bothEl = pairsOn.filter((d) => d.argument.eligible !== false && offById.get(d.id).argument.eligible !== false)
const jac = (a, b) => { const A = new Set(a), Bs = new Set(b); const i = [...A].filter((x) => Bs.has(x)).length; return A.size + Bs.size - i ? i / (A.size + Bs.size - i) : 1 }
const sortOff = {
  documents: pairsOn.length, bothWithArgument: bothEl.length,
  eligibility: { onlyOn: count(pairsOn, (d) => d.argument.eligible !== false && offById.get(d.id).argument.eligible === false), onlyOff: count(pairsOn, (d) => d.argument.eligible === false && offById.get(d.id).argument.eligible !== false) },
  shareOn: dist(bothEl), shareOff: dist(bothEl.map((d) => offById.get(d.id))),
  shareSpearman: r4(spearman(bothEl.map(share), bothEl.map((d) => share(offById.get(d.id))))),
  shareChanged: { documents: count(bothEl, (d) => Math.abs(share(d) - share(offById.get(d.id))) > 1e-9), share: r4(count(bothEl, (d) => Math.abs(share(d) - share(offById.get(d.id))) > 1e-9) / bothEl.length), meanAbsChange: r4(mean(bothEl.map((d) => Math.abs(share(d) - share(offById.get(d.id)))))), movedQuarterOrMore: count(bothEl, (d) => Math.abs(share(d) - share(offById.get(d.id))) >= 0.25) },
  keySetJaccard: shape(bothEl.map((d) => jac(d.keyK || [], offById.get(d.id).keyK || []))),
  keySetIdentical: r4(count(bothEl, (d) => jac(d.keyK || [], offById.get(d.id).keyK || []) === 1) / bothEl.length),
  keyClaims: { on: r4(mean(bothEl.map((d) => d.argument.n))), off: r4(mean(bothEl.map((d) => offById.get(d.id).argument.n))) },
  background: (() => { const xs = bothEl.filter((d) => d.background.rate != null && offById.get(d.id).background.rate != null); return { spearman: r4(spearman(xs.map((d) => d.background.rate), xs.map((d) => offById.get(d.id).background.rate))), medianOn: r4(median(xs.map((d) => d.background.rate))), medianOff: r4(median(xs.map((d) => offById.get(d.id).background.rate))) } })(),
  claimSet: { on: r4(mean(bothEl.map((d) => d.units))), off: r4(mean(bothEl.map((d) => offById.get(d.id).units))) },
  rankShift: (() => { const a = ranks(bothEl.map(share)).r, b = ranks(bothEl.map((d) => share(offById.get(d.id)))).r; const n = bothEl.length; const moved = a.filter((x, i) => Math.abs(x - b[i]) / n >= 0.1).length; return { movedATenthOfTheRanking: moved, share: r4(moved / n) } })(),
  byType: Object.fromEntries(TYPES.map((t) => { const xs = bothEl.filter((d) => d.type === t); return [t, { documents: xs.length, on: r4(mean(xs.map(share))), off: r4(mean(xs.map((d) => share(offById.get(d.id))))) }] })),
}
sortOff.typeOrderSpearman = r4(spearman(TYPES.map((t) => sortOff.byType[t].on), TYPES.map((t) => sortOff.byType[t].off)))

// ── Size, benchmarks ─────────────────────────────────────────────────────────
const lnJ = (d) => Math.log(d.judged)
const size = { shareVsLnJudged: r4(pearson(docs.map(share), docs.map(lnJ))), keyClaimsVsLnJudged: r4(pearson(docs.map((d) => d.argument.n), docs.map(lnJ))), interval: interval((xs) => pearson(xs.map(share), xs.map(lnJ)), docs) }
const allRows = read(`argument-${TAG}`)
const bench = Object.fromEntries(['gold:fixture-a-cadre', 'gold:allen-ehp-2016', 'gold:fixture-b-pew-html', 'gold:fixture-b-pew-report', 'fixture:fixture-c-gensler-fandom-2026', 'academic:satish-ehp-2012', 'gold:jcu-timber-pilot'].map((id) => {
  const d = allRows.find((x) => x.id === id)
  return [id, d ? { s: d.argument.s, n: d.argument.n, coverage: d.salience.coverage?.document, sections: d.salience.sections, background: r4(d.background.rate), filled: count(d.key, (k) => k[K.filled]) } : null]
}))

// ── P13: held-out summaries ──────────────────────────────────────────────────
const val = [...read(`validate-${TAG}`), ...read(`validate-${TAG}-peer`)].filter((r) => r.status === 'ok')
const textShaOf = new Map(allRows.map((d) => [d.id, d.textSha]))
const typeOf = (r) => (r.id.startsWith('peer:') ? 'peer-reviewed' : types[textShaOf.get(r.id)] || 'not on The List')
const units = val.flatMap((r) => Object.entries(r.sources).filter(([, s]) => s.read).map(([kind, s]) => ({ id: r.id, corpus: r.id.split(':')[0], kind, type: typeOf(r), K: r.key2, C: r.claims2, s })))
function lift(us, rule, field = 'keyHit') {
  const num = (xs) => sum(xs.map((u) => (field === 'expectedSizeMatched' ? u.s[rule].keyHit : u.s[rule][field])))
  const den = (xs) => sum(xs.map((u) => (field === 'expectedSizeMatched' ? u.s[rule].expectedSizeMatched : u.s[rule].expectedRandom)))
  const stat = (xs) => num(xs) / den(xs)
  // Resample documents: a document read for two sources keeps both.
  const byDoc = new Map()
  for (const u of us) { if (!byDoc.has(u.id)) byDoc.set(u.id, []); byDoc.get(u.id).push(u) }
  const groups = [...byDoc.values()]
  return { units: us.length, documents: groups.length, keyClaims: sum(us.map((u) => u.K)), keyHits: num(us), expected: r4(den(us)), lift: r4(stat(us)), interval: interval((gs) => stat(gs.flat()), groups), keyHitRate: r4(num(us) / sum(us.map((u) => u.K))), claimSetHitRate: r4(sum(us.map((u) => u.s[rule].claimsHit)) / sum(us.map((u) => u.C))), documentsWithAnyHit: count(groups, (g) => g.some((u) => u.s[rule].claimsHit > 0)) }
}
function baselines(us, rule) {
  const den = sum(us.map((u) => u.s[rule].expectedRandom))
  const o = {}
  for (const f of ['keyHit', 'firstK', 'restatedK', 'positionK', 'functionK']) o[f] = r4(sum(us.map((u) => u.s[rule][f])) / den)
  o.filledHitRate = r4(sum(us.map((u) => u.s[rule].filledHit)) / Math.max(1, sum(us.map((u) => u.s[rule].filled))))
  // Each list against random draws with its own statement counts.
  if (us.every((u) => u.s[rule].sizeMatched)) o.sizeMatched = Object.fromEntries([['keyHit', 'key'], ['firstK', 'firstK'], ['restatedK', 'restatedK'], ['positionK', 'positionK'], ['functionK', 'functionK']].map(([f, m]) => [f, r4(sum(us.map((u) => u.s[rule][f])) / sum(us.map((u) => u.s[rule].sizeMatched[m])))]))
  return o
}
const P13 = { measured: { all: lift(units, 'identity'), sizeMatched: lift(units, 'identity', 'expectedSizeMatched') } }
P13.measured.bySource = Object.fromEntries(['abstract', 'executive-summary'].map((k) => [k, lift(units.filter((u) => u.kind === k), 'identity')]))
P13.measured.byCorpus = Object.fromEntries(['aec', 'peer', 'gold', 'academic', 'fixture'].map((c) => [c, units.some((u) => u.corpus === c) ? lift(units.filter((u) => u.corpus === c), 'identity') : null]).filter(([, v]) => v))
P13.measured.byType = Object.fromEntries(Object.entries(tally(units, (u) => u.type)).filter(([, n]) => n >= 10).map(([t]) => [t, lift(units.filter((u) => u.type === t), 'identity')]))
P13.measured.containment = { all: lift(units, 'containment'), sizeMatched: lift(units, 'containment', 'expectedSizeMatched'), bySource: Object.fromEntries(['abstract', 'executive-summary'].map((k) => [k, lift(units.filter((u) => u.kind === k), 'containment')])) }
P13.measured.baselines = { identity: baselines(units, 'identity'), containment: baselines(units, 'containment') }
P13.measured.population = { validateRows: val.length, read: units.length, notRead: val.flatMap((r) => Object.values(r.sources).filter((s) => !s.read).map((s) => s.why)).reduce((m, w) => ({ ...m, [w]: (m[w] || 0) + 1 }), {}), cutLeftASummaryHeading: count(val, (r) => r.cutLeft > 0), statuses: tally([...read(`validate-${TAG}`), ...read(`validate-${TAG}-peer`)], (r) => r.status) }
{
  const m = P13.measured.all
  P13.result = m.lift >= 2 && m.interval[0] > 1.5 ? 'supported' : (m.lift < 1.25 || m.interval[0] <= 1) ? 'contradicted' : 'not resolved'
}

// ── P14: abstract-to-body pairs ──────────────────────────────────────────────
const ims = IMS.every((f) => existsSync(f)) ? new Map(IMS.flatMap((f) => readFileSync(f, 'utf8').split('\n').filter((l) => l.trim()).map((l) => JSON.parse(l))).map((r) => [r.id, new Map(r.ims)])) : null
const pairRows = val.filter((r) => r.pairs?.length).map((r) => ({ id: r.id, corpus: r.id.split(':')[0], pairs: r.pairs.map((p, j) => ({ ...p, ims: ims?.get(r.id)?.get(j) ?? null })) }))
const allPairs = pairRows.flatMap((r) => r.pairs)
const rec = (ps, f) => (ps.length ? count(ps, f) / ps.length : null)
const i13 = (p) => p.tiers.length > 0
const i134 = (p) => p.tiers.length > 0 || (p.ims != null && p.ims >= LINK)
const P14 = {
  measured: {
    documents: pairRows.length, pairs: allPairs.length, scoredByI4: count(allPairs, (p) => p.ims != null),
    abstractStatements: sum(val.filter((r) => r.pairs).map((r) => r.abstractStatements || 0)),
    recallI1I3: r4(rec(allPairs, i13)), recallI1I3I4: ims ? r4(rec(allPairs, i134)) : null, recallI4Alone: ims ? r4(rec(allPairs, (p) => p.ims != null && p.ims >= LINK)) : null,
    addedPoints: ims ? r4(100 * (rec(allPairs, i134) - rec(allPairs, i13))) : null,
    interval: ims ? interval((rs) => { const ps = rs.flatMap((r) => r.pairs); return 100 * (rec(ps, i134) - rec(ps, i13)) }, pairRows) : null,
    sameSortRule: { recallI1I3: r4(rec(allPairs, (p) => p.sameSortTiers.length > 0)), crossSortPairs: count(allPairs, (p) => !p.sameSort) },
    byTier: { I1: count(allPairs, (p) => p.tiers.includes('I1')), I3: count(allPairs, (p) => p.tiers.includes('I3')) },
    byCosine: Object.fromEntries([[0.35, 0.5], [0.5, 0.7], [0.7, 1.01]].map(([lo, hi]) => { const ps = allPairs.filter((p) => p.cos >= lo && p.cos < hi); return [`${lo}–${hi > 1 ? 1 : hi}`, { pairs: ps.length, recallI1I3: r4(rec(ps, i13)), recallI1I3I4: ims ? r4(rec(ps, i134)) : null }] })),
    byCorpus: Object.fromEntries([...new Set(pairRows.map((r) => r.corpus))].map((c) => { const ps = pairRows.filter((r) => r.corpus === c).flatMap((r) => r.pairs); return [c, { pairs: ps.length, recallI1I3: r4(rec(ps, i13)), recallI1I3I4: ims ? r4(rec(ps, i134)) : null }] })),
    imsShape: ims ? shape(allPairs.filter((p) => p.ims != null).map((p) => p.ims)) : null,
  },
}
if (ims) { const m = P14.measured; P14.result = m.addedPoints >= 10 && m.interval[0] > 5 ? 'supported' : m.addedPoints < 5 ? 'contradicted' : 'not resolved' } else P14.result = 'not read: no SPICED scores'

const report = {
  _comment: 'The Part C repair, read (scripts/repair-read.mjs). No text. P10 to P14 by the measures committed in 5645ba6.',
  runs: { tag: TAG, old: OLD, engine: docs[0]?.engine },
  population: { aecWithArgument: N, aecRows: now.length, peerRows: peerRows.length, peerWithArgument: peer.length },
  coverage, keyClaims, distribution: { now: dist(docs), old: dist(el(old)) }, byType, size, benchmarks: bench,
  peer: peerDetail, adviceNoStudy: advice, sortOff,
  predictions: { P10, P11, P12, P13, P14 },
}
writeFileSync(join(ROOT, 'checks', 'reports', 'claim-unit-repair.json'), JSON.stringify(report, null, 1) + '\n')
console.log(JSON.stringify({ P10: [P10.result, P10.measured.share], P11: [P11.result, P11.measured.epsilon2Count, P11.measured.epsilon2Share], P12: [P12.result, P12.measured.auc, P12.measured.peer.median, P12.measured.aec.median], P13: [P13.result, P13.measured.all.lift, P13.measured.all.interval], P14: [P14.result, P14.measured.recallI1I3, P14.measured.recallI1I3I4] }))
