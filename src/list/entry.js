// ─────────────────────────────────────────────────────────────────────────────
// One entry on The List: what the add form sends, and nothing more.
//
// The entry carries the details the person confirms (company, industry, report
// type, report name, publication date); the brief's gap (gapReadingOf: how far
// the furthest key claim goes past its evidence, its scale and the median key
// claim, or why it wasn't measured) and its count of the claims that stay
// within their evidence; the engine build that read it; how many statements
// were weighed and flagged and how many each flag marks (statsOf); and a
// SHA-256 fingerprint of the text so the same report is not listed twice. The
// document's text never leaves the browser; a check holds that
// (checks/list.test.mjs). Entries added before the gap carry a 0–10 score
// instead, which The List no longer shows.
// ─────────────────────────────────────────────────────────────────────────────

import { INDUSTRIES, REPORT_TYPES, REPORT_TYPE_FOR_FORM } from './fields.js'
import { GAP_REASONS, gapReasonCode } from '../engine/gapCopy.js'

export const LIMITS = { company: 120, reportName: 300 }

const ISO_DATE = /^\d{4}-\d{2}-\d{2}$/
const clean = (s) => String(s ?? '').replace(/\s+/g, ' ').trim()

// The form's starting values, from what the engine and the upload already know.
export function draftEntry({ text = '', meta = {}, result = null } = {}) {
  const form = result?.profile?.genre?.roles?.form?.kind
  return {
    company: '',
    industry: '',
    reportType: REPORT_TYPE_FOR_FORM[form] || '',
    reportName: guessReportName(text, meta),
    publishedOn: '',
  }
}

// A file's name, tidied, or else the document's first short line.
export function guessReportName(text, meta = {}) {
  if (meta.filename) {
    const name = clean(meta.filename.replace(/\.[a-z0-9]{2,5}$/i, '').replace(/[_+]+/g, ' ').replace(/\s*\(\d+\)$/, ''))
    if (name) return name.slice(0, LIMITS.reportName)
  }
  const first = String(text).split('\n').map(clean).find((l) => l.length >= 8)
  return first && first.length <= 140 ? first : ''
}

// The brief's gap, as an entry carries it (docs/the-list.sql version 4), from
// result.gap and result.whole. Steps are kept to one decimal, as the table
// keeps them. The count of claims that stay within their evidence is the
// brief's own (gapBox), sent only when the brief shows it. Null when the
// result has no gap.
export function gapReadingOf(result) {
  const g = result?.gap
  if (!g) return null
  // Quarter steps occur (a median of an even count of half steps): two places, as numeric(3,2) holds.
  const steps = (v) => (Number.isFinite(v) ? Math.round(v * 100) / 100 : null)
  const scored = g.status === 'scored'
  const whole = result.whole && result.whole.of > 0 ? result.whole : null
  return {
    gapStatus: scored ? 'scored' : 'not-measured',
    gapReason: scored ? null : gapReasonCode(g.why),
    gapWorst: scored ? steps(g.worst?.gap) : null,
    gapAxis: scored ? g.worst?.axis ?? null : null,
    gapMedian: scored ? steps(g.median) : null,
    claimsHold: whole ? whole.held : null,
    claimsOf: whole ? whole.of : null,
  }
}

// Whether a gap reading meets the table's checks (docs/the-list.sql version 4,
// list_entries_gap and list_entries_claims_hold): a scored entry has its
// distance and scale (no more than two steps on the advice scale) and no
// reason; one not measured has its reason and no distance, scale or median;
// the two claim counts come together, the first no larger than the second.
// An entry from the add form always has a gap: it carries no score.
export function readingHolds(r) {
  if (!r) return false
  const steps = (v) => typeof v === 'number' && v >= 0 && v <= 4
  const gap = r.gapStatus === 'scored'
    ? r.gapReason == null && steps(r.gapWorst) && (r.gapAxis === 'claim' || (r.gapAxis === 'advice' && r.gapWorst <= 2)) && (r.gapMedian == null || steps(r.gapMedian))
    : r.gapStatus === 'not-measured' && Object.hasOwn(GAP_REASONS, r.gapReason ?? '') && r.gapWorst == null && r.gapAxis == null && r.gapMedian == null
  const count = (v) => Number.isInteger(v) && v >= 0
  const claims = (r.claimsHold == null && r.claimsOf == null) || (count(r.claimsHold) && count(r.claimsOf) && r.claimsHold <= r.claimsOf)
  return gap && claims
}

// Problems with a draft, by field; an empty object means it can be sent.
// reading, when given, is the brief's gap (gapReadingOf): one the table would
// refuse is a problem under "gap", which the form shows with its button.
export function validateEntry(draft, { today = new Date().toISOString().slice(0, 10), reading } = {}) {
  const errors = {}
  const company = clean(draft.company)
  const reportName = clean(draft.reportName)
  if (!company) errors.company = 'Name the company or organization that published it.'
  else if (company.length > LIMITS.company) errors.company = `Keep it under ${LIMITS.company} characters.`
  if (!INDUSTRIES.includes(draft.industry)) errors.industry = 'Choose an industry.'
  if (!REPORT_TYPES.includes(draft.reportType)) errors.reportType = 'Choose a report type.'
  if (!reportName) errors.reportName = 'Give the report’s title.'
  else if (reportName.length > LIMITS.reportName) errors.reportName = `Keep it under ${LIMITS.reportName} characters.`
  if (!ISO_DATE.test(draft.publishedOn || '')) errors.publishedOn = 'Give the date it was published.'
  else if (draft.publishedOn > today) errors.publishedOn = 'That date is in the future.'
  else if (draft.publishedOn < '1900-01-01') errors.publishedOn = 'Check the year.'
  if (reading !== undefined && !readingHolds(reading)) errors.gap = 'The List can’t take this brief’s gap.'
  return errors
}

// The record sent to The List. Only these fields; never the text. reading is
// the brief's gap (gapReadingOf); stats is the sentence counts the flags are
// counted in (src/components/results/briefTop.js statsOf).
export function buildEntry(draft, { reading, engine, docHash, stats = null }) {
  const count = (v) => (Number.isInteger(v) && v >= 0 ? v : null)
  return {
    company: clean(draft.company),
    industry: draft.industry,
    reportType: draft.reportType,
    reportName: clean(draft.reportName),
    publishedOn: draft.publishedOn,
    gapStatus: reading?.gapStatus ?? null,
    gapReason: reading?.gapReason ?? null,
    gapWorst: reading?.gapWorst ?? null,
    gapAxis: reading?.gapAxis ?? null,
    gapMedian: reading?.gapMedian ?? null,
    claimsHold: reading?.claimsHold ?? null,
    claimsOf: reading?.claimsOf ?? null,
    engine: String(engine),
    docHash,
    claims: count(stats?.claims),
    flagged: count(stats?.flagged),
    unsupported: count(stats?.unsupported),
    overconfident: count(stats?.overconfident),
    overreach: count(stats?.overreach),
  }
}

// An entry as the table answers it (snake_case), as the site reads it. score
// is the 0–10 score of an entry from before the gap; an entry read with the
// gap has none.
const numOrNull = (v) => (v == null ? null : Number(v))
export const fromRow = (r) => ({
  id: r.id,
  addedAt: r.created_at,
  company: r.company,
  industry: r.industry,
  reportType: r.report_type,
  reportName: r.report_name,
  publishedOn: r.published_on,
  publishedPrecision: r.published_precision || 'day',
  score: numOrNull(r.score),
  gapStatus: r.gap_status ?? null,
  gapReason: r.gap_reason ?? null,
  gapWorst: numOrNull(r.gap_worst),
  gapAxis: r.gap_axis ?? null,
  gapMedian: numOrNull(r.gap_median),
  claimsHold: r.claims_hold ?? null,
  claimsOf: r.claims_of ?? null,
  engine: r.engine,
  sourceUrl: r.source_url || null,
  origin: r.origin || 'reader',
  claims: r.claims ?? null,
  flagged: r.flagged ?? null,
  unsupported: r.unsupported ?? null,
  overconfident: r.overconfident ?? null,
  overreach: r.overreach ?? null,
})

// Whether an entry's counts meet the table's checks (docs/the-list.sql version
// 3). Counts that don't are left off, so the entry is still added.
export function countsHold(e) {
  const n = [e.claims, e.flagged, e.unsupported, e.overconfident, e.overreach]
  if (!n.every((v) => Number.isInteger(v) && v >= 0)) return false
  return e.unsupported + e.overconfident <= e.flagged && e.overreach <= e.flagged &&
    e.unsupported + e.overconfident + e.overreach >= e.flagged && e.claims >= e.flagged
}

// The audit's flag counts as the site ships them (public/list-flag-counts.json,
// written by scripts/list-counts-file.mjs), by entry id.
export function countsFileMap(file) {
  const map = new Map()
  for (const [id, engine, score, claims, flagged, unsupported, overconfident, overreach] of file?.rows || []) {
    map.set(id, { engine, score, claims, flagged, unsupported, overconfident, overreach })
  }
  return map
}

// Entries that have no flag counts take them from the file, but only when the
// entry's build, score, claims and flagged are still the file's, so an entry
// rescored since never borrows another run's counts, and only counts that meet
// the table's checks. Entries with counts keep their own.
export function withFileCounts(entries, map) {
  return entries.map((e) => {
    if (e.unsupported != null && e.overconfident != null && e.overreach != null) return e
    const c = map.get(e.id)
    if (!c || e.score == null || c.engine !== e.engine || Math.round(c.score * 10) !== Math.round(e.score * 10) || c.claims !== e.claims || c.flagged !== e.flagged) return e
    const next = { ...e, unsupported: c.unsupported, overconfident: c.overconfident, overreach: c.overreach }
    return countsHold(next) ? next : e
  })
}

// The row an entry becomes: its details, its gap and claims that hold, its
// build and fingerprint, and, for a table that has the columns, its statement
// and flag counts. No score: an entry read with the gap leaves it empty
// (docs/the-list.sql version 4).
export function rowOf(entry, { counts = false } = {}) {
  const row = {
    company: entry.company,
    industry: entry.industry,
    report_type: entry.reportType,
    report_name: entry.reportName,
    published_on: entry.publishedOn,
    gap_status: entry.gapStatus,
    gap_reason: entry.gapReason,
    gap_worst: entry.gapWorst,
    gap_axis: entry.gapAxis,
    gap_median: entry.gapMedian,
    claims_hold: entry.claimsHold,
    claims_of: entry.claimsOf,
    engine: entry.engine,
    doc_hash: entry.docHash,
  }
  if (counts && countsHold(entry)) {
    Object.assign(row, {
      claims: entry.claims,
      flagged: entry.flagged,
      unsupported: entry.unsupported,
      overconfident: entry.overconfident,
      overreach: entry.overreach,
    })
  }
  return row
}

// SHA-256 of the text as the engine read it, in hex. One-way: the text cannot
// be recovered from it, but the same text always gives the same fingerprint.
export async function docHash(text) {
  const bytes = new TextEncoder().encode(String(text))
  const digest = await globalThis.crypto.subtle.digest('SHA-256', bytes)
  return [...new Uint8Array(digest)].map((b) => b.toString(16).padStart(2, '0')).join('')
}

// Associated Press dates, as Delgam writes them: "Oct. 29, 2026". Built from
// the ISO parts, so no time zone can move the day.
const AP_MONTHS = ['Jan.', 'Feb.', 'March', 'April', 'May', 'June', 'July', 'Aug.', 'Sept.', 'Oct.', 'Nov.', 'Dec.']
export function apDate(iso) {
  if (!ISO_DATE.test(iso || '')) return ''
  const [y, m, d] = iso.split('-').map(Number)
  return `${AP_MONTHS[m - 1]} ${d}, ${y}`
}

// A date known only to its month or year (most reports print no day): "Nov.
// 2023", "2019". Unknown when the report gives none.
export function apDatePartial(iso, precision = 'day') {
  if (precision === 'unknown' || !ISO_DATE.test(iso || '')) return precision === 'unknown' ? 'Unknown' : ''
  const [y, m] = iso.split('-').map(Number)
  if (precision === 'year') return String(y)
  if (precision === 'month') return `${AP_MONTHS[m - 1]} ${y}`
  return apDate(iso)
}
