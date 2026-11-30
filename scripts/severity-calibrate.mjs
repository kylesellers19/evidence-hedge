// ─────────────────────────────────────────────────────────────────────────────
// Would a score that weighs severity land nearer what reviewers judged fair?
//
//   node --max-old-space-size=6144 scripts/severity-calibrate.mjs --rows <dir> --shard 1/8
//   …one process per shard (memory grows with the documents run, as in
//   audit-corpus.mjs), then:
//   node scripts/severity-calibrate.mjs --rows <dir> --report [--out <file.json>]
//
// Every document with a reviewer target (the targets scripts/score-calibrate.mjs
// uses: the reviewer's own fair score where the verdict gives a number, else
// the score shown at the review's baseline when the reviewer did not call it
// too low or too high) runs through the site's pipeline once, at this commit
// (audit-corpus.mjs siteRun). Each candidate rule then scores the same claims:
//
//   weight of a claim   C if central (severity.js: own result, reading, advice), else 1
//   loss of a claim     0 if it holds; else its weight × S (serious), 1 (moderate), M (minor)
//   score               10 × (1 − losses ÷ weights), less the whole-document
//                       penalty the engine gave, floor 1, cap 10, one decimal
//
// (1, 1, 1) is the adopted rule, and must equal the engine's own score on every
// document. Documents the engine does not score (fewer than 10 claims) are left
// out; the posture gate's fixed score is the same under every candidate.
// Reads gitignored data only and writes aggregates only.
// ─────────────────────────────────────────────────────────────────────────────

import { readFileSync, readdirSync, writeFileSync, appendFileSync, existsSync, mkdirSync } from 'node:fs'
import { join } from 'node:path'
import { ROOT } from '../checks/lib/corpus.mjs'
import { listDocuments, textOf, siteRun } from './audit-corpus.mjs'
import { validateText } from '../src/ingest/validateText.js'
import { CENTRAL_FUNCTIONS } from '../src/engine/severity.js'

const arg = (name, dflt = null) => { const i = process.argv.indexOf(`--${name}`); return i < 0 ? dflt : process.argv[i + 1] }
const OUT = arg('out')
const ROWS = arg('rows')
const REPORT = process.argv.includes('--report')
if (!ROWS) { console.error('--rows <dir> is required'); process.exit(1) }
const A = join(ROOT, 'checks', 'data', 'audit')

// ── Targets, as scripts/score-calibrate.mjs reads them ───────────────────────
const rd = (t) => readFileSync(join(A, `ledger-${t}.jsonl`), 'utf8').trim().split('\n').map((l) => JSON.parse(l)).filter((r) => r.status === 'ok' && (!r.mode || r.mode === 'upload'))
const base = new Map(rd('run1').map((r) => [r.id, r]))
const verdicts = new Map()
for (const f of readdirSync(join(A, 'reviews-run1')).filter((f) => f.endsWith('.jsonl')).sort()) {
  for (const l of readFileSync(join(A, 'reviews-run1', f), 'utf8').split('\n').filter(Boolean)) { try { const v = JSON.parse(l); verdicts.set(v.id, v) } catch {} }
}
const NUM = String.raw`(\d+(?:\.\d+)?)(?!\.?\d)`
const NOT_SCORE = String.raw`(?!\s*(?:%|points?|high|low|lines?|junk|of|claims|flags|words|times|x\b|pages|percent|per cent))`
const PATTERNS = [
  new RegExp(String.raw`(?:about|near|nearer|closer to|roughly|around|perhaps|maybe|at|be|is|sit nearer)\s+${NUM}\s*(?:to|-|–)\s*${NUM}${NOT_SCORE}`, 'gi'),
  new RegExp(String.raw`(?:about|near|nearer|closer to|roughly|around|perhaps|maybe|fairer at|fair at|would be)\s+${NUM}${NOT_SCORE}`, 'gi'),
  new RegExp(String.raw`${NUM}\s*(?:to|-|–)\s*${NUM}\s+on my read`, 'gi'),
  new RegExp(String.raw`${NUM}\s+on my read`, 'gi'),
]
const fairOf = (s) => { for (const re of PATTERNS) for (const m of String(s || '').matchAll(re)) { const a = Number(m[1]); const b = m[2] != null ? Number(m[2]) : a; if (a >= 1 && a <= 10 && b >= 1 && b <= 10) return (a + b) / 2 } return null }
const codes = (v) => (v?.codes || []).map((c) => c.code)
function targetOf(id) {
  const v = verdicts.get(id); const b = base.get(id)
  if (!v || !b) return null
  const stated = fairOf(v.fair)
  if (stated != null) return { target: stated, stated: true }
  if (codes(v).includes('LOW') || codes(v).includes('HIGH')) return null
  return { target: b.score, stated: false }
}

// ── Candidates (C, S, M) ─────────────────────────────────────────────────────
export const CANDIDATES = [
  ['flat (adopted)', 1, 1, 1],
  ['central ×1.5', 1.5, 1, 1],
  ['central ×2', 2, 1, 1],
  ['central ×3', 3, 1, 1],
  ['serious ×2', 1, 2, 1],
  ['serious ×3', 1, 3, 1],
  ['minor ×0.75', 1, 1, 0.75],
  ['central ×2, serious ×2', 2, 2, 1],
  ['central ×2, minor ×0.75', 2, 1, 0.75],
]
const round1 = (x) => Math.round(x * 10) / 10
function scoreUnder(claims, penalty, [, C, S, M]) {
  let weights = 0
  let losses = 0
  for (const c of claims) {
    const w = CENTRAL_FUNCTIONS.has(c.function) ? C : 1
    weights += w
    if (!c.severity) continue
    losses += w * (c.severity.level === 'serious' ? S : c.severity.level === 'minor' ? M : 1)
  }
  return round1(Math.min(10, Math.max(1, 10 * ((weights - losses) / weights) - penalty)))
}

// Spearman's rank correlation, ties at their mean rank.
function ranks(xs) {
  const idx = xs.map((x, i) => [x, i]).sort((a, b) => a[0] - b[0])
  const r = new Array(xs.length)
  for (let i = 0; i < idx.length;) {
    let j = i
    while (j + 1 < idx.length && idx[j + 1][0] === idx[i][0]) j++
    for (let k = i; k <= j; k++) r[idx[k][1]] = (i + j) / 2 + 1
    i = j + 1
  }
  return r
}
function spearman(a, b) {
  const ra = ranks(a); const rb = ranks(b)
  const ma = ra.reduce((s, x) => s + x, 0) / ra.length; const mb = rb.reduce((s, x) => s + x, 0) / rb.length
  let num = 0; let da = 0; let db = 0
  for (let i = 0; i < ra.length; i++) { num += (ra[i] - ma) * (rb[i] - mb); da += (ra[i] - ma) ** 2; db += (rb[i] - mb) ** 2 }
  return num / Math.sqrt(da * db)
}
function metrics(rows, k) {
  const n = rows.length
  const e = rows.map((r) => r.scores[k] - r.target)
  return {
    n,
    typicalMiss: round2(e.reduce((s, x) => s + Math.abs(x), 0) / n),
    bias: round2(e.reduce((s, x) => s + x, 0) / n),
    within1Pct: Math.round((100 * e.filter((x) => Math.abs(x) <= 1).length) / n),
    spearman: round3(spearman(rows.map((r) => r.scores[k]), rows.map((r) => r.target))),
    meanScore: round2(rows.reduce((s, r) => s + r.scores[k], 0) / n),
  }
}
const round2 = (x) => Math.round(x * 100) / 100
const round3 = (x) => Math.round(x * 1000) / 1000

// ── Run one shard: a row per document, appended (a rerun resumes) ──────────
if (!REPORT) {
  const [k, n] = (arg('shard', '1/1')).split('/').map(Number)
  mkdirSync(ROWS, { recursive: true })
  const file = join(ROWS, `rows-${k}-of-${n}.jsonl`)
  const done = new Set(existsSync(file) ? readFileSync(file, 'utf8').split('\n').filter(Boolean).map((l) => JSON.parse(l).id) : [])
  const mine = listDocuments().filter((d, i) => i % n === k - 1 && targetOf(d.id) && !done.has(d.id))
  let i = 0
  for (const doc of mine) {
    i++
    const t = targetOf(doc.id)
    const got = await textOf(doc)
    let row = { id: doc.id, skipped: true }
    if (!got.missing && got.text.trim() && validateText(got.text).ok) {
      const { result } = siteRun(got.text, doc.mode === 'link' ? doc.url : '')
      const ds = result.documentScore
      if (ds.score != null) {
        const gate = !!ds.breakdown?.gate
        const penalty = ds.breakdown?.problemPenalty || 0
        const central = result.claims.filter((c) => CENTRAL_FUNCTIONS.has(c.function))
        row = {
          id: doc.id, target: t.target, stated: t.stated, engineScore: ds.score,
          scores: CANDIDATES.map((cand) => (gate ? ds.score : scoreUnder(result.claims, penalty, cand))),
          claims: result.claims.length, central: central.length, centralHolding: central.filter((c) => !c.severity).length,
          peripheralHolding: result.claims.filter((c) => !CENTRAL_FUNCTIONS.has(c.function) && !c.severity).length,
          serious: result.summary.severityCounts.serious,
        }
      }
    }
    appendFileSync(file, JSON.stringify(row) + '\n')
    if (i % 50 === 0) console.log(`[${k}/${n}] ${i}/${mine.length}`)
  }
  console.log(`[${k}/${n}] done`)
  process.exit(0)
}

// ── Report: every shard's rows ───────────────────────────────────────────────
const all = readdirSync(ROWS).filter((f) => /^rows-\d+-of-\d+\.jsonl$/.test(f))
  .flatMap((f) => readFileSync(join(ROWS, f), 'utf8').split('\n').filter(Boolean).map((l) => JSON.parse(l)))
const rows = all.filter((r) => !r.skipped)
const skipped = all.length - rows.length
const mismatched = rows.filter((r) => r.scores[0] !== r.engineScore).length
const stated = rows.filter((r) => r.stated)
const table = CANDIDATES.map(([name, C, S, M], k) => ({ name, C, S, M, all: metrics(rows, k), stated: metrics(stated, k) }))
const sum = (f) => rows.reduce((s, r) => s + f(r), 0)
const summary = {
  documents: rows.length,
  statedTargets: stated.length,
  skipped,
  flatEqualsEngine: mismatched === 0,
  flatMismatches: mismatched,
  centralShareOfClaims: round3(sum((r) => r.central) / sum((r) => r.claims)),
  centralHoldRate: round3(sum((r) => r.centralHolding) / sum((r) => r.central)),
  peripheralHoldRate: round3(sum((r) => r.peripheralHolding) / sum((r) => r.claims - r.central)),
  documentsWithSerious: rows.filter((r) => r.serious > 0).length,
}

console.log(`\n${summary.documents} documents with a target (${summary.statedTargets} with a fair score the reviewer stated); ${skipped} skipped`)
console.log(`flat equals the engine's score on every document: ${summary.flatEqualsEngine}${mismatched ? ` (${mismatched} differ)` : ''}`)
console.log(`central claims: ${(summary.centralShareOfClaims * 100).toFixed(1)}% of claims; hold rate ${(summary.centralHoldRate * 100).toFixed(1)}% against ${(summary.peripheralHoldRate * 100).toFixed(1)}% for the rest\n`)
const line = (m) => `${m.typicalMiss.toFixed(2).padStart(5)} ${(m.bias >= 0 ? '+' : '') + m.bias.toFixed(2)} ${String(m.within1Pct).padStart(3)}% ${m.spearman.toFixed(3)} ${m.meanScore.toFixed(2)}`
console.log(`${'rule'.padEnd(26)} all: miss  bias  w1   rho   mean   | stated: miss  bias  w1   rho   mean`)
for (const r of table) console.log(`${r.name.padEnd(26)}      ${line(r.all)}   |         ${line(r.stated)}`)
if (OUT) writeFileSync(OUT, JSON.stringify({ summary, candidates: table }, null, 2) + '\n')
