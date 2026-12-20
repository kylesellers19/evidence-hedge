// ─────────────────────────────────────────────────────────────────────────────
// node checks/top-line.test.mjs — the candidate top lines (brief-headline
// Part B, src/components/results/topLineCandidates.js), on the benchmark
// fixtures and the corpus documents whose text is here.
//
//   1. the candidates rebuild the claim outcomes analyze() built: the counts
//      from the rebuilt outcomes equal summary.claimCounts, field by field
//   2. the per-claim levels add up to the levels the stats row shows, and the
//      failing claims to its flagged count
//   3. no candidate restates the box: the one claim count a candidate may show
//      is never the number that fail, the number that hold or the total, and
//      no candidate's text carries "<held> of <total>" or "<failing> of <total>"
//
// --show <id> prints the three candidates for one document (Fixture C is
// fixture-c-gensler-fandom-2026; the news article is gba-news-2015).
// ─────────────────────────────────────────────────────────────────────────────

import { FIXTURES, runFixture } from './lib/fixtures.mjs'
import { loadCorpus, loadDocText } from './lib/corpus.mjs'
import { routeDocument } from '../src/rubrics/route.js'
import { analyze } from '../src/engine/analyze.js'
import { claimCountsOf } from '../src/engine/claims/argument.js'
import { claimEvidenceOf, failingClaims, topLineCandidates } from '../src/components/results/topLineCandidates.js'

let failed = 0
const check = (name, ok, detail = '') => {
  console.log(`${ok ? 'PASS ✅' : 'FAIL ❌'}  ${name}${detail ? ' — ' + detail : ''}`)
  if (!ok) failed++
}

const show = process.argv.includes('--show') ? process.argv[process.argv.indexOf('--show') + 1] : null

async function runs() {
  const out = []
  for (const f of FIXTURES) out.push([f.id, await runFixture(f)])
  const fixtureCorpus = new Set(FIXTURES.map((f) => f.corpusId).filter(Boolean))
  for (const doc of loadCorpus()) {
    if (fixtureCorpus.has(doc.id)) continue
    const loaded = await loadDocText(doc)
    if (loaded.status !== 'ok') { out.push([doc.id, loaded]); continue }
    const route = routeDocument(loaded.text, { sourceUrl: doc.url || '' })
    const rubric = route.judgment.rubric
    out.push([doc.id, { status: 'ok', rubric, analysis: analyze(loaded.text, rubric, route.posture, { sourceUrl: doc.url || '' }) }])
  }
  return out
}

let seen = 0
for (const [id, run] of await runs()) {
  if (run.status !== 'ok') { console.log(`SKIP ${id} — ${run.reason}`); continue }
  seen++
  const a = run.analysis
  const want = a.summary.claimCounts
  const ev = claimEvidenceOf(a, run.rubric)
  const got = claimCountsOf(a.units, ev, a.claims, { strongWeight: Infinity })
  const fields = Object.keys(want).filter((k) => k !== 'strong')
  const moved = fields.filter((k) => got[k] !== want[k])
  check(`1. outcomes rebuilt exactly [${id}]`, moved.length === 0, moved.map((k) => `${k} ${got[k]} vs ${want[k]}`).join(', '))

  const failing = failingClaims(a, run.rubric, ev)
  const lv = (l) => failing.filter((c) => c.level === l).length
  check(`2. per-claim levels add up to the row [${id}]`,
    failing.length === want.flagged && lv('serious') === want.serious && lv('moderate') === want.moderate && lv('minor') === want.minor,
    `${failing.length} failing (${lv('serious')}/${lv('moderate')}/${lv('minor')}) vs ${want.flagged} (${want.serious}/${want.moderate}/${want.minor})`)

  const cands = topLineCandidates(a, run.rubric)
  const held = want.claims - want.flagged
  const box = [want.flagged, held, want.claims]
  const restated = cands ? ['breadth', 'worst', 'distance'].filter((k) => {
    const c = cands[k]
    return (c.shows != null && c.shows === want.flagged) ||
      new RegExp(`\\b(?:${held}|${want.flagged}) of (?:its )?${want.claims}\\b`).test(c.text)
  }) : []
  check(`3. no candidate restates the box [${id}]`, restated.length === 0,
    cands ? (restated.length ? restated.join(', ') : `box ${box.join('/')}; breadth shows ${cands.breadth.shows ?? 'no count'}`) : 'no candidates (nothing fails, or gated)')

  if (show === id && cands) {
    console.log(`\n  ${id}: box "${held} of ${want.claims} claims hold"; live headline "${a.summary.verdict}"`)
    for (const k of ['breadth', 'worst', 'distance']) console.log(`    ${k.padEnd(9)} ${cands[k].text}`)
    console.log('')
  }
}
check('at least the three fixtures ran', seen >= 3, `${seen} documents`)

if (failed) { console.error(`\n${failed} top-line check(s) failed`); process.exit(1) }
console.log('\nAll top-line checks passed.')
