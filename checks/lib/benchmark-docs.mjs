// ─────────────────────────────────────────────────────────────────────────────
// The benchmark documents (the gold corpus, Fixture C, Satish et al.), read and
// run as scripts/audit-corpus.mjs reads and runs them: its gates, siteRun.
// A document whose file is absent (gitignored fixtures in CI) reads as null.
// ─────────────────────────────────────────────────────────────────────────────

import { readFileSync, existsSync } from 'node:fs'
import { join } from 'node:path'
import { ROOT, CACHE, COMMITTED, loadCorpus, extractPdfFile } from './corpus.mjs'
import { normalizeText } from '../../src/ingest/normalizer.js'
import { readerBodyToText } from '../../src/ingest/fetchLink.js'
import { validateText } from '../../src/ingest/validateText.js'
import { routeDocument } from '../../src/rubrics/route.js'
import { judgmentFor } from '../../src/rubrics/index.js'
import { classifyPosture } from '../../src/engine/classifyPosture.js'
import { analyze } from '../../src/engine/analyze.js'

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

/** Every benchmark document as { id, read } (read() → { text, mode, sourceUrl } | null). */
export function benchmarkDocs() {
  const docs = loadCorpus().map((d) => ({ id: `gold:${d.id}`, read: () => readDoc(d) }))
  for (const [id, path] of [['fixture:fixture-c-gensler-fandom-2026', 'checks/data/fixtures/fixture-c-gensler-fandom-2026.pdf'], ['academic:satish-ehp-2012', 'checks/data/academic/satish-ehp-2012.pdf']]) {
    docs.push({ id, read: async () => (existsSync(join(ROOT, path)) ? { text: await extractPdfFile(join(ROOT, path)), mode: 'upload', sourceUrl: '' } : null) })
  }
  return docs
}

/** The site's gates: null, or the reason the site refuses the text. */
export function gate(text, mode) {
  if (!text.trim()) return 'empty'
  const first = mode === 'upload' ? validateText(text, { path: 'file' }) : validateText(text, { path: mode })
  if (!first.ok && !(mode === 'upload' && first.reason === 'empty')) return first.reason
  const branch = validateText(text)
  return branch.ok ? null : branch.reason
}

/** The site's run: route, standard, posture, analysis. */
export function siteRun({ text, sourceUrl }) {
  const route = routeDocument(text, { sourceUrl })
  const { rubric } = judgmentFor(route.profile.genre.roles, route.judgment.genres)
  return { route, rubric, result: analyze(text, rubric, classifyPosture(text, rubric).posture, { sourceUrl }) }
}
