import React from 'react'
import { Link } from 'react-router-dom'
import { METHOD, ANCHORS } from './briefTop.js'
import { OWN_WORK_DEK, OWN_WORK_HEADING_ONLY } from '../../engine/gapCopy.js'

// What the report says about its own work (no-verdict change set): eight
// items, each with the first sentence that states it, read from
// result.ownWork (engine/ownWork.js). The items are never counted into
// one answer. "Not found" is a statement about what we read, not about the
// report: it may say the thing in words the reader lacks.
// PROVISIONAL — not ratified (layout, wording).
export default function OwnWorkSection({ result }) {
  const d = result.ownWork
  if (!d) return null
  return (
    <section className="es" aria-labelledby="own-work-title">
      <h2 id="own-work-title" className="es-title">What it says about its own work</h2>
      <p className="es-dek">
        {OWN_WORK_DEK} <Link to={`${METHOD}#${ANCHORS.ownWork}`}>How we read these</Link>
      </p>
      <dl className="eh-ownwork">
        {d.items.map((item) => (
          <div key={item.key} data-found={item.found ? '' : undefined}>
            <dt>{item.label}</dt>
            <dd>
              {/* Only a heading matched: say so, since a heading names the thing without saying it. */}
              {item.headingOnly && <span className="eh-ownwork-none">{OWN_WORK_HEADING_ONLY}</span>}
              {item.found
                ? item.quotes.map((q, i) => <q key={i}>{q}</q>)
                : <span className="eh-ownwork-none">Not found</span>}
            </dd>
          </div>
        ))}
      </dl>
    </section>
  )
}
