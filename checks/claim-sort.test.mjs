// ─────────────────────────────────────────────────────────────────────────────
// The claim sort (claim-unit Part A): every sentence is claim, not_a_claim,
// prescriptive or unsupportable, and sorting moves nothing the engine judged.
//
//   1. The sort's rules on stated cases, the change set's own examples first.
//   2. The benchmark documents' sentences, each at the tier and rung recorded
//      in checks/targets/sentences-benchmark.json (hashes only). Through the
//      claim-unit change set this held every sentence to 90fa8b3 (acceptance
//      standard 1, sentences-90fa8b3.json). The evidence-detection change set
//      lifted that invariant (Kyle, Dec. 20): a change that moves a sentence
//      on purpose re-records the target in the same commit,
//        node checks/claim-sort.test.mjs --write
//   3. Every sentence of the body has one outcome: the judged ones a sort, the
//      dropped ones a rule, recorded as offset and length with no text.
//   4. Disclosed absence holds the line: nothing that admits missing evidence
//      is sorted unsupportable.
//   5. Recommendations are prescriptive, inside the claim set.
//   6. The unsupportable signal is a note under every rubric and costs no
//      points; platitude density is retired.
//   7. The sort is rubric-invariant.
//
// Documents run as scripts/audit-corpus.mjs runs them (its gates, siteRun).
// A document whose file is absent (gitignored fixtures in CI) is a SKIP.
// ─────────────────────────────────────────────────────────────────────────────

import { readFileSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { ROOT } from './lib/corpus.mjs'
import { sha, sentenceRow, compareRows } from './lib/sentences.mjs'
import { benchmarkDocs, gate } from './lib/benchmark-docs.mjs'
import { routeDocument } from '../src/rubrics/route.js'
import { judgmentFor, getRubric, RUBRIC_ORDER } from '../src/rubrics/index.js'
import { classifyPosture } from '../src/engine/classifyPosture.js'
import { analyze } from '../src/engine/analyze.js'
import { splitSentences } from '../src/engine/extractClaims.js'
import { segmentDocument } from '../src/engine/measure/segment.js'
import { sortSentence, isAdmittedAbsence, SORTS } from '../src/engine/claims/sort.js'
import { scoreDocument } from '../src/engine/scoreDocument.js'
import { engineCommit } from './lib/engine-rows.mjs'

let ok = true
const check = (name, pass, detail = '') => {
  console.log(`${pass ? 'PASS' : 'FAIL'}  ${name}${!pass && detail ? `  — ${detail}` : ''}`)
  if (!pass) ok = false
}

// ── 1. The rules on stated cases ─────────────────────────────────────────────
const CASES = [
  ['We believe design can change lives.', {}, 'unsupportable'],
  ['This may have profound implications.', {}, 'unsupportable'],
  ['We did not test for the effect of daylight, which may matter.', {}, 'claim'],
  ['The effect on retention has not been measured and may be profound.', {}, 'claim'],
  ['Now more than ever, the world is changing.', {}, 'unsupportable'],
  ['Now more than ever, 60% of firms report delays.', {}, 'claim'],
  ['Productivity rose 12% among respondents compared with 2019.', {}, 'claim'],
  ['Hybrid work could transform offices in Texas.', {}, 'claim'],
  ['Our survey suggests the change could be profound.', {}, 'claim'],
  ['Firms should invest in daylighting to transform outcomes.', { function: 'recommendation' }, 'prescriptive'],
  ['“We saw huge gains,” said Jane Smith, CEO.', { attribution: { label: 'quoted', confidence: 'high', speaker: 'Jane Smith' } }, 'not_a_claim'],
  ['Biophilic design is defined here as the use of natural elements in buildings.', {}, 'not_a_claim'],
  ['This report does not address operating costs or financing.', {}, 'not_a_claim'],
  ['Operating costs fall outside the scope of this analysis.', {}, 'not_a_claim'],
  ['Office vacancy reached a record high across the market.', {}, 'claim'],
]
for (const [text, extra, want] of CASES) {
  const got = sortSentence({ text, ...extra })
  check(`sort: ${want} ← “${text}”`, got.sort === want, `${got.sort} (${got.rule})`)
}
check('sort: an admitted absence is read as one', isAdmittedAbsence('We did not measure noise.') && !isAdmittedAbsence('Noise may matter.'))

// ── the documents, read as the corpus audit reads them ───────────────────────
const TARGET = join(ROOT, 'checks', 'targets', 'sentences-benchmark.json')
const WRITE = process.argv.includes('--write')
const target = JSON.parse(readFileSync(TARGET, 'utf8'))
const recorded = {}

const docs = benchmarkDocs()

let ran = 0
let sentences = 0
const tally = Object.fromEntries(SORTS.map((s) => [s, 0]))
let pewText = null
for (const doc of docs) {
  const got = await doc.read()
  if (!got) { console.log(`SKIP ${doc.id} — file absent`); continue }
  const want = target.docs[doc.id]
  const refused = gate(got.text, got.mode)
  if (refused) recorded[doc.id] = { status: refused }
  if (!WRITE && (refused || !want || want.status !== 'ok')) { check(`still refused as recorded at ${target.engine} [${doc.id}]`, !want || want.status === (refused || 'ok'), `${refused} vs ${want?.status}`); continue }
  if (refused) continue
  ran++
  if (doc.id === 'gold:fixture-b-pew-html') pewText = got
  const route = routeDocument(got.text, { sourceUrl: got.sourceUrl })
  const { rubric } = judgmentFor(route.profile.genre.roles, route.judgment.genres)
  const cls = classifyPosture(got.text, rubric)
  const result = analyze(got.text, rubric, cls.posture, { sourceUrl: got.sourceUrl })

  // 2
  const now = { status: 'ok', textSha: sha(got.text).slice(0, 24), s: sentenceRow(result).map((x) => x.slice(0, 3)) }
  recorded[doc.id] = now
  if (!WRITE) {
    const diff = compareRows({ ...want, s: want.s.map((x) => [...x, null, 0]) }, { ...now, s: now.s.map((x) => [...x, null, 0]) })
    check(`every sentence's tier and rung as recorded at ${target.engine} [${doc.id}]`, !diff, diff && `${diff.kind}: ${diff.detail}`)
  }
  sentences += result.claims.length

  // 3
  const all = splitSentences(segmentDocument(got.text).body).length
  const ks = new Set([...result.claims.map((c) => c.k), ...result.sorted.map((d) => d.k)])
  const shapes = result.sorted.every((d) => Object.keys(d).join() === 'k,offset,len,rule' && typeof d.rule === 'string' && Number.isInteger(d.len))
  check(`every sentence has one outcome; dropped ones carry no text [${doc.id}]`,
    ks.size === all && result.claims.length + result.sorted.length === all && shapes && result.claims.every((c) => SORTS.includes(c.sort)),
    `${result.claims.length} judged + ${result.sorted.length} dropped vs ${all} sentences`)
  for (const c of result.claims) tally[c.sort]++

  // 4
  const lost = result.claims.filter((c) => c.sort === 'unsupportable' && isAdmittedAbsence(c.text))
  check(`no admitted absence is sorted unsupportable [${doc.id}]`, lost.length === 0, `${lost.length}`)

  // 5
  const recs = result.claims.filter((c) => c.function === 'recommendation' && !['quotation', 'definition', 'scope'].includes(c.sortRule))
  check(`recommendations are prescriptive, and only they [${doc.id}]`,
    recs.every((c) => c.sort === 'prescriptive') && result.claims.filter((c) => c.sort === 'prescriptive').every((c) => c.function === 'recommendation'))

  // 6
  const sig = result.signals.find((s) => s.id === 'unsupportable')
  const n = result.summary.sortCounts.unsupportable
  const without = scoreDocument({ claims: result.claims, signals: result.signals.filter((s) => s.id !== 'unsupportable'), posture: result.posture, rubric, profile: result.profile })
  check(`the unsupportable signal counts them, as a note that costs nothing [${doc.id}]`,
    (n === 0 ? !sig : sig && sig.count === n && sig.severity === 'note' && sig.informational) && without.score === result.documentScore.score &&
    !result.signals.some((s) => s.id === 'platitude-density'))
}
check('benchmark documents ran', ran >= 1, `${ran}`)
console.log(`${ran} documents, ${sentences} judged sentences: ${SORTS.map((s) => `${tally[s]} ${s}`).join(', ')}`)

// 7
if (pewText) {
  const route = routeDocument(pewText.text, { sourceUrl: pewText.sourceUrl })
  const sorts = RUBRIC_ORDER.map((id) => {
    const r = getRubric(id)
    const res = analyze(pewText.text, r, classifyPosture(pewText.text, r).posture, { sourceUrl: pewText.sourceUrl })
    return new Map(res.claims.map((c) => [c.k, `${c.sort}:${c.sortRule}`]))
  })
  const ks = [...sorts[0].keys()].filter((k) => sorts.every((m) => m.has(k)))
  check('the sort is the same under every rubric, sentence by sentence', route && ks.length > 0 && ks.every((k) => sorts.every((m) => m.get(k) === sorts[0].get(k))))
}

if (WRITE) {
  writeFileSync(TARGET, JSON.stringify({
    _comment: 'Every judged sentence of the benchmark documents: per sentence [sha256(text) first 16, tier, rung], in document order. Written by node checks/claim-sort.test.mjs --write. Hashes only: fixture text stays out of the public repo. A change that moves a sentence on purpose re-records it in the same commit (evidence-detection change set; the claim-unit baseline is sentences-90fa8b3.json).',
    engine: engineCommit(), docs: { ...target.docs, ...recorded },
  }) + '\n')
  console.log(`WROTE checks/targets/sentences-benchmark.json at engine ${engineCommit()} (${Object.keys(recorded).length} documents recorded)`)
}
if (!ok) { console.error('\nclaim sort checks failed.'); process.exit(1) }
console.log('\nclaim sort checks passed.')
