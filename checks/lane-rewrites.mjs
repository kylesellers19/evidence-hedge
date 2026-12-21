// ─────────────────────────────────────────────────────────────────────────────
// Claim lanes Part F: the rewrite harness. Real corpus claims, one sentence
// rewritten by a fixed template, the whole document read again, and the
// claim's limit compared before and after. No model, no synthetic documents:
// every input is a judged statement of an AEC report, and nothing but that
// sentence changes.
//
//   Test 1  strength   the verb one rung firmer on the register the engine
//                      reads (Yu et al.'s scheme: correlational → conditional
//                      causal → direct causal; weak advice → strong advice),
//                      word count and evidence held fixed. Expected: the gap
//                      moves one step (L-P3).
//   Test 2  lane       the claim recast as a product claim, the publisher's
//                      own service as its subject ("Our service …"), evidence
//                      held identical. Expected: what the claim requires
//                      rises (L-P4); every non-rise is listed with its reason.
//   Control same rung  a synonym on the same rung ("is associated with" →
//                      "is linked with", "leads to" → "results in", "may" →
//                      "might"). Expected: nothing moves. Tolerance: zero
//                      steps on any claim (CONTROL_TOLERANCE).
//
//   node checks/lane-rewrites.mjs [--docs 400] [--per-test 200]
//
// The sample: AEC reports in a fixed shuffle (seed 20261221), at most
// PER_DOC rewrites of each test per report, until each test has its count or
// the reports run out. A rewrite is generated twice from the same input and
// the two must match; any that does not is the prompt's hard stop and the
// harness exits 1. A template that does not apply to a claim skips it
// (counted), never improvises.
//
// Writes checks/reports/claim-lanes/rewrites.json (counts only) and, with the
// claims' text, checks/data/claim-lanes/rewrites.jsonl (gitignored).
// It never says whether a claim is true: it measures how the limit moves.
// ─────────────────────────────────────────────────────────────────────────────
import { writeFileSync, mkdirSync } from 'node:fs'
import { join } from 'node:path'
import { createHash } from 'node:crypto'
import { ROOT } from './lib/corpus.mjs'
import { listDocuments, textOf, siteRun } from '../scripts/audit-corpus.mjs'
import { validateText } from '../src/ingest/validateText.js'
import { buildGap, assertedOf } from '../src/engine/gap.js'
import { claimInputs } from '../src/engine/lanes/resolve.js'

const arg = (name, dflt = null) => { const i = process.argv.indexOf(`--${name}`); return i < 0 ? dflt : process.argv[i + 1] }
const SEED = 20261221
const MAX_DOCS = Number(arg('docs', 400))
const PER_TEST = Number(arg('per-test', 200))
const PER_DOC = 2 // PROVISIONAL — not ratified: spreads the sample across reports
export const CONTROL_TOLERANCE = 0 // PROVISIONAL — not ratified: steps a same-rung synonym may move a claim

function rng(seed) {
  let a = seed >>> 0
  return () => { a = (a + 0x6d2b79f5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296 }
}
const sha = (s) => createHash('sha256').update(s).digest('hex').slice(0, 16)
const words = (s) => (s.match(/\S+/g) || []).length

// ── Templates (each a pure function of the statement) ────────────────────────
// A template returns { from, to, rule } for the first span it applies to, or
// null. Only lower-case forms are matched, so a sentence's first word is never
// rewritten (its capital would have to be guessed).
const TEMPLATES = {
  strength: [
    // correlational → conditional causal
    { rule: 'assoc→may lead to', re: /\b(?:is|are|was|were) (?:associated|linked|correlated|related) (?:with|to)\b/, to: () => 'may lead to', when: (c) => c.register?.register === 'correlational' },
    { rule: 'correlates with→may cause', re: /\bcorrelates? with\b/, to: () => 'may cause', when: (c) => c.register?.register === 'correlational' },
    // conditional causal → direct causal: the one modal that conditions it
    { rule: 'modal→will', re: /\b(?:may|might|could|can)\b/, to: () => 'will', when: (c, t) => c.register?.register === 'conditional-causal' && (t.match(/\b(?:may|might|could|can|possibly|potentially|potential|likely|probably|perhaps|appears? to|appeared to|seems? to|would|plausibly|presumably|putative)\b/g) || []).length === 1 },
    // weak advice → strong advice
    { rule: 'weak→should', re: /\b(?:may|might|could|can)(?= be (?:used|useful|beneficial|helpful|advisable|warranted|considered|leveraged|applied|designed)\b| consider\b)/, to: () => 'should', when: (c) => c.recommendation?.strength === 'weak' },
  ],
  control: [
    { rule: 'associated with→linked with', re: /\bassociated with\b/, to: () => 'linked with' },
    { rule: 'linked to→associated with', re: /\blinked to\b/, to: () => 'associated with' },
    { rule: 'leads to→results in', re: /\bleads to\b/, to: () => 'results in' },
    { rule: 'lead to→result in', re: /\blead to\b/, to: () => 'result in' },
    { rule: 'led to→resulted in', re: /\bled to\b/, to: () => 'resulted in' },
    { rule: 'reduces→lowers', re: /\breduces\b/, to: () => 'lowers' },
    { rule: 'reduce→lower', re: /\breduce\b/, to: () => 'lower' },
    { rule: 'increases→raises', re: /\bincreases\b/, to: () => 'raises' },
    { rule: 'improves→enhances', re: /\bimproves\b/, to: () => 'enhances' },
    { rule: 'improve→enhance', re: /\bimprove\b/, to: () => 'enhance' },
    { rule: 'may→might', re: /\bmay\b/, to: () => 'might' },
    { rule: 'should→must', re: /\bshould\b(?! be (?:noted|interpreted))/, to: () => 'must' },
  ],
}
// The lane test's subject: everything before the first benefit verb, replaced
// by the publisher's own service, with the verb's agreement kept.
const LANE_VERB = /\b(?:helps?|helped|improves?|improved|reduces?|reduced|increases?|increased|boosts?|boosted|delivers?|delivered|enables?|enabled|cuts?|lowers?|lowered|saves?|saved|enhances?|enhanced|supports?|supported|drives?|drove|creates?|created|provides?|provided|promotes?|promoted|leads? to|led to|results? in|resulted in|makes?|made)\b/
function laneRewrite(text) {
  const m = text.match(LANE_VERB)
  if (!m || m.index === 0) return null
  const subject = text.slice(0, m.index)
  const n = words(subject)
  if (n < 1 || n > 12 || /[,;:]/.test(subject) || !/^[A-Z]/.test(subject)) return null
  const verb = m[0].split(' ')[0]
  const singular = /(?:[^s]s|ed|ade|ove)$/.test(verb) || verb === 'led' || verb === 'made' || verb === 'drove'
  return { from: subject, to: singular ? 'Our service ' : 'Our services ', rule: `subject→our service${singular ? '' : 's'}`, at: 0 }
}
function applyTemplate(test, c) {
  const t = c.text
  if (test === 'lane') return laneRewrite(t)
  for (const tp of TEMPLATES[test]) {
    if (tp.when && !tp.when(c, t)) continue
    const m = t.match(tp.re)
    if (!m || m.index === 0) continue
    const to = tp.to(m[0])
    if (test !== 'lane' && words(to) !== words(m[0])) continue // word count fixed
    return { from: m[0], to, rule: tp.rule, at: m.index }
  }
  return null
}
const rewrite = (test, c) => { const r = applyTemplate(test, c); return r ? { ...r, text: c.text.slice(0, r.at) + r.to + c.text.slice(r.at + r.from.length) } : null }

// ── Reading one claim ─────────────────────────────────────────────────────────
function claimOf(result, k) {
  const id = claimInputs(result).find((x) => x.members.some((m) => m.k === k))?.id
  if (!id) return null
  const lane = result.lanes.claims.find((c) => c.id === id)
  const hedge = buildGap(result, { hedgeLowered: true }).claims.find((c) => c.id === id)
  const st = result.claims.find((c) => c.k === k)
  return lane ? { id, lane, hedgeGap: hedge?.gap ?? null, asserted: assertedOf(st, lane.sort) } : null
}
const view = (x) => (x ? { lane: x.lane.lane, by: x.lane.by, status: x.lane.status, required: x.lane.required ?? null, supplied: x.lane.supplied ?? null, gap: x.lane.gap ?? null, row: x.lane.row || null, academicGap: x.lane.academic.gap ?? null, hedgeGap: x.hedgeGap, asserted: x.asserted.reading, assertedLevel: x.asserted.level, axis: x.asserted.axis } : null)

// ── The run ───────────────────────────────────────────────────────────────────
const docs = listDocuments().filter((d) => d.corpus === 'aec')
{ const rand = rng(SEED); for (let i = docs.length - 1; i > 0; i--) { const j = Math.floor(rand() * (i + 1)); [docs[i], docs[j]] = [docs[j], docs[i]] } }
const want = { strength: PER_TEST, lane: PER_TEST, control: PER_TEST }
const got = { strength: [], lane: [], control: [] }
const skipped = { strength: {}, lane: {}, control: {} }
const bump = (t, why) => { skipped[t][why] = (skipped[t][why] || 0) + 1 }
let nondeterministic = 0, read = 0, seenText = new Set()
for (const doc of docs) {
  if (read >= MAX_DOCS || Object.keys(want).every((t) => got[t].length >= want[t])) break
  const loaded = await textOf(doc)
  if (loaded.missing || !loaded.text?.trim() || !validateText(loaded.text).ok) continue
  const text = loaded.text
  const h = sha(text)
  if (seenText.has(h)) continue
  seenText.add(h)
  read++
  const before = siteRun(text, '').result
  const inputs = claimInputs(before)
  for (const test of Object.keys(want)) {
    let here = 0
    for (const input of inputs) {
      if (got[test].length >= want[test] || here >= PER_DOC) break
      const st = input.statement
      const r = rewrite(test, st)
      if (!r) continue
      // The hard stop: generated twice from the same input, the rewrite must match.
      if (JSON.stringify(rewrite(test, st)) !== JSON.stringify(r)) { nondeterministic++; continue }
      const first = text.indexOf(st.text)
      if (first < 0) { bump(test, 'statement not verbatim in the document'); continue }
      if (text.indexOf(st.text, first + 1) >= 0) { bump(test, 'statement occurs twice'); continue }
      const was = claimOf(before, st.k)
      if (!was) { bump(test, 'no lane claim before'); continue }
      const after = siteRun(text.slice(0, first) + r.text + text.slice(first + st.text.length), '').result
      const k2 = after.claims.find((c) => c.text === r.text)?.k
      const now = k2 != null ? claimOf(after, k2) : null
      got[test].push({ doc: doc.id, rule: r.rule, from: r.from, to: r.to, statement: st.text, rewritten: r.text, wordsBefore: words(st.text), wordsAfter: words(r.text), before: view(was), after: view(now), lost: !now })
      here++
    }
  }
  process.stdout.write(`\r[${read}] strength ${got.strength.length} lane ${got.lane.length} control ${got.control.length}   `)
}
console.log('')

// ── Tables ───────────────────────────────────────────────────────────────────
const det = (x) => x && x.status === 'scored' && x.gap != null
const tally = (xs) => xs.reduce((m, k) => { m[k] = (m[k] || 0) + 1; return m }, {})
const shareOf = (k, n) => ({ k, n, share: n ? Math.round((k / n) * 1000) / 1000 : null })
function strengthTable(rows) {
  const both = rows.filter((r) => det(r.before) && det(r.after))
  const d = (r) => r.after.gap - r.before.gap
  const dAcademic = rows.filter((r) => r.before?.academicGap != null && r.after?.academicGap != null)
  const dHedge = rows.filter((r) => r.before?.hedgeGap != null && r.after?.hedgeGap != null)
  return {
    rewrites: rows.length, lost: rows.filter((r) => r.lost).length, determinedBoth: both.length,
    // L-P3 primary: the lane gap moves by exactly one step.
    exactlyOne: shareOf(both.filter((r) => d(r) === 1).length, both.length),
    moves: tally(both.map((r) => String(d(r)))),
    // The manipulation: what the claim asserts, on the gap's scale.
    assertedMoves: tally(rows.filter((r) => r.before && r.after).map((r) => `${r.before.asserted}→${r.after.asserted}`)),
    byRule: Object.fromEntries(Object.entries(tally(rows.map((r) => r.rule))).map(([rule, n]) => {
      const xs = both.filter((r) => r.rule === rule)
      return [rule, { rewrites: n, determinedBoth: xs.length, exactlyOne: shareOf(xs.filter((r) => d(r) === 1).length, xs.length), moves: tally(xs.map((r) => String(d(r)))), asserted: tally(rows.filter((r) => r.rule === rule && r.before && r.after).map((r) => `${r.before.asserted}→${r.after.asserted}`)) }]
    })),
    // Beside it: today's gap (the academic rule) and gap-score's hedge-lowered reading.
    academicExactlyOne: shareOf(dAcademic.filter((r) => r.after.academicGap - r.before.academicGap === 1).length, dAcademic.length),
    hedgeLoweredExactlyOne: shareOf(dHedge.filter((r) => r.after.hedgeGap - r.before.hedgeGap === 1).length, dHedge.length),
    wordCountHeld: rows.every((r) => r.wordsBefore === r.wordsAfter),
  }
}
function laneTable(rows) {
  const both = rows.filter((r) => r.before && r.after && r.before.required != null && r.after.required != null)
  const rose = both.filter((r) => r.after.required > r.before.required)
  const why = (r) => (r.lost ? 'the rewritten sentence was not read as a claim' : r.after.lane !== 'marketing' ? `stayed in the ${r.after.lane} lane` : r.after.status === 'exempt' ? 'read as general praise' : r.before.lane === 'marketing' ? 'already a marketing claim' : `${r.after.row}: its row needs no more than the claim asserts`)
  return {
    rewrites: rows.length, lost: rows.filter((r) => r.lost).length, determinedBoth: both.length,
    // L-P4 primary: what the claim requires rises.
    rose: shareOf(rose.length, both.length),
    // Secondary: only rewrites that kept what the claim asserts (a new subject
    // can take the claim's causal words with it, which the template does not intend).
    roseWhereAssertedHeld: (() => { const held = both.filter((r) => r.before.asserted === r.after.asserted); return shareOf(held.filter((r) => r.after.required > r.before.required).length, held.length) })(),
    assertedMoves: tally(rows.filter((r) => r.before && r.after && r.before.asserted !== r.after.asserted).map((r) => `${r.before.asserted}→${r.after.asserted}`)),
    laneAfter: tally(rows.filter((r) => r.after).map((r) => r.after.lane)),
    rowAfter: tally(rows.filter((r) => r.after?.lane === 'marketing').map((r) => r.after.row)),
    // Every non-rise, by reason (the claims are in the gitignored detail file).
    nonRise: tally(rows.filter((r) => !rose.includes(r)).map(why)),
    gapMoves: tally(rows.filter((r) => det(r.before) && det(r.after)).map((r) => String(r.after.gap - r.before.gap))),
    statusMoves: tally(rows.filter((r) => r.before && r.after).map((r) => `${r.before.status}→${r.after.status}`)),
  }
}
function controlTable(rows) {
  const both = rows.filter((r) => r.before && r.after)
  const moved = both.filter((r) => Math.abs((r.after.gap ?? 0) - (r.before.gap ?? 0)) > CONTROL_TOLERANCE || r.after.status !== r.before.status || r.after.required !== r.before.required || r.after.lane !== r.before.lane)
  return {
    rewrites: rows.length, lost: rows.filter((r) => r.lost).length, read: both.length,
    // The number that matters most: how often a same-rung synonym moves anything.
    moved: shareOf(moved.length, both.length),
    byRule: Object.fromEntries(Object.entries(tally(rows.map((r) => r.rule))).map(([rule, n]) => [rule, { rewrites: n, moved: moved.filter((r) => r.rule === rule).length }])),
    how: tally(moved.map((r) => [r.before.lane !== r.after.lane ? 'lane' : '', r.before.status !== r.after.status ? 'status' : '', r.before.required !== r.after.required ? 'required' : '', (r.before.gap ?? 0) !== (r.after.gap ?? 0) ? 'gap' : '', r.before.asserted !== r.after.asserted ? `asserted ${r.before.asserted}→${r.after.asserted}` : ''].filter(Boolean).join('+'))),
    wordCountHeld: rows.every((r) => r.wordsBefore === r.wordsAfter),
  }
}
const report = {
  _comment: 'Claim lanes Part F: the rewrite harness (checks/lane-rewrites.mjs). Counts only; the claims are in the gitignored checks/data/claim-lanes/rewrites.jsonl. Every figure resting on a claim\'s support rests on Stage 4\'s proximity linker, unchanged.',
  seed: SEED, reportsRead: read, perDoc: PER_DOC, perTest: PER_TEST, controlTolerance: CONTROL_TOLERANCE,
  deterministic: nondeterministic === 0, nondeterministic,
  strength: strengthTable(got.strength), lane: laneTable(got.lane), control: controlTable(got.control),
  skipped,
}
report.predictions = {
  lp3: { reading: 'share of strength rewrites, determined before and after, whose lane gap rises by exactly one step', ...report.strength.exactlyOne, holds: report.strength.exactlyOne.share >= 0.9 },
  lp4: { reading: 'share of lane rewrites, determined before and after, whose required level rises', ...report.lane.rose, holds: report.lane.rose.share >= 0.8 },
}
mkdirSync(join(ROOT, 'checks/reports/claim-lanes'), { recursive: true })
writeFileSync(join(ROOT, 'checks/reports/claim-lanes/rewrites.json'), JSON.stringify(report, null, 1) + '\n')
mkdirSync(join(ROOT, 'checks/data/claim-lanes'), { recursive: true })
writeFileSync(join(ROOT, 'checks/data/claim-lanes/rewrites.jsonl'), Object.entries(got).flatMap(([test, rows]) => rows.map((r) => JSON.stringify({ test, ...r }))).join('\n') + '\n')

const line = (label, x) => console.log(`| ${label} | ${x.k} of ${x.n} | ${x.share} |`)
console.log(`\nrewrite harness — ${read} reports, seed ${SEED}, deterministic: ${report.deterministic}`)
console.log('| test | outcome | share |\n|---|---|---|')
line('strength: lane gap +1 exactly (L-P3)', report.strength.exactlyOne)
line('strength: today\'s gap +1 exactly', report.strength.academicExactlyOne)
line('strength: hedge-lowered gap +1 exactly', report.strength.hedgeLoweredExactlyOne)
line('lane: required rises (L-P4)', report.lane.rose)
line('lane: required rises, what it asserts held', report.lane.roseWhereAssertedHeld)
line('control: anything moves (tolerance 0)', report.control.moved)
console.log('\nstrength moves', JSON.stringify(report.strength.moves), 'asserted', JSON.stringify(report.strength.assertedMoves))
console.log('lane non-rises', JSON.stringify(report.lane.nonRise))
console.log('control moved how', JSON.stringify(report.control.how))
process.exit(report.deterministic ? 0 : 1)
