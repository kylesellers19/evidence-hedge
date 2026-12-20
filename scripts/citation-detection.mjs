// ─────────────────────────────────────────────────────────────────────────────
// Is citation detection working? Per corpus document: the citations the engine
// links in its claim set, against the structural signs that a document cites
// (a reference list, DOIs, IMRaD headings), read before the reference-list cut
// (on the text the engine receives) and after it (on the body and the
// references it keeps). P7 (checks/claim-unit-predictions.json) was committed
// before this ran.
//
//   node scripts/citation-detection.mjs --tag <tag> [--shard 1/6]   per document → checks/data/audit/citations-<tag>.shard-<k>.jsonl
//   node scripts/citation-detection.mjs --tag <tag> --read          → checks/reports/claim-unit-citations.json
//   node scripts/citation-detection.mjs --tag <tag> --paren         adds parenthesized numeric markers to that report
//
// Rows hold counts only, no text (gitignored with checks/data/). Every citation
// token the sentence detector finds becomes an evidence link: an external one
// (marker, hyperlink) where the sentence's attribution routes it, else a
// "proximity" link with the token's type; so a statement with no external link
// and no formal proximity token had no token found at all (detection), and one
// with a formal proximity token had one found and not counted (routing).
// ─────────────────────────────────────────────────────────────────────────────

import { readFileSync, writeFileSync, appendFileSync, readdirSync, existsSync, mkdirSync } from 'node:fs'
import { join } from 'node:path'
import { ROOT } from '../checks/lib/corpus.mjs'
import { listDocuments, textOf } from './audit-corpus.mjs'
import { validateText } from '../src/ingest/validateText.js'
import { sha } from '../checks/lib/sentences.mjs'
import { routeDocument } from '../src/rubrics/route.js'
import { judgmentFor } from '../src/rubrics/index.js'
import { classifyPosture } from '../src/engine/classifyPosture.js'
import { analyze } from '../src/engine/analyze.js'
import { segmentDocument, isReferenceEntry } from '../src/engine/measure/segment.js'
import { parseReferences } from '../src/engine/references.js'
import { REFERENCE_HEADINGS } from '../src/engine/lexicons/front-matter.js'
import { SUPERSCRIPT_MARKER } from '../src/engine/lexicons/linkage.js'
import { GENRE_MARKERS } from '../src/engine/lexicons/genre-form.js'
import { escapeRe } from '../src/engine/signals/util.js'

const arg = (name, dflt = null) => { const i = process.argv.indexOf(`--${name}`); return i < 0 ? dflt : process.argv[i + 1] }
const has = (name) => process.argv.includes(`--${name}`)
const OUT = join(ROOT, 'checks', 'data', 'audit')
const TAG = arg('tag', 'claimunit-cite')

// The routing rule's own markers (lexicons/genre-form.js): the first five are
// the IMRaD headings, the sixth a DOI.
const IMRAD = GENRE_MARKERS.research.slice(0, 5)
const DOI = /\bdoi:?\s*10\.|doi\.org\/10\./gi
const HEADING = new RegExp(`\\b(?:${REFERENCE_HEADINGS.map(escapeRe).join('|')})\\b`, 'g')
// A superscript flattened to plain digits by extraction ("buildings12 "): the
// SUPERSCRIPT_MARKER context with ASCII digits. A heuristic, read only as a
// difference between documents with and without a reference list.
const GLUED = /(?<=\p{Ll}{3}|[).,;:”"’])\d{1,3}(?:[,–-]\d{1,3})*(?=\s|$)/gu
const FORMAL = new Set(['numeric', 'author-year', 'doi', 'url'])
const EXTERNAL = (l) => ['marker', 'hyperlink', 'footnote'].includes(l.basis) || (l.basis === 'caption' && l.target?.kind === 'source')
const count = (text, re) => (text.match(re) || []).length

function gate(text, mode) {
  if (!text.trim()) return 'empty'
  const first = mode === 'upload' ? validateText(text, { path: 'file' }) : validateText(text, { path: mode })
  if (!first.ok && !(mode === 'upload' && first.reason === 'empty')) return first.reason
  const branch = validateText(text)
  return branch.ok ? null : branch.reason
}

function siteRun(text, sourceUrl) {
  const route = routeDocument(text, { sourceUrl })
  const { rubric } = judgmentFor(route.profile.genre.roles, route.judgment.genres)
  const cls = classifyPosture(text, rubric)
  return analyze(text, rubric, cls.posture, { sourceUrl })
}

function row(doc, text) {
  const result = siteRun(text, doc.mode === 'link' ? doc.url : '')
  const seg = segmentDocument(text)
  const list = (result.references || []).filter((r) => r.via === 'reference-list').map((r) => r.text)
  const st = { n: 0, external: 0, externalLinks: 0, resolved: 0, unresolved: 0, hyperlink: 0, footnote: 0, caption: 0,
    formalProximity: 0, phraseProximity: 0, superscript: 0, superscriptUncited: 0, glued: 0, gluedUncited: 0, unsupported: 0, rung: {} }
  for (const c of result.claims) {
    if (!c.claimId) continue
    st.n++
    const links = c.evidence?.links || []
    const ext = links.filter(EXTERNAL)
    if (ext.length) st.external++
    st.externalLinks += ext.length
    for (const l of ext) {
      if (l.basis === 'marker') l.target?.kind === 'reference' ? st.resolved++ : st.unresolved++
      else st[l.basis]++
    }
    if (!ext.length && links.some((l) => l.basis === 'proximity' && FORMAL.has(l.target?.type))) st.formalProximity++
    if (!ext.length && links.some((l) => l.basis === 'proximity' && !FORMAL.has(l.target?.type))) st.phraseProximity++
    const sup = count(c.text, SUPERSCRIPT_MARKER) > 0, glued = count(c.text, GLUED) > 0
    if (sup) { st.superscript++; if (!ext.length) st.superscriptUncited++ }
    if (glued) { st.glued++; if (!ext.length) st.gluedUncited++ }
    if (c.flag === 'unsupported-assertion') st.unsupported++
    const r = c.rung?.key || 'none'
    st.rung[r] = (st.rung[r] || 0) + 1
  }
  return {
    id: doc.id, textSha: sha(text).slice(0, 24), status: 'ok', words: text.split(/\s+/).filter(Boolean).length,
    form: result.profile?.genre?.roles?.form?.kind || null,
    // Before the cut: the text the engine receives, reference list and all.
    before: { headings: count(text, HEADING), referenceLines: text.split('\n').filter((l) => l.trim().length > 20 && isReferenceEntry(l.trim())).length,
      doi: count(text, DOI), imrad: IMRAD.filter((re) => re.test(text)).length },
    // After the cut: what segmentDocument keeps as body and as references.
    after: { cut: seg.cut >= 0, list: list.length, pattern: (result.references || []).length - list.length,
      numbered: parseReferences(list).some((e) => e.number != null), doi: count(seg.body, DOI), imrad: IMRAD.filter((re) => re.test(seg.body)).length },
    judged: result.claims.length, st,
  }
}

async function run() {
  const [k, n] = arg('shard', '1/1').split('/').map(Number)
  mkdirSync(OUT, { recursive: true })
  const file = join(OUT, `citations-${TAG}.shard-${k}.jsonl`)
  const done = new Set(existsSync(file) ? readFileSync(file, 'utf8').split('\n').filter(Boolean).map((l) => JSON.parse(l).id) : [])
  const only = arg('only') ? new Set(arg('only').split(',')) : null
  const mine = listDocuments().filter((d) => !only || only.has(d.id)).filter((_, i) => i % n === k - 1)
  let i = 0
  for (const doc of mine) {
    i++
    if (done.has(doc.id)) continue
    let out
    try {
      const got = await textOf(doc)
      if (got.missing) out = { id: doc.id, status: 'missing' }
      else {
        const refused = gate(got.text, doc.mode)
        out = refused ? { id: doc.id, status: refused } : row(doc, got.text)
      }
    } catch (e) { out = { id: doc.id, status: 'error', reason: String(e?.stack || e).slice(0, 300) } }
    appendFileSync(file, JSON.stringify(out) + '\n')
    if (i % 100 === 0 || out.status === 'error') console.log(`[${k}/${n}] ${i}/${mine.length} ${doc.id} ${out.status}`)
  }
  console.log(`[${k}/${n}] done: ${mine.length}`)
}

// ── Reading ─────────────────────────────────────────────────────────────────
function rng(seed) {
  let a = seed >>> 0
  return () => { a = (a + 0x6d2b79f5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296 }
}
const r4 = (x) => (Number.isFinite(x) ? Math.round(x * 10000) / 10000 : null)
const mean = (xs, f) => (xs.length ? xs.reduce((s, d) => s + f(d), 0) / xs.length : null)
const sum = (xs, f) => xs.reduce((s, d) => s + f(d), 0)
const rate = (d) => d.st.external / d.st.n

// A group's citation figures.
function figures(xs) {
  if (!xs.length) return { documents: 0 }
  const S = (f) => sum(xs, f)
  return {
    documents: xs.length,
    statements: S((d) => d.st.n),
    meanDocumentRate: r4(mean(xs, rate)),
    pooledShareCited: r4(S((d) => d.st.external) / S((d) => d.st.n)),
    externalLinksPerStatement: r4(S((d) => d.st.externalLinks) / S((d) => d.st.n)),
    documentsWithNoCitedStatement: xs.filter((d) => d.st.external === 0).length,
    shareWithNoCitedStatement: r4(xs.filter((d) => d.st.external === 0).length / xs.length),
    links: { resolvedMarkers: S((d) => d.st.resolved), unresolvedMarkers: S((d) => d.st.unresolved), hyperlinks: S((d) => d.st.hyperlink), footnotes: S((d) => d.st.footnote), captions: S((d) => d.st.caption) },
    uncitedButFormalTokenNotRouted: S((d) => d.st.formalProximity),
    uncitedWithPhraseOnly: S((d) => d.st.phraseProximity),
    superscriptStatements: S((d) => d.st.superscript), superscriptUncited: S((d) => d.st.superscriptUncited),
    gluedDigitStatements: S((d) => d.st.glued), gluedDigitUncited: S((d) => d.st.gluedUncited),
    gluedDigitPerThousandStatements: r4((1000 * S((d) => d.st.glued)) / S((d) => d.st.n)),
  }
}

function read() {
  const P7 = JSON.parse(readFileSync(join(ROOT, 'checks', 'claim-unit-predictions.json'), 'utf8')).predictions.P7
  const { materialRatio, materialDifference } = P7.fixedBeforeTheRun
  const { resamples: B, seed } = P7.fixedBeforeTheRun.bootstrap
  const rows = []
  for (const f of readdirSync(OUT).filter((x) => x.startsWith(`citations-${TAG}.shard-`))) {
    for (const l of readFileSync(join(OUT, f), 'utf8').split('\n')) if (l.trim()) rows.push(JSON.parse(l))
  }
  const typesFile = readdirSync(OUT).filter((f) => f.startsWith('list-report-types-')).sort().pop()
  const types = JSON.parse(readFileSync(join(OUT, typesFile), 'utf8')).types
  const seen = new Set()
  const docs = rows.filter((d) => d.status === 'ok' && d.id.startsWith('aec:') && d.st.n > 0 && !seen.has(d.textSha) && seen.add(d.textSha))
  for (const d of docs) d.type = types[d.textSha] || null

  // P7, as committed.
  const A = docs.filter((d) => d.after.list > 0), Bn = docs.filter((d) => !(d.after.list > 0))
  const mA = mean(A, rate), mB = mean(Bn, rate)
  const rand = rng(seed)
  const diffs = []
  for (let b = 0; b < B; b++) {
    const draw = (xs) => { let s = 0; for (let i = 0; i < xs.length; i++) s += rate(xs[Math.floor(rand() * xs.length)]); return s / xs.length }
    diffs.push(draw(A) - draw(Bn))
  }
  diffs.sort((x, y) => x - y)
  const lo = diffs[Math.floor(0.025 * B)], hi = diffs[Math.min(B - 1, Math.floor(0.975 * B))]
  let result = 'not resolved'
  if (mA < materialRatio * mB || mA - mB < materialDifference) result = 'contradicted'
  else if (lo > 0) result = 'supported'

  const split = (pred) => ({ yes: figures(docs.filter(pred)), no: figures(docs.filter((d) => !pred(d))) })
  const big = docs.filter((d) => d.after.list >= 20)
  const rungs = {}
  for (const d of docs) for (const [r, v] of Object.entries(d.st.rung)) rungs[r] = (rungs[r] || 0) + v
  const totalSt = sum(docs, (d) => d.st.n)
  const byType = {}
  for (const t of [...new Set(docs.map((d) => d.type).filter(Boolean))]) {
    const xs = docs.filter((d) => d.type === t)
    byType[t] = { ...figures(xs), withDetectedList: xs.filter((d) => d.after.list > 0).length, withNumberedList: xs.filter((d) => d.after.numbered).length }
  }
  const report = {
    _comment: 'Citation detection over the AEC corpus: linked external citations in the claim set against reference lists, DOIs and IMRaD headings, before and after the reference-list cut. P7 as committed before the run. Counts only. scripts/citation-detection.mjs.',
    tag: TAG, population: 'aec: documents with a claim set, one row per text', documents: docs.length,
    all: figures(docs),
    P7: { withList: { documents: A.length, meanRate: r4(mA) }, withoutList: { documents: Bn.length, meanRate: r4(mB) },
      ratio: r4(mA / mB), difference: r4(mA - mB), differenceCI: [r4(lo), r4(hi)], result },
    afterCut: {
      detectedList: split((d) => d.after.list > 0),
      numberedList: split((d) => d.after.numbered),
      listOf20OrMore: split((d) => d.after.list >= 20),
      bodyDoi: { none: figures(docs.filter((d) => d.after.doi === 0)), oneToFour: figures(docs.filter((d) => d.after.doi >= 1 && d.after.doi <= 4)), fiveOrMore: figures(docs.filter((d) => d.after.doi >= 5)) },
      bodyImrad3of5: split((d) => d.after.imrad >= 3),
    },
    beforeCut: {
      referenceHeading: split((d) => d.before.headings > 0),
      referenceLines10OrMore: split((d) => d.before.referenceLines >= 10),
      doi: { none: figures(docs.filter((d) => d.before.doi === 0)), oneToFour: figures(docs.filter((d) => d.before.doi >= 1 && d.before.doi <= 4)), fiveOrMore: figures(docs.filter((d) => d.before.doi >= 5)) },
      imrad3of5: split((d) => d.before.imrad >= 3),
      // A list the text shows that the cut did not find.
      listInTextNotCut: figures(docs.filter((d) => d.before.referenceLines >= 10 && !(d.after.list > 0))),
      doiInTextNoneInBody: docs.filter((d) => d.before.doi > 0 && d.after.doi === 0).length,
    },
    detectionFailures: {
      listOf20OrMoreAndNoCitedStatement: big.filter((d) => d.st.external === 0).length,
      of: big.length,
      byType: Object.fromEntries([...new Set(big.map((d) => d.type || 'not on the List'))].map((t) => [t, `${big.filter((d) => (d.type || 'not on the List') === t && d.st.external === 0).length} of ${big.filter((d) => (d.type || 'not on the List') === t).length}`])),
      thoseWithFormalTokensNotRouted: big.filter((d) => d.st.external === 0 && d.st.formalProximity > 0).length,
      thoseWithSuperscripts: big.filter((d) => d.st.external === 0 && d.st.superscript > 0).length,
      thoseWithGluedDigits: big.filter((d) => d.st.external === 0 && d.st.glued > 0).length,
      thoseWithNumberedList: big.filter((d) => d.st.external === 0 && d.after.numbered).length,
    },
    rungs: Object.fromEntries(Object.entries(rungs).sort((a, b) => b[1] - a[1]).map(([r, v]) => [r, { statements: v, share: r4(v / totalSt) }])),
    unsupportedShare: r4(sum(docs, (d) => d.st.unsupported) / totalSt),
    byReportType: byType,
  }
  const out = join(ROOT, 'checks', 'reports', 'claim-unit-citations.json')
  writeFileSync(out, JSON.stringify(report, null, 1) + '\n')
  console.log(`citation detection over ${docs.length} documents → ${out}`)
  console.log(`P7: with a list ${A.length} docs, mean rate ${r4(mA)}; without ${Bn.length}, ${r4(mB)}; ratio ${r4(mA / mB)}, difference ${r4(mA - mB)} [${r4(lo)}, ${r4(hi)}] → ${result}`)
}

// Numeric markers in parentheses ("…buildings (12).") are not among the
// detector's patterns, which read square brackets only. Counted in the body of
// documents with a reference list (cut, or 10+ reference lines in the text),
// against bracketed markers; added to the report.
async function paren() {
  const out = join(ROOT, 'checks', 'reports', 'claim-unit-citations.json')
  const report = JSON.parse(readFileSync(out, 'utf8'))
  const rows = readdirSync(OUT).filter((f) => f.startsWith(`citations-${TAG}.shard-`)).flatMap((f) => readFileSync(join(OUT, f), 'utf8').split('\n').filter(Boolean).map((l) => JSON.parse(l)))
  const want = new Map(rows.filter((r) => r.status === 'ok' && r.id.startsWith('aec:') && (r.after.list > 0 || r.before.referenceLines >= 10)).map((r) => [r.id, r]))
  const BRACKET = /\[\s*\d{1,3}(?:\s*[-–—,]\s*\d{1,3})*\s*\]/g
  const PAREN = /(?<=[\p{L}.,;:’”"%)]\s?)\(\d{1,3}(?:\s*[-–—,]\s*\d{1,3})*\)(?=[\s.,;:]|$)/gu
  let bracketed = 0, parenthesized = 0, documents = 0
  const parenMostly = []
  for (const d of listDocuments()) {
    const r = want.get(d.id); if (!r) continue
    const got = await textOf(d); if (got.missing) continue
    const body = segmentDocument(got.text).body
    const b = count(body, BRACKET), p = count(body, PAREN)
    documents++; bracketed += b; parenthesized += p
    if (p >= 10 && b < 3) parenMostly.push({ id: d.id, list: r.after.list, numbered: r.after.numbered, citedShare: r4(r.st.external / r.st.n), parenthesized: p })
  }
  report.parenthesizedMarkers = { documents, bracketed, parenthesized, documentsWith10PlusParenthesizedAndUnder3Bracketed: parenMostly.length, list: parenMostly.sort((a, b) => b.parenthesized - a.parenthesized) }
  writeFileSync(out, JSON.stringify(report, null, 1) + '\n')
  console.log(`parenthesized markers: ${parenthesized} against ${bracketed} bracketed in ${documents} documents; ${parenMostly.length} documents mostly parenthesized`)
}

if (has('read')) read()
else if (has('paren')) await paren()
else await run()
