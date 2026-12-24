// ─────────────────────────────────────────────────────────────────────────────
// One entry on The List: what the add form sends, and nothing more.
//
// The entry holds the details the person confirms (company, industry, report
// type, report name, publication date); the engine build that read it; how
// many statements were weighed and flagged and how many each flag marks
// (statsOf); a SHA-256 fingerprint of the text so the same report is not
// listed twice; and the one reading the table requires of every entry
// (requiredReadingOf). The document's text never leaves the browser; a check
// holds that (checks/list.test.mjs).
//
// The List shows each report's 0–10 score (result.documentScore), so the form
// sends it. A report with too few claims has no score, and the table refuses
// an entry that has neither a score nor a gap (docs/the-list.sql version 4:
// list_entries_score_or_gap and the insert policy), so the form also sends
// the furthest key claim's distance and its scale, or why it wasn't measured.
// The List does not show that reading. The form sends no median key claim and
// no count of claims that stay within their evidence. The form's note,
// Method's "Your document" and /legal say so.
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

// The one reading the table requires of an entry, and nothing past it
// (docs/the-list.sql version 4), from result.gap: the furthest key claim's
// distance and its scale, or the reason it wasn't measured. Steps are kept to
// two places, as the table keeps them. Not shown on The List or the form.
// Null when the result has no gap.
export function requiredReadingOf(result) {
  const g = result?.gap
  if (!g) return null
  const steps = (v) => (Number.isFinite(v) ? Math.round(v * 100) / 100 : null)
  const scored = g.status === 'scored'
  return {
    gapStatus: scored ? 'scored' : 'not-measured',
    gapReason: scored ? null : gapReasonCode(g.why),
    gapWorst: scored ? steps(g.worst?.gap) : null,
    gapAxis: scored ? g.worst?.axis ?? null : null,
  }
}

// Whether that reading meets the table's check (docs/the-list.sql version 4,
// list_entries_gap): a scored entry has its distance and scale (no more than
// two steps on the advice scale) and no reason; one not measured has its
// reason and no distance or scale. An entry from the add form always has
// one: it has no score, and the table takes no entry with neither.
export function readingHolds(r) {
  if (!r) return false
  const steps = (v) => typeof v === 'number' && v >= 0 && v <= 4
  return r.gapStatus === 'scored'
    ? r.gapReason == null && steps(r.gapWorst) && (r.gapAxis === 'claim' || (r.gapAxis === 'advice' && r.gapWorst <= 2))
    : r.gapStatus === 'not-measured' && Object.hasOwn(GAP_REASONS, r.gapReason ?? '') && r.gapWorst == null && r.gapAxis == null
}

// Problems with a draft, by field; an empty object means it can be sent.
// reading, when given, is the table's required reading (requiredReadingOf):
// one the table would refuse is a problem under "reading", which the form
// shows with its button.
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
  if (reading !== undefined && !readingHolds(reading)) errors.reading = 'The List can’t take this report.'
  return errors
}

// The record sent to The List. Only these fields; never the text. reading is
// the table's required reading (requiredReadingOf); stats is the sentence
// counts the flags are counted in (src/components/results/briefTop.js statsOf);
// score is the report's 0–10 score, or null when it has too few claims for one.
export function buildEntry(draft, { reading, engine, docHash, stats = null, score = null }) {
  const count = (v) => (Number.isInteger(v) && v >= 0 ? v : null)
  return {
    score: Number.isFinite(score) && score >= 1 && score <= 10 ? Math.round(score * 10) / 10 : null,
    company: clean(draft.company),
    industry: draft.industry,
    reportType: draft.reportType,
    reportName: clean(draft.reportName),
    publishedOn: draft.publishedOn,
    gapStatus: reading?.gapStatus ?? null,
    gapReason: reading?.gapReason ?? null,
    gapWorst: reading?.gapWorst ?? null,
    gapAxis: reading?.gapAxis ?? null,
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
// is its 0–10 score, which The List shows and Compare firms reads; a report
// with too few claims has none. The site reads no gap: the table's gap columns
// are never asked for (store.js), and none is kept here.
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

// The row an entry becomes: its details, the table's required reading, its
// build and fingerprint, and, for a table that has the columns, its statement
// and flag counts, and its score when it has one. No median key claim and no
// count of claims that hold: those columns stay empty (docs/the-list.sql
// version 4 allows it).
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
    engine: entry.engine,
    doc_hash: entry.docHash,
  }
  if (entry.score != null) row.score = entry.score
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
