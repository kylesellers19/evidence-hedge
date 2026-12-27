// ─────────────────────────────────────────────────────────────────────────────
// Save the text of every PDF in a corpus folder, page by page, so the scripts
// can read the reports again without the PDFs (scripts/lib/text-store.mjs).
//
//   node scripts/save-text.mjs <data-dir> [--shard 1/4]   read and save
//   node scripts/save-text.mjs <data-dir> --check         count and verify
//
// <data-dir> is a folder scripts/weigh-folder.mjs reads (manifest-*.json and
// reports/). A PDF already saved by the same reading code is skipped. A report
// whose PDF is gone keeps its saved text. No PDF is changed or deleted.
//
// --check says which reports could be read with no PDF, and fails on one that
// has a PDF and no saved text, on saved text that does not match its own
// fingerprint, and on a PDF that is not the one its text was read from.
// ─────────────────────────────────────────────────────────────────────────────

import { readFileSync, readdirSync, existsSync, mkdirSync, statSync } from 'node:fs'
import { join, resolve } from 'node:path'
import { reconstructPage } from '../src/ingest/extractPdf.js'
import { normalizeDocument } from '../src/ingest/normalizer.js'
import { sha256, readKey, storeDir, storePath, loadSaved, savedText, writeSaved } from './lib/text-store.mjs'

const dir = resolve(process.argv[2] || '')
if (!process.argv[2] || !existsSync(dir)) {
  console.error('usage: node scripts/save-text.mjs <data-dir> [--shard k/n] [--check]')
  process.exit(2)
}
const at = process.argv.indexOf('--shard')
const [k, n] = (at < 0 ? '1/1' : process.argv[at + 1]).split('/').map(Number)
const files = [...new Set(readdirSync(dir).filter((f) => /^manifest-.*\.json$/.test(f)).sort()
  .flatMap((f) => JSON.parse(readFileSync(join(dir, f), 'utf8'))).map((m) => m.file))]
const pdfOf = (file) => join(dir, 'reports', file)
mkdirSync(storeDir(dir), { recursive: true })

const pdfjs = await import('pdfjs-dist/legacy/build/pdf.mjs')
const lib = pdfjs.default || pdfjs
const KEY = readKey(lib.version)

async function save() {
  const count = { saved: 0, 'already saved': 0, 'no PDF, text kept': 0, 'no PDF and no text': 0, error: 0 }
  for (const file of files.filter((_, i) => i % n === k - 1)) {
    const path = storePath(dir, file)
    const old = loadSaved(path)
    if (!existsSync(pdfOf(file))) { count[old ? 'no PDF, text kept' : 'no PDF and no text']++; continue }
    const bytes = readFileSync(pdfOf(file))
    const pdfSha256 = sha256(bytes)
    if (old && old.readWith === KEY && old.pdfSha256 === pdfSha256) { count['already saved']++; continue }
    try {
      const task = lib.getDocument({ data: new Uint8Array(bytes), useWorkerFetch: false, isEvalSupported: false, useSystemFonts: false, verbosity: 0 })
      const pdf = await task.promise
      const pages = []
      for (let i = 1; i <= pdf.numPages; i++) pages.push(reconstructPage((await (await pdf.getPage(i)).getTextContent()).items))
      await task.destroy()
      writeSaved(path, { v: 1, file, pdfSha256, pdfBytes: bytes.length, readWith: KEY, pdfjs: lib.version, savedOn: new Date().toISOString().slice(0, 10), textSha256: sha256(normalizeDocument(pages)), pages })
      count.saved++
    } catch (e) {
      count.error++
      console.log(`${file}: ${String(e?.message || e).slice(0, 160)}`)
    }
  }
  console.log(`[${k}/${n}] ${Object.entries(count).filter(([, v]) => v).map(([w, v]) => `${v} ${w}`).join(', ')}`)
  if (count.error) process.exitCode = 1
}

function check() {
  const bad = { 'no saved text': [], 'saved text does not match its fingerprint': [], 'the PDF is not the one read': [] }
  let ok = 0
  let earlier = 0
  let size = 0
  let pdfs = 0
  for (const file of files) {
    const path = storePath(dir, file)
    const s = loadSaved(path)
    const pdf = existsSync(pdfOf(file))
    if (pdf) pdfs++
    if (!s) { bad['no saved text'].push(file); continue }
    size += statSync(path).size
    if (s.readWith !== KEY) earlier++
    // The normalizer may have changed since: only the same code must agree.
    if (s.file !== file || (s.readWith === KEY && sha256(savedText(s)) !== s.textSha256)) bad['saved text does not match its fingerprint'].push(file)
    else if (pdf && sha256(readFileSync(pdfOf(file))) !== s.pdfSha256) bad['the PDF is not the one read'].push(file)
    else ok++
  }
  console.log(`${files.length} reports, ${pdfs} with a PDF here: ${ok} can be read from saved text (${(size / 1e6).toFixed(0)} MB), ${earlier} of them read by an earlier build`)
  for (const [why, list] of Object.entries(bad)) if (list.length) { console.log(`${list.length} ${why}: ${list.slice(0, 5).join(', ')}`); process.exitCode = 1 }
}

if (process.argv.includes('--check')) check()
else await save()
