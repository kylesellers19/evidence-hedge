// ─────────────────────────────────────────────────────────────────────────────
// The claim sort (claim-unit Part A): every sentence is claim, not_a_claim,
// prescriptive or unsupportable, and sorting moves nothing the engine judged.
//
//   1. The sort's rules on stated cases, the change set's own examples first.
//   2. Acceptance standard 1 on the benchmark documents: the same sentences
//      judged, each at the same tier and rung, as at 90fa8b3
//      (checks/targets/sentences-90fa8b3.json, hashes only).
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

import { readFileSync, existsSync } from 'node:fs'
import { join } from 'node:path'
import { ROOT, CACHE, COMMITTED, loadCorpus, extractPdfFile } from './lib/corpus.mjs'
import { sha, sentenceRow, compareRows } from './lib/sentences.mjs'
import { normalizeText } from '../src/ingest/normalizer.js'
import { readerBodyToText } from '../src/ingest/fetchLink.js'
import { validateText } from '../src/ingest/validateText.js'
import { routeDocument } from '../src/rubrics/route.js'
import { judgmentFor, getRubric, RUBRIC_ORDER } from '../src/rubrics/index.js'
import { classifyPosture } from '../src/engine/classifyPosture.js'
import { analyze } from '../src/engine/analyze.js'
import { splitSentences } from '../src/engine/extractClaims.js'
import { segmentDocument } from '../src/engine/measure/segment.js'
import { sortSentence, isAdmittedAbsence, SORTS } from '../src/engine/claims/sort.js'
import { scoreDocument } from '../src/engine/scoreDocument.js'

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
const target = JSON.parse(readFileSync(join(ROOT, 'checks', 'targets', 'sentences-90fa8b3.json'), 'utf8'))

async function readDoc(d) {
  if (d.source === 'reader') {
    for (const p of [join(COMMITTED, `${d.id}.raw.txt`), join(CACHE, `${d.id}.raw.txt`)]) if (existsSync(p)) return { text: readerBodyToText(readFileSync(p, 'utf8')), mode: 'link', sourceUrl: d.url || '' }
    return null
  }
  if (d.source === 'committed') {
    const p = join(ROOT, d.path)
    if (!existsSync(p)) return null
    if (p.endsWith('.pdf')) return { text: await extractPdfFile(p), mode: 'upload', sourceUrl: '' }
    return { text: normalizeText(readFileSync(p, 'utf8').trim()), mode: 'paste', sourceUrl: '' }
  }
  const pdf = join(CACHE, `${d.id}.pdf`)
  if (existsSync(pdf)) return { text: await extractPdfFile(pdf), mode: 'upload', sourceUrl: '' }
  for (const p of [join(COMMITTED, `${d.id}.txt`), join(CACHE, `${d.id}.txt`)]) if (existsSync(p)) return { text: readFileSync(p, 'utf8'), mode: 'upload', sourceUrl: '' }
  return null
}
const docs = loadCorpus().map((d) => ({ id: `gold:${d.id}`, read: () => readDoc(d) }))
for (const [id, path] of [['fixture:fixture-c-gensler-fandom-2026', 'checks/data/fixtures/fixture-c-gensler-fandom-2026.pdf'], ['academic:satish-ehp-2012', 'checks/data/academic/satish-ehp-2012.pdf']]) {
  docs.push({ id, read: async () => (existsSync(join(ROOT, path)) ? { text: await extractPdfFile(join(ROOT, path)), mode: 'upload', sourceUrl: '' } : null) })
}

function gate(text, mode) {
  if (!text.trim()) return 'empty'
  const first = mode === 'upload' ? validateText(text, { path: 'file' }) : validateText(text, { path: mode })
  if (!first.ok && !(mode === 'upload' && first.reason === 'empty')) return first.reason
  const branch = validateText(text)
  return branch.ok ? null : branch.reason
}

let ran = 0
let sentences = 0
const tally = Object.fromEntries(SORTS.map((s) => [s, 0]))
let pewText = null
for (const doc of docs) {
  const got = await doc.read()
  if (!got) { console.log(`SKIP ${doc.id} — file absent`); continue }
  const want = target.docs[doc.id]
  const refused = gate(got.text, got.mode)
  if (refused || !want || want.status !== 'ok') { check(`still refused as at 90fa8b3 [${doc.id}]`, !want || want.status === (refused || 'ok'), `${refused} vs ${want?.status}`); continue }
  ran++
  if (doc.id === 'gold:fixture-b-pew-html') pewText = got
  const route = routeDocument(got.text, { sourceUrl: got.sourceUrl })
  const { rubric } = judgmentFor(route.profile.genre.roles, route.judgment.genres)
  const cls = classifyPosture(got.text, rubric)
  const result = analyze(got.text, rubric, cls.posture, { sourceUrl: got.sourceUrl })

  // 2
  const now = { status: 'ok', textSha: sha(got.text).slice(0, 24), s: sentenceRow(result).map((x) => x.slice(0, 3)) }
  const diff = compareRows({ ...want, s: want.s.map((x) => [...x, null, 0]) }, { ...now, s: now.s.map((x) => [...x, null, 0]) })
  check(`every sentence's tier and rung as at 90fa8b3 [${doc.id}]`, !diff, diff && `${diff.kind}: ${diff.detail}`)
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

if (!ok) { console.error('\nclaim sort checks failed.'); process.exit(1) }
console.log('\nclaim sort checks passed.')
