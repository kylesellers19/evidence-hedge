import React from 'react'
import { Link } from 'react-router-dom'
import { keyClaimLine, distributionOf, stepsWords, DISCLAIMER } from '../../engine/gapCopy.js'
import { METHOD, ANCHORS } from './briefTop.js'

// How far each key claim goes past what its evidence could show (gap-score
// Part E): every key claim's distance, the furthest marked, and every scored
// claim counted by distance. The median is on the headline's line
// (consolidation Part E). Read from result.gap (gap.js).
//
// The gap measures the distance between what a claim asserts and what its
// study design could show. It never says whether a claim is true, and nothing
// here may read as if it did (DISCLAIMER; check:gap holds the copy).
// PROVISIONAL — not ratified (layout, wording).
export default function GapSection({ result }) {
  const gap = result.gap
  if (!gap) return null
  const byK = new Map(result.claims.map((c) => [c.k, c]))
  const dist = distributionOf(gap)
  const scored = dist.reduce((s, d) => s + d.n, 0)
  return (
    <section className="es" aria-labelledby="gap-title">
      <h2 id="gap-title" className="es-title">How far each key claim goes</h2>
      <p className="es-dek">{DISCLAIMER}</p>
      {gap.status !== 'scored' ? (
        <p className="eh-stats-note">
          We can’t measure it here: {gap.why}. <Link to={`${METHOD}#${ANCHORS.gap}`}>How the gap is read</Link>
        </p>
      ) : (
        <>
          <p className="eh-stats-note">
            {/* The median sits on the headline's line (consolidation Part E). */}
            Furthest of its {gap.keyGaps.length} key claims: <b>{stepsWords(gap.worst.gap)}</b>.{' '}
            <Link to={`${METHOD}#${ANCHORS.gap}`}>What a step is</Link>
          </p>
          <ol className="eh-gap-list">
            {gap.keyGaps.map((k) => (
              <li key={k.id} data-furthest={gap.worst.id === k.id && gap.worst.gap > 0 ? '' : undefined}>
                <q>{byK.get(k.canonical)?.text}</q>
                <span className="eh-gap-line">{keyClaimLine(k)}</span>
              </li>
            ))}
          </ol>
        </>
      )}
      {scored > 0 && (
        <p className="eh-stats-note">
          Every claim it makes, by distance ({scored} scored):{' '}
          {dist.map((d, i) => (
            <React.Fragment key={`${d.axis}:${d.gap}`}>
              {i > 0 && ', '}
              {d.n} {d.gap === 0 ? 'within' : `${d.label} past`}{d.axis === 'advice' ? ' (advice)' : ''}
            </React.Fragment>
          ))}.
        </p>
      )}
    </section>
  )
}
