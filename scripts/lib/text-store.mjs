// ─────────────────────────────────────────────────────────────────────────────
// The saved text of a corpus's PDFs, so a report can be read again without its
// PDF. One file per manifest entry, <data-dir>/text-store/<key>.json:
//
//   file, pdfSha256, pdfBytes   which PDF, and exactly which version of it
//   readWith, pdfjs             the ingest code and pdf.js that read it
//   textSha256                  the document text's fingerprint
//   pages                       each page's text, before the normalizer
//
// The document text is not stored: normalizeDocument(pages) is it, so a change
// to the normalizer or the engine needs no PDF. A change to how a PDF is read
// (extractPdf.js, or a new pdf.js) does: the store then keeps the earlier
// reading until the PDF is read again (scripts/save-text.mjs).
//
// The text is the reports' own and stays out of the public repo (a corpus
// folder is under the gitignored checks/data/).
// ─────────────────────────────────────────────────────────────────────────────

import { readFileSync, writeFileSync, renameSync, existsSync } from 'node:fs'
import { join } from 'node:path'
import { createHash } from 'node:crypto'
import { normalizeDocument } from '../../src/ingest/normalizer.js'

export const sha256 = (s) => createHash('sha256').update(s).digest('hex')

/** TEXT_ONLY=1 reads saved text even where the PDF is on disk. */
export const TEXT_ONLY = process.env.TEXT_ONLY === '1'

/** What read a PDF's pages: extractPdf.js and the pdf.js version. */
export const readKey = (pdfjsVersion) =>
  sha256([readFileSync(new URL('../../src/ingest/extractPdf.js', import.meta.url), 'utf8'), pdfjsVersion].join('\0')).slice(0, 12)

export const storeDir = (dir) => join(dir, 'text-store')
export const storePath = (dir, file) => join(storeDir(dir), `${sha256(file).slice(0, 16)}.json`)

/** A saved reading, or null. */
export const loadSaved = (path) => (path && existsSync(path) ? JSON.parse(readFileSync(path, 'utf8')) : null)

/** The document text a saved reading gives, as an upload of the PDF gives it. */
export const savedText = (saved) => normalizeDocument(saved.pages)

/** Written whole or not at all, so a stopped run leaves no half file. */
export function writeSaved(path, saved) {
  writeFileSync(`${path}.tmp`, JSON.stringify(saved))
  renameSync(`${path}.tmp`, path)
}
