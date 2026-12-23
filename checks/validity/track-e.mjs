// ─────────────────────────────────────────────────────────────────────────────
// Validity battery Track E: the firm reports that cannot be scored. For every
// firm report and peer paper: what the engine read (design, gap), what the
// disclosure reader finds (disclosure.mjs), and two tests of that reader:
// delete an item's sentences (the item must go), and pad the document with
// sentences that state nothing (no item may change).
//
//   node checks/validity/track-e.mjs --shard 1/8
//   node checks/validity/track-e.mjs --merge        (after the research repo's e_detector.py, for E2)
//
// Rows of numbers go to checks/data/validity/track-e/; each document's
// sentences (text) go to the research repo's gitignored data/validity/e/ for
// the independent methods-sentence detector.
// ─────────────────────────────────────────────────────────────────────────────
import { writeFileSync, mkdirSync } from 'node:fs'
import { join } from 'node:path'
import { homedir } from 'node:os'
import { ROOT } from '../lib/corpus.mjs'
import { listDocuments, listPeerDocuments, textOf, siteRun } from '../../scripts/audit-corpus.mjs'
import { validateText } from '../../src/ingest/validateText.js'
import { disclosureOf, ITEMS } from './disclosure.mjs'
import { sha, words, locateInOrder } from './lib.mjs'

const arg = (name, dflt = null) => { const i = process.argv.indexOf(`--${name}`); return i < 0 ? dflt : process.argv[i + 1] }
const DATA = join(ROOT, 'checks/data/validity/track-e')
const RESEARCH = join(process.env.EH_RESEARCH || join(homedir(), 'Program_Devel/evidence-hedge-research'), 'data/validity/e')
mkdirSync(DATA, { recursive: true }); mkdirSync(RESEARCH, { recursive: true })

const [k, n] = arg('shard', '1/1').split('/').map(Number)
const docs = [...listDocuments().filter((d) => d.corpus === 'aec'), ...listPeerDocuments()].sort((a, b) => (a.id < b.id ? -1 : 1)).filter((_, i) => i % n === k - 1)
const rows = []
const sents = []
for (const doc of docs) {
  const loaded = await textOf(doc)
  if (loaded.missing || !loaded.text?.trim() || !validateText(loaded.text).ok) continue
  const text = loaded.text
  const run = siteRun(text, '')
  const r = run.result
  const d = disclosureOf(text)
  const key = sha(doc.id)
  // Test 1: delete every sentence that states an item; the item must be gone.
  // A table read as one very long sentence cannot be turned into a search pattern (as in Track A, D7): the deletion test is then counted as not located.
  let located
  try { located = locateInOrder(text, d.sentences) } catch { located = [] }
  const deletion = {}
  for (const item of ITEMS) {
    if (!d.has[item]) continue
    const spans = d.spans[item].map((i) => located[i])
    if (spans.some((s) => !s)) { deletion[item] = 'not located'; continue }
    let out = text
    for (const [a, b] of [...spans].sort((x, y) => y[0] - x[0])) out = out.slice(0, a) + out.slice(b)
    const after = disclosureOf(out)
    deletion[item] = after.has[item] ? 'still stated' : 'gone'
  }
  // Test 2: pad to twice the length with the document's own sentences that state no item.
  const hit = new Set(ITEMS.flatMap((i) => d.spans[i]))
  const plain = d.sentences.filter((_, i) => !hit.has(i))
  let padding = null
  if (plain.length) {
    const pad = []
    let w = 0
    for (let i = 0; w < words(text); i++) { pad.push(plain[i % plain.length]); w += words(plain[i % plain.length]) }
    const after = disclosureOf(`${text}\n\n${pad.join('\n')}\n`)
    padding = { changed: ITEMS.filter((i) => after.has[i] !== d.has[i]), state: after.state === d.state ? 0 : 1 }
  }
  rows.push({
    key, corpus: doc.corpus, textSha: sha(text), words: words(text), sentences: d.sentences.length,
    segment: doc.segment || null, firm: doc.firm ? sha(doc.firm, 10) : null, year: (String(doc.published || doc.year || '').match(/(?:19|20)\d\d/) || [null])[0],
    rubric: run.rubric.id, genres: run.route?.judgment?.genres || null,
    design: r.designRead?.class ?? null, designStatus: r.designRead?.status ?? null, bearing: r.designRead?.designBearing ?? 0, ownWork: r.designRead?.ownWork ? 1 : 0, methodsSection: r.designRead?.methodsSection ? 1 : 0,
    gapSt: r.gap?.status === 'scored' ? 1 : 0, why: r.gap?.status === 'scored' ? null : (r.gap?.why || '').slice(0, 40),
    ownResults: r.claims.filter((c) => c.function === 'own-result').length,
    ownResultsWithQuantity: r.claims.filter((c) => c.function === 'own-result' && /\d+(?:\.\d+)?\s?(?:%|percent\b|kWh|kBtu|sq\.?\s?ft|m2|m²|ppm|lux|dB|°|hours?\b|days?\b|years?\b|points?\b|times\b|x\b)/i.test(c.text)).length,
    has: d.has, counts: Object.fromEntries(ITEMS.map((i) => [i, d.spans[i].length])), methodHeading: d.methodHeading, figures: d.figures, state: d.state,
    deletion, padding,
    pdf: doc.pdf || null,
  })
  sents.push({ key, s: d.sentences })
}
writeFileSync(join(DATA, `rows.shard-${k}-of-${n}.jsonl`), rows.map((r) => JSON.stringify(r)).join('\n') + '\n')
writeFileSync(join(RESEARCH, `sentences.shard-${k}-of-${n}.jsonl`), sents.map((r) => JSON.stringify(r)).join('\n') + '\n')
console.log(`shard ${k}/${n}: ${rows.length} documents`)
