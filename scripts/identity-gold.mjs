// ─────────────────────────────────────────────────────────────────────────────
// Gold set 2 (claim-unit Part H): Kyle's claim identity labels over the 30
// gold-set documents, and the Gate 3 measurement of I1 and I3 against them.
//
//   node scripts/identity-gold.mjs --pick     choose the 30 documents (shared by gold sets 2 to 4)
//   node scripts/identity-gold.mjs --draw     one labeling CSV per document
//   node scripts/identity-gold.mjs --score    Gate 3, once labeled copies exist
//
// The 30 documents are stratified by the List's report type and the document's
// 90fa8b3 score (terciles), with seeded picks inside each cell, and limited to
// claim sets of MIN_SET to MAX_SET sentences so a document can be labeled whole
// (identity pairs span a document: an executive summary and a conclusion), with
// at most one document per firm within a type and two per firm overall. The
// pick is committed (checks/claim-unit-gold-docs.json: ids and strata, no text).
//
// Each document's CSV lists its claim set (sentences sorted claim or
// prescriptive) in document order: row_id, paragraph, sentence, same_as, notes.
// Kyle writes in same_as the row_id of an EARLIER sentence that states the same
// claim, or leaves it blank. The engine's claims are never shown.
//
// Labels are anchored to sentence hashes, never to claim ids (Gate 1
// correction): --score re-runs the engine at its current configuration on the
// 30 documents and matches Kyle's rows to sentences by hash, so a change to an
// identity threshold never forces relabeling.
//
//   checks/data/review/identity/<nn>-<slug>.csv     labeling files (gitignored: text)
//   checks/data/review/identity/key.json            row → sentence hash, per document
//   checks/data/review/identity/README.md           the instructions
// Kyle labels copies in checks/data/review/labeled/identity/.
//   checks/reports/identity-gold2-<config>.json     Gate 3 (numbers only)
// ─────────────────────────────────────────────────────────────────────────────

import { readFileSync, writeFileSync, existsSync, mkdirSync, readdirSync } from 'node:fs'
import { join } from 'node:path'
import { createHash } from 'node:crypto'
import { ROOT } from '../checks/lib/corpus.mjs'
import { researchRoot } from '../checks/lib/research.mjs'
import { listDocuments, textOf } from './audit-corpus.mjs'
import { REVIEW_DIR, LABELED_DIR, toCsv, parseCsv } from '../checks/lib/review.mjs'
import { wilson } from '../checks/lib/metrics.mjs'
import { routeDocument } from '../src/rubrics/route.js'
import { judgmentFor } from '../src/rubrics/index.js'
import { classifyPosture } from '../src/engine/classifyPosture.js'
import { analyze } from '../src/engine/analyze.js'
import { sentenceHash, identifyClaims, IDENTITY, IDENTITY_CONFIG } from '../src/engine/claims/identity.js'

const has = (f) => process.argv.includes(`--${f}`)
const sha = (s) => createHash('sha256').update(s).digest('hex')

export const GOLD_DOCS_SEED = 20261219  // PROVISIONAL — not ratified (date drawn)
export const MIN_SET = 10               // PROVISIONAL — not ratified (the List's floor: 10 claims)
export const MAX_SET = 300              // PROVISIONAL — not ratified (a document Kyle can label whole)
export const MAX_PER_FIRM = 2           // PROVISIONAL — not ratified (and one per firm within a type: no templated near-copies)
// Documents per report type; small types over-sampled so marketing and press
// material can be compared with research reports (P1). PROVISIONAL — not ratified.
export const PER_TYPE = {
  'Research report': 6, 'Industry or market report': 5, 'White paper': 4, 'Marketing material': 4, 'Opinion or commentary': 3,
  'News article': 2, 'Survey report': 2, 'Press release': 2, Other: 2,
}

const DOCS_FILE = join(ROOT, 'checks', 'claim-unit-gold-docs.json')
const DIR = join(REVIEW_DIR, 'identity')
const LDIR = join(LABELED_DIR, 'identity')
const AUDIT = join(ROOT, 'checks', 'data', 'audit')

function siteRun(text, sourceUrl) {
  const route = routeDocument(text, { sourceUrl })
  const { rubric } = judgmentFor(route.profile.genre.roles, route.judgment.genres)
  return analyze(text, rubric, classifyPosture(text, rubric).posture, { sourceUrl })
}
const inSet = (c) => c.sort === 'claim' || c.sort === 'prescriptive'

// ── Pick: the 30 documents ──────────────────────────────────────────────────
function pick() {
  const types = JSON.parse(readFileSync(join(AUDIT, 'list-report-types-20261219.json'), 'utf8')).types
  const ledger = ['prop-base-90fa8b3', 'run15w-90fa8b3'].flatMap((t) => readFileSync(join(AUDIT, `ledger-${t}.jsonl`), 'utf8').trim().split('\n').map((l) => JSON.parse(l)))
  const rows = readFileSync(join(AUDIT, 'sentences-claimunit-B.jsonl'), 'utf8').trim().split('\n').map((l) => JSON.parse(l))
  const setSize = new Map(rows.filter((r) => r.status === 'ok').map((r) => [r.id, r.claim.filter((x) => x >= 0).length]))
  // One row per text: the duplicate texts are off the List.
  const seenText = new Set()
  const listed = ledger.filter((r) => r.status === 'ok' && r.score != null && types[r.textSha] && !seenText.has(r.textSha) && seenText.add(r.textSha))
  const scores = listed.map((r) => r.score).sort((a, b) => a - b)
  const t1 = scores[Math.floor(scores.length / 3)], t2 = scores[Math.floor((2 * scores.length) / 3)]
  const band = (s) => (s < t1 ? 'low' : s < t2 ? 'mid' : 'high')
  const frame = listed.filter((r) => setSize.get(r.id) >= MIN_SET && setSize.get(r.id) <= MAX_SET)
  const order = (r) => sha(`${GOLD_DOCS_SEED}:${r.id}`)
  const firmOf = (id) => id.split('/')[1]   // aec:<group>/<firm>/<report>
  const perFirm = new Map()
  const chosen = []
  const bands = ['low', 'mid', 'high']
  for (const [type, n] of Object.entries(PER_TYPE)) {
    const inType = frame.filter((r) => types[r.textSha] === type).sort((x, y) => (order(x) < order(y) ? -1 : 1))
    const firmsInType = new Set()
    const ok = (r) => !chosen.some((c) => c.id === r.id) && !firmsInType.has(firmOf(r.id)) && (perFirm.get(firmOf(r.id)) || 0) < MAX_PER_FIRM
    const take = (r, b) => {
      firmsInType.add(firmOf(r.id)); perFirm.set(firmOf(r.id), (perFirm.get(firmOf(r.id)) || 0) + 1)
      chosen.push({ id: r.id, type, band: b, score90fa8b3: r.score, claimSet: setSize.get(r.id), textSha: r.textSha })
    }
    // The type's places go round the three bands from a seeded start; a band
    // with no eligible document passes its place to the next band, then the next.
    const start = parseInt(sha(`${GOLD_DOCS_SEED}:${type}`).slice(0, 8), 16) % 3
    for (let i = 0; i < n; i++) {
      for (let step = 0; step < 3; step++) {
        const b = bands[(start + i + step) % 3]
        const r = inType.find((x) => band(x.score) === b && ok(x))
        if (r) { take(r, band(r.score)); break }
      }
    }
  }
  const out = {
    _comment: 'The 30 documents of claim-unit gold sets 2 to 4: stratified by the List\'s report type and the 90fa8b3 score tercile, seeded picks within each cell, claim sets of MIN_SET to MAX_SET sentences, at most one document per firm within a type and MAX_PER_FIRM per firm overall (scripts/identity-gold.mjs --pick). Ids and strata only; no text.',
    seed: GOLD_DOCS_SEED, minSet: MIN_SET, maxSet: MAX_SET, maxPerFirm: MAX_PER_FIRM, perType: PER_TYPE, scoreTerciles: [t1, t2],
    frame: { listed: listed.length, withinSize: frame.length, excludedLonger: listed.filter((r) => setSize.get(r.id) > MAX_SET).length, excludedShorter: listed.filter((r) => setSize.get(r.id) < MIN_SET).length },
    documents: chosen.map((d, i) => ({ n: i + 1, ...d })),
  }
  writeFileSync(DOCS_FILE, JSON.stringify(out, null, 1) + '\n')
  console.log(`picked ${chosen.length} documents (frame ${frame.length} of ${listed.length} listed; terciles ${t1}, ${t2}); claim sets total ${chosen.reduce((s, d) => s + d.claimSet, 0)} sentences → ${DOCS_FILE}`)
  for (const d of out.documents) console.log(`  ${String(d.n).padStart(2)} ${d.type.padEnd(26)} ${d.band.padEnd(4)} ${String(d.score90fa8b3).padStart(4)} ${String(d.claimSet).padStart(4)}  ${d.id}`)
}

async function runDoc(id) {
  const doc = listDocuments().find((d) => d.id === id)
  const got = await textOf(doc)
  if (sha(got.text).slice(0, 24) !== JSON.parse(readFileSync(DOCS_FILE, 'utf8')).documents.find((d) => d.id === id).textSha) throw new Error(`text of ${id} changed since the pick`)
  return siteRun(got.text, doc.mode === 'link' ? doc.url : '')
}
const fileOf = (d) => `${String(d.n).padStart(2, '0')}-${d.id.split('/').pop().slice(0, 50)}.csv`

// ── Draw: one labeling CSV per document ─────────────────────────────────────
async function draw() {
  const { documents } = JSON.parse(readFileSync(DOCS_FILE, 'utf8'))
  mkdirSync(DIR, { recursive: true })
  const key = { config: IDENTITY_CONFIG, version: IDENTITY.version, documents: {} }
  let total = 0
  for (const d of documents) {
    const result = await runDoc(d.id)
    const where = new Map((result.units || []).flatMap((u) => u.members.map((m) => [m.k, m.paragraph])))
    const set = result.claims.filter(inSet)
    const rows = set.map((c, i) => ({ row_id: `d${String(d.n).padStart(2, '0')}-${String(i + 1).padStart(4, '0')}`, paragraph: where.get(c.k) ?? '', sentence: c.text, same_as: '', notes: '' }))
    writeFileSync(join(DIR, fileOf(d)), toCsv(rows, ['row_id', 'paragraph', 'sentence', 'same_as', 'notes']))
    key.documents[d.id] = { file: fileOf(d), rows: Object.fromEntries(set.map((c, i) => [rows[i].row_id, sentenceHash(c.text)])) }
    total += rows.length
  }
  writeFileSync(join(DIR, 'key.json'), JSON.stringify(key, null, 1) + '\n')
  writeFileSync(join(DIR, 'README.md'), README(documents.length, total))
  console.log(`gold set 2: ${documents.length} documents, ${total} sentences → ${DIR}\nLabel copies in ${LDIR}`)
}

const README = (n, total) => `# Gold set 2: which sentences state the same claim

${n} documents, ${total} sentences: each document's claim set (the sentences the sort calls claim or prescriptive), in document order, one CSV per document. Label copies in \`labeled/identity/\`, same file names.

**same_as**: the \`row_id\` of an earlier sentence in the same file that states the same claim. Leave blank when the sentence states nothing said before. One earlier row is enough: if rows 3, 9 and 40 state one claim, write \`d01-0003\` against 9 and against 40 (or \`d01-0009\` against 40; either joins all three).

The same claim: the same finding, figure, reading or recommendation, whatever the wording ("six in ten employees prefer hybrid work" and "61% of employees prefer hybrid work"). Not the same claim: the same figure said of something else, or one claim that builds on another.

**notes**: anything; read, never scored. \`paragraph\` is the engine's paragraph count, to show where a sentence sits.

The engine's grouping is not shown. Labels are matched to sentences by a hash of their text, so a change to the engine's thresholds never asks for relabeling.
`

// ── Gate 3: I1 and I3 against Kyle's groups, per tier, both directions ──────
// The I4 links the research repo wrote (claimunit.i4), by document: [[k, k, ims], ...].
const I4_DIR = join(researchRoot(), 'data', 'claimunit')
export function i4Links(tag = 'claimunit-B') {
  const out = new Map()
  if (!existsSync(I4_DIR)) return out
  for (const f of readdirSync(I4_DIR).filter((x) => x.startsWith(`i4-${tag}.shard-`))) {
    for (const l of readFileSync(join(I4_DIR, f), 'utf8').trim().split('\n').filter(Boolean)) { const r = JSON.parse(l); out.set(r.id, r) }
  }
  return out
}

async function score() {
  const { documents } = JSON.parse(readFileSync(DOCS_FILE, 'utf8'))
  const key = JSON.parse(readFileSync(join(DIR, 'key.json'), 'utf8'))
  const report = { config: IDENTITY_CONFIG, version: IDENTITY.version, labelTier: 'gold', coder: 'Kyle', documents: {} }
  const out = join(ROOT, 'checks', 'reports', `identity-gold2-${IDENTITY_CONFIG}.json`)
  const labeledFiles = existsSync(LDIR) ? readdirSync(LDIR).filter((f) => f.endsWith('.csv')) : []
  if (!labeledFiles.length) {
    writeFileSync(out, JSON.stringify({ ...report, status: 'pending', reason: 'no labeled files in checks/data/review/labeled/identity/' }, null, 1) + '\n')
    console.log('PENDING gold set 2 — not labeled yet')
    return
  }
  const i4 = i4Links()
  const JOINS = ['averageLinkage', 'singleLinkage', 'withI4']
  const TIERS = ['I1', 'I3', 'I4']
  const z = () => [0, 0]
  const pool = {
    join: Object.fromEntries(JOINS.map((j) => [j, { precision: z(), recall: z() }])),
    tier: Object.fromEntries(TIERS.map((t) => [t, { precision: z(), recall: z() }])),
    gap: { missed: 0, missedLinkedByI4: 0 },
  }
  for (const d of documents) {
    const k = key.documents[d.id]
    if (!labeledFiles.includes(k.file)) continue
    const labels = parseCsv(readFileSync(join(LDIR, k.file), 'utf8'))
    // Kyle's groups, by sentence hash.
    const gp = new Map()
    const gfind = (h) => { while (gp.get(h) !== h) { gp.set(h, gp.get(gp.get(h))); h = gp.get(h) } return h }
    for (const h of Object.values(k.rows)) gp.set(h, h)
    for (const r of labels) {
      const a = k.rows[r.row_id], b = k.rows[String(r.same_as || '').trim()]
      if (a && b) gp.set(gfind(a), gfind(b))
    }
    // The engine at its current configuration, matched by hash: the shipped
    // join, the old single-linkage join, and the shipped join with I4's links.
    const result = await runDoc(d.id)
    const hashOfK = new Map(result.claims.map((c) => [c.k, sentenceHash(c.text)]))
    const extra = (i4.get(d.id)?.pairs || []).map(([a, b]) => [a, b])
    const runs = {
      averageLinkage: identifyClaims(result.claims),
      singleLinkage: identifyClaims(result.claims, [], { linkDensity: 1e-9 }),
      withI4: identifyClaims(result.claims, [], { extraLinks: extra }),
    }
    const claimOf = Object.fromEntries(JOINS.map((j) => [j, new Map(runs[j].units.flatMap((u) => u.members.map((m) => [m.hash, u.id])))]))
    const direct = new Map(runs.withI4.links.map((l) => [[hashOfK.get(l.a), hashOfK.get(l.b)].sort().join('|'), l.tiers]))
    const hashes = [...new Set(Object.values(k.rows))].filter((h) => claimOf.averageLinkage.has(h))
    const cell = {
      join: Object.fromEntries(JOINS.map((j) => [j, { precision: z(), recall: z() }])),
      tier: Object.fromEntries(TIERS.map((t) => [t, { precision: z(), recall: z() }])),
      gap: { missed: 0, missedLinkedByI4: 0 },
    }
    for (let i = 0; i < hashes.length; i++) for (let j = i + 1; j < hashes.length; j++) {
      const a = hashes[i], b = hashes[j]
      const same = gfind(a) === gfind(b)
      const tiers = direct.get([a, b].sort().join('|')) || []
      for (const jn of JOINS) {
        const joined = claimOf[jn].get(a) === claimOf[jn].get(b)
        if (joined) { cell.join[jn].precision[0] += same; cell.join[jn].precision[1]++ }   // over-merging: joined pairs Kyle does not join
        if (same) { cell.join[jn].recall[0] += joined; cell.join[jn].recall[1]++ }         // under-merging: Kyle's pairs left apart
      }
      for (const t of TIERS) {
        if (tiers.includes(t)) { cell.tier[t].precision[0] += same; cell.tier[t].precision[1]++ }
        if (same) { cell.tier[t].recall[0] += tiers.includes(t); cell.tier[t].recall[1]++ }
      }
      if (same && claimOf.averageLinkage.get(a) !== claimOf.averageLinkage.get(b)) { cell.gap.missed++; cell.gap.missedLinkedByI4 += tiers.includes('I4') }
    }
    const add = (x, y) => { x[0] += y[0]; x[1] += y[1] }
    for (const jn of JOINS) { add(pool.join[jn].precision, cell.join[jn].precision); add(pool.join[jn].recall, cell.join[jn].recall) }
    for (const t of TIERS) { add(pool.tier[t].precision, cell.tier[t].precision); add(pool.tier[t].recall, cell.tier[t].recall) }
    pool.gap.missed += cell.gap.missed; pool.gap.missedLinkedByI4 += cell.gap.missedLinkedByI4
    report.documents[d.id] = { type: d.type, sentences: hashes.length, goldClaims: new Set(hashes.map(gfind)).size,
      engineClaims: Object.fromEntries(JOINS.map((jn) => [jn, new Set(hashes.map((h) => claimOf[jn].get(h))).size])), i4Scored: i4.has(d.id), cell }
  }
  const W = ([s, n]) => wilson(s, n)
  const inv = ([s, n]) => wilson(n - s, n)
  report.status = 'ok'
  report.labeledDocuments = Object.keys(report.documents).length
  report.note = 'Pairs within a document are not independent; the Wilson intervals treat them as if they were and are narrower than the truth.'
  report.joins = Object.fromEntries(JOINS.map((jn) => [jn, {
    mergingPrecision: W(pool.join[jn].precision), overMerge: inv(pool.join[jn].precision),
    mergingRecall: W(pool.join[jn].recall), underMerge: inv(pool.join[jn].recall),
  }]))
  report.tiers = Object.fromEntries(TIERS.map((t) => [t, { linkPrecision: W(pool.tier[t].precision), linkRecall: W(pool.tier[t].recall) }]))
  report.i4Gap = { kylesPairsLeftApart: pool.gap.missed, ofThemLinkedByI4: wilson(pool.gap.missedLinkedByI4, pool.gap.missed) }
  writeFileSync(out, JSON.stringify(report, null, 1) + '\n')
  console.log(`gold set 2 scored over ${report.labeledDocuments} documents → ${out}`)
  for (const jn of JOINS) { const r = report.joins[jn]; console.log(`  ${jn.padEnd(15)} over-merge ${r.overMerge.p} [${r.overMerge.lo}, ${r.overMerge.hi}] (${r.overMerge.n} joined pairs)   under-merge ${r.underMerge.p} [${r.underMerge.lo}, ${r.underMerge.hi}] (${r.underMerge.n} of Kyle's pairs)`) }
  for (const t of TIERS) { const r = report.tiers[t]; console.log(`  ${t} links: precision ${r.linkPrecision.p} (${r.linkPrecision.n})  recall ${r.linkRecall.p} (${r.linkRecall.n})`) }
}

if (has('pick')) pick()
else if (has('draw')) await draw()
else if (has('score')) await score()
else console.log('usage: --pick | --draw | --score')
