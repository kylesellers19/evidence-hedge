// ─────────────────────────────────────────────────────────────────────────────
// The disclosed-method ladder (claim-unit Part F's counterfactual). A
// measurement for the harness only: nothing in the app routes to it, ships it
// or changes the rubrics' ladders.
//
// The question: if a document's own disclosed method counted as evidence, as
// AACODS (Tyndall 2010) asks of grey literature, how would the argument fare?
// The engine discounts a firm's own evidence a rung (self-reported until
// someone else checks it); this ladder instead credits what the document
// shows of how it knows. Six disclosure items, each read with a pattern the
// engine already has, or one in its style:
//   sample      a stated sample or instrument
//   dated-data  named data with a date (fieldwork or collection dates)
//   data-shown  data shown: a figure, table, chart or exhibit the text points to
//   scope       a stated scope or method: a methods section, a scope statement
//   limits      disclosed limits
//   funding     a funding or conflicts statement
// A statement that rests on the document's own evidence (its own result, a
// link to its own study or exhibit, a figure it points to) reaches, on this
// ladder, the self-reported rung undiscounted (rank 2) when the document shows
// SELF_REPORTED_AT of the six, and the independent rung (rank 3) when it shows
// INDEPENDENT_AT. Every other statement keeps its rung. The claim's evidence
// and the argument are then read exactly as argument.js reads them.
// Two reaches, both reported: narrow, the statements the engine itself reads
// as resting on the document's own evidence; wide, those plus any statement
// that carries a figure and links to no outside source, on the reading that a
// disclosing document's own unsourced figures come from its own method.
//
// What the engine cannot compute, so this ladder cannot credit or discount:
// whether the sample is adequate or representative, whether the instrument is
// valid, whether the data shown bears out the sentence that points to it,
// whether the stated scope covers the claim's reach, whether the disclosed
// limits are the real ones, whether the funder is independent, and AACODS's
// authority, accuracy, objectivity, date and significance beyond disclosure.
// ─────────────────────────────────────────────────────────────────────────────

import { COMPLETENESS_CHECKS } from '../../src/engine/signals/completeness.js'
import { FIGURE_REF } from '../../src/engine/lexicons/linkage.js'
import { SAMPLE_REF } from '../../src/engine/lexicons/claim-record.js'
import { claimEvidence, argumentOf } from '../../src/engine/claims/argument.js'
import { anchorsIn } from '../../src/engine/claims/anchors.js'

export const DISCLOSED_LADDER = {
  version: 1,
  selfReportedAt: 2, // PROVISIONAL — not ratified (items for the self-reported rung, undiscounted)
  independentAt: 4,  // PROVISIONAL — not ratified (items for the independent rung)
}

const check = (id) => COMPLETENESS_CHECKS.find((c) => c.id === id).present
const SAMPLE = [check('sample-source'), new RegExp(SAMPLE_REF, 'i'), /\b[nN]\s?=\s?\d{2,}/, /\b(?:surveyed|interviewed|polled|studied)\s+(?:more than\s+|over\s+|nearly\s+|almost\s+|some\s+)?\d[\d,]*\b/i,
  /\b(?:questionnaire|survey instrument|interview (?:protocol|guide)|data loggers?|sensors? (?:measured|recorded|installed))\b/i] // PROVISIONAL — not ratified
const LIMITS = [/\blimitations?\b[^.]{0,40}\b(?:study|report|research|analysis|survey|data|approach|method|sample)/i,
  /\b(?:study|report|research|analysis|survey|data|sample)\b[^.]{0,40}\blimitations?\b/i, /\b(?:caveats?|should be interpreted with caution)\b/i] // PROVISIONAL — not ratified

/** The six items a document discloses, from its text and the engine's result. */
export function disclosureOf(text, result) {
  const t = text || ''
  const claims = result.claims || []
  return {
    sample: SAMPLE.some((re) => re.test(t)),
    'dated-data': check('fieldwork-dates').test(t),
    'data-shown': FIGURE_REF.test(t) || claims.some((c) => (c.evidence?.links || []).some((l) => l.basis === 'caption')),
    scope: claims.some((c) => c.attribution?.section === 'methods' || c.sortRule === 'scope' || c.function === 'method'),
    limits: LIMITS.some((re) => re.test(t)),
    funding: check('funding-conflicts').test(t),
  }
}

/** Does a statement rest on the document's own evidence? */
export function ownEvidence(c) {
  return c.function === 'own-result' || c.inDocument === true || FIGURE_REF.test(c.text || '') ||
    (c.evidence?.links || []).some((l) => l.basis === 'caption' || l.basis === 'section-scope')
}

const EXTERNAL = new Set(['marker', 'footnote'])
const outsideLink = (c) => (c.evidence?.links || []).some((l) => EXTERNAL.has(l.basis) || (l.basis === 'caption' && l.target?.kind === 'source') || l.target?.kind === 'url')
/** The wide reach: own evidence, or a figure with no outside link. */
export function ownOrFigure(c) {
  return ownEvidence(c) || (anchorsIn(c.text || '').length > 0 && !outsideLink(c))
}

/**
 * The argument on the disclosed-method ladder.
 * @param {string} text  the document as the engine read it
 * @param {object} result analyze()'s result (with salience and argument)
 */
export function disclosedArgument(text, result, { reach = 'narrow' } = {}) {
  const rests = reach === 'wide' ? ownOrFigure : ownEvidence
  const items = disclosureOf(text, result)
  const shown = Object.values(items).filter(Boolean).length
  const lift = shown >= DISCLOSED_LADDER.independentAt ? 3 : shown >= DISCLOSED_LADDER.selfReportedAt ? 2 : 0
  let lifted = 0
  const claims = result.claims.map((c) => {
    if (!lift || !rests(c) || c.rung.rank >= lift) return c
    lifted++
    return { ...c, rung: { key: `disclosed-${lift}`, rank: lift } }
  })
  const gate = (result.signals || []).some((s) => s.gate)
  const evidence = claimEvidence(result.units, claims, { tolerance: { ceilings: { judged: result.argument.ceilings } }, posture: 'judged', gate })
  const argument = argumentOf(result.salience, evidence)
  return { reach, items, shown, lift, lifted, argument }
}
