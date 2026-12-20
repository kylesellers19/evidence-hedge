import React from 'react'
import { Link } from 'react-router-dom'
import { usePageTitle } from '../../components/layout/SiteLayout.jsx'
import ListViews from '../ListViews.jsx'
import '../../styles/compare.css'

/**
 * Compare firms (/list/compare), one of The List's two views (ListViews), is
 * down while firm comparison is rebuilt on the argument (claim-unit Part F):
 * it compared 0–10 scores, which the brief no longer shows. The tool, its
 * statistics and their checks (CompareTool.jsx, stats.js, check:compare) stay
 * in the tree for the rebuild; the page renders none of them.
 */
export default function ComparePage() {
  usePageTitle('Compare firms')
  return (
    <main className="eh-page eh-compare">
      <header className="eh-wide">
        <p className="eh-kicker">The List</p>
        <h1 className="eh-hed">Compare firms</h1>
      </header>
      <div className="eh-wide">
        <ListViews />
        <p className="eh-dek" role="status">
          Firm comparison is being rebuilt. Every report is still on <Link to="/list">The List</Link>.
        </p>
      </div>
    </main>
  )
}
