// ─────────────────────────────────────────────────────────────────────────────
// P13's held-out summary lift, read from salience-validate rows, before and
// after a change to salience (evidence-detection Part 4). The same formula as
// scripts/repair-read.mjs's P13: pooled key hits over the hits expected from
// drawing as many claims at random from the same document's claim set, with a
// bootstrap over documents (2,000 resamples, seed 20261219). Counts only.
//
//   node scripts/salience-lift.mjs --tag <tag> [--before <tag>] [--out <name>]
//     reads checks/data/audit/validate-<tag>(-peer).shard-*.jsonl
//     writes checks/reports/evidence-detection/<name>.json
// ─────────────────────────────────────────────────────────────────────────────

import { readFileSync, writeFileSync, readdirSync, mkdirSync } from 'node:fs'
import { join } from 'node:path'
import { ROOT } from '../checks/lib/corpus.mjs'

const arg = (name, dflt = null) => { const i = process.argv.indexOf(`--${name}`); return i < 0 ? dflt : process.argv[i + 1] }
const OUT = join(ROOT, 'checks', 'data', 'audit')
const SEED = 20261219
const B = 2000
const r4 = (x) => (Number.isFinite(x) ? Math.round(x * 10000) / 10000 : null)
const sum = (xs) => xs.reduce((s, x) => s + x, 0)
function rng(seed) {
  let a = seed >>> 0
  return () => { a = (a + 0x6d2b79f5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296 }
}
function interval(stat, groups) {
  const rand = rng(SEED), out = []
  for (let b = 0; b < B; b++) {
    const draw = []
    for (let i = 0; i < groups.length; i++) draw.push(groups[Math.floor(rand() * groups.length)])
    const v = stat(draw)
    if (Number.isFinite(v)) out.push(v)
  }
  out.sort((a, b) => a - b)
  return [r4(out[Math.floor(0.025 * out.length)]), r4(out[Math.min(out.length - 1, Math.floor(0.975 * out.length))])]
}
const read = (prefix) => readdirSync(OUT).filter((f) => f.startsWith(`${prefix}.shard-`) && f.endsWith('.jsonl'))
  .flatMap((f) => readFileSync(join(OUT, f), 'utf8').split('\n').filter((l) => l.trim()).map((l) => JSON.parse(l)))

function unitsOf(tag) {
  const val = [...read(`validate-${tag}`), ...read(`validate-${tag}-peer`)].filter((r) => r.status === 'ok')
  return val.flatMap((r) => Object.entries(r.sources).filter(([, s]) => s.read).map(([kind, s]) => ({ id: r.id, corpus: r.id.split(':')[0], kind, K: r.key2, s })))
}
function lift(us, rule, field = 'expectedRandom') {
  const num = (xs) => sum(xs.map((u) => u.s[rule].keyHit))
  const den = (xs) => sum(xs.map((u) => u.s[rule][field]))
  const byDoc = new Map()
  for (const u of us) { if (!byDoc.has(u.id)) byDoc.set(u.id, []); byDoc.get(u.id).push(u) }
  const groups = [...byDoc.values()]
  return { units: us.length, documents: groups.length, keyClaims: sum(us.map((u) => u.K)), keyHits: num(us), expected: r4(den(us)), lift: r4(num(us) / den(us)), interval: interval((gs) => num(gs.flat()) / den(gs.flat()), groups), keyHitRate: r4(num(us) / sum(us.map((u) => u.K))) }
}
function baselines(us, rule) {
  const den = sum(us.map((u) => u.s[rule].expectedRandom))
  return Object.fromEntries(['keyHit', 'firstK', 'restatedK', 'positionK', 'functionK'].map((f) => [f, r4(sum(us.map((u) => u.s[rule][f])) / den)]))
}
function readTag(tag) {
  const us = unitsOf(tag)
  return {
    tag,
    identity: lift(us, 'identity'),
    // Against random draws matched on statement count (repair-read's second figure).
    sizeMatched: lift(us, 'identity', 'expectedSizeMatched'),
    containment: lift(us, 'containment'),
    byCorpus: Object.fromEntries(['aec', 'peer'].map((c) => [c, lift(us.filter((u) => u.corpus === c), 'identity')])),
    bySource: Object.fromEntries(['abstract', 'executive-summary'].map((k) => [k, lift(us.filter((u) => u.kind === k), 'identity')])),
    baselines: baselines(us, 'identity'),
  }
}

const tag = arg('tag')
const before = arg('before')
const report = { generated: new Date().toISOString().slice(0, 10), after: readTag(tag), ...(before ? { before: readTag(before) } : {}) }
mkdirSync(join(ROOT, 'checks', 'reports', 'evidence-detection'), { recursive: true })
const file = join(ROOT, 'checks', 'reports', 'evidence-detection', `${arg('out', `salience-lift-${tag}`)}.json`)
writeFileSync(file, JSON.stringify(report, null, 1) + '\n')
for (const [k, v] of Object.entries(report).filter(([k]) => k !== 'generated')) console.log(k, v.tag, 'lift', v.identity.lift, v.identity.interval, 'sizeMatched', v.sizeMatched.lift, v.sizeMatched.interval, 'units', v.identity.units, 'aec', v.byCorpus.aec.lift, 'peer', v.byCorpus.peer.lift, 'containment', v.containment.lift, 'baselines', JSON.stringify(v.baselines))
