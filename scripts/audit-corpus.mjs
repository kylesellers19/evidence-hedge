// ─────────────────────────────────────────────────────────────────────────────
// Corpus audit: every document through the product, one ledger row each.
//
//   node --max-old-space-size=6144 scripts/audit-corpus.mjs --tag run1 [--shard 1/4] [--only <id>,<id>] [--pages]
//   node scripts/audit-corpus.mjs --tag run1 --merge
//
// The documents: the AEC corpus (checks/data/aec, every manifest PDF, or its
// saved text where the PDF is gone: scripts/lib/text-store.mjs), the gold
// corpus (fixtures/corpus.json), Fixture C and the one academic PDF not already
// in the gold corpus. Each runs the path the site runs:
//
//   upload  a PDF read as extractFileDocument reads it (column-aware pages, the
//           shared normalizer), the upload gate (validateText path 'file'), no
//           link. The primary run for every PDF: a reader can reproduce it on
//           the site by uploading the file.
//   link    reader text (fixtures/cache/<id>.raw.txt through readerBodyToText)
//           with the link as sourceUrl and fetchLink's gate (path 'link').
//   paste   committed text, normalizeText, the paste gate, no link.
//
// then BranchRoute's own gate (validateText), routeDocument, the detected genres
// composed by judgmentFor, classifyPosture on that rubric (RubricBranch), and
// analyze(text, rubric, posture, { sourceUrl }), as App.jsx does on "Run the
// analysis". Each AEC PDF also runs once as a link (its URL as sourceUrl, the
// PDF's own text), which is what the site does when the host lets the browser
// download the file; most hosts don't, and the site then reads Jina's text.
//
// Per document: a second identical run (determinism), and one run under each
// of the four base rubrics with that rubric's own posture (does the claim count
// move with the rubric?).
//
// Writes, all under checks/data/audit/ (gitignored: the repo is public):
//   ledger-<tag>.jsonl           one row per document (strings as rendered)
//   details-<tag>/<key>.json     the first 2,000 characters and every flagged or
//                                strong claim, for the one-by-one review
//
// From Part G (Dec. 2026; docs/gap-score/SESSION_LOG.md, section G) the row also
// carries the gap the brief leads with, the brief's claim counts, the run's
// date and each judged statement (as sentence-baseline writes them), and the details file carries what a report page needs (report-page
// Option B): each picked statement's severity level, its claim's gap and
// ceiling, its offset in the text and, for a PDF, its page; and the key
// claims. --pages reads each PDF's page texts for that, kept beside the text
// cache and used only when they rebuild the cached text exactly. The engine
// is not touched: every new field is read from the result the site computes.
// ─────────────────────────────────────────────────────────────────────────────

import { readFileSync, writeFileSync, appendFileSync, readdirSync, existsSync, mkdirSync } from 'node:fs'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { createHash } from 'node:crypto'
import { execSync } from 'node:child_process'
import { ROOT, loadCorpus, CACHE, COMMITTED } from '../checks/lib/corpus.mjs'
import { reconstructPage } from '../src/ingest/extractPdf.js'
import { normalizeText, normalizeDocument } from '../src/ingest/normalizer.js'
import { pageLocator } from '../src/engine/pages.js'
import { sentenceRow } from '../checks/lib/sentences.mjs'
import { readerBodyToText } from '../src/ingest/fetchLink.js'
import { validateText } from '../src/ingest/validateText.js'
import { routeDocument } from '../src/rubrics/route.js'
import { judgmentFor, getRubric, RUBRIC_ORDER } from '../src/rubrics/index.js'
import { classifyPosture } from '../src/engine/classifyPosture.js'
import { analyze } from '../src/engine/analyze.js'
import { renderTop } from '../checks/lib/brief-top.mjs'
import { TEXT_ONLY, storePath, loadSaved, savedText } from './lib/text-store.mjs'

const arg = (name, dflt = null) => {
  const i = process.argv.indexOf(`--${name}`)
  return i < 0 ? dflt : process.argv[i + 1]
}
const TAG = arg('tag', 'run')
const WANT_PAGES = process.argv.includes('--pages')
const OUT = join(ROOT, 'checks', 'data', 'audit')
const AEC = join(ROOT, 'checks', 'data', 'aec')
mkdirSync(OUT, { recursive: true })

let ENGINE = process.env.ENGINE_SHA || 'unknown'
if (!process.env.ENGINE_SHA) try { ENGINE = execSync('git rev-parse --short=7 HEAD', { stdio: ['ignore', 'pipe', 'ignore'] }).toString().trim() } catch {}

const sha = (s) => createHash('sha256').update(s).digest('hex')
export const keyOf = (id) => sha(id).slice(0, 16)

// ── the documents ────────────────────────────────────────────────────────────
export function listDocuments() {
  const docs = []
  const manifest = readdirSync(AEC).filter((f) => /^manifest-.*\.json$/.test(f)).sort()
    .flatMap((f) => JSON.parse(readFileSync(join(AEC, f), 'utf8')))
  for (const m of manifest) {
    docs.push({ id: `aec:${m.file.replace(/\.pdf$/i, '')}`, corpus: 'aec', url: m.url || '', title: m.title, firm: m.firm, segment: m.segment, published: m.published, page: m.page || null, mode: 'upload', pdf: join(AEC, 'reports', m.file), saved: storePath(AEC, m.file), alsoLink: true })
  }
  for (const d of loadCorpus()) {
    const base = { id: `gold:${d.id}`, corpus: 'gold', url: d.url || '', title: d.id, gold: d.gold }
    if (d.source === 'reader') docs.push({ ...base, mode: 'link', readerIds: [join(COMMITTED, `${d.id}.raw.txt`), join(CACHE, `${d.id}.raw.txt`)] })
    else if (d.source === 'committed' && d.path.endsWith('.pdf')) docs.push({ ...base, mode: 'upload', pdf: join(ROOT, d.path) })
    else if (d.source === 'committed') docs.push({ ...base, mode: 'paste', txt: join(ROOT, d.path) })
    else docs.push({ ...base, mode: 'upload', pdf: join(CACHE, `${d.id}.pdf`), txtFallback: [join(COMMITTED, `${d.id}.txt`), join(CACHE, `${d.id}.txt`)] })
  }
  docs.push({ id: 'fixture:fixture-c-gensler-fandom-2026', corpus: 'fixture', url: '', title: 'Fixture C', mode: 'upload', pdf: join(ROOT, 'checks', 'data', 'fixtures', 'fixture-c-gensler-fandom-2026.pdf'), gold: { provenance: 'firm-vendor' } })
  docs.push({ id: 'academic:satish-ehp-2012', corpus: 'academic', url: 'https://ehp.niehs.nih.gov/doi/10.1289/ehp.1104789', title: 'satish-ehp-2012', mode: 'upload', pdf: join(ROOT, 'checks', 'data', 'academic', 'satish-ehp-2012.pdf'), gold: { provenance: 'peer-reviewed-journal' } })
  return docs
}

// The peer-reviewed comparison set (scripts/peer-fetch.mjs): its own partition,
// never on The List, read as uploads like the AEC reports.
export function listPeerDocuments() {
  const dir = join(ROOT, 'checks', 'data', 'peer')
  const file = join(dir, 'manifest.json')
  if (!existsSync(file)) return []
  return JSON.parse(readFileSync(file, 'utf8')).docs.map((m) => ({
    id: `peer:${m.doi}`, corpus: 'peer', url: `https://doi.org/${m.doi}`, title: m.doi, journal: m.journal, theme: m.theme, year: m.year, mode: 'upload', pdf: join(dir, 'pdf', m.file),
  }))
}

// ── reading, as the site reads ───────────────────────────────────────────────
const pdfjs = await import('pdfjs-dist/legacy/build/pdf.mjs')
const lib = pdfjs.default || pdfjs
// Same key as scripts/weigh-folder.mjs, so its AEC text cache is reused.
const ingestKey = sha(['../src/ingest/extractPdf.js', '../src/ingest/normalizer.js'].map((p) => readFileSync(new URL(p, import.meta.url), 'utf8')).concat(lib.version).join('\0')).slice(0, 12)
const cacheDir = join(AEC, 'text-cache')

// The page texts the site keeps for an upload (extractFile: extractPdf's pages,
// before the header strip), beside the text cache. Null when they don't
// rebuild the cached text exactly, so a page never comes from other text.
export async function readPdfPages(path) {
  const bytes = readFileSync(path)
  const base = `${sha(bytes).slice(0, 24)}-${ingestKey}`
  const side = join(cacheDir, `${base}.pages.json`)
  if (existsSync(side)) return JSON.parse(readFileSync(side, 'utf8'))
  const task = lib.getDocument({ data: new Uint8Array(bytes), useWorkerFetch: false, isEvalSupported: false, useSystemFonts: false, verbosity: 0 })
  const pdf = await task.promise
  const pages = []
  for (let i = 1; i <= pdf.numPages; i++) pages.push(reconstructPage((await (await pdf.getPage(i)).getTextContent()).items))
  await task.destroy()
  const cached = join(cacheDir, `${base}.json`)
  const same = existsSync(cached) && JSON.parse(readFileSync(cached, 'utf8')).text === normalizeDocument(pages)
  const out = same ? pages : null
  writeFileSync(side, JSON.stringify(out))
  return out
}

// A corpus report's page texts: from its PDF, or from its saved text when the
// PDF is not here (or TEXT_ONLY=1). Null when there is neither.
const useSaved = (doc) => doc.saved && (TEXT_ONLY || !existsSync(doc.pdf))
export async function pagesOf(doc) {
  if (doc.mode !== 'upload') return null
  if (useSaved(doc)) return loadSaved(doc.saved)?.pages ?? null
  return doc.pdf && existsSync(doc.pdf) ? await readPdfPages(doc.pdf) : null
}

async function readPdf(path) {
  const bytes = readFileSync(path)
  const cached = join(cacheDir, `${sha(bytes).slice(0, 24)}-${ingestKey}.json`)
  if (existsSync(cached)) return JSON.parse(readFileSync(cached, 'utf8')).text
  const task = lib.getDocument({ data: new Uint8Array(bytes), useWorkerFetch: false, isEvalSupported: false, useSystemFonts: false, verbosity: 0 })
  const pdf = await task.promise
  const pages = []
  for (let i = 1; i <= pdf.numPages; i++) pages.push(reconstructPage((await (await pdf.getPage(i)).getTextContent()).items))
  const text = normalizeDocument(pages)
  await task.destroy()
  writeFileSync(cached, JSON.stringify({ text, pages: pages.length }))
  return text
}

export async function textOf(doc) {
  if (doc.mode === 'upload') {
    if (useSaved(doc)) {
      const saved = loadSaved(doc.saved)
      return saved ? { text: savedText(saved) } : { missing: true }
    }
    if (existsSync(doc.pdf)) return { text: await readPdf(doc.pdf) }
    for (const p of doc.txtFallback || []) if (existsSync(p)) return { text: readFileSync(p, 'utf8'), note: 'supplied text, no PDF' }
    return { missing: true }
  }
  if (doc.mode === 'link') {
    for (const p of doc.readerIds) if (existsSync(p)) return { text: readerBodyToText(readFileSync(p, 'utf8')) }
    return { missing: true }
  }
  if (!existsSync(doc.txt)) return { missing: true }
  return { text: normalizeText(readFileSync(doc.txt, 'utf8').trim()) }
}

// ── the site's gates and pipeline ────────────────────────────────────────────
// Landing page (upload: extractFileDocument's gate, then a non-empty check;
// link: fetchLink's; paste: the paste gate), then BranchRoute's validateText.
export function gate(text, mode) {
  if (!text.trim()) return 'empty'
  const first = mode === 'upload' ? validateText(text, { path: 'file' }) : validateText(text, { path: mode })
  if (!first.ok && !(mode === 'upload' && first.reason === 'empty')) return first.reason
  const branch = validateText(text)
  return branch.ok ? null : branch.reason
}

export function siteRun(text, sourceUrl) {
  const route = routeDocument(text, { sourceUrl })
  const { rubric } = judgmentFor(route.profile.genre.roles, route.judgment.genres)
  const cls = classifyPosture(text, rubric)
  const result = analyze(text, rubric, cls.posture, { sourceUrl })
  return { route, rubric, cls, result }
}

// Everything Part 7 holds fixed, as one hash: per claim its tier, rung, flag and
// overreach distance, plus the score, rubric and posture.
export function engineSig({ rubric, cls, result }) {
  return sha(JSON.stringify({
    rubric: rubric.id, posture: cls.posture, score: result.documentScore.score,
    claims: result.claims.map((c) => [sha(c.text).slice(0, 10), c.tier.key, c.rung.key, c.flag, c.overreach ? c.overreach.distance : 0]),
    signals: (result.signals || []).map((s) => `${s.id}:${s.positive ? 'positive' : s.severity}`),
  })).slice(0, 24)
}

const compact = ({ rubric, cls, result }) => ({
  rubric: rubric.id, posture: cls.posture, claims: result.summary.totalClaims, strong: result.summary.strongClaims,
  flags: result.summary.flagCounts, score: result.documentScore.score,
})

// The gap the brief leads with (src/engine/gap.js), as The List stores it
// (docs/the-list.sql, version 4): scored or not measured, and why not.
const GAP_REASONS = [[/experience/, 'experience'], [/fewer than three/, 'few-claims'], [/does not say how/, 'design-unread'], [/no key claim/, 'no-key-claim'], [/design could not be read/, 'study-unread']]
function gapOf(result) {
  const g = result.gap
  if (!g) return null
  const scored = g.status === 'scored'
  return {
    status: scored ? 'scored' : 'not-measured',
    reason: scored ? null : (GAP_REASONS.find(([re]) => re.test(g.why || ''))?.[1] ?? 'unknown'),
    why: g.why || null,
    worst: scored ? g.worst?.gap ?? null : null, axis: scored ? g.worst?.axis ?? null : null, max: scored ? g.worst?.max ?? null : null,
    median: scored ? g.median ?? null : null,
    design: g.design?.class ?? null, version: g.version ?? null,
  }
}

function row(doc, text, run, again, note) {
  const { route, rubric, cls, result } = run
  const s = result.documentScore
  const byRubric = {}
  for (const id of RUBRIC_ORDER) {
    const r = getRubric(id)
    const p = classifyPosture(text, r)
    byRubric[id] = compact({ rubric: r, cls: p, result: analyze(text, r, p.posture, { sourceUrl: doc.mode === 'upload' || doc.mode === 'paste' ? '' : doc.url }) })
  }
  const claimCounts = [result.summary.totalClaims, ...Object.values(byRubric).map((x) => x.claims)]
  return {
    id: doc.id, key: keyOf(doc.id), corpus: doc.corpus, url: doc.url, title: doc.title, firm: doc.firm || null, published: doc.published || null,
    gold: doc.gold || null, mode: doc.mode, note: note || null, engine: ENGINE, status: 'ok',
    chars: text.length, words: (text.match(/\S+/g) || []).length, textSha: sha(text).slice(0, 24),
    rubric: { judgedAs: rubric.label, id: rubric.id, standard: rubric.base || rubric.id, hybrid: rubric.hybrid ? rubric.hybrid.scenarios.map((x) => x.id) : null, genres: route.judgment.genres, noun: rubric.documentNoun },
    posture: cls.posture, postureConfidence: cls.confidence, postureZeroSignal: !!cls.zeroSignal,
    roles: Object.fromEntries(Object.entries(route.profile.genre.roles).map(([k, v]) => [k, v ? v.kind : null])),
    provenance: result.profile.provenance.kind, design: result.profile.design.design,
    claims: result.summary.totalClaims, strong: result.summary.strongClaims, flags: result.summary.flagCounts,
    flaggedAtStandard: s.breakdown?.flaggedAtStandard ?? null,
    signals: (result.signals || []).map((g) => `${g.id}:${g.positive ? 'positive' : g.severity}`),
    references: result.references?.length || 0,
    score: s.score, display: s.display, band: s.band, breakdown: s.breakdown,
    rendered: renderTop(result, rubric),
    sig: engineSig(run),
    deterministic: engineSig(again) === engineSig(run),
    byRubric,
    claimCountVariesByRubric: new Set(claimCounts).size > 1,
    // Part G: the gap, the brief's claim counts, and when this row was read.
    gap: gapOf(result),
    claimCounts: result.summary.claimCounts ?? null,
    whole: result.whole ? { held: result.whole.held, of: result.whole.of, adviceNoStudy: result.whole.adviceNoStudy ?? 0 } : null,
    ranAt: new Date().toISOString(),
    // Each judged statement as scripts/sentence-baseline.mjs writes it
    // (checks/lib/sentences.mjs), so Part G reconciles on statements, not scores.
    s: sentenceRow(result),
  }
}

// The review's reading material: the head of the text and every flagged or
// strong claim, with what the engine read in it. Gitignored.
// From Part G, also what a report page needs (Option B): each picked
// statement's severity, its claim's gap and ceiling, its offset in the text
// (found in order, null when not found as written) and its page; the key
// claims, by statement index; and when it was read. Key claims' statements are
// picked too.
function details(doc, text, { result }, pages = null) {
  const gap = result.gap
  const unitOf = new Map((gap?.claims || []).map((u) => [u.id, u]))
  const keyIds = new Set((gap?.keyGaps || []).map((k) => k.id))
  // Statements are substrings of the text with each whitespace run as one
  // space (attribution.js documentLayout), so they are found in that form, in
  // order, and mapped back to where they start and end in the text as read.
  const flat = []
  const back = []
  for (let i = 0; i < text.length;) {
    if (/\s/.test(text[i])) { let j = i; while (j < text.length && /\s/.test(text[j])) j++; flat.push(' '); back.push(i); i = j }
    else { flat.push(text[i]); back.push(i); i++ }
  }
  back.push(text.length)
  const flatText = flat.join('')
  let cursor = 0
  const spans = result.claims.map((c) => {
    const probe = c.text.replace(/\s+/g, ' ')
    let at = flatText.indexOf(probe, cursor)
    if (at < 0) at = flatText.indexOf(probe)
    if (at < 0) return null
    cursor = at + probe.length
    return [back[at], back[at + probe.length - 1] + 1]
  })
  const locate = pages && pages.length ? pageLocator(pages) : null
  let lastPage = 1
  const pageOf = result.claims.map((c) => { if (!locate) return null; const p = locate(c.text).page ?? null; if (p) lastPage = p; return p ?? lastPage })
  const pick = result.claims
    .map((c, i) => ({ c, i }))
    .filter(({ c }) => c.flag || c.overreach || c.tier.weight >= 3 || keyIds.has(c.claimId))
    .map(({ c, i }) => {
      const u = unitOf.get(c.claimId)
      return {
        i, text: c.text, tier: c.tier.key, rung: c.rung.key, flag: c.flag, overreach: c.overreach ? c.overreach.distance : 0,
        fn: c.function, attribution: c.attribution?.label || c.attribution?.kind || null, citations: (c.citations || []).map((x) => x.type),
        link: c.evidence?.status || null, disclosed: !!c.disclosed,
        severity: c.severity?.level ?? null,
        claim: u ? { id: u.id, key: keyIds.has(u.id), canonical: u.canonical === c.k, gap: u.gap, axis: u.axis, asserted: u.asserted, ceiling: u.ceiling, source: u.source, sourceDesign: u.sourceDesign } : null,
        offset: spans[i] ? spans[i][0] : null, end: spans[i] ? spans[i][1] : null, page: pageOf[i],
      }
    })
  return {
    id: doc.id, url: doc.url, chars: text.length, head: text.slice(0, 2000), tail: text.slice(-600), claims: result.claims.length, picked: pick,
    pages: pages ? pages.length : null,
    keyClaims: (gap?.keyGaps || []).map((k) => ({ id: k.id, rank: k.rank, canonical: k.canonical, gap: k.gap, max: k.max, axis: k.axis, asserted: k.asserted, ceiling: k.ceiling, source: k.source, sourceDesign: k.sourceDesign, weakest: !!k.weakest })),
    gap: gapOf(result),
    ranAt: new Date().toISOString(),
  }
}

// ── run ──────────────────────────────────────────────────────────────────────
async function main() {
  if (process.argv.includes('--merge')) return merge()
  const [k, n] = (arg('shard', '1/1')).split('/').map(Number)
  const only = arg('only') ? new Set(arg('only').split(',')) : null
  const all = listDocuments().filter((d) => !only || only.has(d.id))
  const mine = all.filter((_, i) => i % n === k - 1)
  const ledger = join(OUT, `ledger-${TAG}.shard-${k}.jsonl`)
  const detailDir = join(OUT, `details-${TAG}`)
  mkdirSync(detailDir, { recursive: true })
  // Resume: rows already written stay.
  const done = new Set(existsSync(ledger) ? readFileSync(ledger, 'utf8').trim().split('\n').filter(Boolean).map((l) => JSON.parse(l).id) : [])
  let i = 0
  for (const doc of mine) {
    i++
    if (done.has(doc.id)) continue
    const t0 = Date.now()
    let out
    try {
      const got = await textOf(doc)
      if (got.missing) out = { id: doc.id, key: keyOf(doc.id), corpus: doc.corpus, url: doc.url, title: doc.title, mode: doc.mode, engine: ENGINE, status: 'missing' }
      else {
        const text = got.text
        const sourceUrl = doc.mode === 'link' ? doc.url : ''
        const refused = gate(text, doc.mode)
        if (refused) out = { id: doc.id, key: keyOf(doc.id), corpus: doc.corpus, url: doc.url, title: doc.title, mode: doc.mode, engine: ENGINE, status: refused, chars: text.length, words: (text.match(/\S+/g) || []).length, textSha: sha(text).slice(0, 24) }
        else {
          const run = siteRun(text, sourceUrl)
          const again = siteRun(text, sourceUrl)
          out = row(doc, text, run, again, got.note)
          if (doc.alsoLink && doc.url) {
            const lg = gate(text, 'link')
            if (lg) out.link = { status: lg }
            else {
              const lr = siteRun(text, doc.url)
              out.link = { status: 'ok', judgedAs: lr.rubric.label, ...compact(lr), sig: engineSig(lr) }
            }
          }
          const pages = WANT_PAGES ? await pagesOf(doc) : null
          writeFileSync(join(detailDir, `${out.key}.json`), JSON.stringify(details(doc, text, run, pages)))
        }
      }
    } catch (e) {
      out = { id: doc.id, key: keyOf(doc.id), corpus: doc.corpus, url: doc.url, mode: doc.mode, engine: ENGINE, status: 'error', reason: String(e?.stack || e).slice(0, 400) }
    }
    out.ms = Date.now() - t0
    appendFileSync(ledger, JSON.stringify(out) + '\n')
    if (i % 25 === 0 || out.status !== 'ok') console.log(`[${k}/${n}] ${i}/${mine.length} ${doc.id} ${out.status} ${out.score ?? ''}`)
  }
  console.log(`[${k}/${n}] done: ${mine.length}`)
}

function merge() {
  const rows = readdirSync(OUT).filter((f) => f.startsWith(`ledger-${TAG}.shard-`)).flatMap((f) => readFileSync(join(OUT, f), 'utf8').trim().split('\n').filter(Boolean).map((l) => JSON.parse(l)))
  const order = new Map(listDocuments().map((d, i) => [d.id, i]))
  rows.sort((a, b) => order.get(a.id) - order.get(b.id))
  writeFileSync(join(OUT, `ledger-${TAG}.jsonl`), rows.map((r) => JSON.stringify(r)).join('\n') + '\n')
  const st = {}
  for (const r of rows) st[r.status] = (st[r.status] || 0) + 1
  console.log(`${rows.length} rows`, st)
}

if (fileURLToPath(import.meta.url) === process.argv[1]) await main()
