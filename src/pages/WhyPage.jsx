import React, { useEffect } from 'react'
import { Link } from 'react-router-dom'
import { apDate } from '../list/entry.js'
import Philosophy from './method/Philosophy.jsx'

const TITLE = 'Why Evidence Hedge exists'
// The date Kyle gave the essay (Dec. 30, 2026). It is not the day of the commit.
const WRITTEN = '2026-11-14'

/**
 * The Method page's opening essay at an address of its own, /why, so it can be
 * read, linked and printed by itself. Same component, same words. No page of
 * the site's navigation lists it; the Method page links here from the essay's
 * end. Printed, it is the essay and the fine print (site.css, "The essay by
 * itself").
 */
export default function WhyPage() {
  // The tab reads the title alone: it already names the site.
  useEffect(() => {
    document.title = TITLE
    return () => { document.title = 'Evidence Hedge' }
  }, [])
  return (
    <main className="eh-page eh-why">
      <article className="eh-col">
        <h1 className="eh-hed">{TITLE}</h1>
        <p className="eh-note">Kyle Sellers · {apDate(WRITTEN)}</p>
        <Philosophy standalone />
        <p className="eh-note eh-why-more">
          What the program does, step by step, is on the <Link to="/method">Method</Link> page.
        </p>
      </article>
    </main>
  )
}
