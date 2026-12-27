// ─────────────────────────────────────────────────────────────────────────────
// Every claim of every corpus report, for the claim propagation engine
// (research repo, propagation/). The shipped engine is the only source of
// claims and measurements; this script reads them and changes nothing.
//
//   node --max-old-space-size=6144 scripts/export-claims.mjs --baseline <tag> --tag <tag> [--shard 1/4] [--only <id>,<id>]
//   node scripts/export-claims.mjs --baseline <tag> --tag <tag> --merge
//
// Run it from a `git archive` of the pinned commit with ENGINE_SHA set, as the
// corpus audit is run. It reads the corpus audit's ledger for that build
// (checks/data/audit/ledger-<baseline>.jsonl): every row the audit read
// (status ok) is run through the same site path (scripts/audit-corpus.mjs
// siteRun), and the export records whether the text hash and the engine
// signature equal the ledger's. A difference is reported, never hidden.
//
// Per document, the PDF's per-page text is read again (the audit's text cache
// keeps only a page count) and must normalize to exactly the audit's text;
// pages place each sentence (src/engine/pages.js).
//
// Writes, under checks/data/propagation/export-<tag>/ (gitignored; it holds
// document text):
//   docs.jsonl     one row per document: ids, manifest fields, engine identity,
//                  routing, counts, score, baseline agreement
//   claims.jsonl   one row per claim: span, page, every flag and measurement
//   units.jsonl    one row per body sentence: span, page, section, claim index
//   texts/<report_id>.txt   the text analyze() received (offsets index it)
//   meta.json      engine identity, counts, unplaced sentences and claims
// ─────────────────────────────────────────────────────────────────────────────

import { readFileSync, writeFileSync, appendFileSync, readdirSync, existsSync, mkdirSync, openSync, writeSync, closeSync } from 'node:fs'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { ROOT } from '../checks/lib/corpus.mjs'
import { listDocuments, textOf, pagesOf as savedPagesOf, siteRun, engineSig } from './audit-corpus.mjs'
import { TEXT_ONLY } from './lib/text-store.mjs'
import { reconstructPage } from '../src/ingest/extractPdf.js'
import { normalizeDocument } from '../src/ingest/normalizer.js'
import { sha256, engineContentHash, placeUnits, claimFields, publicUnit, codePointIndex } from '../checks/lib/export-fields.mjs'

const arg = (name, dflt = null) => {
  const i = process.argv.indexOf(`--${name}`)
  return i < 0 ? dflt : process.argv[i + 1]
}
const TAG = arg('tag')
const BASE = arg('baseline')
if (!TAG || !BASE) { console.error('usage: export-claims.mjs --baseline <ledger tag> --tag <export tag> [--shard k/n] [--only ids] | --merge'); process.exit(2) }
const ENGINE = process.env.ENGINE_SHA || 'unknown'
const OUT = join(ROOT, 'checks', 'data', 'propagation', `export-${TAG}`)
const PAGES = join(ROOT, 'checks', 'data', 'propagation', 'page-cache')
mkdirSync(join(OUT, 'texts'), { recursive: true })
mkdirSync(PAGES, { recursive: true })

const pdfjs = await import('pdfjs-dist/legacy/build/pdf.mjs')
const lib = pdfjs.default || pdfjs
const ingestKey = sha256(['../src/ingest/extractPdf.js', '../src/ingest/normalizer.js'].map((p) => readFileSync(new URL(p, import.meta.url), 'utf8')).concat(lib.version).join('\0')).slice(0, 12)

async function pagesOf(path) {
  const bytes = readFileSync(path)
  const cached = join(PAGES, `${sha256(bytes).slice(0, 24)}-${ingestKey}.json`)
  if (existsSync(cached)) return JSON.parse(readFileSync(cached, 'utf8')).pages
  const task = lib.getDocument({ data: new Uint8Array(bytes), useWorkerFetch: false, isEvalSupported: false, useSystemFonts: false, verbosity: 0 })
  const pdf = await task.promise
  const pages = []
  for (let i = 1; i <= pdf.numPages; i++) pages.push(reconstructPage((await (await pdf.getPage(i)).getTextContent()).items))
  await task.destroy()
  writeFileSync(cached, JSON.stringify({ pages }))
  return pages
}

const manifestRows = new Map()
for (const f of readdirSync(join(ROOT, 'checks', 'data', 'aec')).filter((f) => /^manifest-.*\.json$/.test(f)).sort()) {
  for (const m of JSON.parse(readFileSync(join(ROOT, 'checks', 'data', 'aec', f), 'utf8'))) manifestRows.set(`aec:${m.file.replace(/\.pdf$/i, '')}`, { ...m, manifest: f })
}

async function exportDoc(doc, base) {
  const got = await textOf(doc)
  const text = got.text
  const pages = TEXT_ONLY || !existsSync(doc.pdf) ? await savedPagesOf(doc) : await pagesOf(doc.pdf)
  const pagesConsistent = normalizeDocument(pages) === text
  const reportId = sha256(text)
  const run = siteRun(text, '')
  const sig = engineSig(run)
  const { result, rubric, cls, route } = run
  const { units, sentences, unplaced } = placeUnits(text, pagesConsistent ? pages : null)
  const attr = result.attribution?.sentences || []
  const cp = codePointIndex(text)
  // Claims are a subsequence of the body sentences, matched in order by the
  // sentence each came from (attribution.js does the same).
  let k = 0
  const claims = result.claims.map((c, i) => {
    while (k < sentences.length && sentences[k] !== (c.sentence || c.text)) k++
    const unit = k < sentences.length ? units[k] : null
    if (unit) { unit.claim_index = c.id; k++ }
    return claimFields({ c, record: result.records?.[i], unit, text, reportId, cp })
  })
  for (const u of units) {
    if (u.claim_index === undefined) u.claim_index = null
    const a = attr.length === units.length ? attr[u.unit_index] : null
    u.attribution_label = a ? a.label ?? null : null
  }
  const m = manifestRows.get(doc.id) || {}
  const s = result.documentScore
  const row = {
    id: doc.id, report_id: reportId, text_sha24: reportId.slice(0, 24),
    firm: doc.firm || null, title: doc.title || null, segment: m.segment ?? null, published: doc.published || null,
    pdf_url: doc.url || null, landing_url: m.page ?? null, manifest: m.manifest ?? null, via: m.via ?? null, pdf_bytes: m.bytes ?? null,
    engine: ENGINE, chars: text.length, code_points: cp(text.length), pages: pages.length, pages_consistent: pagesConsistent,
    rubric: rubric.id, standard: rubric.base || rubric.id, judged_as: rubric.label, genres: route.judgment.genres,
    roles: Object.fromEntries(Object.entries(route.profile.genre.roles).map(([kk, v]) => [kk, v ? v.kind : null])),
    posture: cls.posture, provenance: result.profile.provenance.kind, design: result.profile.design.design,
    score: s.score, claims: claims.length, units: units.length,
    unplaced_units: unplaced, unplaced_claims: claims.filter((c) => !c.placed).length,
    attribution_aligned: attr.length === units.length,
    signals: (result.signals || []).map((g) => `${g.id}:${g.positive ? 'positive' : g.severity}`),
    sig,
    baseline: { tag: BASE, text_sha24: base.textSha, sig: base.sig, score: base.score ?? null, text_matches: base.textSha === reportId.slice(0, 24), sig_matches: base.sig === sig, score_matches: (base.score ?? null) === (s.score ?? null) },
  }
  return { row, claims, units: units.map(publicUnit), text }
}

async function main() {
  if (process.argv.includes('--merge')) return merge()
  const ledger = new Map(readFileSync(join(ROOT, 'checks', 'data', 'audit', `ledger-${BASE}.jsonl`), 'utf8').trim().split('\n').map((l) => JSON.parse(l)).map((r) => [r.id, r]))
  const [k, n] = arg('shard', '1/1').split('/').map(Number)
  const only = arg('only') ? new Set(arg('only').split(',')) : null
  const docs = listDocuments().filter((d) => d.corpus === 'aec' && (!only || only.has(d.id)))
  const mine = docs.filter((_, i) => i % n === k - 1)
  const files = Object.fromEntries(['docs', 'claims', 'units'].map((f) => [f, join(OUT, `${f}.shard-${k}.jsonl`)]))
  const done = new Set(existsSync(files.docs) ? readFileSync(files.docs, 'utf8').trim().split('\n').filter(Boolean).map((l) => JSON.parse(l).id) : [])
  let i = 0
  for (const doc of mine) {
    i++
    if (done.has(doc.id)) continue
    const base = ledger.get(doc.id)
    let out
    if (!base || base.status !== 'ok') out = { row: { id: doc.id, engine: ENGINE, skipped: base ? `ledger status ${base.status}` : 'not in the baseline ledger' }, claims: [], units: [] }
    else {
      try { out = await exportDoc(doc, base) } catch (e) { out = { row: { id: doc.id, engine: ENGINE, error: String(e?.stack || e).slice(0, 400) }, claims: [], units: [] } }
    }
    if (out.text) writeFileSync(join(OUT, 'texts', `${out.row.report_id}.txt`), out.text)
    // Claims and units first, the doc row last: a resumed run redoes a doc whose row is missing.
    appendFileSync(files.claims, out.claims.map((c) => JSON.stringify({ id: doc.id, ...c }) + '\n').join(''))
    appendFileSync(files.units, out.units.map((u) => JSON.stringify({ id: doc.id, report_id: out.row.report_id, ...u }) + '\n').join(''))
    appendFileSync(files.docs, JSON.stringify(out.row) + '\n')
    if (i % 50 === 0 || out.row.error || (out.row.baseline && !out.row.baseline.sig_matches)) console.log(`[${k}/${n}] ${i}/${mine.length} ${doc.id} ${out.row.error ? 'ERROR' : out.row.skipped || (out.row.baseline.sig_matches ? 'ok' : 'SIG DIFFERS')}`)
  }
  console.log(`[${k}/${n}] done: ${mine.length}`)
}

function merge() {
  const order = new Map(listDocuments().map((d, i) => [d.id, i]))
  const read = (f) => readdirSync(OUT).filter((x) => x.startsWith(`${f}.shard-`)).sort().flatMap((x) => readFileSync(join(OUT, x), 'utf8').split('\n').filter(Boolean).map((l) => JSON.parse(l)))
  const docs = read('docs')
  const doneIds = new Set(docs.map((d) => d.id))
  // A doc cut off mid-write left claims or units with no doc row: drop them.
  const keep = (rows) => rows.filter((r) => doneIds.has(r.id))
  const byOrder = (key) => (a, b) => order.get(a.id) - order.get(b.id) || (a[key] ?? 0) - (b[key] ?? 0)
  docs.sort(byOrder('x'))
  const claims = keep(read('claims')).sort(byOrder('claim_index'))
  const units = keep(read('units')).sort(byOrder('unit_index'))
  // Line by line: the units file is larger than one JavaScript string can hold.
  for (const [f, rows] of [['docs', docs], ['claims', claims], ['units', units]]) {
    const fd = openSync(join(OUT, `${f}.jsonl`), 'w')
    for (const r of rows) writeSync(fd, JSON.stringify(r) + '\n')
    closeSync(fd)
  }
  const ok = docs.filter((d) => d.report_id)
  const meta = {
    tag: TAG, baseline: BASE, engine: ENGINE, engine_content_sha256: engineContentHash(ROOT), ingest_key: ingestKey,
    node: process.version, pdfjs: lib.version,
    documents: docs.length, exported: ok.length, skipped: docs.filter((d) => d.skipped).length, errors: docs.filter((d) => d.error).length,
    claims: claims.length, units: units.length,
    unplaced_claims: claims.filter((c) => !c.placed).length, unplaced_units: units.filter((u) => !u.placed).length,
    pages_inconsistent: ok.filter((d) => !d.pages_consistent).map((d) => d.id),
    attribution_misaligned: ok.filter((d) => !d.attribution_aligned).map((d) => d.id),
    baseline_text_differs: ok.filter((d) => !d.baseline.text_matches).map((d) => d.id),
    baseline_sig_differs: ok.filter((d) => !d.baseline.sig_matches).map((d) => d.id),
    baseline_score_differs: ok.filter((d) => !d.baseline.score_matches).map((d) => d.id),
  }
  writeFileSync(join(OUT, 'meta.json'), JSON.stringify(meta, null, 2) + '\n')
  console.log(JSON.stringify({ ...meta, pages_inconsistent: meta.pages_inconsistent.length, attribution_misaligned: meta.attribution_misaligned.length, baseline_text_differs: meta.baseline_text_differs.length, baseline_sig_differs: meta.baseline_sig_differs.length, baseline_score_differs: meta.baseline_score_differs.length }, null, 2))
}

if (fileURLToPath(import.meta.url) === process.argv[1]) await main()
