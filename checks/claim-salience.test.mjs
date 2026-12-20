// check:salience — claim-unit Parts C, D and F.
//
//   1. Salience never reads the evidence: every benchmark document is analyzed
//      twice, once as the site does and once with the evidence stage stubbed
//      (every claim links to nothing). The ranks, and which claims are key,
//      must be identical; the stub must have moved some rung, or it proved
//      nothing. salienceView projects exactly k, text, function and sort.
//   2. A claim of one statement clears its ceiling exactly when its sentence
//      carries no flag (argument.consistency), on every benchmark document.
//   3. An argument exists only for a claim set of three or more; it holds
//      between three and twelve key claims; every key claim says why, in words.
//   4. The salience config and each benchmark's argument match
//      checks/targets/salience.json. A change that moves them on purpose
//      re-records it: node checks/claim-salience.test.mjs --write
import { readFileSync, writeFileSync, existsSync } from 'node:fs'
import { join } from 'node:path'
import { ROOT } from './lib/corpus.mjs'
import { benchmarkDocs, gate } from './lib/benchmark-docs.mjs'
import { routeDocument } from '../src/rubrics/route.js'
import { judgmentFor } from '../src/rubrics/index.js'
import { classifyPosture } from '../src/engine/classifyPosture.js'
import { analyze } from '../src/engine/analyze.js'
import { SALIENCE, SALIENCE_CONFIG, salienceView } from '../src/engine/claims/salience.js'
import { ARGUMENT } from '../src/engine/claims/argument.js'
import { sentenceHash } from '../src/engine/claims/identity.js'

// docs/evidence-section.md: words never shown to readers.
const BANNED = /\b(?:reach(?:es)?|carr(?:y|ies)|rung|tier|ground|grade|ceiling|posture|outruns?)\b/i
const TARGET = join(ROOT, 'checks', 'targets', 'salience.json')
const write = process.argv.includes('--write')
const failures = []
const fail = (m) => failures.push(m)

const view = salienceView({ k: 1, text: 't', function: 'other', sort: 'claim', rung: {}, flag: 'x', evidence: {}, overreach: {}, tier: {} })
if (Object.keys(view).sort().join() !== 'function,k,sort,text') fail(`salienceView reads more than k, text, function and sort: ${Object.keys(view).join(', ')}`)

const run = (text, sourceUrl, options = {}) => {
  const route = routeDocument(text, { sourceUrl })
  const { rubric } = judgmentFor(route.profile.genre.roles, route.judgment.genres)
  return analyze(text, rubric, classifyPosture(text, rubric).posture, { sourceUrl, ...options })
}

const got = { config: SALIENCE_CONFIG, argumentVersion: ARGUMENT.version, documents: {} }
let stubMoved = 0
let docs = 0
for (const d of benchmarkDocs()) {
  const doc = await d.read()
  if (!doc || gate(doc.text, doc.mode)) continue
  docs++
  const r = run(doc.text, doc.sourceUrl)
  const s = run(doc.text, doc.sourceUrl, { stubEvidence: true })
  const order = (x) => x.salience.ranked.map((u) => `${u.id}:${u.key ? 1 : 0}`).join(' ')
  if (order(r) !== order(s)) fail(`${d.id}: salience ranks move when the evidence stage is stubbed`)
  if (r.claims.some((c, i) => c.rung.key !== s.claims[i].rung.key)) stubMoved++
  const a = r.argument
  if (a.consistency.disagree) fail(`${d.id}: ${a.consistency.disagree} single-statement claims disagree with their sentence's flag (k ${a.consistency.at.join(', ')})`)
  const n = r.salience.counts.claims
  if (a.eligible !== n >= SALIENCE.floor) fail(`${d.id}: argument eligible ${a.eligible} with ${n} claims`)
  if (a.eligible && (a.keyClaims.length < SALIENCE.floor || a.keyClaims.length > SALIENCE.cap)) fail(`${d.id}: ${a.keyClaims.length} key claims, outside ${SALIENCE.floor}–${SALIENCE.cap}`)
  for (const k of a.keyClaims) {
    if (!k.reason || k.reason.length < 20) fail(`${d.id}: key claim ${k.rank} gives no reason`)
    if (BANNED.test(k.reason)) fail(`${d.id}: key claim ${k.rank}'s reason uses a word readers never see: ${k.reason}`)
    if (k.filled && !/so the argument has three key claims/.test(k.reason)) fail(`${d.id}: key claim ${k.rank} filled to the floor without saying so`)
  }
  for (const x of r.salience.sections) if (!['line', 'run-in', 'fallback'].includes(x.how)) fail(`${d.id}: section ${x.kind} found by ${x.how}`)
  const cov = r.salience.counts.coverage
  if (cov.document === 'heading' && !r.salience.sections.some((x) => x.how !== 'fallback')) fail(`${d.id}: coverage says heading, but no section was found by one`)
  if (cov.summary === 'heading' && r.salience.sections.some((x) => x.kind === 'opening-fallback')) fail(`${d.id}: an opening fallback beside a summary heading`)
  const text = (k) => sentenceHash(r.claims.find((c) => c.k === k).text)
  got.documents[d.id] = a.eligible
    ? { key: a.keyClaims.length, supported: a.share.supported, ...(a.share.adviceNoStudy ? { adviceNoStudy: a.share.adviceNoStudy } : {}), weakestSteps: a.weakest?.steps ?? null, weakest: a.weakest ? text(a.weakest.k) : null, coverage: r.salience.counts.coverage.document, background: [r.background.notClear, r.background.claims, ...(r.background.adviceNoStudy ? [r.background.adviceNoStudy] : [])] }
    : { eligible: false }
}
if (docs && !stubMoved) fail('the evidence stub moved no rung on any benchmark document, so the invariance proves nothing')

if (write) {
  writeFileSync(TARGET, `${JSON.stringify(got, null, 1)}\n`)
  console.log(`check:salience: recorded ${Object.keys(got.documents).length} documents to checks/targets/salience.json (config ${SALIENCE_CONFIG})`)
} else if (!existsSync(TARGET)) fail('checks/targets/salience.json is missing; record it with --write')
else {
  const want = JSON.parse(readFileSync(TARGET, 'utf8'))
  if (want.config !== got.config) fail(`salience config ${got.config}, recorded ${want.config}: re-record on purpose with --write`)
  if (want.argumentVersion !== got.argumentVersion) fail(`argument version ${got.argumentVersion}, recorded ${want.argumentVersion}`)
  for (const [id, w] of Object.entries(want.documents)) {
    if (!got.documents[id]) { if (docs) console.log(`  (skipped ${id}: not on this machine)`); continue }
    if (JSON.stringify(w) !== JSON.stringify(got.documents[id])) fail(`${id}: argument ${JSON.stringify(got.documents[id])}, recorded ${JSON.stringify(w)}`)
  }
}

if (failures.length) { for (const f of failures) console.error(`  ✗ ${f}`); console.error(`check:salience: ${failures.length} failure(s)`); process.exit(1) }
console.log(`check:salience: ${docs} documents; ranks identical with the evidence stage stubbed (stub moved rungs in ${stubMoved}); single-statement claims agree with their flags; config ${SALIENCE_CONFIG}`)
