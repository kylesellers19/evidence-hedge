// ─────────────────────────────────────────────────────────────────────────────
// A page for each report on The List: the evidence brief as today's engine
// reads the report, written as one small file per report.
//
//   node --max-old-space-size=6144 scripts/report-pages.mjs --rows <rows.json> [--shard 1/5] [--only <list id>,<list id>]
//   node scripts/report-pages.mjs --rows <rows.json> --index
//
// <rows.json>: The List's rows as its table gives them (id, company, industry,
// report_type, report_name, published_on, published_precision, source_url),
// read from the table and never written back. Each row is matched to its PDF
// in the AEC corpus (checks/data/aec) by its source address, read as the site
// reads an upload (scripts/audit-corpus.mjs: the same text, gates and
// pipeline), and written to public/list-reports/<firm>/<report>.json.
//
// A page holds what the brief shows (checks/lib/brief.mjs briefOf: every value
// of the page), with each passage quoted from the document cut to an excerpt
// under the caps in src/list/report/shape.js, or left out once the page's
// total is reached. Nothing else in the file is the document's text; --index
// counts any other string that repeats eight of the document's words in a row.
//
// --index writes public/list-reports/index.json (each List entry's address and
// whether it states a method) and reconciles: every row has a page or a reason.
// The engine is not touched: every value is read from the result the site computes.
// ─────────────────────────────────────────────────────────────────────────────

import { readFileSync, writeFileSync, mkdirSync, existsSync, readdirSync } from 'node:fs'
import { join, dirname } from 'node:path'
import { createHash } from 'node:crypto'
import { execSync } from 'node:child_process'
import { ROOT } from '../checks/lib/corpus.mjs'
import { listDocuments, textOf, siteRun, keyOf, pagesOf, gate } from './audit-corpus.mjs'
import { briefOf } from '../checks/lib/brief.mjs'
import { pageLocator } from '../src/engine/pages.js'
import { keyClaimLine } from '../src/engine/gapCopy.js'
import { excerptOf, excerptBudget, reportPaths, reportFile, excerptsOf, INDEX_FILE, EXCERPT_WORDS, EXCERPT_TOTAL, EXCERPT_SHARE } from '../src/list/report/shape.js'

const arg = (name, dflt = null) => {
  const i = process.argv.indexOf(`--${name}`)
  return i < 0 ? dflt : process.argv[i + 1]
}
const PUBLIC = join(ROOT, 'public')
const WORK = join(ROOT, 'checks', 'data', 'report-pages')
mkdirSync(WORK, { recursive: true })

// The engine build: the last commit that changed what reads a document.
const ENGINE = process.env.ENGINE_SHA || execSync('git log -1 --format=%h --abbrev=7 -- src/engine src/rubrics src/ingest', { cwd: ROOT }).toString().trim()
const sha256 = (s) => createHash('sha256').update(s).digest('hex')
const wordCount = (s) => (s.match(/\S+/g) || []).length

// The firm's web page a report was found on, for the page to link to. Left out
// when it no longer answers (scripts/check-web-pages.mjs); the PDF's own
// address is always kept.
const CHECKED = join(ROOT, 'checks', 'data', 'aec', 'web-pages.json')
const webPages = existsSync(CHECKED) ? JSON.parse(readFileSync(CHECKED, 'utf8')).pages : {}
const webPageOf = (doc) => (/^https?:\/\//.test(doc.page || '') && webPages[doc.page]?.state !== 'gone' ? doc.page : null)

function loadRows() {
  const file = arg('rows')
  if (!file) throw new Error('--rows <file>: The List\'s rows, as the table gives them')
  return JSON.parse(readFileSync(file, 'utf8')).filter((r) => r.origin === 'audit')
}

// Each row with its document, matched by source address.
function matched(rows) {
  const byUrl = new Map()
  for (const d of listDocuments()) if (d.corpus === 'aec' && d.url && !byUrl.has(d.url)) byUrl.set(d.url, d)
  const entries = rows.map((r) => ({ row: r, doc: byUrl.get(r.source_url) || null }))
  const paths = reportPaths(entries.map(({ row, doc }) => ({ id: row.id, company: row.company, reportName: row.report_name, key: keyOf(doc ? doc.id : `list:${row.id}`) })))
  return entries.map((e) => ({ ...e, path: paths.get(e.row.id) }))
}

// One report's page, or { none: reason }.
async function pageOf({ row, doc, path }) {
  if (!doc) return { none: 'no document in the corpus has this source address' }
  const got = await textOf(doc)
  if (got.missing) return { none: 'neither the PDF nor its saved text is in the corpus folder' }
  const text = got.text
  const refused = gate(text, 'upload')
  if (refused) return { none: `the site would not read it (${refused})` }
  const run = siteRun(text, '')
  const { result, rubric } = run
  const pages = await pagesOf(doc)
  const brief = briefOf({ analysis: result, rubric, loaded: { pages } })
  const words = wordCount(text)

  // Excerpts until the page's total is reached, taken in turn from the key
  // claims, the claims to check first and the eight own-work items, so no
  // section uses the whole allowance. A passage past the total keeps its page.
  const budget = excerptBudget(words)
  let used = 0
  const pageNo = (s) => (pages ? pageLocator(pages)(s).page : null)
  const take = (s) => {
    if (!s) return null
    const e = excerptOf(s)
    const page = pageNo(s)
    if (used + e.words > budget) return { text: null, cut: true, page }
    used += e.words
    return { text: e.text, cut: e.cut, page }
  }
  const byK = new Map(result.claims.map((c) => [c.k, c]))
  const es = brief.evidenceSection
  const keyClaims = result.gap ? result.gap.keyGaps.map((k) => ({ rank: k.rank, line: keyClaimLine(k), excerpt: null, of: byK.get(k.canonical)?.text })) : []
  const checkFirst = es && !es.sentence ? es.checkFirst.map((c) => ({ verdict: c.verdict, level: c.level, reason: c.reason, where: c.where, excerpt: null, of: c.text })) : []
  const ownWork = result.ownWork ? result.ownWork.items.map((i) => ({ item: i.label, found: i.found, headingOnly: !!i.headingOnly, excerpt: null, of: i.found ? i.quotes[0] : null })) : null
  const lists = [keyClaims, checkFirst, ownWork || []]
  for (let i = 0; i < Math.max(...lists.map((l) => l.length)); i++) for (const l of lists) if (l[i]) l[i].excerpt = take(l[i].of)
  for (const l of lists) for (const x of l) delete x.of
  const evidence = !es ? null : es.sentence ? { sentence: es.sentence } : {
    title: es.title, relation: es.relation, dek: es.dek, bar: es.bar, methods: es.methods, needChecking: es.needChecking,
    checkFirst, sources: es.sources.rows,
  }

  const page = {
    v: 1,
    id: row.id,
    path,
    firm: row.company, industry: row.industry, type: row.report_type, title: row.report_name,
    published: row.published_on, precision: row.published_precision || null,
    source: { url: row.source_url, page: webPageOf(doc), textSha256: sha256(text), words, pages: pages ? pages.length : null },
    run: { engine: ENGINE, ranOn: new Date().toISOString().slice(0, 10) },
    header: brief.header,
    counts: brief.counts,
    notCounted: brief.countsNotes ? { levels: brief.countsNotes.levels, breakdown: brief.countsNotes.breakdown } : null,
    methodStated: (result.designRead?.designBearing || 0) > 0,
    ownWork,
    gap: brief.gap ? { status: brief.gap.status, why: brief.gap.why, distribution: brief.gap.distribution } : null,
    keyClaims,
    evidence,
    judged: brief.howJudged ? { genres: brief.howJudged.genres, scenario: brief.howJudged.scenario, heldTo: brief.howJudged.heldTo, why: brief.howJudged.why } : null,
    profile: { provenance: brief.profile.provenance, studyDesign: brief.profile.studyDesign, designCeiling: brief.profile.designCeiling, selfCitation: brief.profile.selfCitation, referencesSetAside: brief.profile.referencesSetAside },
    signals: brief.signals.map((s) => ({ id: s.id, title: s.title, tag: s.tag })),
    patterns: brief.patterns.map((p) => ({ key: p.key, name: p.name, count: p.count })),
    distribution: brief.distribution,
    excerptWords: used,
  }
  return { page, leaks: leaksOf(page, text) }
}

// Strings outside the excerpts that repeat eight of the document's words in a
// row: none is meant to. Counted, with where each sits, never the words.
const LEAK_RUN = 8
function leaksOf(page, text) {
  const flat = ` ${text.toLowerCase().replace(/\s+/g, ' ')} `
  const excerpts = new Set(excerptsOf(page).map((e) => e.text))
  const own = new Set([page.title, page.firm, page.source.url, page.source.page])
  const hits = []
  const walk = (v, at) => {
    if (typeof v === 'string') {
      if (excerpts.has(v) || own.has(v)) return
      const w = v.toLowerCase().split(/\s+/).filter(Boolean)
      for (let i = 0; i + LEAK_RUN <= w.length; i++) if (flat.includes(` ${w.slice(i, i + LEAK_RUN).join(' ')} `)) { hits.push(at); return }
    } else if (Array.isArray(v)) v.forEach((x, i) => walk(x, `${at}[${i}]`))
    else if (v && typeof v === 'object') for (const [k, x] of Object.entries(v)) walk(x, at ? `${at}.${k}` : k)
  }
  walk(page, '')
  return hits
}

async function main() {
  const entries = matched(loadRows())
  if (process.argv.includes('--index')) return index(entries)
  const [k, n] = arg('shard', '1/1').split('/').map(Number)
  const only = arg('only') ? new Set(arg('only').split(',').map(Number)) : null
  const mine = entries.filter((e) => !only || only.has(e.row.id)).filter((_, i) => i % n === k - 1)
  const log = []
  let i = 0
  for (const e of mine) {
    i++
    let out
    try { out = await pageOf(e) } catch (err) { out = { none: `error: ${String(err?.message || err).slice(0, 200)}` } }
    if (out.page) {
      const file = join(PUBLIC, reportFile(e.path))
      mkdirSync(dirname(file), { recursive: true })
      writeFileSync(file, JSON.stringify(out.page))
    }
    log.push({ id: e.row.id, path: e.path, none: out.none || null, method: out.page ? (out.page.methodStated ? 1 : 0) : null, excerptWords: out.page?.excerptWords ?? null, leaks: out.leaks || [] })
    if (i % 50 === 0 || out.none) console.log(`[${k}/${n}] ${i}/${mine.length} ${e.row.id} ${out.none || 'ok'}`)
  }
  if (!only) writeFileSync(join(WORK, `shard-${k}-of-${n}.json`), JSON.stringify({ engine: ENGINE, log }))
  else console.log(JSON.stringify(log))
  console.log(`[${k}/${n}] done: ${mine.length}`)
}

function index(entries) {
  const shards = readdirSync(WORK).filter((f) => /^shard-\d+-of-\d+\.json$/.test(f)).map((f) => JSON.parse(readFileSync(join(WORK, f), 'utf8')))
  const engines = new Set(shards.map((s) => s.engine))
  if (engines.size !== 1) throw new Error(`shards from ${engines.size} engine builds`)
  const logs = new Map(shards.flatMap((s) => s.log).map((l) => [l.id, l]))
  const reports = {}
  const none = {}
  let leaks = 0
  let words = 0
  for (const e of entries) {
    const l = logs.get(e.row.id)
    if (!l) none[e.row.id] = 'not read in this run'
    else if (l.none) none[e.row.id] = l.none
    else { reports[e.row.id] = [e.path.firm, e.path.report, l.method]; leaks += l.leaks.length ? 1 : 0; words = Math.max(words, l.excerptWords) }
  }
  const out = {
    v: 1, engine: [...engines][0], ranOn: new Date().toISOString().slice(0, 10),
    caps: { excerptWords: EXCERPT_WORDS, pageWords: EXCERPT_TOTAL, share: EXCERPT_SHARE },
    reports, none,
  }
  writeFileSync(join(PUBLIC, INDEX_FILE), JSON.stringify(out))
  const stated = Object.values(reports).filter((r) => r[2] === 1).length
  console.log(`${entries.length} rows on The List; ${Object.keys(reports).length} pages; ${Object.keys(none).length} without a page`)
  console.log(`states its method: ${stated} of ${Object.keys(reports).length}`)
  console.log(`most excerpt words on one page: ${words}; pages with a string outside the excerpts that repeats ${LEAK_RUN} of the document's words: ${leaks}`)
  const why = {}
  for (const r of Object.values(none)) why[r] = (why[r] || 0) + 1
  if (Object.keys(why).length) console.log(why)
  const leaky = [...logs.values()].filter((l) => l.leaks.length)
  const where = {}
  for (const l of leaky) for (const at of l.leaks) { const k = at.replace(/\[\d+\]/g, '[]'); where[k] = (where[k] || 0) + 1 }
  if (leaky.length) console.log(where)
}

await main()
