// Reads a corpus run's gap rows (gap-score Part D; design-ceilings Part G) and
// writes the counts the session log and the completion report quote. No text:
// ids, counts, gaps.
//
//   node scripts/gap-read.mjs --tag dc-G --shipped ed-lead
//
// --tag      the run whose argument rows carry `gap` (scripts/sentence-baseline.mjs)
// --shipped  the run whose rows hold the retired shares as shipped (cc9b745)
//
// Every AUC is the probability that a random firm report reads worse than a
// random peer paper, ties counted half: worse is a larger gap, or a smaller
// share. Intervals are percentile bootstraps, 2,000 resamples within each
// group, seed 20261220; a paired comparison resamples documents and reads both
// measures on each draw. AEC reports are deduplicated by text.
import { readFileSync, readdirSync, writeFileSync, mkdirSync } from 'node:fs'
import { join } from 'node:path'
import { ROOT } from '../checks/lib/corpus.mjs'
import { listDocuments } from './audit-corpus.mjs'
// Wilson 95% interval (as in design-validate.mjs, which runs on import).
function wilson(k, n, z = 1.96) {
  if (!n) return [null, null]
  const p = k / n, d = 1 + z * z / n
  const c = (p + z * z / (2 * n)) / d, h = (z * Math.sqrt(p * (1 - p) / n + z * z / (4 * n * n))) / d
  return [Math.round((c - h) * 1000) / 1000, Math.round((c + h) * 1000) / 1000]
}

const arg = (name, dflt = null) => { const i = process.argv.indexOf(`--${name}`); return i < 0 ? dflt : process.argv[i + 1] }
const TAG = arg('tag', 'dc-G')
const SHIPPED = arg('shipped', 'ed-lead')
const OUT = join(ROOT, 'checks', 'data', 'audit')
const REPORTS = join(ROOT, 'checks', 'reports', 'design-ceilings')
const B = 2000
const SEED = 20261220

function rng(seed) {
  let a = seed >>> 0
  return () => { a = (a + 0x6d2b79f5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296 }
}
const r3 = (x) => (Number.isFinite(x) ? Math.round(x * 1000) / 1000 : null)
const r4 = (x) => (Number.isFinite(x) ? Math.round(x * 10000) / 10000 : null)
const sum = (xs) => xs.reduce((s, x) => s + x, 0)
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
// P(a random peer value > a random AEC value), ties half: values oriented so higher reads better.
function auc(a, b) {
  if (!a.length || !b.length) return null
  const r = ranks([...a, ...b])
  return (sum(r.slice(0, a.length)) - (a.length * (a.length + 1)) / 2) / (a.length * b.length)
}
function boot(stat, peer, aec) {
  const rand = rng(SEED), out = []
  const draw = (xs) => { const o = new Array(xs.length); for (let i = 0; i < xs.length; i++) o[i] = xs[Math.floor(rand() * xs.length)]; return o }
  for (let b = 0; b < B; b++) { const v = stat(draw(peer), draw(aec)); if (Number.isFinite(v)) out.push(v) }
  out.sort((a, b) => a - b)
  return [r4(out[Math.floor(0.025 * out.length)]), r4(out[Math.min(out.length - 1, Math.floor(0.975 * out.length))])]
}
const quantile = (s, q) => { if (!s.length) return null; const p = (s.length - 1) * q, lo = Math.floor(p), hi = Math.ceil(p); return s[lo] + (s[hi] - s[lo]) * (p - lo) }
const tally = (xs, f) => xs.reduce((m, x) => { const k = f(x); m[k] = (m[k] || 0) + 1; return m }, {})
const sortKeys = (o) => Object.fromEntries(Object.entries(o).sort((a, b) => (Number(a[0]) - Number(b[0])) || String(a[0]).localeCompare(String(b[0]))))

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
const shipped = rowsOf(SHIPPED)
const meta = new Map(listDocuments().map((d) => [d.id, d]))

// The measures, each oriented so higher reads better.
const worstOf = (v) => (d) => (d.gap?.[v]?.st ? -d.gap[v].worst : null)
const medianOf = (v) => (d) => (d.gap?.[v]?.st ? -d.gap[v].med : null)
const leadShare = (d) => (d.argument?.eligible !== false && d.counts && d.counts.claims > 0 ? (d.counts.claims - d.counts.flagged) / d.counts.claims : null)
const argShare = (d) => { const a = d.argument; if (!a || a.eligible === false) return null; const den = a.n - (a.a || 0); return den > 0 ? a.s / den : null }
const vals = (rows, f) => rows.map(f).filter((x) => x != null && Number.isFinite(x))
function aucOf(f, peer, aec) {
  const a = vals(peer, f), b = vals(aec, f)
  return { auc: r4(auc(a, b)), interval: boot((p, q) => auc(vals(p, f), vals(q, f)), peer, aec), peer: a.length, aec: b.length }
}
// Two measures on the same documents: the worst gap from this run, a share
// from the shipped run, joined by id; documents with both.
function paired(fNow, fShip) {
  const join = (xs, ys) => { const m = new Map(ys.map((d) => [d.id, d])); return xs.filter((d) => m.has(d.id)).map((d) => [d, m.get(d.id)]).filter(([x, y]) => fNow(x) != null && fShip(y) != null) }
  const P = join(now.peer, shipped.peer), A = join(now.aec, shipped.aec)
  const one = (p, a, side, f) => auc(p.map((x) => f(x[side])), a.map((x) => f(x[side])))
  const stat = (p, a) => one(p, a, 0, fNow) - one(p, a, 1, fShip)
  return {
    documents: { peer: P.length, aec: A.length },
    gap: r4(one(P, A, 0, fNow)), share: r4(one(P, A, 1, fShip)),
    difference: r4(stat(P, A)), interval: boot(stat, P, A),
  }
}

// ── The run ──────────────────────────────────────────────────────────────────
const VARIANTS = Object.keys(now.aec.find((d) => d.gap)?.gap || {}).filter((k) => k !== 'tally' && k !== 'scored' && k !== 'supports')
const near = (g) => (g.axis === 'a' ? g.worst >= g.max : g.worst >= g.max - 1)
function reading(v, rows) {
  const withGap = rows.filter((d) => d.gap)
  const ok = withGap.filter((d) => d.gap[v].st)
  const worst = ok.map((d) => d.gap[v].worst)
  const s = [...worst].sort((a, b) => a - b)
  const nearMax = ok.filter((d) => near(d.gap[v])).length
  return {
    documents: withGap.length,
    interpretable: ok.length,
    coverage: r3(ok.length / withGap.length),
    notInterpretable: tally(withGap.filter((d) => !d.gap[v].st), (d) => d.gap[v].why),
    worst: { distribution: sortKeys(tally(ok, (d) => `${d.gap[v].worst}/${d.gap[v].max}`)), median: quantile(s, 0.5), p25: quantile(s, 0.25), p75: quantile(s, 0.75) },
    worstAxis: tally(ok, (d) => (d.gap[v].axis === 'a' ? 'advice' : 'claim')),
    medianKeyGap: { distribution: sortKeys(tally(ok, (d) => d.gap[v].med)), median: quantile(ok.map((d) => d.gap[v].med).sort((a, b) => a - b), 0.5) },
    nearMax: { k: nearMax, n: ok.length, share: r3(nearMax / ok.length), interval: wilson(nearMax, ok.length).map(r3), overAll: { k: nearMax, n: withGap.length, share: r3(nearMax / withGap.length) } },
    keyClaimGaps: sortKeys(tally(ok.flatMap((d) => d.gap[v].keys), (k) => `${k[1] === 'a' ? 'advice' : 'claim'} ${k[0]}`)),
  }
}
const readings = Object.fromEntries(VARIANTS.map((v) => [v, { aec: reading(v, now.aec), peer: reading(v, now.peer) }]))

// P2: where the steps come from (every scored claim, AEC, primary).
const designOf = (src, sd) => (src === 'design_unknown' || src === 'self' ? 'unknown' : src === 'none' || src == null || src === 'null' ? 'none' : sd || 'unknown')
const ASSERT = { D: 'describe', A: 'associate', G: 'change', C: 'cause', w: 'weak advice', s: 'strong advice' }
function cells(rows) {
  const t = {}
  for (const d of rows) {
    if (!d.gap?.tally) continue
    for (const [key, [n, steps, over]] of Object.entries(d.gap.tally)) {
      const [as, rest] = key.split('|')
      const [src, sd] = rest.split(':')
      const k = `${ASSERT[as]} | ${designOf(src, sd === '-' ? null : sd)}`
      const e = (t[k] ||= { claims: 0, steps: 0, withGap: 0 })
      e.claims += n; e.steps += steps; e.withGap += over
    }
  }
  const all = sum(Object.values(t).map((e) => e.steps))
  return Object.entries(t).sort((a, b) => b[1].steps - a[1].steps).map(([k, e]) => ({ cell: k, ...e, steps: r3(e.steps), shareOfSteps: r3(e.steps / all) }))
}
function keyCells(rows) {
  const t = {}
  for (const d of rows) {
    if (!d.gap?.primary?.st) continue
    for (const k of d.gap.primary.keys) {
      const c = `${ASSERT[k[2]]} | ${designOf(k[4], k[5])}`
      const e = (t[c] ||= { claims: 0, steps: 0, withGap: 0 })
      e.claims++; e.steps += k[0]; if (k[0] > 0) e.withGap++
    }
  }
  const all = sum(Object.values(t).map((e) => e.steps))
  return Object.entries(t).sort((a, b) => b[1].steps - a[1].steps).map(([k, e]) => ({ cell: k, ...e, steps: r3(e.steps), shareOfSteps: r3(e.steps / all) }))
}

// By document type (the standard each was held to) and publisher class (the
// manifest's segment), primary reading.
function groups(rows, keyOf) {
  const by = {}
  for (const d of rows) if (d.gap) (by[keyOf(d)] ||= []).push(d)
  return Object.fromEntries(Object.entries(by).sort((a, b) => b[1].length - a[1].length).map(([k, xs]) => {
    const ok = xs.filter((d) => d.gap.primary.st)
    const s = ok.map((d) => d.gap.primary.worst).sort((a, b) => a - b)
    return [k, {
      documents: xs.length, interpretable: ok.length,
      worst: sortKeys(tally(ok, (d) => d.gap.primary.worst)), median: quantile(s, 0.5),
      nearMax: r3(ok.filter((d) => near(d.gap.primary)).length / (ok.length || 1)),
      design: tally(xs, (d) => d.gap.primary.design),
    }]
  }))
}

// The design that sets the worst claim's ceiling, AEC, primary.
const worstSource = tally(now.aec.filter((d) => d.gap?.primary?.st), (d) => `${ASSERT[d.gap.primary.as]} | ${designOf(d.gap.primary.src, d.gap.primary.sd)}`)

const report = {
  _comment: 'Design ceilings Part G: the gap over the corpus (scripts/gap-read.mjs). Counts only, no text.',
  tag: TAG, shipped: SHIPPED, seed: SEED, bootstrap: B,
  engine: now.aec[0]?.engine ?? null,
  rows: { aec: now.aec.length, peer: now.peer.length, aecWithGap: now.aec.filter((d) => d.gap).length },
  readings,
  p2: { allClaims: cells(now.aec).slice(0, 25), keyClaims: keyCells(now.aec).slice(0, 20), worstClaim: Object.fromEntries(Object.entries(worstSource).sort((a, b) => b[1] - a[1])) },
  p4: {
    auc: {
      worstGap: aucOf(worstOf('primary'), now.peer, now.aec),
      medianKeyGap: aucOf(medianOf('primary'), now.peer, now.aec),
      leadAsShipped: aucOf(leadShare, shipped.peer, shipped.aec),
      argumentAsShipped: aucOf(argShare, shipped.peer, shipped.aec),
      leadThisRun: aucOf(leadShare, now.peer, now.aec),
    },
    paired: { lead: paired(worstOf('primary'), leadShare), argument: paired(worstOf('primary'), argShare) },
    variants: Object.fromEntries(VARIANTS.map((v) => [v, aucOf(worstOf(v), now.peer, now.aec)])),
  },
  design: Object.fromEntries([['aec', now.aec], ['peer', now.peer]].map(([k, rows]) => {
    const xs = rows.filter((d) => d.designRead)
    const share = (f) => { const n = xs.filter(f).length; return { k: n, n: xs.length, share: r3(n / xs.length), interval: wilson(n, xs.length).map(r3) } }
    const det = xs.filter((d) => d.designRead.status === 'determined')
    return [k, {
      status: tally(xs, (d) => d.designRead.status),
      undetermined: share((d) => d.designRead.status === 'design_undetermined'),
      noDesignSentence: share((d) => d.designRead.bearing === 0),
      determinedByClass: Object.fromEntries(Object.entries(tally(det, (d) => d.designRead.class)).sort((a, b) => b[1] - a[1])),
      studiesPerDetermined: tally(det, (d) => (d.designRead.studies || []).filter((s) => s[1] >= 0.7).length || 1),
      withAssumption: det.filter((d) => (d.designRead.studies || []).some((s) => s[0] === 'quasi_experimental' && s[3])).length,
    }]
  })),
  supports: Object.fromEntries([['aec', now.aec], ['peer', now.peer]].map(([k, rows]) => {
    const t = {}
    for (const d of rows) for (const [key, n] of Object.entries(d.gap?.supports || {})) t[key] = (t[key] || 0) + n
    const bySource = {}
    for (const [key, n] of Object.entries(t)) { const src = key.split(':')[1]; bySource[src] = (bySource[src] || 0) + n }
    return [k, { bySource: Object.fromEntries(Object.entries(bySource).sort((a, b) => b[1] - a[1])), byBasisAndSource: Object.fromEntries(Object.entries(t).sort((a, b) => b[1] - a[1])) }]
  })),
  byDocumentType: groups(now.aec, (d) => d.rubric || 'unknown'),
  byPublisherClass: groups(now.aec, (d) => meta.get(d.id)?.segment || 'unknown'),
  peerByDocumentType: groups(now.peer, (d) => d.rubric || 'unknown'),
  claimCounts: {
    methodStatements: { aec: sum(now.aec.map((d) => d.designRead?.methodStatements || 0)), peer: sum(now.peer.map((d) => d.designRead?.methodStatements || 0)) },
    claimsThisRun: { aec: sum(now.aec.map((d) => d.counts?.claims || 0)), peer: sum(now.peer.map((d) => d.counts?.claims || 0)) },
    claimsShipped: { aec: sum(shipped.aec.map((d) => d.counts?.claims || 0)), peer: sum(shipped.peer.map((d) => d.counts?.claims || 0)) },
    documentsWhoseCountMoved: { aec: (() => { const m = new Map(shipped.aec.map((d) => [d.id, d])); return now.aec.filter((d) => m.has(d.id) && m.get(d.id).counts?.claims !== d.counts?.claims).length })() },
  },
}
mkdirSync(REPORTS, { recursive: true })
writeFileSync(join(REPORTS, `partG-gap-${TAG}.json`), JSON.stringify(report, null, 1) + '\n')
console.log(JSON.stringify({ rows: report.rows, p1: readings.primary.aec.nearMax, coverage: [readings.primary.aec.coverage, readings.primary.peer.coverage], p4: report.p4.auc.worstGap, paired: report.p4.paired }))
