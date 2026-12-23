// ─────────────────────────────────────────────────────────────────────────────
// Validity battery Track K: is the verdict repeatable across a document's pages?
// For each PDF of Track A's sample: its odd pages as one document and its even
// pages as another, each read by the engine as an upload would be. Numbers only,
// to checks/data/validity/track-k/.
//   node checks/validity/track-k.mjs --shard 1/4
// ─────────────────────────────────────────────────────────────────────────────
import { readFileSync, writeFileSync, mkdirSync, existsSync } from 'node:fs'
import { join } from 'node:path'
import { ROOT } from '../lib/corpus.mjs'
import { normalizeDocument } from '../../src/ingest/normalizer.js'
import { validateText } from '../../src/ingest/validateText.js'
import { sampleDocuments, run, candidatesOf, aggregates } from './lib.mjs'

export const MIN_PAGES = 6 // PROVISIONAL — not ratified: shorter PDFs are not split
const arg = (name, dflt = null) => { const i = process.argv.indexOf(`--${name}`); return i < 0 ? dflt : process.argv[i + 1] }
const [k, n] = arg('shard', '1/1').split('/').map(Number)
const OUT = join(ROOT, 'checks/data/validity/track-k')
mkdirSync(OUT, { recursive: true })

async function pagesOf(path) {
  const { reconstructPage } = await import('../../src/ingest/extractPdf.js')
  const pdfjs = await import('pdfjs-dist/legacy/build/pdf.mjs')
  const lib = pdfjs.default || pdfjs
  const pdf = await lib.getDocument({ data: new Uint8Array(readFileSync(path)), useWorkerFetch: false, isEvalSupported: false, useSystemFonts: false, verbosity: 0 }).promise
  const pages = []
  for (let i = 1; i <= pdf.numPages; i++) pages.push(reconstructPage((await (await pdf.getPage(i)).getTextContent()).items))
  return pages
}
const view = (text) => { const c = candidatesOf(run(text), text); return { c, agg: aggregates(c.keys), aggH: aggregates(c.keysH) } }

const rows = []
const sample = (await sampleDocuments()).filter((_, i) => i % n === k - 1)
for (const { doc, corpus, key, text } of sample) {
  if (!doc.pdf || !existsSync(doc.pdf)) { rows.push({ key, corpus, skip: 'no PDF' }); continue }
  let pages
  try { pages = await pagesOf(doc.pdf) } catch (e) { rows.push({ key, corpus, skip: 'the PDF could not be read again' }); continue }
  if (pages.length < MIN_PAGES) { rows.push({ key, corpus, skip: 'under six pages', pages: pages.length }); continue }
  const odd = normalizeDocument(pages.filter((_, i) => i % 2 === 0))
  const even = normalizeDocument(pages.filter((_, i) => i % 2 === 1))
  if (!validateText(odd).ok || !validateText(even).ok) { rows.push({ key, corpus, skip: 'a half is too short to read', pages: pages.length }); continue }
  rows.push({ key, corpus, pages: pages.length, whole: view(text), odd: view(odd), even: view(even) })
}
writeFileSync(join(OUT, `rows.shard-${k}-of-${n}.jsonl`), rows.map((r) => JSON.stringify(r)).join('\n') + '\n')
console.log(`shard ${k}/${n}: ${rows.length} documents, ${rows.filter((r) => !r.skip).length} split`)
