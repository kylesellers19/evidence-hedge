// ─────────────────────────────────────────────────────────────────────────────
// Where a report's page comes from: files the site ships under
// public/list-reports/ (scripts/report-pages.mjs), never the table. The index
// gives each List entry's address and whether it states a method; a report's
// own file holds its page.
// ─────────────────────────────────────────────────────────────────────────────

import { INDEX_FILE, reportFile } from './shape.js'

const BASE = import.meta.env.BASE_URL

// { engine, ranOn, caps, reports: { [id]: [firm, report, method] }, none } or
// null when the site has no index. Asked once a visit.
let index = null
export function loadReportIndex() {
  if (!index) {
    index = fetch(`${BASE}${INDEX_FILE}`)
      .then((res) => (res.ok ? res.json() : null))
      .catch(() => null)
  }
  return index
}

/** One entry's address and reading from the index, or null. */
export function indexed(idx, id) {
  const r = idx?.reports?.[id]
  return r ? { path: { firm: r[0], report: r[1] }, method: r[2] } : null
}

/** A report's page, or null when there is none at this address. */
export async function loadReport(firm, report) {
  try {
    const res = await fetch(`${BASE}${reportFile({ firm, report })}`)
    if (!res.ok) return null
    const page = await res.json()
    return page && page.v === 1 ? page : null
  } catch {
    return null
  }
}
