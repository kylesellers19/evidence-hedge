import React from 'react'
import { Link } from 'react-router-dom'
import ParticleMark from '../ParticleMark.jsx'
import { accentFor } from '../../rubrics/accents.js'
import { METHOD, ANCHORS } from './briefTop.js'

// The verdict mark — the landing sphere carried onto the results page as the
// product's visual throughline. Its SIZE and COLOR INTENSITY (+ coherence)
// encode a value from 0 to 1: from the gap score (gap-score Part E), how close
// the furthest key claim stays to what its evidence could show (1 less its
// gap over the scale's largest); before, the share of all claims that hold
// (Dec. 20, 2026), the share of key claims, and the 0–10 score. Annotated with
// a technical-drawing bracket, leader line, and a text box carrying the score,
// its summary, and the furthest key claim named. ParticleMark is unchanged.
//
// PROVISIONAL visual constants — surface in the completion report.
const SIZE_MIN = 96
const SIZE_MAX = 220
// The bracket spans the mark as drawn, not its lattice. ParticleMark puts its
// sphere at radius 0.30 × size (a 0.6 × size lattice) and pushes particles off
// it by up to 0.6 lattice units as coherence falls, so a low score draws a
// wider cloud. Fitted to the horizontal span holding 98% of particles in a
// simulation of ParticleMark's own placement (coherence 1 → 0.62, 0.5 → 0.75,
// 0 → 0.95 of size), and capped at the canvas. PROVISIONAL — not ratified.
const drawnDiameter = (coherence) => Math.min(1, 0.6 + 0.35 * Math.pow(1 - coherence, 1.2))
// Pull the bracket up into the canvas's empty margin below the cloud, leaving
// 0.06 × size of air; a dispersed cloud fills the canvas and leaves none.
const bracketLift = (diameter) => Math.max(0, (1 - diameter) / 2 - 0.06)

// Share → visual mapping. Quality NEVER introduces a new hue; it only
// desaturates (intensity) and disperses (coherence) the rubric's OWN color.
// If a different mapping is ratified later, only these three lines change:
const markSize = (share) => SIZE_MIN + share * (SIZE_MAX - SIZE_MIN) // none hold → 96px, all → 220px
const markIntensity = (share) => share                                 // none → 0 (gray), all → 1 (full hue)
const markCoherence = (share) => share                                 // none → 0 (dispersed), all → 1 (lattice)

// A document with too few claims for an argument: the smallest mark, no hue,
// and neither gathered nor scattered.
const UNSCORED_COHERENCE = 0.5

const leftOutLine = (leftOut) => (
  <p className="font-sans text-[13px] text-gray-900 leading-snug mt-2">
    <Link className="eh-score-link" to={`${METHOD}#${ANCHORS.background}`}>{leftOut.lead}</Link>: {leftOut.rest}
  </p>
)

export default function VerdictMark({ whole, box, rubricId }) {
  const s = whole?.value ?? null
  const scored = s != null
  const size = Math.round(scored ? markSize(s) : SIZE_MIN)
  const hue = accentFor(rubricId)
  const coherence = scored ? markCoherence(s) : UNSCORED_COHERENCE
  const drawn = drawnDiameter(coherence)
  const diameter = Math.round(size * drawn)
  const lift = Math.round(size * bracketLift(drawn))

  return (
    <section className="flex flex-col items-center text-center mb-10" aria-label={box.ariaLabel || 'How much of it holds'}>
      <ParticleMark
        size={size}
        hue={hue}
        intensity={scored ? markIntensity(s) : 0}
        coherence={coherence}
      />

      {/* Dimension bracket — spans the mark as drawn (square end ticks,
          hairline, low emphasis). Pulled up under the cloud. */}
      <svg
        width={diameter}
        height="12"
        viewBox={`0 0 ${diameter} 12`}
        className="text-gray-300 block"
        style={{ marginTop: -lift }}
        aria-hidden="true"
      >
        <g stroke="currentColor" strokeWidth="1" strokeLinecap="square" fill="none" vectorEffect="non-scaling-stroke">
          <line x1="0.5" y1="2.5" x2={diameter - 0.5} y2="2.5" />
          <line x1="0.5" y1="2.5" x2="0.5" y2="10" />
          <line x1={diameter - 0.5} y1="2.5" x2={diameter - 0.5} y2="10" />
        </g>
      </svg>

      {/* 1px leader from the bracket midpoint down to the annotation box. On
          narrow widths this is the vertical leader; the box stays below. */}
      <div className="w-px bg-gray-300" style={{ height: 16 }} aria-hidden="true" />

      {/* Annotation box — white, square, a hairline border (no shadow, as on
          delgam.org). Score in tabular serif figures, summary in sans. */}
      <div
        className="bg-white border border-border px-5 py-3"
        style={{ maxWidth: 320 }}
      >
        <div className="font-serif font-bold text-2xl text-gray-900 leading-tight tabular-nums">
          {/* The count links to how claims and the argument are read (Method). */}
          <Link className="eh-score-link" to={box.href}>{box.score}</Link>
        </div>
        {/* Above EXCLUDED_SHARE_PROMINENCE, what the count leaves out (briefTop.js):
            under the count, or under the description when the count sits there. */}
        {box.leftOut && !box.leftOutAfter && leftOutLine(box.leftOut)}
        {box.summary && (
          <p className="font-sans text-[13px] text-muted leading-snug mt-2">
            {box.summary}
          </p>
        )}
        {box.leftOut && box.leftOutAfter && leftOutLine(box.leftOut)}
        {box.weakest && (
          <p className="font-sans text-[13px] text-gray-900 leading-snug mt-2 text-left">
            <span className="text-muted">{box.weakestLabel || 'Weakest key claim'}: </span>“{box.weakest}”
          </p>
        )}
      </div>
    </section>
  )
}
