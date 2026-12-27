// ─────────────────────────────────────────────────────────────────────────────
// Report pages (/list/<firm>/<report>; src/list/report/, scripts/report-pages.mjs):
//   · every report in the committed snapshot of The List has a page, and every
//     page is in the index: the counts reconcile, and a row with no page has a
//     reason in the index
//   · a page quotes the report only in excerpts under the caps (words in one
//     excerpt, words on a page, share of the report), and says how many words
//     it quotes; no other string on a page is long enough to be a passage
//   · every page was read by one engine build, the index's
//   · an address is lowercase letters, digits and hyphens, belongs to one
//     report, and is where the page's file sits
//   · the index's method reading is the page's
//   · no line the engine wrote on a page says a claim is true or false
//   · the address and excerpt helpers
//   · a row of The List has one place to go: the report's page, and the build
//     gives that address a copy of the app shell
// The document's own text is not in this repository, so the test that nothing
// outside the excerpts repeats it runs when the pages are made
// (scripts/report-pages.mjs --index prints the count).
// ─────────────────────────────────────────────────────────────────────────────

import { readFileSync, readdirSync, existsSync } from 'node:fs'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { EXCERPT_WORDS, EXCERPT_TOTAL, EXCERPT_SHARE, INDEX_FILE, REPORTS_DIR, excerptOf, excerptBudget, excerptsOf, slugOf, reportPaths, reportFile, reportHref } from '../src/list/report/shape.js'
import { TRUTH_WORDS } from '../src/engine/gapCopy.js'

const ROOT = fileURLToPath(new URL('..', import.meta.url))
let ok = true
const log = (label, pass, extra = '') => { if (!pass) ok = false; console.log(`${pass ? 'PASS ✅' : 'FAIL ❌'}  ${label}${extra ? ' — ' + extra : ''}`) }
const same = (a, b) => JSON.stringify(a) === JSON.stringify(b)
const few = (xs) => xs.slice(0, 3).join(' · ')

// ── the helpers ──────────────────────────────────────────────────────────────
log('an address segment is lowercase letters, digits and hyphens',
  slugOf('U.S. Workplace Survey 2019') === 'u-s-workplace-survey-2019' && slugOf('Perkins&Will') === 'perkins-and-will' && slugOf('  Société — Générale ') === 'societe-generale' && slugOf('') === '')
log('a long name is cut at a word', slugOf('a'.repeat(50) + ' ' + 'b'.repeat(50)).length <= 80 && !slugOf('word '.repeat(40)).endsWith('-'))
const paths = reportPaths([
  { id: 1, company: 'Arup', reportName: 'Cities Alive', key: 'aaaaaa11' },
  { id: 2, company: 'Arup', reportName: 'Cities  Alive!', key: 'bbbbbb22' },
  { id: 3, company: 'Arup', reportName: 'Other', key: 'cccccc33' },
  { id: 4, company: 'Arup', reportName: '—', key: 'dddddd44' },
])
log('two reports of one firm with the same name both take a suffix; a nameless one takes its key',
  same([...paths.values()].map((p) => p.report), ['cities-alive-aaaaaa', 'cities-alive-bbbbbb', 'other', 'dddddd']) &&
  reportHref(paths.get(3)) === '/list/arup/other' && reportFile(paths.get(3)) === `${REPORTS_DIR}/arup/other.json`)
const long = Array.from({ length: 40 }, (_, i) => `w${i}`).join(' ')
log('an excerpt is the first words of a passage, cut at the cap',
  same(excerptOf('Three short words'), { text: 'Three short words', words: 3, cut: false }) &&
  excerptOf(long).words === EXCERPT_WORDS && excerptOf(long).cut && excerptOf(long).text.split(' ').length === EXCERPT_WORDS)
log('a page’s allowance is the smaller of the page cap and a share of the report',
  excerptBudget(100000) === EXCERPT_TOTAL && excerptBudget(1000) === Math.floor(1000 * EXCERPT_SHARE))

// ── the pages the site ships ─────────────────────────────────────────────────
const indexPath = join(ROOT, 'public', INDEX_FILE)
if (!existsSync(indexPath)) {
  log('the site ships an index of report pages', false, INDEX_FILE)
} else {
  const index = JSON.parse(readFileSync(indexPath, 'utf8'))
  const dir = join(ROOT, 'public', REPORTS_DIR)
  const files = readdirSync(dir, { withFileTypes: true }).filter((d) => d.isDirectory())
    .flatMap((d) => readdirSync(join(dir, d.name)).filter((f) => f.endsWith('.json')).map((f) => `${d.name}/${f.slice(0, -5)}`))
  const listed = Object.entries(index.reports).map(([id, r]) => ({ id: Number(id), at: `${r[0]}/${r[1]}`, method: r[2] }))

  log('the index names its caps, and they are the ones the page states',
    same(index.caps, { excerptWords: EXCERPT_WORDS, pageWords: EXCERPT_TOTAL, share: EXCERPT_SHARE }) && /^[0-9a-f]{7}$/.test(index.engine))
  const twice = listed.map((l) => l.at).filter((at, i, all) => all.indexOf(at) !== i)
  log(`every address belongs to one report [${listed.length}]`, twice.length === 0, few(twice))
  const unfiled = listed.filter((l) => !files.includes(l.at)).map((l) => l.at)
  const unlisted = files.filter((f) => !listed.some((l) => l.at === f))
  log(`every page in the index is a file, and every file is in the index [${files.length} files]`, unfiled.length === 0 && unlisted.length === 0, few([...unfiled, ...unlisted]))

  // The List's rows as the compare check's snapshot holds them.
  const snapshot = JSON.parse(readFileSync(join(ROOT, 'checks/targets/compare/list-rows.json'), 'utf8')).filter((r) => r.origin === 'audit')
  const without = snapshot.filter((r) => !index.reports[r.id] && !index.none[r.id]).map((r) => r.id)
  const pages = snapshot.filter((r) => index.reports[r.id]).length
  log(`every report on The List has a page or a reason it has none [${snapshot.length} rows: ${pages} pages, ${Object.keys(index.none).length} with a reason]`,
    without.length === 0 && pages + snapshot.filter((r) => index.none[r.id]).length === snapshot.length, few(without))

  const bad = { cap: [], total: [], count: [], long: [], engine: [], at: [], slug: [], method: [], truth: [], shape: [], web: [] }
  let quoted = 0
  let most = 0
  let web = 0
  for (const l of listed) {
    if (!files.includes(l.at)) continue
    const page = JSON.parse(readFileSync(join(dir, `${l.at}.json`), 'utf8'))
    if (page.v !== 1 || page.id !== l.id || !page.title || !page.firm || !page.header?.headline || !page.counts || !page.source?.textSha256 || !/^https?:\/\//.test(page.source.url || '')) bad.shape.push(l.at)
    if (!('page' in (page.source || {})) || (page.source.page !== null && !/^https?:\/\//.test(page.source.page))) bad.web.push(l.at)
    if (page.source?.page) web++
    const ex = excerptsOf(page)
    const words = ex.map((e) => e.text.split(/\s+/).filter(Boolean).length)
    const total = words.reduce((a, b) => a + b, 0)
    quoted += total
    most = Math.max(most, total)
    if (words.some((n) => n > EXCERPT_WORDS)) bad.cap.push(l.at)
    if (total > excerptBudget(page.source.words)) bad.total.push(l.at)
    if (total !== page.excerptWords) bad.count.push(l.at)
    if (page.run?.engine !== index.engine) bad.engine.push(l.at)
    if (`${page.path?.firm}/${page.path?.report}` !== l.at) bad.at.push(l.at)
    if (!/^[a-z0-9]+(-[a-z0-9]+)*\/[a-z0-9]+(-[a-z0-9]+)*$/.test(l.at)) bad.slug.push(l.at)
    if ((page.methodStated ? 1 : 0) !== l.method) bad.method.push(l.at)
    // Strings the engine wrote, outside the excerpts and the report's own name.
    const own = new Set([...ex.map((e) => e.text), page.title, page.firm, page.source.url, page.source.page])
    const lines = []
    const walk = (v) => {
      if (typeof v === 'string') { if (!own.has(v)) lines.push(v) } else if (Array.isArray(v)) { v.forEach(walk) } else if (v && typeof v === 'object') { Object.values(v).forEach(walk) }
    }
    walk(page)
    if (lines.some((s) => s.split(/\s+/).length > 60)) bad.long.push(l.at)
    const judged = [...(page.keyClaims || []).map((k) => k.line), ...(page.evidence?.checkFirst || []).map((c) => c.reason), page.header.headline, page.header.dek, page.header.design].filter(Boolean)
    if (judged.some((s) => TRUTH_WORDS.test(s))) bad.truth.push(l.at)
  }
  log('every page has its report’s name, firm, source address, text fingerprint, headline and counts', bad.shape.length === 0, few(bad.shape))
  log(`every page names the firm’s web page it was found on, or says it has none [${web} of ${listed.length} have one]`, bad.web.length === 0, few(bad.web))
  log(`no excerpt is over ${EXCERPT_WORDS} words`, bad.cap.length === 0, few(bad.cap))
  log(`no page quotes more than ${EXCERPT_TOTAL} words or ${EXCERPT_SHARE * 100}% of its report [most on one page: ${most}; ${quoted} words on ${listed.length} pages]`, bad.total.length === 0, few(bad.total))
  log('each page says how many words it quotes', bad.count.length === 0, few(bad.count))
  log('no other string on a page is long enough to be a passage (over 60 words)', bad.long.length === 0, few(bad.long))
  log(`every page was read by the index’s engine build (${index.engine})`, bad.engine.length === 0, few(bad.engine))
  log('a page’s file sits at its address, and the address is letters, digits and hyphens', bad.at.length === 0 && bad.slug.length === 0, few([...bad.at, ...bad.slug]))
  log(`the index’s method reading is the page’s [${listed.filter((l) => l.method === 1).length} of ${listed.length} state a method]`, bad.method.length === 0, few(bad.method))
  log('no line the engine wrote about a claim says it is true or false', bad.truth.length === 0, few(bad.truth))
}

// ── the row and the route ────────────────────────────────────────────────────
const src = (p) => readFileSync(join(ROOT, p), 'utf8')
const listPage = src('src/pages/ListPage.jsx')
const body = listPage.slice(listPage.indexOf('<tbody>'), listPage.indexOf('</tbody>'))
log('a row of The List links to the firm’s filter and the report’s page, and to nothing off the site',
  /<Link to=\{reportHref\(r\.report\)\}>/.test(body) && /<Link to=\{firmHref\(r\.company\)\}/.test(body) && !/<a\s|href=/.test(body) && /navigate\(reportHref\(r\.report\)\)/.test(body))
log('the build gives every report’s address a copy of the app shell, so a direct visit answers 200', /reportIndex\.reports/.test(src('vite.config.js')) && /\.\.\.reportPages\]/.test(src('vite.config.js')))
log('the route /list/:firm/:report renders the report page, beside /list/compare', /path="\/list\/:firm\/:report"/.test(src('src/App.jsx')) && /path="\/list\/compare"/.test(src('src/App.jsx')))
const reportPage = src('src/pages/ReportPage.jsx')
log('a report’s page links to the publisher’s own copy, The List, the firm’s other reports and Method, and prints no score',
  /href=\{page\.source\.url\}/.test(reportPage) && /to="\/list"/.test(reportPage) && /to=\{firmList\}/.test(reportPage) && /to=\{METHOD\}/.test(reportPage) &&
  !/documentScore|score\.toFixed|scoreAnchor/.test(reportPage))
log('a report’s page sends a reader to the web page the report was found on, or to the PDF where there is none', /href=\{page\.source\.page \|\| page\.source\.url\}/.test(reportPage))
log('a report’s page states the caps it keeps to, from the same constants', /\{EXCERPT_WORDS\}/.test(reportPage) && /\{EXCERPT_TOTAL\}/.test(reportPage))

if (!ok) { console.error('\nReport-page checks failed.'); process.exit(1) }
console.log('\nReport-page checks passed.')
