// ─────────────────────────────────────────────────────────────────────────────
// Finding reports on The List: a search, four filters and a firm.
//
// The search matches firm and report names a word at a time. Every word has to
// appear in one or the other, ignoring case, so "perkins and will" finds
// Perkins&Will. Words are runs of letters and digits, and "and" is dropped, so
// nothing a reader types can reach the table's query as anything but a word.
// The filters narrow by industry, report type, the gap (how far the furthest
// key claim goes past its evidence, in steps, or not measured) and who added
// the entry. A firm is one company's exact name, set from that name in the
// table.
//
// Every choice lives in the page's address, so a search can be shared and Back
// undoes it: q, firm, industry, type, gap, show and sort. An address from
// before the gap, with a score band, is read without it. Pure: imported by the
// page, the store and checks/list.test.mjs.
// ─────────────────────────────────────────────────────────────────────────────

import { INDUSTRIES, REPORT_TYPES, MAX_SORTS, fieldByKey } from './fields.js'

export const NO_FILTERS = { q: '', firm: '', industry: '', type: '', gap: '', show: '' }

export const ORIGINS = [
  ['', 'All reports'],
  ['reader', 'Added by readers'],
  ['audit', 'From our corpus audit'],
]

// The gap's bands, in steps past the evidence: none, then up to each whole
// step (a gap moves in half steps), then the entries that weren't measured.
// Entries from before the gap are in none of them. Each band is the same rule
// for the static List (matches) and the table's query (restFilter): status
// asks gap_status, eq, gt and lte ask gap_worst.
export const GAP_BANDS = [
  { key: 'within', label: 'Within its evidence', eq: 0 },
  { key: 'one', label: 'Half a step to one step past', gt: 0, lte: 1 },
  { key: 'two', label: 'One and a half to two steps past', gt: 1, lte: 2 },
  { key: 'three', label: 'Two and a half to three steps past', gt: 2, lte: 3 },
  { key: 'four', label: 'Three and a half to four steps past', gt: 3 },
  { key: 'not-measured', label: 'Not measured', status: 'not-measured' },
]
const bandByKey = Object.fromEntries(GAP_BANDS.map((b) => [b.key, b]))

function inBand(entry, band) {
  if (band.status) return entry.gapStatus === band.status
  const w = entry.gapWorst
  if (w == null || !Number.isFinite(Number(w))) return false
  return (band.eq === undefined || Number(w) === band.eq) && (band.gt === undefined || Number(w) > band.gt) && (band.lte === undefined || Number(w) <= band.lte)
}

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
  const band = bandByKey[f.gap]
  if (band && !inBand(entry, band)) return false
  if (f.show && (entry.origin || 'reader') !== f.show) return false
  return true
}

// The same filters as a query on the table (PostgREST), each part beginning
// with "&". origin: false leaves the origin out, for a table without one yet.
export function restFilter(f, { origin = true } = {}) {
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
  const band = bandByKey[f.gap]
  if (band) {
    if (band.status) parts.push(eq('gap_status', band.status))
    if (band.eq !== undefined) parts.push(`gap_worst=eq.${band.eq}`)
    if (band.gt !== undefined) parts.push(`gap_worst=gt.${band.gt}`)
    if (band.lte !== undefined) parts.push(`gap_worst=lte.${band.lte}`)
  }
  if (origin && f.show) parts.push(eq('origin', f.show))
  return parts.map((p) => `&${p}`).join('')
}

// ── the address ──────────────────────────────────────────────────────────────

const OWN = ['q', 'firm', 'industry', 'type', 'gap', 'show', 'sort']
// Choices The List no longer offers: read as nothing, and dropped from the
// address the next time it is written. score held a band of the 0–10 score.
const RETIRED = ['score']

// The filters and sort an address asks for. Anything it names that The List
// does not have is ignored.
export function readParams(params) {
  const get = (k) => (params.get(k) || '').trim()
  const filters = {
    q: params.get('q') || '',
    firm: get('firm').slice(0, 120),
    industry: INDUSTRY_OF[get('industry')] || '',
    type: TYPE_OF[get('type')] || '',
    gap: bandByKey[get('gap')] ? get('gap') : '',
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
  if (filters.gap) next.set('gap', filters.gap)
  if (filters.show) next.set('show', filters.show)
  if (sorts.length) next.set('sort', sorts.map((s) => `${s.key}.${s.dir}`).join(','))
  return next
}

export function median(values) {
  const v = values.filter(Number.isFinite).sort((a, b) => a - b)
  if (!v.length) return null
  const mid = v.length >> 1
  return v.length % 2 ? v[mid] : (v[mid - 1] + v[mid]) / 2
}

// One firm's reports, as the firm's line on The List says them: how many, the
// median gap of those measured, how many weren't measured and how many come
// from before the gap. entries need only gapStatus and gapWorst.
export function firmGap(entries) {
  const measured = entries.filter((e) => e.gapStatus === 'scored' && e.gapWorst != null).map((e) => Number(e.gapWorst))
  return {
    count: entries.length,
    measured: measured.length,
    median: median(measured),
    notMeasured: entries.filter((e) => e.gapStatus === 'not-measured').length,
    earlier: entries.filter((e) => !e.gapStatus).length,
  }
}
