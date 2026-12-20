// ─────────────────────────────────────────────────────────────────────────────
// The evidence-detection change set's instrument: peer-reviewed papers against
// AEC grey literature, read at one engine state, and that state against the one
// before it. Writes checks/reports/evidence-detection/<part>.json (no text).
//
//   node scripts/detection-read.mjs --part <name> --tag <tag> [--before <tag>] [--structure]
//
// Runs read (scripts/sentence-baseline.mjs --argument): argument-<tag> (AEC)
// and argument-<tag>-peer, with sentences-<tag>.jsonl and
// sentences-<tag>-peer.jsonl for the sentence moves.
//
// Every part reports the same three AUCs, each the probability that a random
// peer-reviewed paper reads better than a random AEC document (ties half):
//   · the argument: the share of key claims that hold (from Part 2 on, over the
//     key claims that can hold or fail; advice with no study is its own count)
//   · the background: the share of the other claims not holding (lower is better)
//   · the old score: the legacy 0–10 documentScore
// with 95% bootstrap intervals (2,000 resamples within each group, seed
// 20261219) and, against --before, the paired change (the same documents
// resampled in both runs). Population: documents with an argument; AEC rows
// deduplicated by text, as scripts/repair-read.mjs reads them.
// ─────────────────────────────────────────────────────────────────────────────
import { readFileSync, writeFileSync, readdirSync, existsSync, mkdirSync } from 'node:fs'
import { join } from 'node:path'
import { ROOT } from '../checks/lib/corpus.mjs'

const arg = (name, dflt = null) => { const i = process.argv.indexOf(`--${name}`); return i < 0 ? dflt : process.argv[i + 1] }
const PART = arg('part')
const TAG = arg('tag')
const BEFORE = arg('before')
const OUT = join(ROOT, 'checks', 'data', 'audit')
const REPORTS = join(ROOT, 'checks', 'reports', 'evidence-detection')
const B = 2000
const SEED = 20261219

function rng(seed) {
  let a = seed >>> 0
  return () => { a = (a + 0x6d2b79f5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296 }
}
const r4 = (x) => (Number.isFinite(x) ? Math.round(x * 10000) / 10000 : null)
const mean = (xs) => (xs.length ? xs.reduce((s, x) => s + x, 0) / xs.length : null)
const sum = (xs) => xs.reduce((s, x) => s + x, 0)
const count = (xs, f) => xs.filter(f).length
const tally = (xs, f) => xs.reduce((m, x) => { const k = f(x); m[k] = (m[k] || 0) + 1; return m }, {})
function quantile(sorted, q) {
  if (!sorted.length) return null
  const pos = (sorted.length - 1) * q, lo = Math.floor(pos), hi = Math.ceil(pos)
  return sorted[lo] + (sorted[hi] - sorted[lo]) * (pos - lo)
}
const median = (xs) => quantile([...xs].sort((a, b) => a - b), 0.5)
function ranks(values) {
  const ix = values.map((v, i) => [v, i]).sort((a, b) => a[0] - b[0])
  const r = new Array(values.length)
  for (let i = 0; i < ix.length;) {
    let j = i
    while (j + 1 < ix.length && ix[j + 1][0] === ix[i][0]) j++
    const avg = (i + j) / 2 + 1
    for (let t = i; t <= j; t++) r[ix[t][1]] = avg
    i = j + 1
  }
  return r
}
function auc(a, b) {
  if (!a.length || !b.length) return null
  const r = ranks([...a, ...b])
  return (sum(r.slice(0, a.length)) - (a.length * (a.length + 1)) / 2) / (a.length * b.length)
}
function spearman(xs, ys) {
  const rx = ranks(xs), ry = ranks(ys)
  const mx = mean(rx), my = mean(ry)
  let sxy = 0, sxx = 0, syy = 0
  for (let i = 0; i < xs.length; i++) { const a = rx[i] - mx, b = ry[i] - my; sxy += a * b; sxx += a * a; syy += b * b }
  return sxx && syy ? sxy / Math.sqrt(sxx * syy) : null
}
// Percentile bootstrap, resampling within each group; stat(peerRows, aecRows).
function boot(stat, peer, aec) {
  const rand = rng(SEED), out = []
  const draw = (xs) => { const o = new Array(xs.length); for (let i = 0; i < xs.length; i++) o[i] = xs[Math.floor(rand() * xs.length)]; return o }
  for (let b = 0; b < B; b++) { const v = stat(draw(peer), draw(aec)); if (Number.isFinite(v)) out.push(v) }
  out.sort((a, b) => a - b)
  return [r4(out[Math.floor(0.025 * out.length)]), r4(out[Math.min(out.length - 1, Math.floor(0.975 * out.length))])]
}
function shape(xs) {
  const s = xs.filter(Number.isFinite).sort((a, b) => a - b)
  return { n: s.length, p10: r4(quantile(s, 0.1)), p25: r4(quantile(s, 0.25)), median: r4(quantile(s, 0.5)), p75: r4(quantile(s, 0.75)), p90: r4(quantile(s, 0.9)), mean: r4(mean(s)) }
}
const bins = (xs) => ({
  'exactly 0': count(xs, (x) => x === 0), '(0, 0.25)': count(xs, (x) => x > 0 && x < 0.25), '[0.25, 0.5)': count(xs, (x) => x >= 0.25 && x < 0.5),
  '[0.5, 0.75)': count(xs, (x) => x >= 0.5 && x < 0.75), '[0.75, 1)': count(xs, (x) => x >= 0.75 && x < 1), 'exactly 1': count(xs, (x) => x === 1),
})

// ── Rows ─────────────────────────────────────────────────────────────────────
const shards = (prefix) => readdirSync(OUT).filter((f) => f.startsWith(`${prefix}.shard-`))
  .flatMap((f) => readFileSync(join(OUT, f), 'utf8').split('\n').filter((l) => l.trim()).map((l) => JSON.parse(l)))
function rowsOf(tag) {
  const seen = new Set()
  const aec = shards(`argument-${tag}`).filter((d) => d.id.startsWith('aec:') && !seen.has(d.textSha) && seen.add(d.textSha))
  const peer = shards(`argument-${tag}-peer`).filter((d) => d.id.startsWith('peer:'))
  const el = (xs) => xs.filter((d) => d.argument.eligible !== false)
  return { aec: el(aec), peer: el(peer), all: { aec: aec.length, peer: peer.length }, engine: aec[0]?.engine ?? null }
}

// The three measures, each oriented so higher reads better.
// The argument's share is over the key claims that can hold or fail; a
// document whose key claims are all advice with no study has none (null).
const argShare = (d) => { const a = d.argument; const den = a.n - (a.a || 0); return den > 0 ? a.s / den : null }
const MEASURES = {
  argument: argShare,
  background: (d) => (d.background.rate == null ? null : 1 - d.background.rate),
  legacy: (d) => d.legacy.score,
}
// Diagnostics, read only with --diagnostics (added at Part 5, deciding nothing):
//   claims  the share of all claims, key and context together, that hold
//           (advice with no study left out of both counts)
//   lead    the same share as the brief shows it from Dec. 20 (the run's
//           claim counts: method-only claims left out, as they are not judged)
const DIAGNOSTICS = {
  lead: (d) => (d.counts && d.counts.claims > 0 ? (d.counts.claims - d.counts.flagged) / d.counts.claims : null),
  claims: (d) => {
    const a = d.argument, b = d.background
    const judged = (a.n - (a.a || 0)) + (b.claims || 0)
    return judged > 0 ? (a.s + (b.claims - b.notClear)) / judged : null
  },
}
const valuesOf = (rows, f) => rows.map(f).filter((x) => x != null && Number.isFinite(x))
function aucOf(name, peer, aec) {
  const f = MEASURES[name] || DIAGNOSTICS[name]
  const a = valuesOf(peer, f), b = valuesOf(aec, f)
  return { auc: r4(auc(a, b)), interval: boot((p, q) => auc(valuesOf(p, f), valuesOf(q, f)), peer, aec), peer: a.length, aec: b.length, excluded: { peer: peer.length - a.length, aec: aec.length - b.length } }
}
// The same documents in two runs: resample ids within each group; the change in AUC.
function pairedChange(name, now, before) {
  const f = MEASURES[name]
  const join = (xs, ys) => { const m = new Map(ys.map((d) => [d.id, d])); return xs.filter((d) => m.has(d.id)).map((d) => [d, m.get(d.id)]) }
  const P = join(now.peer, before.peer), A = join(now.aec, before.aec)
  const stat = (p, a) => {
    const now1 = auc(valuesOf(p.map((x) => x[0]), f), valuesOf(a.map((x) => x[0]), f))
    const bef1 = auc(valuesOf(p.map((x) => x[1]), f), valuesOf(a.map((x) => x[1]), f))
    return now1 - bef1
  }
  return { change: r4(stat(P, A)), interval: boot(stat, P, A), paired: { peer: P.length, aec: A.length } }
}

function distribution(rows) {
  const sh = valuesOf(rows, argShare)
  const keys = rows.flatMap((d) => d.key)
  const out = {
    documents: rows.length,
    share: { ...shape(sh), bins: bins(sh), zeroOfN: r4(count(sh, (x) => x === 0) / sh.length), noShare: rows.length - sh.length },
    background: shape(valuesOf(rows, (d) => d.background.rate)),
    legacy: shape(valuesOf(rows, (d) => d.legacy.score)),
    flagRate: shape(valuesOf(rows, (d) => d.legacy.flagRate)),
    keyClaims: { total: keys.length, perDocument: shape(rows.map((d) => d.argument.n)), held: r4(count(keys, (k) => k[2]) / keys.length) },
  }
  if (rows.some((d) => d.argument.a != null)) out.keyClaims.adviceNoStudy = { claims: sum(rows.map((d) => d.argument.a || 0)), documents: count(rows, (d) => (d.argument.a || 0) > 0), allAdvice: count(rows, (d) => d.argument.n > 0 && d.argument.a === d.argument.n) }
  // Held among key claims, by function (field 10).
  out.keyClaims.heldByFunction = Object.fromEntries(Object.entries(tally(keys, (k) => k[10])).map(([fn, n]) => [fn, { claims: n, held: r4(count(keys.filter((k) => k[10] === fn), (k) => k[2]) / n) }]))
  return out
}

// ── Sentence moves between two runs ──────────────────────────────────────────
const RANK = { unsourced: 0, anecdotal: 1, secondary: 2, primary: 3, 'peer-reviewed': 4, internal: 1, 'self-reported': 2, 'third-party': 3, audited: 4, anonymous: 1, named: 2, documented: 3, verified: 4, asserted: 1, linked: 2, cited: 3 }
const rankOf = (key, rubric) => (key === 'primary' && rubric === 'general' ? 4 : RANK[key] ?? null)
const TIER = { hedged: 1, measured: 2, confident: 3, certain: 4 }
function sentences(tag) {
  const file = join(OUT, `sentences-${tag}.jsonl`)
  if (!existsSync(file)) return null
  return new Map(readFileSync(file, 'utf8').trim().split('\n').map((l) => JSON.parse(l)).filter((r) => r.status === 'ok').map((r) => [r.id, r]))
}
function moves(tag, before, rubricOf) {
  const out = {}
  for (const [label, suffix] of [['aec', ''], ['peer', '-peer']]) {
    const A = sentences(`${before}${suffix}`), Bm = sentences(`${tag}${suffix}`)
    if (!A || !Bm) { out[label] = null; continue }
    const m = { documents: 0, documentsChanged: 0, sentences: 0, mismatched: 0, rungUp: 0, rungDown: 0, tierChanged: 0, flagAdded: 0, flagRemoved: 0, flagChanged: 0, overreachAdded: 0, overreachRemoved: 0, flagsBefore: 0, flagsAfter: 0, byFlag: {} }
    for (const [id, b] of Bm) {
      if (label === 'aec' && !id.startsWith('aec:')) continue
      const a = A.get(id)
      if (!a) continue
      m.documents++
      if (a.s.length !== b.s.length) { m.mismatched++; continue }
      let changed = false
      for (let i = 0; i < a.s.length; i++) {
        const [, t1, r1, f1, o1] = a.s[i]
        const [, t2, r2, f2, o2] = b.s[i]
        m.sentences++
        const rub = rubricOf.get(id)
        if (r1 !== r2) { changed = true; (rankOf(r2, rub) > rankOf(r1, rub) ? m.rungUp++ : m.rungDown++) }
        if (t1 !== t2) { changed = true; m.tierChanged++ }
        if (f1) m.flagsBefore++
        if (f2) m.flagsAfter++
        if (f1 !== f2) {
          changed = true
          if (!f1) m.flagAdded++; else if (!f2) m.flagRemoved++; else m.flagChanged++
          const k = `${f1 || 'none'} → ${f2 || 'none'}`
          m.byFlag[k] = (m.byFlag[k] || 0) + 1
        }
        if (!o1 && o2) { changed = true; m.overreachAdded++ }
        if (o1 && !o2) { changed = true; m.overreachRemoved++ }
      }
      if (changed) m.documentsChanged++
    }
    out[label] = m
  }
  return out
}

// ── Structure (Part 0) ───────────────────────────────────────────────────────
// The composite: the mean of each measure's percentile rank in the pooled
// population, directions fixed before the run (deeper, narrower, more grounded
// reads as a paper). Shape alone leaves the leaf ratio out.
const STRUCT = {
  depth: (d) => d.structure.depth,
  meanDepth: (d) => d.structure.meanDepth,
  narrowness: (d) => (d.structure.branchingShare == null ? null : 1 - d.structure.branchingShare),
  branching: (d) => d.structure.branching,
  leafRatio: (d) => d.structure.leafRatio,
  markerRate: (d) => d.structure.markerRate,
}
// Aligned with rows by position (a bootstrap resample repeats documents).
function composite(rows, parts) {
  const out = new Array(rows.length).fill(0)
  for (const p of parts) {
    const r = ranks(rows.map((d) => STRUCT[p](d) ?? 0))
    for (let i = 0; i < rows.length; i++) out[i] += r[i] / rows.length / parts.length
  }
  return out
}
function structureRead(cur) {
  const rows = [...cur.peer.map((d) => ({ ...d, __g: 'peer' })), ...cur.aec.map((d) => ({ ...d, __g: 'aec' }))].filter((d) => d.structure && d.structure.statements > 0)
  const P = rows.filter((d) => d.__g === 'peer'), A = rows.filter((d) => d.__g === 'aec')
  const aucBy = (f) => ({ auc: r4(auc(valuesOf(P, f), valuesOf(A, f))), interval: boot((p, a) => auc(valuesOf(p, f), valuesOf(a, f)), P, A) })
  const measures = Object.fromEntries(Object.entries(STRUCT).map(([k, f]) => [k, { ...aucBy(f), peer: shape(valuesOf(P, f)), aec: shape(valuesOf(A, f)) }]))
  // The composites are ranked within each resample's pooled rows, so the interval re-ranks.
  const compAuc = (parts) => (p, a) => { const c = composite([...p, ...a], parts); return auc(c.slice(0, p.length), c.slice(p.length)) }
  const three = ['depth', 'narrowness', 'leafRatio'], shapeOnly = ['depth', 'narrowness']
  const composites = {
    threeMeasures: { parts: three, auc: r4(compAuc(three)(P, A)), interval: boot(compAuc(three), P, A) },
    shapeOnly: { parts: shapeOnly, auc: r4(compAuc(shapeOnly)(P, A)), interval: boot(compAuc(shapeOnly), P, A) },
  }
  // Against the background rate (not holding): pooled and within each corpus.
  const bg = (d) => d.background.rate
  const withBg = rows.filter((d) => bg(d) != null)
  // The composite is ranked once in the pooled population and carried on each row, so resampling keeps it fixed.
  const c3 = composite(withBg, three)
  const withC = withBg.map((d, i) => ({ ...d, __c: c3[i] }))
  const corr = (xs, f) => r4(spearman(xs.map(f), xs.map(bg)))
  const corrBoot = (f, xs) => { const rand = rng(SEED), out = []; for (let b = 0; b < B; b++) { const o = []; for (let i = 0; i < xs.length; i++) o.push(xs[Math.floor(rand() * xs.length)]); const v = spearman(o.map(f), o.map(bg)); if (Number.isFinite(v)) out.push(v) } out.sort((a, b) => a - b); return [r4(out[Math.floor(0.025 * out.length)]), r4(out[Math.min(out.length - 1, Math.floor(0.975 * out.length))])] }
  const compF = (d) => d.__c
  const background = {
    composite: { pooled: corr(withC, compF), interval: corrBoot(compF, withC), peer: corr(withC.filter((d) => d.__g === 'peer'), compF), aec: corr(withC.filter((d) => d.__g === 'aec'), compF) },
    ...Object.fromEntries(Object.entries(STRUCT).map(([k, f]) => { const xs = withBg.filter((d) => f(d) != null); return [k, { pooled: corr(xs, f), peer: corr(xs.filter((d) => d.__g === 'peer'), f), aec: corr(xs.filter((d) => d.__g === 'aec'), f) }] })),
  }
  // Does structure add to the background? An unfitted rank average of the two.
  const bgComb = (p0, a0) => { const p = p0.filter((d) => bg(d) != null), a = a0.filter((d) => bg(d) != null); const all = [...p, ...a]; const c = composite(all, three); const rb = ranks(all.map((d) => 1 - bg(d))); const m = all.map((d, i) => (c[i] + rb[i] / all.length) / 2); return auc(m.slice(0, p.length), m.slice(p.length)) }
  const sizeF = (d) => Math.log(d.judged)
  const size = { judged: { peer: shape(P.map((d) => d.judged)), aec: shape(A.map((d) => d.judged)) }, depthVsLnJudged: r4(spearman(rows.map(STRUCT.depth), rows.map(sizeF))), compositeVsLnJudged: (() => { const c = composite(rows, three); return r4(spearman(c, rows.map(sizeF))) })() }
  // Within size: documents in the judged-sentence range both corpora share, by quintile of the pooled range.
  const lo = Math.max(quantile(P.map((d) => d.judged).sort((a, b) => a - b), 0.05), quantile(A.map((d) => d.judged).sort((a, b) => a - b), 0.05))
  const hi = Math.min(quantile(P.map((d) => d.judged).sort((a, b) => a - b), 0.95), quantile(A.map((d) => d.judged).sort((a, b) => a - b), 0.95))
  const mid = rows.filter((d) => d.judged >= lo && d.judged <= hi)
  const cm = composite(mid, three)
  size.overlapRange = { judged: [lo, hi], peer: count(mid, (d) => d.__g === 'peer'), aec: count(mid, (d) => d.__g === 'aec'), compositeAUC: r4(auc(cm.filter((_, i) => mid[i].__g === 'peer'), cm.filter((_, i) => mid[i].__g === 'aec'))), depthAUC: r4(auc(valuesOf(mid.filter((d) => d.__g === 'peer'), STRUCT.depth), valuesOf(mid.filter((d) => d.__g === 'aec'), STRUCT.depth))) }
  // Diagnostics added after Part 0's first reading (they do not decide P18): size alone, connective
  // density alone, shape with heading numbers ignored, shape from connectives alone, shape within the size overlap.
  const per100 = (d) => (100 * (d.structure.counts.premiseStart + d.structure.counts.conclusionStart + d.structure.counts.internal)) / d.structure.statements
  const variantAuc = (v) => { if (!rows.every((d) => d.structure.variants?.[v])) return null; const vr = (d) => ({ ...d, structure: { ...d.structure, ...d.structure.variants[v] } }); const p = P.map(vr), a = A.map(vr); return { shapeOnly: r4(compAuc(shapeOnly)(p, a)), depth: r4(auc(p.map((d) => d.structure.depth), a.map((d) => d.structure.depth))), meanDepth: r4(auc(p.map((d) => d.structure.meanDepth), a.map((d) => d.structure.meanDepth))), narrowness: r4(auc(valuesOf(p, STRUCT.narrowness), valuesOf(a, STRUCT.narrowness))), threeMeasures: r4(compAuc(three)(p, a)) } }
  const midP = rows.filter((d) => d.__g === 'peer' && d.judged >= lo && d.judged <= hi), midA = rows.filter((d) => d.__g === 'aec' && d.judged >= lo && d.judged <= hi)
  const afterwards = {
    sizeAUC: { judged: r4(auc(P.map((d) => d.judged), A.map((d) => d.judged))), withinOverlap: r4(auc(midP.map((d) => d.judged), midA.map((d) => d.judged))) },
    connectivesPer100: { auc: r4(auc(P.map(per100), A.map(per100))), peer: shape(P.map(per100)), aec: shape(A.map(per100)) },
    numberedHeadingsAUC: r4(auc(P.map((d) => d.structure.counts.numbered), A.map((d) => d.structure.counts.numbered))),
    shapeOnlyWithinOverlap: r4(compAuc(shapeOnly)(midP, midA)),
    variants: { flatHeadings: variantAuc('flatHeadings'), connectivesOnly: variantAuc('connectivesOnly') },
  }
  const diag = (xs) => ({ headings: shape(xs.map((d) => d.structure.counts.headings)), numbered: shape(xs.map((d) => d.structure.counts.numbered)), premiseStart: shape(xs.map((d) => d.structure.counts.premiseStart)), conclusionStart: shape(xs.map((d) => d.structure.counts.conclusionStart)), internal: shape(xs.map((d) => d.structure.counts.internal)), noHeading: r4(count(xs, (d) => d.structure.counts.headings === 0) / xs.length), depthOne: r4(count(xs, (d) => d.structure.depth <= 1) / xs.length) })
  return {
    documents: { peer: P.length, aec: A.length },
    measures, composites,
    backgroundAUC: aucOf('background', P, A),
    backgroundPlusStructure: { auc: r4(bgComb(P, A)), interval: boot(bgComb, P, A) },
    correlationWithBackground: background,
    size, diagnostics: { peer: diag(P), aec: diag(A) }, addedAfterFirstReading: afterwards,
  }
}

// ── Peer breakdown by design ─────────────────────────────────────────────────
function byDesign(cur) {
  const groups = tally(cur.peer, (d) => d.design?.design ?? 'n/a')
  return Object.fromEntries(Object.entries(groups).sort((a, b) => b[1] - a[1]).map(([g, n]) => {
    const xs = cur.peer.filter((d) => (d.design?.design ?? 'n/a') === g)
    return [g, { papers: n, argumentAUC: r4(auc(valuesOf(xs, argShare), valuesOf(cur.aec, argShare))), shareMedian: r4(median(valuesOf(xs, argShare))), backgroundAUC: r4(auc(valuesOf(xs, MEASURES.background), valuesOf(cur.aec, MEASURES.background))) }]
  }))
}

// ── Read ─────────────────────────────────────────────────────────────────────
const cur = rowsOf(TAG)
const report = {
  _comment: `Evidence-detection change set, ${PART}: peer-reviewed against AEC (scripts/detection-read.mjs). No text.`,
  part: PART, tag: TAG, before: BEFORE, engine: cur.engine,
  population: { aecWithArgument: cur.aec.length, peerWithArgument: cur.peer.length, rows: cur.all },
  auc: Object.fromEntries(Object.keys(MEASURES).map((k) => [k, aucOf(k, cur.peer, cur.aec)])),
  distribution: { peer: distribution(cur.peer), aec: distribution(cur.aec) },
  peerByDesign: byDesign(cur),
}
// The argument and the background on the same documents: which separates better (P17).
{
  const both = (d) => argShare(d) != null && d.background.rate != null
  const P = cur.peer.filter(both), A = cur.aec.filter(both)
  const st = (p, a) => auc(p.map(MEASURES.background), a.map(MEASURES.background)) - auc(p.map(argShare), a.map(argShare))
  report.backgroundMinusArgument = { documents: { peer: P.length, aec: A.length }, difference: r4(st(P, A)), interval: boot(st, P, A) }
}
if (BEFORE) {
  const bef = rowsOf(BEFORE)
  const rubricOf = new Map([...cur.aec, ...cur.peer].map((d) => [d.id, d.rubric]))
  report.beforeEngine = bef.engine
  report.aucBefore = Object.fromEntries(Object.keys(MEASURES).map((k) => [k, aucOf(k, bef.peer, bef.aec)]))
  report.change = Object.fromEntries(Object.keys(MEASURES).map((k) => [k, pairedChange(k, cur, bef)]))
  report.distributionBefore = { peer: distribution(bef.peer), aec: distribution(bef.aec) }
  report.sentenceMoves = moves(TAG, BEFORE, rubricOf)
}
if (process.argv.includes('--structure')) report.structure = structureRead(cur)
if (process.argv.includes('--diagnostics')) report.diagnostics = Object.fromEntries(Object.keys(DIAGNOSTICS).map((k) => [k, aucOf(k, cur.peer, cur.aec)]))
mkdirSync(REPORTS, { recursive: true })
writeFileSync(join(REPORTS, `${PART}.json`), JSON.stringify(report, null, 1) + '\n')
const line = (o) => Object.fromEntries(Object.entries(o).map(([k, v]) => [k, [v.auc, v.interval]]))
console.log(JSON.stringify({ part: PART, auc: line(report.auc), ...(BEFORE ? { before: line(report.aucBefore), change: Object.fromEntries(Object.entries(report.change).map(([k, v]) => [k, [v.change, v.interval]])) } : {}), bgMinusArg: report.backgroundMinusArgument, ...(report.structure ? { structure: { composites: report.structure.composites, depth: report.structure.measures.depth.auc, narrowness: report.structure.measures.narrowness.auc, leaf: report.structure.measures.leafRatio.auc, corr: report.structure.correlationWithBackground.composite } } : {}) }, null, 1))
