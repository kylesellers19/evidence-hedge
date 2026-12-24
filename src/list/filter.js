// ─────────────────────────────────────────────────────────────────────────────
// Finding reports on The List: a search, four filters and a firm.
//
// The search matches firm and report names a word at a time. Every word has to
// appear in one or the other, ignoring case, so "perkins and will" finds
// Perkins&Will. Words are runs of letters and digits, and "and" is dropped, so
// nothing a reader types can reach the table's query as anything but a word.
// The filters narrow by industry, report type, whether the report states its
// method and who added the entry. A firm is one company's exact name, set from
// that name in the table.
//
// Every choice lives in the page's address, so a search can be shared and Back
// undoes it: q, firm, industry, type, method, show and sort. An address from
// before, with a gap band, a score range or a sort by either, is read without
// it (RETIRED). Pure: imported by the page, the store and checks/list.test.mjs.
// ─────────────────────────────────────────────────────────────────────────────

import { INDUSTRIES, REPORT_TYPES, MAX_SORTS, fieldByKey } from './fields.js'

export const NO_FILTERS = { q: '', firm: '', industry: '', type: '', method: '', show: '' }

// Whether a report states how its own work was done, as the report pages'
// index reads it (src/list/report/shape.js): 1 stated, 0 none found. An entry
// with no page has neither and is in neither choice.
export const METHODS = [
  ['', 'Any'],
  ['stated', 'States its method'],
  ['none', 'No method found'],
]
const METHOD_VALUE = { stated: 1, none: 0 }
/** Whether an entry's reading (1, 0 or none) is the one a method filter keeps. */
export const methodKeeps = (choice, reading) => !(choice in METHOD_VALUE) || reading === METHOD_VALUE[choice]

export const ORIGINS = [
  ['', 'All reports'],
  ['reader', 'Added by readers'],
  ['audit', 'From our corpus audit'],
]

// A vocabulary value as it reads in the address: "Research report" is
// research-report.
export const slug = (s) => String(s).toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')
const bySlug = (list) => Object.fromEntries(list.map((v) => [slug(v), v]))
const INDUSTRY_OF = bySlug(INDUSTRIES)
const TYPE_OF = bySlug(REPORT_TYPES)

export function searchWords(q) {
  const words = String(q ?? '').normalize('NFKC').toLowerCase().split(/[^\p{L}\p{N}]+/u)
  return [...new Set(words.filter((w) => w && w !== 'and'))].slice(0, 8)
}

export const isFiltered = (f) => Object.keys(NO_FILTERS).some((k) => (k === 'q' ? searchWords(f.q).length > 0 : Boolean(f[k])))

// Whether an entry is one the filters keep. The static List filters with this;
// the live one asks the table the same question (restFilter).
export function matches(entry, f) {
  const words = searchWords(f.q)
  if (words.length) {
    const names = `${entry.company ?? ''}\n${entry.reportName ?? ''}`.toLowerCase()
    if (!words.every((w) => names.includes(w))) return false
  }
  if (f.firm && entry.company !== f.firm) return false
  if (f.industry && entry.industry !== f.industry) return false
  if (f.type && entry.reportType !== f.type) return false
  if (f.show && (entry.origin || 'reader') !== f.show) return false
  if (!methodKeeps(f.method, entry.method)) return false
  return true
}

// The same filters as a query on the table (PostgREST), each part beginning
// with "&". origin: false leaves the origin out, for a table without one yet.
// The table does not hold the method reading, so the store passes the ids the
// index keeps for a method filter (ids), and the table is asked for those.
export function restFilter(f, { origin = true, ids = null } = {}) {
  const parts = []
  const words = searchWords(f.q)
  if (words.length) {
    const tree = words.map((w) => `or(company.ilike.*${w}*,report_name.ilike.*${w}*)`).join(',')
    parts.push(`and=${encodeURIComponent(`(${tree})`)}`)
  }
  const eq = (column, value) => `${column}=eq.${encodeURIComponent(value)}`
  if (f.firm) parts.push(eq('company', f.firm))
  if (f.industry) parts.push(eq('industry', f.industry))
  if (f.type) parts.push(eq('report_type', f.type))
  if (origin && f.show) parts.push(eq('origin', f.show))
  if (f.method in METHOD_VALUE) parts.push(`id=in.(${(ids || []).map(Number).filter(Number.isFinite).join(',')})`)
  return parts.map((p) => `&${p}`).join('')
}

// ── the address ──────────────────────────────────────────────────────────────

const OWN = ['q', 'firm', 'industry', 'type', 'method', 'show', 'sort']
// A choice The List no longer offers: read as nothing, so it never narrows
// what is shown, and dropped from the address the next time it is written.
// gap held a band of the furthest key claim's distance and score a range of
// the 0–10 score. A sort by either is dropped the same way, since neither is
// a column (fields.js).
export const RETIRED = ['gap', 'score']

// The filters and sort an address asks for. Anything it names that The List
// does not have is ignored.
export function readParams(params) {
  const get = (k) => (params.get(k) || '').trim()
  const filters = {
    q: params.get('q') || '',
    firm: get('firm').slice(0, 120),
    industry: INDUSTRY_OF[get('industry')] || '',
    type: TYPE_OF[get('type')] || '',
    method: get('method') in METHOD_VALUE ? get('method') : '',
    show: ORIGINS.some(([v]) => v && v === get('show')) ? get('show') : '',
  }
  const sorts = []
  for (const part of get('sort').split(',')) {
    const [key, dir] = part.split('.')
    if (fieldByKey[key] && (dir === 'asc' || dir === 'desc') && !sorts.some((s) => s.key === key)) sorts.push({ key, dir })
  }
  return { filters, sorts: sorts.slice(0, MAX_SORTS) }
}

// An address for these filters and this sort, keeping whatever else it held.
export function writeParams(params, { filters, sorts }) {
  const next = new URLSearchParams(params)
  for (const k of [...OWN, ...RETIRED]) next.delete(k)
  if (searchWords(filters.q).length) next.set('q', filters.q)
  if (filters.firm) next.set('firm', filters.firm)
  if (filters.industry) next.set('industry', slug(filters.industry))
  if (filters.type) next.set('type', slug(filters.type))
  if (filters.method) next.set('method', filters.method)
  if (filters.show) next.set('show', filters.show)
  if (sorts.length) next.set('sort', sorts.map((s) => `${s.key}.${s.dir}`).join(','))
  return next
}
