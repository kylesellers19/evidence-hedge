// ─────────────────────────────────────────────────────────────────────────────
// A report's page on The List (/list/<firm>/<report>): the pieces the page,
// the generator (scripts/report-pages.mjs) and the check
// (checks/report-pages.test.mjs) share. Pure data and functions.
//
// A page is the evidence brief for one report on The List, as one engine build
// read it, kept as a file under public/list-reports/. It holds no document
// text beyond short excerpts under the caps below.
// ─────────────────────────────────────────────────────────────────────────────

// PROVISIONAL — not ratified: the most words of one excerpt.
export const EXCERPT_WORDS = 25
// PROVISIONAL — not ratified: the most excerpt words on one report's page.
export const EXCERPT_TOTAL = 500
// PROVISIONAL — not ratified: the most of a document's words its page may quote.
export const EXCERPT_SHARE = 0.1

export const REPORTS_DIR = 'list-reports'
export const INDEX_FILE = `${REPORTS_DIR}/index.json`

const wordsOf = (s) => String(s || '').trim().split(/\s+/).filter(Boolean)

/** The first EXCERPT_WORDS words of a passage: { text, words, cut }. */
export function excerptOf(s, max = EXCERPT_WORDS) {
  const w = wordsOf(s)
  const cut = w.length > max
  return { text: (cut ? w.slice(0, max) : w).join(' '), words: Math.min(w.length, max), cut }
}

/** The most excerpt words a page may hold for a document of this many words. */
export const excerptBudget = (docWords) => Math.min(EXCERPT_TOTAL, Math.floor(docWords * EXCERPT_SHARE))

const SLUG_MAX = 80

/** A name as an address segment: lowercase letters and digits joined by hyphens. */
export function slugOf(name) {
  const s = String(name || '').normalize('NFKD').replace(/[̀-ͯ]/g, '').toLowerCase()
    .replace(/&/g, ' and ').replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '')
  if (s.length <= SLUG_MAX) return s
  const cut = s.slice(0, SLUG_MAX)
  const at = cut.lastIndexOf('-')
  return (at > SLUG_MAX / 2 ? cut.slice(0, at) : cut).replace(/-+$/, '')
}

/**
 * Each entry's address segments. Two reports of one firm with the same name
 * both take a suffix from their own key, so neither address depends on which
 * was read first.
 * @param {{ id, company, reportName, key }[]} entries  key: stable per document
 * @returns {Map<id, { firm: string, report: string }>}
 */
export function reportPaths(entries) {
  const groups = new Map()
  for (const e of entries) {
    const firm = slugOf(e.company) || 'firm'
    const report = slugOf(e.reportName)
    const g = `${firm}/${report}`
    if (!groups.has(g)) groups.set(g, [])
    groups.get(g).push({ e, firm, report })
  }
  const out = new Map()
  for (const members of groups.values()) {
    for (const { e, firm, report } of members) {
      const suffix = String(e.key).slice(0, 6)
      out.set(e.id, { firm, report: members.length > 1 || !report ? [report, suffix].filter(Boolean).join('-') : report })
    }
  }
  return out
}

export const reportHref = (p) => `/list/${p.firm}/${p.report}`
export const reportFile = (p) => `${REPORTS_DIR}/${p.firm}/${p.report}.json`

/** Every excerpt a page holds, wherever it sits. */
export function excerptsOf(page) {
  return [
    ...(page.keyClaims || []).map((k) => k.excerpt),
    ...(page.evidence?.checkFirst || []).map((c) => c.excerpt),
    ...(page.ownWork || []).map((i) => i.excerpt),
  ].filter((e) => e && e.text)
}

// The index's reading for a row: whether the report states how its own work
// was done (engine/design/read.js found a sentence that names a method).
export const METHOD_WORDS = { 1: 'States its method', 0: 'No method found' }
