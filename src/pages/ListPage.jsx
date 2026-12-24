import React, { useEffect, useMemo, useRef, useState } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router-dom'
import { usePageTitle } from '../components/layout/SiteLayout.jsx'
import { LIST_FIELDS, METHOD_COLUMN, MAX_SORTS, DIR_WORDS, INDUSTRIES, REPORT_TYPES, fieldByKey } from '../list/fields.js'
import { clickHeading, setLevel, defaultDir } from '../list/sort.js'
import { apDatePartial } from '../list/entry.js'
import { NO_FILTERS, ORIGINS, METHODS, isFiltered, readParams, writeParams, searchWords } from '../list/filter.js'
import { loadPage, loadFirm, LIST_IS_LIVE, PAGE_SIZE } from '../list/store.js'
import ListViews from '../list/ListViews.jsx'
import { METHOD, ANCHORS } from '../components/results/briefTop.js'
import { reportHref, METHOD_WORDS } from '../list/report/shape.js'

/**
 * The List — every report weighed and added. A row has one place to go: the
 * report's own page here (/list/<firm>/<report>, src/pages/ReportPage.jsx),
 * from its name and from anywhere on the row. No row links off the site; the
 * firm's own copy is linked from the report's page (docs/report-pages.md).
 *
 * The last column says whether the report states how its work was done, from
 * the report pages' index (src/list/report/). It is the one reading the
 * validity battery found to read what it claims (docs/validity/). The List
 * shows no score and no gap: the 0–10 score came off on Dec. 24, 2026.
 *
 * A Delgam data table: sans, tabular figures, a dark rule under the headings,
 * hairlines between rows.
 * Search firm and report names, narrow by industry, report type, method and
 * who added the entry, or select a firm's name for that firm alone. Sort by up to three
 * columns, from the controls above the table or from the headings
 * (Shift-click adds a column as the next level). The address holds every
 * choice (src/list/filter.js), so a view can be shared and Back undoes it.
 */

const LEVEL_WORDS = ['Sort by', 'then by', 'then by']
// Typing reaches the address, and the table, after this pause.
const SEARCH_PAUSE_MS = 250
// The write-up of the corpus audit the "From our corpus audit" entries come from.
const AUDIT_REPORT = 'https://github.com/kylesellers19/evidence-hedge/blob/main/checks/reports/corpus-audit-cleanup.md'

export default function ListPage() {
  usePageTitle('The List')
  const [params, setParams] = useSearchParams()
  const { filters, sorts } = useMemo(() => readParams(params), [params])
  const [rows, setRows] = useState(null) // null while the first page loads
  const [total, setTotal] = useState(0)
  const [loading, setLoading] = useState(true)
  const [failed, setFailed] = useState(false)
  const [more, setMore] = useState(false)
  const [firm, setFirm] = useState(null) // { company, count, read, stated } for a firm's view
  const navigate = useNavigate()
  const [text, setText] = useState(filters.q)
  const findRef = useRef(null)

  // Every change is a new address; typing replaces it rather than adding one
  // to the history for each pause.
  const go = (next, { replace = false } = {}) => setParams(writeParams(params, { filters, sorts, ...next }), { replace })
  const setSorts = (next) => go({ sorts: next })
  const setFilter = (key, value) => go({ filters: { ...filters, [key]: value } })
  const firmHref = (company) => `?${writeParams(params, { filters: { ...NO_FILTERS, firm: company }, sorts })}`

  // What is typed reaches the address after a pause, unless its words are the
  // ones already searched; Back and Forward bring their own search back into
  // the box. A filter chosen mid-pause restarts it, so neither undoes the other.
  useEffect(() => {
    if (searchWords(text).join(' ') === searchWords(filters.q).join(' ')) return
    const t = setTimeout(() => go({ filters: { ...filters, q: text } }, { replace: true }), SEARCH_PAUSE_MS)
    return () => clearTimeout(t)
  }, [text, params]) // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { setText(filters.q) }, [filters.q])

  // The table sorts and filters; each change asks it for a first page again.
  // The rows on screen stay until the new ones arrive.
  const asked = JSON.stringify({ filters: { ...filters, q: searchWords(filters.q) }, sorts })
  useEffect(() => {
    let live = true
    setLoading(true)
    loadPage({ sorts, filters })
      .then((p) => { if (live) { setRows(p.rows); setTotal(p.total); setFailed(false) } })
      .catch(() => { if (live) { setFailed(true); setRows([]); setTotal(0) } })
      .finally(() => { if (live) setLoading(false) })
    return () => { live = false }
  }, [asked]) // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    if (!filters.firm) { setFirm(null); return }
    let live = true
    loadFirm(filters.firm)
      .then((f) => { if (live) setFirm({ company: filters.firm, ...f }) })
      .catch(() => { if (live) setFirm(null) })
    return () => { live = false }
  }, [filters.firm])

  function showMore() {
    setMore(true)
    loadPage({ sorts, filters, offset: rows.length })
      .then((p) => { setRows((r) => [...r, ...p.rows]); setTotal(p.total) })
      .catch(() => setFailed(true))
      .finally(() => setMore(false))
  }

  function clearFilters() {
    setText('')
    go({ filters: NO_FILTERS })
  }

  const levelOf = (key) => sorts.findIndex((s) => s.key === key)
  const shown = rows || []
  const filtered = isFiltered(filters)

  return (
    <main className="eh-page eh-list">
      <header className="eh-col">
        <p className="eh-kicker">The List</p>
        <h1 className="eh-hed">Reports weighed claim by claim against their evidence</h1>
        <p className="eh-dek">
          Each entry is a report run through Evidence Hedge: by a reader who chose to add it, or by us, when we
          weighed every freely available report from the architecture, engineering and construction firms in
          our corpus. Select a report to read it claim by claim: what it says about its own work, how far
          each key claim goes past its evidence, and what each statement stands on. The last column says
          whether the report states how its work was done. Nothing here is a judgment of whether a report’s
          conclusions are right.
        </p>
      </header>

      <section className="eh-wide" aria-label="The List">
        <ListViews />
        <div className="eh-listfind" role="search" ref={findRef}>
          <div className="eh-listsearchrow">
          <label className="eh-listsearch">
            <span>Search</span>
            <input
              className="eh-input"
              type="search"
              value={text}
              onChange={(e) => setText(e.target.value)}
              onKeyDown={(e) => { if (e.key === 'Escape') setText('') }}
              placeholder="Firm or report name"
              maxLength={200}
              autoComplete="off"
              spellCheck={false}
            />
          </label>
          </div>
          <div className="eh-listfilters">
            <Filter label="Industry" value={filters.industry} onChange={(v) => setFilter('industry', v)}
              options={[['', 'Any industry'], ...INDUSTRIES.map((v) => [v, v])]} />
            <Filter label="Report type" value={filters.type} onChange={(v) => setFilter('type', v)}
              options={[['', 'Any type'], ...REPORT_TYPES.map((v) => [v, v])]} />
            <Filter label={METHOD_COLUMN} value={filters.method} onChange={(v) => setFilter('method', v)} options={METHODS} />
            <Filter label="Show" value={filters.show} onChange={(v) => setFilter('show', v)} options={ORIGINS} />
            {filtered && (
              <button type="button" className="eh-button is-quiet eh-listclear" onClick={clearFilters}>
                Clear search and filters
              </button>
            )}
          </div>
        </div>
        <SortControls sorts={sorts} onChange={setSorts} />

        {filters.firm && (
          <p className="eh-list-firm">
            <strong>{filters.firm}</strong>
            {firm?.company === filters.firm && firm.count > 0 && (
              <>{` has ${num(firm.count)} ${firm.count === 1 ? 'report' : 'reports'} on The List`}
                {firm.read > 0 && `; ${num(firm.stated)} of ${firm.read === firm.count ? 'them' : `the ${num(firm.read)} read here`} ${firm.stated === 1 ? 'states' : 'state'} how the work was done`}.</>
            )}{' '}
            <button type="button" className="eh-inlinebutton" onClick={() => setFilter('firm', '')}>Show every firm</button>
          </p>
        )}
        {filters.firm && (
          <p className="eh-list-comparefirm">
            <Link className="eh-button is-quiet" to={`/list/compare?${new URLSearchParams({ firm: filters.firm })}`}>
              Compare {filters.firm} with other firms
            </Link>
          </p>
        )}

        <p className="eh-small eh-list-count" aria-live="polite">
          {rows === null
            ? 'Loading The List…'
            : `${num(total)} ${total === 1 ? 'report' : 'reports'}` +
              (filters.firm ? ` by ${filters.firm}` : '') +
              (filters.show ? ` ${ORIGINS.find(([v]) => v === filters.show)[1].toLowerCase()}` : '') +
              (searchWords(filters.q).length ? ` matching “${filters.q.trim()}”` : '') +
              narrowedBy(filters) +
              (sorts.length ? `, sorted by ${describe(sorts)}` : ', newest additions first') +
              (total > shown.length ? `; showing ${num(shown.length)}` : '')}
        </p>

        <div className={loading && rows !== null ? 'eh-table-scroll is-loading' : 'eh-table-scroll'} aria-busy={loading}>
          <table className="eh-data eh-list-table">
            <caption className="eh-sr-only">
              Reports on The List{sorts.length ? `, sorted by ${describe(sorts)}` : ''}. Select a column heading to sort by it; Shift and select to add it as the next sort.
            </caption>
            <thead>
              <tr>
                {LIST_FIELDS.map((f) => {
                  const at = levelOf(f.key)
                  const s = sorts[at]
                  return (
                    <th
                      key={f.key}
                      scope="col"
                      className={f.type === 'number' ? 'n' : undefined}
                      aria-sort={at === 0 ? (s.dir === 'asc' ? 'ascending' : 'descending') : undefined}
                    >
                      <button
                        type="button"
                        className={at >= 0 ? 'eh-th is-sorted' : 'eh-th'}
                        onClick={(e) => setSorts(clickHeading(sorts, f.key, { add: e.shiftKey }))}
                        title={`Sort by ${f.label.toLowerCase()}; Shift-click to add it as the next sort`}
                      >
                        {f.label}
                        {at >= 0 && (
                          <span className="eh-th-mark" aria-hidden="true">
                            {s.dir === 'asc' ? '↑' : '↓'}
                            {sorts.length > 1 && <sup>{at + 1}</sup>}
                          </span>
                        )}
                      </button>
                    </th>
                  )
                })}
                <th scope="col" className="eh-list-methodhead">{METHOD_COLUMN}</th>
              </tr>
            </thead>
            <tbody>
              {shown.map((r) => (
                <tr key={r.id ?? `${r.company}|${r.reportName}`} className={r.report ? 'is-link' : undefined}
                  onClick={r.report ? (e) => {
                    // Anywhere on the row opens the report's page, except a link or selected text.
                    if (e.target.closest('a, button') || String(window.getSelection?.() || '')) return
                    navigate(reportHref(r.report))
                  } : undefined}>
                  <td className="eh-list-company">
                    {filters.firm
                      ? r.company
                      : <Link to={firmHref(r.company)} onClick={() => findRef.current?.scrollIntoView({ block: 'start', behavior: 'instant' })}
                          title={`Show only ${r.company}’s reports`}>{r.company}</Link>}
                  </td>
                  <td>{r.industry}</td>
                  <td>{r.reportType}</td>
                  <td className="eh-list-name">
                    {r.report ? <Link to={reportHref(r.report)}>{r.reportName}</Link> : r.reportName}
                    {r.origin === 'audit' && <span className="eh-list-origin">Corpus audit</span>}
                  </td>
                  <td className="eh-list-date">{apDatePartial(r.publishedOn, r.publishedPrecision)}</td>
                  <td className="eh-list-method" data-method={r.method ?? undefined}>
                    {r.method != null ? METHOD_WORDS[r.method] : <span className="eh-score-none">Not read</span>}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {rows !== null && total > shown.length && !failed && (
          <p><button type="button" className="eh-button is-quiet" onClick={showMore} disabled={more || loading}>
            {more ? 'Loading…' : `Show ${num(Math.min(PAGE_SIZE, total - shown.length))} more`}
          </button></p>
        )}

        {rows !== null && shown.length === 0 && (
          <p className="eh-note eh-list-empty">
            {failed
              ? 'The List could not be loaded just now. Reload the page to try again.'
              : filtered
                ? <>No reports match. <button type="button" className="eh-inlinebutton" onClick={clearFilters}>Clear the search and filters</button> to see every report.</>
              : LIST_IS_LIVE
                ? <>No reports yet. <Link to="/">Weigh a report</Link>, and add it from the bottom of its evidence brief.</>
                : 'No reports have been added yet.'}
          </p>
        )}

        {shown.length > 0 && (
          <>
            <p className="eh-small">
              “States its method” means we found at least one sentence in the report that says how its own
              work was done: a survey, an analysis of records, a trial. “No method found” means we matched
              none; the report may say it in words we do not read. It does not say whether the method is a
              good one. <Link to={`${METHOD}#${ANCHORS.ownWork}`}>How we read it</Link>
            </p>
            <p className="eh-small">
              The List gives no score. We tested every number we could put here, and this reading was the only
              one that changed when the thing it reads was taken out of a document and held still when it was
              not. The 0–10 score that stood in this column rose in about three of four documents when
              citation marks were added and nothing else changed. <Link to={`${METHOD}#testing`}>How we test it</Link>
            </p>
            <p className="eh-small">
              A report’s name, or anywhere on its row, opens its page here, which links to the firm’s own copy.
              A firm’s name shows only that firm’s reports.
              {LIST_IS_LIVE && <> To add a report, use the form at the bottom of its evidence brief.</>}
            </p>
            {filters.show !== 'reader' && (
              <p className="eh-small">
                Reports marked “Corpus audit” were weighed as their PDFs upload, by the engine build named on
                each report’s page. How we collected them, read each one and checked the engine against them is
                in <a href={AUDIT_REPORT}>the audit report</a>.
              </p>
            )}
          </>
        )}
      </section>
    </main>
  )
}

const num = (n) => Number(n).toLocaleString('en-US')

// The filters a count line names by their column, joined as Delgam joins a
// list: no serial comma.
function narrowedBy(f) {
  const names = [f.industry && 'industry', f.type && 'report type', f.method && 'method'].filter(Boolean)
  if (!names.length) return ''
  return `, narrowed by ${names.length > 1 ? `${names.slice(0, -1).join(', ')} and ${names.at(-1)}` : names[0]}`
}

function Filter({ label, value, options, onChange }) {
  return (
    <label className="eh-listfilter">
      <span>{label}</span>
      <select className="eh-select" value={value} onChange={(e) => onChange(e.target.value)}>
        {options.map(([v, words]) => <option key={v} value={v}>{words}</option>)}
      </select>
    </label>
  )
}

// Three levels of column and direction. A level opens once the one above it
// is set; choosing "None" clears it and the levels below.
function SortControls({ sorts, onChange }) {
  return (
    <fieldset className="eh-sortbar">
      <legend className="eh-sr-only">Sort The List by up to {MAX_SORTS} columns</legend>
      {Array.from({ length: MAX_SORTS }, (_, level) => {
        const s = sorts[level]
        const open = level <= sorts.length
        const type = s ? fieldByKey[s.key].type : 'text'
        return (
          <div className="eh-sortlevel" key={level}>
            <label>
              <span>{LEVEL_WORDS[level]}</span>
              <select
                className="eh-select"
                value={s?.key || ''}
                disabled={!open}
                onChange={(e) => onChange(setLevel(sorts, level, e.target.value, e.target.value ? defaultDir(e.target.value) : null))}
              >
                <option value="">{level === 0 ? 'Newest additions' : 'None'}</option>
                {LIST_FIELDS.map((f) => (
                  <option key={f.key} value={f.key}>{f.label}</option>
                ))}
              </select>
            </label>
            <label className="eh-sortdir">
              <span className="eh-sr-only">Direction</span>
              <select
                className="eh-select"
                value={s?.dir || ''}
                disabled={!s}
                onChange={(e) => onChange(setLevel(sorts, level, s.key, e.target.value))}
              >
                {!s && <option value="">Direction</option>}
                {s && Object.entries(DIR_WORDS[type]).map(([dir, words]) => (
                  <option key={dir} value={dir}>{words}</option>
                ))}
              </select>
            </label>
          </div>
        )
      })}
      {sorts.length > 0 && (
        <button type="button" className="eh-button is-quiet eh-sortclear" onClick={() => onChange([])}>
          Clear sorting
        </button>
      )}
    </fieldset>
  )
}

function describe(sorts) {
  return sorts
    .map((s) => {
      const words = DIR_WORDS[fieldByKey[s.key].type][s.dir].replace(/^(High|Low|Newest|Oldest)/, (w) => w.toLowerCase())
      return `${fieldByKey[s.key].label.toLowerCase()} (${words})`
    })
    .join(', then ')
}
