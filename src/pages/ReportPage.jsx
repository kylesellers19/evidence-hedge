import React, { useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { usePageTitle } from '../components/layout/SiteLayout.jsx'
import { apDatePartial } from '../list/entry.js'
import { loadReport } from '../list/report/store.js'
import { EXCERPT_WORDS, EXCERPT_TOTAL, METHOD_WORDS } from '../list/report/shape.js'
import { METHOD, ANCHORS } from '../components/results/briefTop.js'
import { VERDICTS } from '../engine/evidenceSection.js'
import { DISCLAIMER, OWN_WORK_DEK, OWN_WORK_HEADING_ONLY } from '../engine/gapCopy.js'

/**
 * One report's page (/list/<firm>/<report>): the evidence brief for a report
 * on The List, as one engine build read it, from a file the site ships
 * (scripts/report-pages.mjs). In the brief's own order and words: what it was
 * read as, the counts, what it says about its own work, each key claim against
 * its evidence, what each statement stands on, how it was judged; then where
 * the file came from. No verdict, as on the brief (docs/no-verdict.md).
 *
 * The report's own words appear only as excerpts of at most EXCERPT_WORDS
 * words (src/list/report/shape.js), each beside its page in the firm's PDF.
 */
export default function ReportPage() {
  const { firm, report } = useParams()
  const [page, setPage] = useState(undefined) // undefined while loading, null when there is none
  useEffect(() => {
    let live = true
    setPage(undefined)
    loadReport(firm, report).then((p) => { if (live) setPage(p) })
    return () => { live = false }
  }, [firm, report])
  usePageTitle(page ? `${page.title}, ${page.firm}` : 'Report')

  if (page === undefined) return <main className="eh-page"><p className="eh-col" role="status">Loading the report…</p></main>
  if (page === null) {
    return (
      <main className="eh-page">
        <div className="eh-col">
          <h1 className="eh-hed">We have no page at this address</h1>
          <p className="eh-dek">The report may have been renamed or taken off The List. <Link to="/list">Go to The List</Link> to find it.</p>
        </div>
      </main>
    )
  }

  const c = page.counts
  const toMethod = (anchor) => `${METHOD}#${anchor}`
  const firmList = `/list?${new URLSearchParams({ firm: page.firm })}`
  const date = apDatePartial(page.published, page.precision || 'day')
  const ev = page.evidence
  const barTotal = ev?.bar ? ev.bar.reduce((n, b) => n + b.count, 0) || 1 : 1
  const verdictKey = Object.fromEntries(VERDICTS.map((v) => [v.label, v.key]))
  const verdictWords = Object.fromEntries(VERDICTS.map((v) => [v.label, v.bar]))
  // The List's reading and the own-work item below are read in different
  // ways (engine/design/read.js; engine/ownWork.js) and can differ.
  const how = page.ownWork?.find((i) => i.item === 'How the work was done')
  const differs = how && how.found !== !!page.methodStated

  return (
    <main className="max-w-brief mx-auto px-6 py-12 page-enter eh-report">
      <Link to="/list" className="font-sans text-xs text-muted hover:text-gray-900 transition-colors">← The List</Link>

      {/* ── What the report is ── */}
      <h1 className="font-serif text-3xl sm:text-4xl font-medium leading-tight tracking-tight text-gray-900 mt-5">{page.title}</h1>
      <p className="eh-report-id">
        <Link to={firmList}>{page.firm}</Link>
        {page.type && <> · {page.type}</>}
        {date && <> · {date}</>}
        {' · '}<a href={page.source.page || page.source.url} rel="noopener noreferrer">Get the report from its publisher</a>
      </p>

      <dl className="eh-titleblock">
        <div>
          <dt>Read as</dt>
          <dd><Link to={toMethod(ANCHORS.readAs)}>{page.header.readAs}</Link></dd>
        </div>
        <div>
          <dt>Held to</dt>
          <dd>{page.header.heldTo}</dd>
        </div>
      </dl>

      {/* ── What the page shows, the report's own design, the counts ── */}
      <p className="eh-brief-dek">{page.header.headline}</p>
      {page.header.design && (
        <p className="eh-brief-dek">{page.header.design} <Link to={toMethod(ANCHORS.designs)}>What each kind of study can show</Link></p>
      )}
      {page.header.dek && <p className="eh-brief-dek">{page.header.dek}</p>}
      <div className="eh-stats">
        <p className="eh-stats-row">
          <span><b>{c.claimsWeighed}</b> <Link to={toMethod(ANCHORS.claims)}>{c.claimsWeighed === 1 ? 'claim weighed' : 'claims weighed'}</Link></span>
          <span><b>{c.readAsStrong}</b> <Link to={toMethod(ANCHORS.strong)}>read as strong</Link></span>
          <span><b>{c.flagged}</b> <Link to={toMethod(ANCHORS.flagged)}>flagged</Link></span>
        </p>
        {page.notCounted?.levels && <p className="eh-stats-note">{page.notCounted.levels}</p>}
        {page.notCounted?.breakdown && <p className="eh-stats-note">{page.notCounted.breakdown}</p>}
        <p className="eh-stats-note">
          On The List: <b>{METHOD_WORDS[page.methodStated ? 1 : 0]}</b>.{' '}
          {differs && (page.methodStated
            ? 'We read that from a sentence that names the kind of study it did; “How the work was done” below looks for set phrases and matched none. '
            : '“How the work was done” below matched a set phrase, but we found no sentence that names the kind of study it did. ')}
          <Link to={toMethod('method-stated')}>What that reads</Link>
        </p>
      </div>

      <hr className="brief-rule" />

      {/* ── What the report says about its own work ── */}
      {page.ownWork && (
        <>
          <section className="es" aria-labelledby="own-work-title">
            <h2 id="own-work-title" className="es-title">What it says about its own work</h2>
            <p className="es-dek">{OWN_WORK_DEK} <Link to={toMethod(ANCHORS.ownWork)}>How we read these</Link></p>
            <dl className="eh-ownwork">
              {page.ownWork.map((item) => (
                <div key={item.item} data-found={item.found ? '' : undefined}>
                  <dt>{item.item}</dt>
                  <dd>
                    {item.headingOnly && <span className="eh-ownwork-none">{OWN_WORK_HEADING_ONLY}</span>}
                    {item.found ? <Excerpt e={item.excerpt} url={page.source.url} /> : <span className="eh-ownwork-none">Not found</span>}
                  </dd>
                </div>
              ))}
            </dl>
          </section>
          <hr className="brief-rule" />
        </>
      )}

      {/* ── How far each key claim goes past its evidence ── */}
      {page.gap && (
        <>
          <section className="es" aria-labelledby="gap-title">
            <h2 id="gap-title" className="es-title">How far each key claim goes</h2>
            <p className="es-dek">{DISCLAIMER}</p>
            {page.gap.status !== 'scored' ? (
              <p className="eh-stats-note">We can’t measure it here: {page.gap.why}. <Link to={toMethod(ANCHORS.gap)}>How the gap is read</Link></p>
            ) : (
              <>
                <p className="eh-stats-note">
                  Its {page.keyClaims.length} key claims, each against what its evidence could show.{' '}
                  <Link to={toMethod(ANCHORS.gap)}>What a step is</Link>
                </p>
                <ol className="eh-gap-list">
                  {page.keyClaims.map((k) => (
                    <li key={k.rank}>
                      <Excerpt e={k.excerpt} url={page.source.url} />
                      <span className="eh-gap-line">{k.line}</span>
                    </li>
                  ))}
                </ol>
              </>
            )}
          </section>
          <hr className="brief-rule" />
        </>
      )}

      {/* ── What each statement stands on ── */}
      {ev && (
        <>
          <section className="es" aria-labelledby="es-title">
            <h2 id="es-title" className="es-title">{ev.title || 'What each statement stands on'}</h2>
            {ev.sentence ? <p className="es-dek">{ev.sentence}</p> : (
              <>
                {ev.relation && <p className="es-relation">{ev.relation}</p>}
                <p className="es-dek">{ev.dek}</p>
                <div className="es-bar" role="img" aria-label={ev.bar.map((b) => `${b.count} ${b.verdict}`).join(', ')}>
                  {ev.bar.filter((b) => b.count > 0).map((b) => (
                    <span key={b.verdict} className="es-seg" data-v={verdictKey[b.verdict]} style={{ width: `${(b.count / barTotal) * 100}%` }} />
                  ))}
                </div>
                <ul className="eh-report-bar">
                  {ev.bar.map((b) => <li key={b.verdict}><b>{b.count}</b> {verdictWords[b.verdict]?.[b.count === 1 ? 0 : 1] || b.verdict.toLowerCase()}</li>)}
                </ul>
                {ev.methods && <p className="es-note">{ev.methods}</p>}
                {ev.checkFirst.length > 0 && (
                  <>
                    <h3 className="es-h">Check these first</h3>
                    <ol className="es-check">
                      {ev.checkFirst.map((x, i) => (
                        <li key={i}>
                          <span className="es-num">{i + 1}</span>
                          <div>
                            <p className="es-q"><Excerpt e={x.excerpt} url={page.source.url} where={false} /></p>
                            <p className="es-why">{x.level && <span className="es-lvl">{x.level}.</span>} {x.reason}</p>
                            <p className="es-where"><PageLink url={page.source.url} page={x.excerpt?.page} label={x.where} /></p>
                          </div>
                        </li>
                      ))}
                    </ol>
                    {ev.needChecking > ev.checkFirst.length && (
                      <p className="eh-stats-note">
                        {ev.needChecking} statements need checking in all. To see every one, <Link to="/">weigh the report yourself</Link> by uploading its PDF.
                      </p>
                    )}
                  </>
                )}
                {ev.sources?.length > 0 && (
                  <>
                    <h3 className="es-h">What they cite</h3>
                    <table className="eh-data eh-report-sources">
                      <thead><tr><th scope="col">Stands on</th><th scope="col" className="n">Statements</th><th scope="col" className="n">Need checking</th></tr></thead>
                      <tbody>
                        {ev.sources.map((r) => (
                          <tr key={r.label}><td>{r.label}</td><td className="n">{r.claims}</td><td className="n">{r.needChecking}</td></tr>
                        ))}
                      </tbody>
                    </table>
                  </>
                )}
              </>
            )}
          </section>
          <hr className="brief-rule" />
        </>
      )}

      {/* ── How it was judged ── */}
      <section className="es" aria-labelledby="judged-title">
        <h2 id="judged-title" className="es-title">How it was judged</h2>
        <dl className="eh-ownwork">
          {page.judged && <div><dt>Kind of document</dt><dd>{page.judged.scenario}</dd></div>}
          {page.judged && <div><dt>Standard</dt><dd>{page.judged.heldTo} {page.judged.why}</dd></div>}
          {page.profile.provenance && page.profile.provenance !== 'Unknown' && <div><dt>Who published it</dt><dd>{page.profile.provenance}</dd></div>}
          {page.profile.selfCitation && (
            <div><dt>Its sources</dt><dd>{page.profile.selfCitation.matched} of {page.profile.selfCitation.pool} sources it cites are its own ({page.profile.selfCitation.percent}%).</dd></div>
          )}
          {page.signals?.length > 0 && (
            <div><dt>About the report as a whole</dt><dd>{page.signals.map((s) => `${s.title} (${s.tag.toLowerCase()})`).join('; ')}. <Link to={toMethod('signals')}>What each means</Link></dd></div>
          )}
        </dl>
      </section>

      <hr className="brief-rule" />

      {/* ── Where it came from ── */}
      <section className="es" aria-labelledby="custody-title">
        <h2 id="custody-title" className="es-title">Where this came from</h2>
        <dl className="eh-ownwork eh-custody">
          <div><dt>The report</dt><dd>{page.source.page && <><a href={page.source.page} rel="noopener noreferrer">The page we found it on</a>{' · '}</>}<a href={page.source.url} rel="noopener noreferrer">{page.source.page ? 'The PDF' : `${page.firm}’s own copy`}</a>{page.source.pages ? `, ${num(page.source.pages)} pages` : ''}, {num(page.source.words)} words as we read it</dd></div>
          <div><dt>Text we read</dt><dd><code>{page.source.textSha256}</code> (SHA-256 of the text after it was taken from the PDF)</dd></div>
          <div><dt>Read by</dt><dd>Engine build <code>{page.run.engine}</code> on {apDatePartial(page.run.ranOn, 'day')}, as the site reads an uploaded PDF</dd></div>
          <div><dt>What we keep</dt><dd>This site does not host the report, and we have no record of when it was fetched. We keep the text we read, unpublished, so we can read it again. If the firm changes or removes the file, this page describes the earlier one.</dd></div>
        </dl>
        <p className="eh-stats-note">
          The report’s own words appear here only as excerpts of up to {EXCERPT_WORDS} words, {EXCERPT_TOTAL} words a page at most, each beside
          its page in the report. Everything on this page can be reproduced: <Link to="/">upload the same PDF</Link> and read its brief.
          The <Link to={METHOD}>Method</Link> page gives every rule.
        </p>
        <p className="eh-stats-note">
          <Link to={firmList}>{page.firm}’s other reports on The List</Link>
          {' · '}
          <Link to={`/list/compare?${new URLSearchParams({ firm: page.firm })}`}>Compare {page.firm} with other firms</Link>
        </p>
      </section>
    </main>
  )
}

const num = (n) => Number(n).toLocaleString('en-US')

// A page of the firm's PDF, opened at that page where the browser allows it.
function PageLink({ url, page, label }) {
  const words = label || (page ? `Page ${page}` : null)
  if (!words) return null
  return page && url ? <a href={`${url}#page=${page}`} rel="noopener noreferrer">{words}</a> : words
}

// An excerpt of the report's own words, with its page; past the page's total
// the words are left out and the page still shows.
function Excerpt({ e, url, where = true }) {
  if (!e) return null
  return (
    <>
      {e.text
        ? <q>{e.text}{e.cut ? ' …' : ''}</q>
        : <span className="eh-ownwork-none">Not quoted, to keep within what this page quotes of a report.{!where && e.page ? '' : ' '}</span>}
      {where && e.page && <span className="eh-report-where"> <PageLink url={url} page={e.page} /></span>}
    </>
  )
}
