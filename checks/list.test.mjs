// ─────────────────────────────────────────────────────────────────────────────
// The List (src/list/):
//   · The List shows no score and no gap (docs/report-pages.md): five columns
//     the table sorts by and a sixth, whether the report states its method,
//     from the report pages' index; a page asks the table for no score, count
//     or gap; the method reading narrows the list by the ids the index keeps;
//     an address from before, with a gap band, a score range or a sort by
//     either, loads and is read without it
//   · sorting by up to three columns: each level breaks the ties of the one
//     above, ties keep their arrival order, blanks sort last either way, a
//     fourth level is never applied
//   · heading clicks: a plain click sorts by that column alone (again flips
//     it); Shift-click adds the next level, flips an existing one, and takes
//     the last level's place once three are set
//   · the sort controls: none clears a level and those below; a column chosen
//     at a second level moves there
//   · the entry sent to The List holds the confirmed details, the one
//     reading the table requires (the furthest key claim's distance and its
//     scale, or why it wasn't measured) and nothing past it: no median, no
//     count of claims that hold; its 0–10 score when it has one; the engine build, the
//     statement and flag counts (only to a table with the version 3 columns,
//     and only when they meet its checks) and the text's SHA-256, and never
//     the document's text; the reading meets the table's version 4 check, or
//     the form says so
//   · the form's note, Method's "Your document" and /legal say the same about
//     what is sent, and it is what the row holds
//   · the add form's rules, AP dates, and the table definition's vocabularies
//     match src/list/fields.js and src/engine/gapCopy.js (docs/the-list.sql)
//   · finding reports (src/list/filter.js): the search needs every word in the
//     firm or report name and drops "and"; nothing typed reaches the table's
//     query but letters and digits; the static List and the table's query
//     keep the same entries, run here against a small PostgREST; the address
//     holds every choice, ignores what The List lacks (a gap band from before
//     among them) and keeps the rest
// ─────────────────────────────────────────────────────────────────────────────

import { readFileSync } from 'node:fs'
import { createHash } from 'node:crypto'
import { LIST_FIELDS, METHOD_COLUMN, INDUSTRIES, REPORT_TYPES, MAX_SORTS } from '../src/list/fields.js'
import { sortEntries, clickHeading, setLevel } from '../src/list/sort.js'
import { draftEntry, validateEntry, buildEntry, docHash, apDate, apDatePartial, guessReportName, rowOf, countsHold, fromRow, countsFileMap, withFileCounts, requiredReadingOf, readingHolds } from '../src/list/entry.js'
import { NO_FILTERS, RETIRED, METHODS, methodKeeps, searchWords, matches, restFilter, readParams, writeParams, isFiltered } from '../src/list/filter.js'
import * as filterModule from '../src/list/filter.js'
import { GAP_REASONS } from '../src/engine/gapCopy.js'

let ok = true
const log = (label, pass, extra = '') => { if (!pass) ok = false; console.log(`${pass ? 'PASS ✅' : 'FAIL ❌'}  ${label}${extra ? ' — ' + extra : ''}`) }
const same = (a, b) => JSON.stringify(a) === JSON.stringify(b)
const ids = (rows) => rows.map((r) => r.id).join(',')

// ── sorting ──────────────────────────────────────────────────────────────────
// gapWorst is what the table still holds for some entries; The List has no
// such column, so no sort reads it.
const rows = [
  { id: 1, company: 'beta', industry: 'Energy', reportType: 'White paper', reportName: 'B', publishedOn: '2025-03-01', gapWorst: 1 },
  { id: 2, company: 'Alpha', industry: 'Energy', reportType: 'Press release', reportName: 'A', publishedOn: '2026-01-15', gapWorst: 1 },
  { id: 3, company: 'Gamma', industry: 'Utilities', reportType: 'White paper', reportName: 'C', publishedOn: '', gapWorst: 0 },
  { id: 4, company: 'alpha', industry: 'Energy', reportType: 'White paper', reportName: 'D', publishedOn: '2024-07-04', gapWorst: 2.5 },
  { id: 5, company: 'Delta', industry: 'Utilities', reportType: 'Research report', reportName: 'E', publishedOn: '2026-01-15', gapWorst: 1 },
]
log('no sort keeps arrival order', ids(sortEntries(rows, [])) === '1,2,3,4,5')
log('text sorts ignore case; ties keep arrival order', ids(sortEntries(rows, [{ key: 'company', dir: 'asc' }])) === '2,4,1,5,3')
log('a second level breaks the first level’s ties',
  ids(sortEntries(rows, [{ key: 'reportType', dir: 'asc' }, { key: 'company', dir: 'asc' }])) === '2,5,4,1,3')
log('a third level breaks the second level’s ties',
  ids(sortEntries(rows, [{ key: 'industry', dir: 'asc' }, { key: 'reportType', dir: 'asc' }, { key: 'publishedOn', dir: 'desc' }])) === '2,1,4,5,3')
log('blank dates sort last, newest first', ids(sortEntries(rows, [{ key: 'publishedOn', dir: 'desc' }])) === '2,5,1,4,3')
log('blank dates sort last, oldest first too', ids(sortEntries(rows, [{ key: 'publishedOn', dir: 'asc' }])) === '4,1,2,5,3')
log('a sort by the score, which The List no longer has, is not applied',
  ids(sortEntries([{ id: 1, score: 2.8 }, { id: 2, score: null }, { id: 3, score: 9 }, { id: 4, score: 1 }], [{ key: 'score', dir: 'desc' }])) === '1,2,3,4' &&
  ids(sortEntries([{ id: 1, score: 2.8 }, { id: 2, score: null }, { id: 3, score: 9 }, { id: 4, score: 1 }], [{ key: 'score', dir: 'asc' }])) === '1,2,3,4')
log('a sort by the gap, which The List no longer has, is not applied',
  ids(sortEntries(rows, [{ key: 'gapWorst', dir: 'desc' }])) === '1,2,3,4,5' &&
  ids(sortEntries(rows, [{ key: 'gapWorst', dir: 'desc' }, { key: 'company', dir: 'asc' }])) === '2,4,1,5,3')
const four = [{ key: 'industry', dir: 'asc' }, { key: 'reportType', dir: 'asc' }, { key: 'publishedOn', dir: 'asc' }, { key: 'company', dir: 'desc' }]
log(`a level past ${MAX_SORTS} is never applied`, same(sortEntries(rows, four), sortEntries(rows, four.slice(0, MAX_SORTS))))
log('sorting never changes its input', ids(rows) === '1,2,3,4,5')

// ── heading clicks ───────────────────────────────────────────────────────────
let s = clickHeading([], 'publishedOn')
log('a click sorts by that column, in its first direction (a date newest first, a name A to Z)',
  same(s, [{ key: 'publishedOn', dir: 'desc' }]) && same(clickHeading([], 'company'), [{ key: 'company', dir: 'asc' }]))
s = clickHeading(s, 'publishedOn')
log('a second click flips it', same(s, [{ key: 'publishedOn', dir: 'asc' }]))
s = clickHeading(s, 'company', { add: true })
s = clickHeading(s, 'reportType', { add: true })
log('Shift-click adds levels', same(s.map((x) => x.key), ['publishedOn', 'company', 'reportType']))
s = clickHeading(s, 'industry', { add: true })
log('a fourth Shift-click takes the third level’s place', same(s.map((x) => x.key), ['publishedOn', 'company', 'industry']))
s = clickHeading(s, 'company', { add: true })
log('Shift-click on a level flips it in place', s[1].key === 'company' && s[1].dir === 'desc')
log('a plain click starts over with one column', same(clickHeading(s, 'reportName'), [{ key: 'reportName', dir: 'asc' }]))

// ── sort controls ────────────────────────────────────────────────────────────
const three = [{ key: 'publishedOn', dir: 'desc' }, { key: 'company', dir: 'asc' }, { key: 'industry', dir: 'asc' }]
log('none at the second level clears it and the third', same(setLevel(three, 1, '', null), three.slice(0, 1)))
log('a column already at the third level moves to the second',
  same(setLevel(three, 1, 'industry', 'desc'), [{ key: 'publishedOn', dir: 'desc' }, { key: 'industry', dir: 'desc' }]))
log('a direction change keeps the column', same(setLevel(three, 0, 'publishedOn', 'asc')[0], { key: 'publishedOn', dir: 'asc' }))

// ── finding reports ──────────────────────────────────────────────────────────
log('the search splits into words and drops "and"',
  same(searchWords('Perkins and Will'), ['perkins', 'will']) && same(searchWords('Perkins&Will'), ['perkins', 'will']) && same(searchWords('  '), []))
log('a search word is only letters and digits', same(searchWords('a,b(c)"d*e%f\\g.h'), ['a', 'b', 'c', 'd', 'e', 'f', 'g', 'h']))
log('letters outside English stay letters', same(searchWords('Société Générale'), ['société', 'générale']))

const found = [
  { id: 1, company: 'Perkins&Will', industry: 'Professional services and consulting', reportType: 'Research report', reportName: 'Healthy Materials', gapStatus: 'scored', gapWorst: 2.5, origin: 'audit', method: 1 },
  { id: 2, company: 'Arup', industry: 'Professional services and consulting', reportType: 'White paper', reportName: 'Cities Alive', gapStatus: 'scored', gapWorst: 0, origin: 'audit', method: 0 },
  { id: 3, company: 'Turner & Townsend', industry: 'Industrials', reportType: 'Industry or market report', reportName: 'Will costs fall?', gapStatus: 'not-measured', gapReason: 'few-claims', gapWorst: null },
  { id: 4, company: 'Arup', industry: 'Professional services and consulting', reportType: 'Research report', reportName: 'Perkins study', gapStatus: 'scored', gapWorst: 1, origin: 'reader', method: 1 },
  { id: 5, company: 'Gensler', industry: 'Professional services and consulting', reportType: 'Survey report', reportName: 'Workplace Survey', score: 6.1, gapStatus: null, gapWorst: null, method: 0 },
]
const keep = (f) => ids(found.filter((r) => matches(r, { ...NO_FILTERS, ...f })))
log('no filters keep every report', keep({}) === '1,2,3,4,5' && !isFiltered(NO_FILTERS))
log('every word has to appear, in the firm or the report name', keep({ q: 'perkins and will' }) === '1' && keep({ q: 'arup perkins' }) === '4' && keep({ q: 'will' }) === '1,3')
log('the search ignores case', keep({ q: 'GENSLER' }) === '5')
log('a firm is its exact name', keep({ firm: 'Arup' }) === '2,4' && keep({ firm: 'arup' }) === '')
log('industry, report type and who added it narrow the list',
  keep({ industry: 'Industrials' }) === '3' && keep({ type: 'Research report' }) === '1,4' && keep({ show: 'reader' }) === '3,4,5' && keep({ show: 'audit' }) === '1,2')
// Whether a report states its method, from the report pages' index: an entry
// with no page (id 3) is in neither choice.
log('the method reading narrows the list: stated, none found, and an entry with no page is in neither',
  same(METHODS.map(([v]) => v), ['', 'stated', 'none']) &&
  keep({ method: 'stated' }) === '1,4' && keep({ method: 'none' }) === '2,5' && keep({ method: 'nonsense' }) === '1,2,3,4,5' &&
  methodKeeps('stated', 1) && !methodKeeps('stated', null) && !methodKeeps('none', undefined) && methodKeeps('', null))
log('a score range from before keeps every report: it is not a filter, and nothing computes a median of scores',
  !('score' in NO_FILTERS) && !('SCORE_BANDS' in filterModule) && !('median' in filterModule) &&
  ['strong', 'carried', 'mixed', 'weak', 'failing'].every((k) => keep({ score: k }) === '1,2,3,4,5' && restFilter({ ...NO_FILTERS, score: k }) === '' && !isFiltered({ ...NO_FILTERS, score: k })))
// The gap's bands, as an address from before names them. None narrows The List now.
const OLD_BANDS = ['within', 'one', 'two', 'three', 'four', 'not-measured']
log('a gap band from before keeps every report: it is not a filter, on the static List or in the table’s query',
  !('gap' in NO_FILTERS) && !('GAP_BANDS' in filterModule) && !('firmGap' in filterModule) &&
  OLD_BANDS.every((k) => keep({ gap: k }) === '1,2,3,4,5' && restFilter({ ...NO_FILTERS, gap: k }) === '' && !isFiltered({ ...NO_FILTERS, gap: k })))

// Entries as the table holds them: read with the gap on both scales, not
// measured for every reason, and from before the gap. The List treats them alike.
const tableRows = [
  ...Array.from({ length: 9 }, (_, i) => ({ gap_status: 'scored', gap_worst: i / 2, gap_axis: 'claim', gap_median: 0 })),
  { gap_status: 'scored', gap_worst: 2, gap_axis: 'advice', gap_median: 1 },
  ...Object.keys(GAP_REASONS).map((gap_reason) => ({ gap_status: 'not-measured', gap_reason })),
  { score: 5.5 }, { score: 9.1 },
].map((r, i) => ({
  id: i + 1, company: i % 3 ? 'Arup' : 'Turner & Townsend', industry: i % 2 ? 'Industrials' : 'Real estate', report_type: i % 4 ? 'White paper' : 'Research report',
  report_name: i % 5 ? 'Cities Alive' : 'Will costs fall?', origin: i % 2 ? 'audit' : 'reader', gap_status: null, gap_reason: null, gap_worst: null, gap_axis: null, gap_median: null, ...r,
}))
// The method reading is not in the table: it comes from the report pages'
// index, here one in three stated, one in three none found, the rest no page.
const tableEntries = tableRows.map(fromRow).map((e) => ({ ...e, method: e.id % 3 === 0 ? null : e.id % 3 === 1 ? 1 : 0 }))
const idsFor = (f) => (f.method ? tableEntries.filter((e) => methodKeeps(f.method, e.method)).map((e) => e.id) : null)
log('an entry as the site reads it holds its score, and no gap and no count of claims that hold, whatever the table holds',
  tableEntries.every((e) => !Object.keys(e).some((k) => /gap|claimsHold|claimsOf/i.test(k))) && tableEntries.at(-1).score === 9.1 && tableEntries[0].score === null, Object.keys(tableEntries[0]).join(','))

// A small PostgREST: what the table keeps for restFilter's query. A comparison
// with an empty column keeps nothing, as in SQL.
function restKeeps(row, query) {
  return query.split('&').filter(Boolean).every((part) => {
    const at = part.indexOf('=')
    const column = part.slice(0, at)
    const cond = decodeURIComponent(part.slice(at + 1))
    if (column === 'and') {
      const words = [...cond.matchAll(/or\(company\.ilike\.\*([^*]+)\*,report_name\.ilike\.\*\1\*\)/g)].map((m) => m[1])
      return words.length > 0 && words.every((w) => `${row.company}\n${row.report_name}`.toLowerCase().includes(w))
    }
    const dot = cond.indexOf('.')
    const op = cond.slice(0, dot)
    const value = cond.slice(dot + 1)
    if (op === 'in') return value.slice(1, -1).split(',').filter(Boolean).map(Number).includes(row[column])
    const x = row[column]
    if (x == null) return false
    const [l, r] = typeof x === 'number' ? [x, Number(value)] : [String(x), value]
    return { eq: l === r, gt: l > r, gte: l >= r, lt: l < r, lte: l <= r }[op]
  })
}
const askedOf = [
  {}, { q: 'cities' }, { q: 'will turner' }, { firm: 'Turner & Townsend' }, { industry: 'Industrials' }, { type: 'Research report' },
  { show: 'audit' }, { show: 'reader' }, { type: 'White paper', show: 'audit' }, { firm: 'Arup', industry: 'Industrials' }, { q: 'turner', industry: 'Real estate' },
  // The method reading, alone and with another filter; and a score range left
  // in an address from before, which narrows nothing.
  { method: 'stated' }, { method: 'none' }, { method: 'stated', show: 'reader' }, { method: 'none', firm: 'Arup' }, { method: 'stated', q: 'cities' },
  { score: 'mixed' }, { score: 'strong', firm: 'Arup' },
  // A gap band left in an address from before: both keep what they would without it.
  ...OLD_BANDS.map((gap) => ({ gap })), { gap: 'two', show: 'audit' }, { gap: 'not-measured', firm: 'Arup' }, { gap: 'within', q: 'turner', industry: 'Real estate' },
]
const parity = askedOf.filter((f) => {
  const filters = { ...NO_FILTERS, ...f }
  const kept = ids(tableEntries.filter((e) => matches(e, filters)))
  // A gap band changes neither side.
  const { gap, score, ...rest } = filters
  return kept !== ids(tableRows.filter((r) => restKeeps(r, restFilter(filters, { ids: idsFor(filters) })))) || kept !== ids(tableEntries.filter((e) => matches(e, rest)))
})
log(`the static List and the table's query keep the same entries [${askedOf.length} searches and filters, ${tableRows.length} entries]`, parity.length === 0, parity.map((f) => JSON.stringify(f)).join(' · '))

const rest = decodeURIComponent(restFilter({ q: 'Perkins & Will', firm: 'Turner & Townsend', industry: 'Industrials', type: 'White paper', gap: 'two', show: 'audit' }))
log('the table is asked the same: every word in either name',
  rest.includes('&and=(or(company.ilike.*perkins*,report_name.ilike.*perkins*),or(company.ilike.*will*,report_name.ilike.*will*))'), rest)
log('the table is asked the same: exact firm, industry, type and origin, and nothing about a gap',
  ['company=eq.Turner & Townsend', 'industry=eq.Industrials', 'report_type=eq.White paper', 'origin=eq.audit'].every((p) => rest.includes(`&${p}`)) && !/gap|score/.test(rest), rest)
log('the table is asked for a method reading by the ids the index keeps, and for none of them when there are none',
  restFilter({ ...NO_FILTERS, method: 'stated' }, { ids: [4, 7, '12'] }) === '&id=in.(4,7,12)' && restFilter({ ...NO_FILTERS, method: 'none' }) === '&id=in.()' &&
  restFilter({ ...NO_FILTERS, method: 'stated' }, { ids: ['1);drop', 3] }) === '&id=in.(3)' && restFilter(NO_FILTERS, { ids: [1, 2] }) === '')
log('a firm name with an ampersand cannot split the query', restFilter({ firm: 'Turner & Townsend' }) === '&company=eq.Turner%20%26%20Townsend')
log('a table without origins is not asked for one', !restFilter({ show: 'reader' }, { origin: false }).includes('origin'))
const typed = restFilter({ q: 'a,b(c)"d*' })
log('nothing typed reaches the query but a word', decodeURIComponent(typed) ===
  `&and=(${['a', 'b', 'c', 'd'].map((w) => `or(company.ilike.*${w}*,report_name.ilike.*${w}*)`).join(',')})`, typed)

const address = new URLSearchParams('v=ae74748c&q=arup&firm=Turner+%26+Townsend&industry=industrials&type=white-paper&method=stated&show=audit&sort=publishedOn.desc,company.asc')
const back = readParams(address)
log('an address gives back the filters and sort',
  same(back.filters, { q: 'arup', firm: 'Turner & Townsend', industry: 'Industrials', type: 'White paper', method: 'stated', show: 'audit' }) &&
  same(back.sorts, [{ key: 'publishedOn', dir: 'desc' }, { key: 'company', dir: 'asc' }]))
log('writing them back gives the same address', writeParams(address, back).toString() === address.toString(), writeParams(address, back).toString())
const odd = readParams(new URLSearchParams('industry=mining&type=memo&method=maybe&score=great&gap=great&show=everyone&sort=company.up,colour.asc,company.asc,industry.desc,company.desc,reportType.asc,reportName.asc'))
log('an address naming what The List lacks is ignored, and a column sorts once, three at most', same(odd.filters, NO_FILTERS) &&
  same(odd.sorts, [{ key: 'company', dir: 'asc' }, { key: 'industry', dir: 'desc' }, { key: 'reportType', dir: 'asc' }]), JSON.stringify(odd))
const before = new URLSearchParams('v=1&score=weak&type=white-paper&sort=score.desc,company.asc')
const old = readParams(before)
log('an address from before with a score range and a sort by the score loads and is read without them, and the next address written drops both',
  same(old.filters, { ...NO_FILTERS, type: 'White paper' }) && same(old.sorts, [{ key: 'company', dir: 'asc' }]) &&
  writeParams(before, old).toString() === 'v=1&type=white-paper&sort=company.asc', writeParams(before, old).toString())
// An address shared while The List had the gap: every band, alone and with a
// sort by the gap. It loads, the band and the sort are read as nothing, and
// the next address written drops them.
const gapAddresses = OLD_BANDS.map((k) => new URLSearchParams(`v=1&gap=${k}&type=white-paper&sort=gapWorst.desc,company.asc`))
const gapRead = gapAddresses.map((a) => readParams(a))
log(`an address with a gap band or a sort by the gap loads and is read without them [${gapAddresses.length} bands]`,
  same(RETIRED, ['gap', 'score']) &&
  gapRead.every((r) => same(r.filters, { ...NO_FILTERS, type: 'White paper' }) && same(r.sorts, [{ key: 'company', dir: 'asc' }])) &&
  same(readParams(new URLSearchParams('gap=two&sort=gapWorst.asc')), { filters: NO_FILTERS, sorts: [] }) &&
  !isFiltered(readParams(new URLSearchParams('gap=two&sort=gapWorst.asc')).filters))
log('and the next address written drops the band and the sort',
  gapAddresses.every((a, i) => writeParams(a, gapRead[i]).toString() === 'v=1&type=white-paper&sort=company.asc'), writeParams(gapAddresses[0], gapRead[0]).toString())
log('choices cleared leave only the rest of the address', writeParams(address, { filters: NO_FILTERS, sorts: [] }).toString() === 'v=ae74748c')

// ── the entry sent to The List ───────────────────────────────────────────────
const text = 'Acme 2026 Outlook\n\nOur platform cuts costs by 40%, a confidential figure nobody should see.'
const draft = { company: '  Acme   Corp ', industry: 'Energy', reportType: 'White paper', reportName: 'Acme 2026 Outlook', publishedOn: '2026-02-03' }
const hash = await docHash(text)
const stats = { claims: 50, strong: 2, flagged: 20, unsupported: 15, overconfident: 3, overreach: 4, twoFlags: 2 }
// A result as analyze gives it: the gap (src/engine/gap.js) and the claims that hold.
const scoredResult = { gap: { status: 'scored', why: null, worst: { gap: 2.5, axis: 'claim', max: 4, canonical: 3 }, median: 0.75 }, whole: { held: 30, of: 46, adviceNoStudy: 4 }, documentScore: { score: 4.26 } }
const unreadResult = { gap: { status: 'NOT INTERPRETABLE', why: GAP_REASONS['few-claims'], worst: null, median: null }, whole: null, documentScore: { score: null } }
const reading = requiredReadingOf(scoredResult)
const entry = buildEntry(draft, { reading, engine: 'af3c2e7', docHash: hash, stats, score: scoredResult.documentScore.score })
const unscoredEntry = buildEntry(draft, { reading: requiredReadingOf(unreadResult), engine: 'af3c2e7', docHash: hash, stats, score: unreadResult.documentScore.score })
log('the fingerprint is the text’s SHA-256', hash === createHash('sha256').update(text).digest('hex'))
log('the reading the table requires is the furthest key claim’s distance and its scale, and nothing past it: no median, no count of claims that hold',
  same(reading, { gapStatus: 'scored', gapReason: null, gapWorst: 2.5, gapAxis: 'claim' }))
log('for a report that can’t be measured it is the reason, with no distance or scale',
  same(requiredReadingOf(unreadResult), { gapStatus: 'not-measured', gapReason: 'few-claims', gapWorst: null, gapAxis: null }) &&
  requiredReadingOf({ ...scoredResult, gap: null }) === null && requiredReadingOf(null) === null)
log('the entry holds only the listed fields: no median key claim and no count of claims that hold',
  same(Object.keys(entry).sort(), ['claims', 'company', 'docHash', 'engine', 'flagged', 'gapAxis', 'gapReason', 'gapStatus', 'gapWorst', 'industry', 'overconfident', 'overreach', 'publishedOn', 'reportName', 'reportType', 'score', 'unsupported']))
log('the entry’s score is the report’s, to one decimal place; a report with none, or a figure off the scale, sends none',
  entry.score === 4.3 && rowOf(entry).score === 4.3 && unscoredEntry.score === null && !('score' in rowOf(unscoredEntry)) &&
  [0, 10.4, NaN, '7', undefined].every((v) => buildEntry(draft, { reading, engine: 'x', docHash: hash, score: v }).score === null))
log('the entry’s counts are the brief’s, without the strong or two-flag counts',
  entry.claims === 50 && entry.flagged === 20 && entry.unsupported === 15 && entry.overconfident === 3 && entry.overreach === 4 && !('strong' in entry) && !('twoFlags' in entry))
const TODAY_ROW = ['company', 'doc_hash', 'engine', 'gap_axis', 'gap_reason', 'gap_status', 'gap_worst', 'industry', 'published_on', 'report_name', 'report_type', 'score']
log('a table without the version 3 columns gets the details, the score, the required reading, the build and the fingerprint', same(Object.keys(rowOf(entry)).sort(), TODAY_ROW))
log('a table with them also gets the statement and flag counts',
  same(Object.keys(rowOf(entry, { counts: true })).sort(), [...TODAY_ROW, 'claims', 'flagged', 'overconfident', 'overreach', 'unsupported'].sort()))
log('the row holds the reading as the table names it, and leaves the median and the claims that hold unsent',
  same(['gap_status', 'gap_reason', 'gap_worst', 'gap_axis'].map((k) => rowOf(entry)[k]), ['scored', null, 2.5, 'claim']) &&
  ['gap_median', 'claims_hold', 'claims_of'].every((k) => !(k in rowOf(entry, { counts: true }))))
log('counts that break the table’s checks are left off, so the entry is still added',
  countsHold(entry) && !countsHold({ ...entry, overconfident: 9 }) && !countsHold({ ...entry, claims: 10 }) && !countsHold({ ...entry, unsupported: 5 }) && !countsHold({ ...entry, overreach: null }) &&
  same(Object.keys(rowOf({ ...entry, overconfident: 9 }, { counts: true })).sort(), TODAY_ROW))
log('an entry built without a stats row sends no counts', same(Object.keys(rowOf(buildEntry(draft, { reading, engine: 'x', docHash: hash, score: 4.26 }), { counts: true })).sort(), TODAY_ROW))
const sent = JSON.stringify(entry) + JSON.stringify(rowOf(entry, { counts: true }))
log('the document’s text is never in the entry', !sent.includes('confidential') && !sent.includes('40%'))
log('details are tidied', entry.company === 'Acme Corp')

// The table's version 4 check on the reading (list_entries_gap), and an entry
// from the form always has one, since it has no score.
const unread = requiredReadingOf(unreadResult)
const broken = {
  'a scored reading with a reason': { ...reading, gapReason: 'few-claims' },
  'a scored reading without a distance': { ...reading, gapWorst: null },
  'a scored reading without a scale': { ...reading, gapAxis: null },
  'advice more than two steps past': { ...reading, gapAxis: 'advice' },
  'more than four steps': { ...reading, gapWorst: 4.5 },
  'not measured, with no reason': { ...unread, gapReason: null },
  'not measured, for a reason the table lacks': { ...unread, gapReason: 'constructor' },
  'not measured, with a distance': { ...unread, gapWorst: 1 },
  'no reading at all': { ...reading, gapStatus: null, gapWorst: null, gapAxis: null },
}
const passed = Object.entries(broken).filter(([, r]) => readingHolds(r)).map(([k]) => k)
log('the reading meets the table’s check, and one that doesn’t is refused',
  readingHolds(reading) && readingHolds(unread) && readingHolds({ ...reading, gapAxis: 'advice', gapWorst: 2 }) && passed.length === 0, passed.join(' · '))

const today = '2026-11-08'
log('a complete draft passes', same(validateEntry(draft, { today }), {}) && same(validateEntry(draft, { today, reading }), {}) && same(validateEntry(draft, { today, reading: unread }), {}))
const refused = validateEntry(draft, { today, reading: broken['not measured, with no reason'] })
log('a draft whose reading the table would refuse says The List can’t take the report, in words that name no gap',
  same(Object.keys(refused), ['reading']) && 'reading' in validateEntry(draft, { today, reading: null }) && !/gap|step|score/i.test(refused.reading), refused.reading)
const bad = validateEntry({ company: '', industry: 'Mining', reportType: 'Memo', reportName: ' ', publishedOn: '2027-01-01' }, { today })
log('every field is checked', same(Object.keys(bad).sort(), ['company', 'industry', 'publishedOn', 'reportName', 'reportType']))
log('a malformed date is refused', 'publishedOn' in validateEntry({ ...draft, publishedOn: '02/03/2026' }, { today }))

const pressResult = { profile: { genre: { roles: { form: { kind: 'press-release' } } } } }
log('the engine’s reading of the form suggests the report type', draftEntry({ text, result: pressResult }).reportType === 'Press release')
log('a file name suggests the report name', guessReportName('', { filename: 'CADRE+Building+Brains+Report+Final (1).pdf' }) === 'CADRE Building Brains Report Final')
log('else the first short line does', guessReportName(text, {}) === 'Acme 2026 Outlook')

log('AP dates', apDate('2026-10-29') === 'Oct. 29, 2026' && apDate('2026-03-05') === 'March 5, 2026' && apDate('2025-09-01') === 'Sept. 1, 2025' && apDate('') === '')

// ── the table definition agrees with the form ────────────────────────────────
const sql = readFileSync(new URL('../docs/the-list.sql', import.meta.url), 'utf8')
const missing = [...INDUSTRIES, ...REPORT_TYPES].filter((v) => !sql.includes(`'${v}'`))
log('docs/the-list.sql allows every industry and report type the form offers', missing.length === 0, missing.join(', '))
// Version 2: the corpus audit's entries sit beside readers' own.
log('docs/the-list.sql adds a link, an origin, a date precision and claim counts',
  ['source_url', 'origin', 'published_precision', 'claims', 'flagged'].every((c) => new RegExp(`add column if not exists ${c}\\b`).test(sql)))
log("the public key adds only readers' entries, with a full date",
  /for insert[\s\S]{0,80}with check \(origin = 'reader' and published_precision = 'day' and published_on is not null\)/.test(sql.split('Version 2')[1] || ''))
log('a date known to its month or year shows as one',
  apDatePartial('2023-11-01', 'month') === 'Nov. 2023' && apDatePartial('2019-01-01', 'year') === '2019' && apDatePartial(null, 'unknown') === 'Unknown' && apDatePartial('2026-10-29') === 'Oct. 29, 2026')
// Version 3: which flags.
const v3 = sql.split('Version 3')[1] || ''
log('docs/the-list.sql adds the three flag counts, each at least 0',
  ['unsupported', 'overconfident', 'overreach'].every((c) => new RegExp(`add column if not exists ${c} integer\\s+check \\(${c} is null or ${c} >= 0\\)`).test(v3)))
log('the flag counts are checked against flagged and claims once all three are present',
  ['unsupported + overconfident <= flagged', 'overreach <= flagged', 'unsupported + overconfident + overreach >= flagged', 'claims >= flagged'].every((c) => v3.includes(c)) &&
  /unsupported is null or overconfident is null or overreach is null or \(/.test(v3))
log("readers still add only their own entries, with a full date, and send all three counts or none",
  /for insert[\s\S]{0,80}with check \(origin = 'reader' and published_precision = 'day' and published_on is not null\s+and \(\(unsupported is null and overconfident is null and overreach is null\)\s+or \(unsupported is not null and overconfident is not null and overreach is not null\)\)\)/.test(v3))
// Version 4: the gap, replacing the score.
const v4 = sql.split('Version 4')[1] || ''
const GAP_COLUMNS = ['gap_status', 'gap_reason', 'gap_worst', 'gap_axis', 'gap_median', 'claims_hold', 'claims_of']
log('docs/the-list.sql adds the gap’s columns and the claims that hold',
  GAP_COLUMNS.every((c) => new RegExp(`add column if not exists ${c}\\b`).test(v4)))
const listed = (column) => [...((v4.match(new RegExp(`${column} in \\(([^)]+)\\)`)) || [])[1] || '').matchAll(/'([^']+)'/g)].map((m) => m[1])
log('the table’s reasons a gap isn’t measured are gapCopy’s, and its statuses and scales are the entry’s',
  same(listed('gap_reason'), Object.keys(GAP_REASONS)) && same(listed('gap_status'), ['scored', 'not-measured']) && same(listed('gap_axis'), ['claim', 'advice']), JSON.stringify(listed('gap_reason')))
log('a gap runs 0 to 4 steps, with advice at most 2, and claims holding are at most those counted',
  /gap_worst between 0 and 4/.test(v4) && /gap_median between 0 and 4/.test(v4) && /gap_axis = 'claim' or gap_worst <= 2/.test(v4) && /claims_hold <= claims_of/.test(v4))
log('docs/the-list.sql names the gap’s three checks and lets the score go empty',
  ['list_entries_gap', 'list_entries_claims_hold', 'list_entries_score_or_gap'].every((c) => new RegExp(`add constraint ${c} check`).test(v4)) &&
  /alter column score drop not null/.test(v4) && /score is not null or gap_status is not null/.test(v4))
log('readers still add only their own entries, with a full date and all three counts or none, carrying a score or a gap',
  /for insert[\s\S]{0,80}with check \(origin = 'reader' and published_precision = 'day' and published_on is not null\s+and \(\(unsupported is null and overconfident is null and overreach is null\)\s+or \(unsupported is not null and overconfident is not null and overreach is not null\)\)\s+and \(score is not null or gap_status is not null\)\)/.test(v4))
// Why the form still sends a reading: the table takes no entry with neither a
// score nor a gap, from anyone and from a reader, and lets the median and the
// claims that hold stay empty.
log('docs/the-list.sql refuses an entry with neither a score nor a gap, and takes one with no median and no claims that hold',
  /add constraint list_entries_score_or_gap check \(\s*score is not null or gap_status is not null\)/.test(v4) &&
  /gap_status = 'scored' and gap_reason is null and gap_worst is not null and gap_axis is not null\s+and \(gap_axis = 'claim' or gap_worst <= 2\)\)/.test(v4) &&
  /\(claims_hold is null and claims_of is null\)/.test(v4))
const missingColumns = Object.keys(rowOf(entry, { counts: true })).filter((c) => !new RegExp(`(add column if not exists ${c}\\b|^\\s+${c}\\s)`, 'm').test(sql))
log('every column the add form sends is in the table', missingColumns.length === 0, missingColumns.join(', '))

const store = readFileSync(new URL('../src/list/store.js', import.meta.url), 'utf8')
const columns = (store.match(/const COLUMNS = '([^']+)'/) || [])[1] || ''
log('a page of The List asks for no score, count, gap, document text or off-site address', columns.split(',').length > 8 && !/text|body|content|doc_hash|gap|claims|flagged|score|source_url/.test(columns) &&
  ['id', 'company', 'report_name', 'origin'].every((c) => columns.split(',').includes(c)), columns)
// loadPage and loadFirm: nothing in them names a gap column or the gap sort.
const pageLoaders = store.slice(store.indexOf('export async function loadPage'), store.indexOf('export const COMPARE_COLUMNS'))
log('The List asks the table nothing about a gap: not a column, a filter, a sort or a firm’s median; blank values still sort last either way',
  pageLoaders.length > 500 && !/gap/i.test(pageLoaders) && !/gap_|gapWorst|firmGap/.test(store) && /\.nullslast/.test(pageLoaders) &&
  /select=id&company=eq\./.test(pageLoaders) && !/score|median/.test(pageLoaders))
const compareColumns = ((store.match(/COMPARE_COLUMNS = `([^`]+)`/) || [])[1] || '').replace('${FLAG_COLUMNS}', 'unsupported,overconfident,overreach')
log('the compare tool asks for no document text or fingerprint, and for the three counts',
  compareColumns && !/text|body|content|doc_hash/.test(compareColumns) && ['unsupported', 'overconfident', 'overreach', 'claims', 'flagged', 'engine', 'origin'].every((c) => compareColumns.split(',').includes(c)), compareColumns)
log('The List sorts by five columns: none is a score or a gap, and the sixth it shows is the method reading',
  same(LIST_FIELDS.map((f) => f.label), ['Company', 'Industry', 'Report type', 'Report name', 'Publication date']) &&
  same(LIST_FIELDS.map((f) => f.key), ['company', 'industry', 'reportType', 'reportName', 'publishedOn']) && METHOD_COLUMN === 'Its method')

// What is sent is said in three places, and they have to agree with each other
// and with the row: the form's note, Method's "Your document" and /legal's
// privacy list. Read from source, with line breaks closed up.
const page = (p) => readFileSync(new URL(`../${p}`, import.meta.url), 'utf8').replace(/\{' '\}/g, ' ').replace(/\s+/g, ' ')
const SAID = {
  'the form’s note': page('src/components/results/AddToList.jsx'),
  'Method, “Your document”': page('src/pages/MethodPage.jsx'),
  '/legal, the privacy list': page('src/pages/LegalPage.jsx'),
}
const MUST_SAY = [
  'the report’s score, the counts, the engine build',
  'one reading the table requires of every entry: how far the report’s furthest key claim goes past its evidence and on which scale, or why that wasn’t measured',
  'That reading is stored with the entry, and The List does not show it.',
  'The counts are how many statements were weighed and how many each flag marks.',
]
// What a new entry no longer sends, in the words these three places used for it.
const MUST_NOT_SAY = ['the median key claim', 'The counts are how many claims stay within their evidence', 'the details you confirm, the gap,', 'these details, the gap,']
for (const [where, words] of Object.entries(SAID)) {
  const lacks = MUST_SAY.filter((m) => !words.includes(m))
  const keeps = MUST_NOT_SAY.filter((m) => words.includes(m))
  log(`${where} says what a new entry sends, and nothing it no longer sends`, lacks.length === 0 && keeps.length === 0, [...lacks.map((m) => `lacks: ${m}`), ...keeps.map((m) => `still says: ${m}`)].join(' · '))
}
log('and that is what the row holds: the score and, of the gap’s columns, the status, the reason, the distance and the scale',
  same(Object.keys(rowOf(entry, { counts: true })).filter((k) => /gap|claims_hold|claims_of|score/.test(k)).sort(), ['gap_axis', 'gap_reason', 'gap_status', 'gap_worst', 'score']))

// The audit's flag counts as the site ships them, for the compare tool before
// the table has the version 3 columns (public/list-flag-counts.json).
const countsFile = JSON.parse(readFileSync(new URL('../public/list-flag-counts.json', import.meta.url), 'utf8'))
const snapshot = JSON.parse(readFileSync(new URL('./targets/compare/list-rows.json', import.meta.url), 'utf8'))
const fileMap = countsFileMap(countsFile)
const auditRows = snapshot.filter((r) => r.origin === 'audit')
log('the counts file holds every audit entry in the snapshot, with its build, score, claims, flagged and three counts',
  countsFile.rows.length === auditRows.length && auditRows.every((r) => {
    const c = fileMap.get(r.id)
    return c && c.engine === r.engine && c.score === Number(r.score) && c.claims === r.claims && c.flagged === r.flagged &&
      c.unsupported === r.unsupported && c.overconfident === r.overconfident && c.overreach === r.overreach
  }))
log('the counts file holds numbers and build tags only: no names, links or text',
  same(countsFile.columns, ['id', 'engine', 'score', 'claims', 'flagged', 'unsupported', 'overconfident', 'overreach']) &&
  countsFile.rows.every((r) => r.length === 8 && r.every((v, i) => (i === 1 ? /^[0-9a-f]{7}$/.test(v) : Number.isFinite(v)))))
log('every count in the file meets the table’s checks', [...fileMap.values()].every((c) => countsHold(c)))
{
  const r = auditRows[0]
  const bare = fromRow({ ...r, unsupported: undefined, overconfident: undefined, overreach: undefined })
  const [took] = withFileCounts([bare], fileMap)
  const [rescored] = withFileCounts([{ ...bare, score: bare.score + 0.1 }], fileMap)
  const [rebuilt] = withFileCounts([{ ...bare, engine: '0000000' }], fileMap)
  const [recounted] = withFileCounts([{ ...bare, flagged: bare.flagged + 1 }], fileMap)
  const own = { ...fromRow(r), unsupported: 0, overconfident: 0, overreach: r.flagged }
  const [kept] = withFileCounts([own], fileMap)
  log('an entry without counts takes the file’s when its build, score, claims and flagged match',
    took.unsupported === r.unsupported && took.overconfident === r.overconfident && took.overreach === r.overreach)
  log('a rescored, rebuilt or recounted entry takes none', [rescored, rebuilt, recounted].every((e) => e.unsupported === null && e.overreach === null))
  log('an entry with its own counts keeps them', kept.unsupported === 0 && kept.overreach === r.flagged)
  const [gapOnly] = withFileCounts([{ ...bare, score: null }], fileMap)
  log('an entry read with the gap, which has no score, takes none', gapOnly.unsupported === null)
  log('an entry from before the gap reads its score, for Compare firms; one added since has none, not a zero, and no gap is read from either',
    fromRow(r).score === Number(r.score) && fromRow({ ...r, score: null, gap_status: 'scored', gap_worst: '1.5', gap_axis: 'claim' }).score === null &&
    !('gapWorst' in fromRow({ ...r, score: null, gap_status: 'scored', gap_worst: '1.5' })) && !('gapStatus' in fromRow(r)))
}
const compareLoader = store.slice(store.indexOf('export async function loadCompareRows'))
log('the compare tool asks a table without the counts only for columns it has, and fills them from the file',
  /COMPARE_COLUMNS_V2 = COMPARE_COLUMNS\.replace\(`,\$\{FLAG_COLUMNS\}`, ''\)/.test(store) &&
  /table \? COMPARE_COLUMNS : COMPARE_COLUMNS_V2/.test(compareLoader) && /withFileCounts\(rows, file\)/.test(compareLoader))

if (!ok) { console.error('\nList checks failed.'); process.exit(1) }
console.log('\nList checks passed.')
process.exit(0)
