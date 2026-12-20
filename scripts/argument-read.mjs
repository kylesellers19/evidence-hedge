// ─────────────────────────────────────────────────────────────────────────────
// Reads the Parts C, D and F corpus run (sentence-baseline.mjs --argument) and
// writes checks/reports/claim-unit-argument.json: the argument's distribution
// under both rules against the legacy score, by report type, its correlation
// with document size, key claims per document, the floor and cap, the
// benchmarks, the documents that had too few claims for a score, the
// disclosed-method ladder at both reaches, and P2, P3, P5, P8 and P9 read by
// the measures and decision rules committed before the run
// (checks/claim-unit-predictions.json). No text.
//
//   node scripts/argument-read.mjs [--tag claimunit-CDF]
// ─────────────────────────────────────────────────────────────────────────────
import { readFileSync, writeFileSync, readdirSync } from 'node:fs'
import { join } from 'node:path'
import { ROOT } from '../checks/lib/corpus.mjs'

const arg = (name, dflt = null) => { const i = process.argv.indexOf(`--${name}`); return i < 0 ? dflt : process.argv[i + 1] }
const TAG = arg('tag', 'claimunit-CDF')
const OUT = join(ROOT, 'checks', 'data', 'audit')
const PRED = JSON.parse(readFileSync(join(ROOT, 'checks', 'claim-unit-predictions.json'), 'utf8'))
const B = 2000
const SEED = 20261219

function rng(seed) {
  let a = seed >>> 0
  return () => { a = (a + 0x6d2b79f5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296 }
}
const r4 = (x) => (Number.isFinite(x) ? Math.round(x * 10000) / 10000 : null)
const mean = (xs) => (xs.length ? xs.reduce((s, x) => s + x, 0) / xs.length : null)
function quantile(sorted, q) {
  if (!sorted.length) return null
  const pos = (sorted.length - 1) * q, lo = Math.floor(pos), hi = Math.ceil(pos)
  return sorted[lo] + (sorted[hi] - sorted[lo]) * (pos - lo)
}
const median = (xs) => quantile([...xs].sort((a, b) => a - b), 0.5)
function shape(xs) {
  const s = [...xs].sort((a, b) => a - b)
  return { n: s.length, min: r4(s[0]), p5: r4(quantile(s, 0.05)), p10: r4(quantile(s, 0.1)), p25: r4(quantile(s, 0.25)), median: r4(quantile(s, 0.5)), p75: r4(quantile(s, 0.75)), p90: r4(quantile(s, 0.9)), max: r4(s[s.length - 1]), mean: r4(mean(s)) }
}
function wilson(k, n, z = 1.96) {
  if (!n) return [null, null]
  const p = k / n, d = 1 + (z * z) / n, c = p + (z * z) / (2 * n), h = z * Math.sqrt((p * (1 - p)) / n + (z * z) / (4 * n * n))
  return [r4((c - h) / d), r4((c + h) / d)]
}
function pearson(xs, ys) {
  const n = xs.length, mx = mean(xs), my = mean(ys)
  let sxy = 0, sxx = 0, syy = 0
  for (let i = 0; i < n; i++) { const a = xs[i] - mx, b = ys[i] - my; sxy += a * b; sxx += a * a; syy += b * b }
  return sxx && syy ? sxy / Math.sqrt(sxx * syy) : null
}
function rWithInterval(rows, fx, fy) {
  const xs = rows.map(fx), ys = rows.map(fy)
  const r = pearson(xs, ys)
  const rand = rng(SEED), rs = []
  for (let b = 0; b < B; b++) {
    const bx = [], by = []
    for (let i = 0; i < rows.length; i++) { const j = Math.floor(rand() * rows.length); bx.push(xs[j]); by.push(ys[j]) }
    rs.push(pearson(bx, by))
  }
  rs.sort((a, b) => a - b)
  return { r: r4(r), lo: r4(rs[Math.floor(0.025 * B)]), hi: r4(rs[Math.min(B - 1, Math.floor(0.975 * B))]) }
}
// The difference of two groups' medians, resampling documents within each group.
function medianGap(a, b, f) {
  const xa = a.map(f), xb = b.map(f)
  const gap = median(xa) - median(xb)
  const rand = rng(SEED), gs = []
  const draw = (xs) => { const o = []; for (let i = 0; i < xs.length; i++) o.push(xs[Math.floor(rand() * xs.length)]); return median(o) }
  for (let i = 0; i < B; i++) gs.push(draw(xa) - draw(xb))
  gs.sort((x, y) => x - y)
  return { gap: r4(gap), lo: r4(gs[Math.floor(0.025 * B)]), hi: r4(gs[Math.min(B - 1, Math.floor(0.975 * B))]) }
}
const count = (xs, f) => xs.filter(f).length
const tally = (xs, f) => xs.reduce((m, x) => { const k = f(x); m[k] = (m[k] || 0) + 1; return m }, {})

// ── Rows ─────────────────────────────────────────────────────────────────────
const rows = readdirSync(OUT).filter((f) => f.startsWith(`argument-${TAG}.shard-`))
  .flatMap((f) => readFileSync(join(OUT, f), 'utf8').split('\n').filter((l) => l.trim()).map((l) => JSON.parse(l)))
const types = JSON.parse(readFileSync(join(OUT, readdirSync(OUT).filter((f) => f.startsWith('list-report-types-')).sort().pop()), 'utf8')).types
const seen = new Set()
const aec = rows.filter((d) => d.id.startsWith('aec:') && !seen.has(d.textSha) && seen.add(d.textSha))
for (const d of aec) d.type = types[d.textSha] || 'not on The List'
const docs = aec.filter((d) => d.argument.eligible !== false)
const share = (d) => d.argument.s / d.argument.n
const notClear = (d) => 1 - share(d)

// ── 1. Distributions ─────────────────────────────────────────────────────────
const bins = (xs) => ({
  'exactly 0': count(xs, (x) => x === 0), '(0, 0.25)': count(xs, (x) => x > 0 && x < 0.25), '[0.25, 0.5)': count(xs, (x) => x >= 0.25 && x < 0.5),
  '[0.5, 0.75)': count(xs, (x) => x >= 0.5 && x < 0.75), '[0.75, 1)': count(xs, (x) => x >= 0.75 && x < 1), 'exactly 1': count(xs, (x) => x === 1),
})
const scoreBands = (xs) => Object.fromEntries([1, 2, 3, 4, 5, 6, 7, 8, 9].map((lo) => [`${lo}–${lo + 1}`, count(xs, (x) => x >= lo && (lo === 9 ? x <= 10 : x < lo + 1))]))
function argumentFigures(xs, pick = (d) => d.argument) {
  const el = xs.filter((d) => pick(d).eligible !== false)
  const sh = el.map((d) => pick(d).s / pick(d).n)
  return {
    documents: el.length,
    share: { ...shape(sh), bins: bins(sh) },
    zeroOfN: { documents: count(el, (d) => pick(d).s === 0), share: r4(count(el, (d) => pick(d).s === 0) / el.length), wilson: wilson(count(el, (d) => pick(d).s === 0), el.length) },
    allOfN: { documents: count(el, (d) => pick(d).s === pick(d).n), share: r4(count(el, (d) => pick(d).s === pick(d).n) / el.length) },
    grade: { levels: tally(el, (d) => pick(d).grade), weakestSteps: tally(el, (d) => pick(d).steps) },
  }
}
const legacy = docs.filter((d) => d.legacy.score != null)
const legacyFigures = (xs) => {
  const sc = xs.filter((d) => d.legacy.score != null).map((d) => d.legacy.score)
  const fr = xs.filter((d) => d.legacy.flagRate != null).map((d) => d.legacy.flagRate)
  return { documents: sc.length, score: { ...shape(sc), bands: scoreBands(sc), atFloor: count(sc, (x) => x === 1), atTen: count(sc, (x) => x === 10) }, flagRate: shape(fr) }
}

// ── 2. By report type ────────────────────────────────────────────────────────
const typeNames = Object.entries(tally(docs, (d) => d.type)).sort((a, b) => b[1] - a[1]).map(([t]) => t)
const byType = Object.fromEntries(typeNames.map((t) => {
  const xs = docs.filter((d) => d.type === t)
  const a = argumentFigures(xs)
  const l = legacyFigures(xs)
  return [t, {
    documents: xs.length,
    share: { mean: a.share.mean, median: a.share.median }, zeroOfN: a.zeroOfN.share, allOfN: a.allOfN.share, grade: a.grade.levels,
    keyNotClear: { mean: r4(mean(xs.map(notClear))), median: r4(median(xs.map(notClear))) },
    background: { median: r4(median(xs.filter((d) => d.background.rate != null).map((d) => d.background.rate))) },
    legacy: { score: { mean: l.score.mean, median: l.score.median }, flagRate: { median: l.flagRate.median } },
  }]
}))
const M = docs.filter((d) => d.type === 'Marketing material'), R = docs.filter((d) => d.type === 'Research report')

// ── 3. Size ──────────────────────────────────────────────────────────────────
const lnJ = (d) => Math.log(d.judged), lnW = (d) => Math.log(d.words), lnU = (d) => Math.log(d.units)
const sized = docs.filter((d) => d.judged > 0 && d.words > 0 && d.units > 0)
const size = {
  shareVsLnJudged: rWithInterval(sized, lnJ, share),
  shareVsLnUnits: rWithInterval(sized, lnU, share),
  shareVsLnWords: rWithInterval(sized, lnW, share),
  gradeHoldsVsLnJudged: rWithInterval(sized, lnJ, (d) => (d.argument.grade === 'holds' ? 1 : 0)),
  gradeStepsVsLnJudged: rWithInterval(sized, lnJ, (d) => d.argument.steps),
  backgroundVsLnJudged: rWithInterval(sized.filter((d) => d.background.rate != null), lnJ, (d) => d.background.rate),
  legacyScoreVsLnJudged: rWithInterval(sized.filter((d) => d.legacy.score != null), lnJ, (d) => d.legacy.score),
  legacyScoreVsLnWords: rWithInterval(sized.filter((d) => d.legacy.score != null), lnW, (d) => d.legacy.score),
  keyClaimsVsLnJudged: rWithInterval(sized, lnJ, (d) => d.argument.n),
}

// ── 4. Key claims, the floor and the cap ─────────────────────────────────────
const keyRows = docs.flatMap((d) => d.key)
const fnClaimSet = {}, fnKey = {}
for (const d of docs) {
  for (const [f, n] of Object.entries(d.salience.functionInClaimSet || {})) fnClaimSet[f] = (fnClaimSet[f] || 0) + n
  for (const [f, n] of Object.entries(d.salience.functionInKeyClaims || {})) fnKey[f] = (fnKey[f] || 0) + n
}
const share0 = (m) => { const t = Object.values(m).reduce((s, x) => s + x, 0); return Object.fromEntries(Object.entries(m).sort((a, b) => b[1] - a[1]).map(([k, v]) => [k, { n: v, share: r4(v / t) }])) }
const sectionKinds = {}
for (const d of docs) for (const s of new Set(d.salience.sections.map((x) => x.split(':')[0]))) sectionKinds[s] = (sectionKinds[s] || 0) + 1
const keyClaims = {
  perDocument: { ...shape(docs.map((d) => d.argument.n)), counts: tally(docs, (d) => d.argument.n) },
  aboveThreshold: { ...shape(docs.map((d) => d.salience.aboveThreshold)), zero: count(docs, (d) => d.salience.aboveThreshold === 0) },
  floorBinds: { documents: count(docs, (d) => d.salience.floorBound), share: r4(count(docs, (d) => d.salience.floorBound) / docs.length) },
  capBinds: { documents: count(docs, (d) => d.salience.capBound), share: r4(count(docs, (d) => d.salience.capBound) / docs.length) },
  filledKeyClaims: { n: count(keyRows, (k) => k[8] === 1), share: r4(count(keyRows, (k) => k[8] === 1) / keyRows.length) },
  sections: { documentsWithAny: count(docs, (d) => d.salience.sections.length > 0), share: r4(count(docs, (d) => d.salience.sections.length > 0) / docs.length), byKind: sectionKinds, byHow: tally(docs.flatMap((d) => d.salience.sections), (x) => x.split(':')[1]) },
  positionsOfKeyClaims: tally(keyRows, (k) => k[11] || '(none)'),
  claimFunction: { inClaimSet: share0(fnClaimSet), inKeyClaims: share0(fnKey) },
  keyClaimEvidence: {
    keyClaims: keyRows.length, supported: count(keyRows, (k) => k[2] === 1),
    failEvidenceOnly: count(keyRows, (k) => k[12] === 0 && k[13] === 1), failDesignOnly: count(keyRows, (k) => k[12] === 1 && k[13] === 0), failBoth: count(keyRows, (k) => k[12] === 0 && k[13] === 0),
    exemptPrescriptive: count(keyRows, (k) => k[7] === 1),
    rungRank: tally(keyRows, (k) => k[4]), rungRankOfFailing: tally(keyRows.filter((k) => k[2] === 0), (k) => k[4]),
    tierWeight: tally(keyRows, (k) => k[3]), tierWeightOfFailing: tally(keyRows.filter((k) => k[2] === 0), (k) => k[3]),
    functionOfFailing: tally(keyRows.filter((k) => k[2] === 0), (k) => k[10]),
  },
}

// ── 6. Benchmarks ────────────────────────────────────────────────────────────
const bench = Object.fromEntries(rows.filter((d) => !d.id.startsWith('aec:')).map((d) => [d.id, {
  argument: d.argument, background: d.background, legacyScore: d.legacy.score, keyClaims: d.key.map((k) => ({ rank: k[0], supported: k[2], function: k[10], positions: k[11] })),
  disclosed: { shown: d.disclosed.shown, narrow: d.disclosed.narrow, wide: d.disclosed.wide },
}]))

// ── 7. The documents with too few claims for a score ─────────────────────────
const off = JSON.parse(readFileSync(join(ROOT, 'checks', 'reports', 'claim-unit-corpus-vs-list.json'), 'utf8')).documents['no score (fewer than 10 claims)']
const byId = new Map(rows.map((d) => [d.id, d]))
const few = off.map((o) => byId.get(o.id)).filter(Boolean)
const underTen = {
  documents: off.length, found: few.length,
  withArgument: count(few, (d) => d.argument.eligible !== false),
  claimSet: tally(few, (d) => (d.units >= 3 ? '3 or more claims' : `${d.units} claims`)),
  arguments: few.filter((d) => d.argument.eligible !== false).map((d) => ({ judged: d.judged, units: d.units, s: d.argument.s, n: d.argument.n, grade: d.argument.grade })),
}

// ── The disclosed-method ladder ──────────────────────────────────────────────
const items = ['sample', 'dated-data', 'data-shown', 'scope', 'limits', 'funding']
const ladder = {
  disclosure: { items: Object.fromEntries(items.map((i) => [i, r4(count(docs, (d) => d.disclosed.items[i]) / docs.length)])), shown: tally(docs, (d) => d.disclosed.shown), lift: tally(docs, (d) => d.disclosed.lift) },
  shipped: argumentFigures(docs),
  narrow: { ...argumentFigures(docs, (d) => d.disclosed.narrow), statementsLifted: docs.reduce((s, d) => s + d.disclosed.narrow.lifted, 0), argumentsChanged: count(docs, (d) => d.disclosed.narrow.s !== d.argument.s) },
  wide: { ...argumentFigures(docs, (d) => d.disclosed.wide), statementsLifted: docs.reduce((s, d) => s + d.disclosed.wide.lifted, 0), argumentsChanged: count(docs, (d) => d.disclosed.wide.s !== d.argument.s) },
  byType: Object.fromEntries(typeNames.map((t) => {
    const xs = docs.filter((d) => d.type === t)
    const f = (pick) => { const a = argumentFigures(xs, pick); return { mean: a.share.mean, median: a.share.median, zeroOfN: a.zeroOfN.share, allOfN: a.allOfN.share, holds: r4((a.grade.levels.holds || 0) / a.documents) } }
    return [t, { documents: xs.length, shipped: f((d) => d.argument), narrow: f((d) => d.disclosed.narrow), wide: f((d) => d.disclosed.wide) }]
  })),
}

// ── Predictions, by their committed rules ────────────────────────────────────
const nc = docs.map(notClear)
const ncMin = Math.min(...nc), below20 = count(nc, (x) => x < 0.2) / nc.length
const p2a = ncMin <= 0.1, p2b = below20 >= 0.05
const P2 = { measured: { minimum: r4(ncMin), shareBelow020: r4(below20), oldMinimum: 0.2 }, reading: p2a && p2b ? 'supported' : !p2a && !p2b ? 'contradicted' : 'not resolved' }
const s3 = size.shareVsLnJudged
const P3 = { measured: { r: s3.r, interval: [s3.lo, s3.hi], oldOnSameDocuments: size.legacyScoreVsLnJudged.r, committedOld: -0.177 },
  reading: Math.abs(s3.r) >= 0.177 ? 'contradicted' : s3.lo > -0.177 && s3.hi < 0.177 ? 'supported' : 'not resolved' }
const b = (id) => { const d = byId.get(id); return d && d.argument.eligible !== false ? r4(d.argument.s / d.argument.n) : null }
const fa = b('gold:fixture-a-cadre'), al = b('gold:allen-ehp-2016'), pw = b('gold:fixture-b-pew-html')
const P5 = { measured: { 'fixture-a-cadre': fa, 'allen-ehp-2016': al, 'fixture-b-pew-html': pw, 'fixture-b-pew-report': b('gold:fixture-b-pew-report') },
  reading: fa != null && al != null && pw != null ? (fa < al && fa < pw ? 'supported' : 'contradicted') : 'not resolved' }
const g8 = medianGap(M, R, notClear)
const old8 = medianGap(M.filter((d) => d.legacy.flagRate != null), R.filter((d) => d.legacy.flagRate != null), (d) => d.legacy.flagRate)
const P8 = { measured: { points: r4(100 * g8.gap), interval: [r4(100 * g8.lo), r4(100 * g8.hi)], marketing: M.length, research: R.length,
  medianNotClear: { marketing: r4(median(M.map(notClear))), research: r4(median(R.map(notClear))) },
  meanNotClear: { marketing: r4(mean(M.map(notClear))), research: r4(mean(R.map(notClear))), points: r4(100 * (mean(M.map(notClear)) - mean(R.map(notClear)))) },
  oldFlagRateGapOnSameDocuments: { points: r4(100 * old8.gap), interval: [r4(100 * old8.lo), r4(100 * old8.hi)] } },
  reading: 100 * g8.gap <= 5.5 ? 'contradicted' : 100 * g8.lo > 5.5 ? 'supported' : 'not resolved' }
const z9 = count(docs, (d) => d.argument.s === 0)
const P9 = { measured: { documents: docs.length, zeroOfN: z9, share: r4(z9 / docs.length), wilson: wilson(z9, docs.length), disclosedNarrow: argumentFigures(docs, (d) => d.disclosed.narrow).zeroOfN, disclosedWide: argumentFigures(docs, (d) => d.disclosed.wide).zeroOfN },
  reading: z9 / docs.length > 0.5 ? 'supported' : 'contradicted' }

// ── Diagnosis (after the readings; nothing here changes one) ─────────────────
const rateBy = (xs, f) => Object.fromEntries(Object.entries(xs.reduce((m, k) => { const g = f(k); (m[g] ||= []).push(k); return m }, {}))
  .sort((a, b) => b[1].length - a[1].length).map(([g, ks]) => [g, { keyClaims: ks.length, supported: count(ks, (k) => k[2] === 1), rate: r4(count(ks, (k) => k[2] === 1) / ks.length) }]))
const zeroBy = (xs, f) => Object.fromEntries(Object.entries(xs.reduce((m, d) => { const g = f(d); (m[g] ||= []).push(d); return m }, {}))
  .sort((a, b) => b[1].length - a[1].length).map(([g, ds]) => [g, { documents: ds.length, zeroOfN: count(ds, (d) => d.argument.s === 0), share: r4(count(ds, (d) => d.argument.s === 0) / ds.length), meanShare: r4(mean(ds.map(share))) }]))
const nonPrescriptive = docs.map((d) => d.key.filter((k) => k[7] === 0)).filter((ks) => ks.length)
const noFill = docs.filter((d) => d.key.every((k) => k[8] === 0))
const diagnosis = {
  supportedByFunction: rateBy(keyRows, (k) => k[10]),
  supportedFilledVsAbove: rateBy(keyRows, (k) => (k[8] === 1 ? 'filled to the floor' : 'at or above the threshold')),
  supportedByPosition: rateBy(keyRows, (k) => k[11] || '(none)'),
  supportedByRungRank: rateBy(keyRows, (k) => `rank ${k[4]}`),
  supportedByTierWeight: rateBy(keyRows, (k) => `weight ${k[3]}`),
  failureCause: {
    evidenceOnly: { all: count(keyRows, (k) => k[12] === 0 && k[13] === 1), byFunction: tally(keyRows.filter((k) => k[12] === 0 && k[13] === 1), (k) => k[10]) },
    designOnly: { all: count(keyRows, (k) => k[12] === 1 && k[13] === 0), byFunction: tally(keyRows.filter((k) => k[12] === 1 && k[13] === 0), (k) => k[10]) },
    both: count(keyRows, (k) => k[12] === 0 && k[13] === 0),
  },
  zeroOfNByKeyClaims: zeroBy(docs, (d) => (d.argument.n >= 6 ? '6 or more' : String(d.argument.n))),
  zeroOfNByRubric: zeroBy(docs, (d) => d.rubric || 'unknown'),
  zeroOfNByPrescriptiveKeyClaims: zeroBy(docs, (d) => `${count(d.key, (k) => k[7] === 1)} of ${d.argument.n >= 4 ? '4+' : d.argument.n}`),
  // Sensitivities, labeled as such: what the reading would be on a different
  // selection, from the key claims already chosen. Not readings of any prediction.
  sensitivity: {
    prescriptiveLeftOut: { documents: nonPrescriptive.length, zeroOfN: count(nonPrescriptive, (ks) => !ks.some((k) => k[2] === 1)), share: r4(count(nonPrescriptive, (ks) => !ks.some((k) => k[2] === 1)) / nonPrescriptive.length),
      allHold: r4(count(nonPrescriptive, (ks) => ks.every((k) => k[2] === 1)) / nonPrescriptive.length) },
    noFilledKeyClaims: { documents: noFill.length, zeroOfN: count(noFill, (d) => d.argument.s === 0), share: r4(count(noFill, (d) => d.argument.s === 0) / noFill.length), holds: r4(count(noFill, (d) => d.argument.grade === 'holds') / noFill.length) },
  },
}

const report = {
  _comment: 'Claim unit Parts C, D and F: the corpus run read. Written by scripts/argument-read.mjs from checks/data/audit/argument-<tag>.shard-*.jsonl (gitignored). No text.',
  tag: TAG, engine: rows[0]?.engine, salienceConfig: rows[0]?.salience.config,
  population: { rows: rows.length, aecTexts: aec.length, withArgument: docs.length, tooFewClaims: aec.length - docs.length, rule: 'aec: documents, one row per text (first 24 hex of its sha256); an argument needs a claim set of 3 or more' },
  consistency: { singletons: rows.reduce((s, d) => s + d.consistency.singletons, 0), disagree: rows.reduce((s, d) => s + d.consistency.disagree, 0) },
  gated: count(docs, (d) => d.gated),
  distribution: { argument: argumentFigures(docs), legacy: legacyFigures(docs), keyNotClear: shape(nc), background: shape(docs.filter((d) => d.background.rate != null).map((d) => d.background.rate)) },
  byType, size, keyClaims, benchmarks: bench, underTenClaims: underTen, disclosedLadder: ladder, diagnosis,
  predictions: { P2, P3, P5, P8, P9 },
}
writeFileSync(join(ROOT, 'checks', 'reports', 'claim-unit-argument.json'), `${JSON.stringify(report, null, 1)}\n`)
console.log(JSON.stringify({ population: report.population, consistency: report.consistency, predictions: Object.fromEntries(Object.entries(report.predictions).map(([k, v]) => [k, v.reading])) }, null, 1))
