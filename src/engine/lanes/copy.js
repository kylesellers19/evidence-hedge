// ─────────────────────────────────────────────────────────────────────────────
// The reason for each claim's limit, in plain words (claim-lanes Part D). The
// reason is what a report page would show beside the claim; none ships in
// this change set (Part H drafts the page's line and leaves it for
// ratification).
//
// A reason never says whether a claim is true. No string here may read as a
// challenge to whether a claim is true, and none
// uses a word kept from readers (docs/evidence-section.md: no "ceiling",
// "reach", "carry", "ground", "grade", "tier", "rung"). check:lanes and
// check:gap hold every reason the engine gives over the corpus and fixtures.
// PROVISIONAL — not ratified (templates).
// ─────────────────────────────────────────────────────────────────────────────

import { sourcePhrase, stepsWords } from '../gapCopy.js'
import { ROW } from './requirements.js'

const cap = (s) => s.charAt(0).toUpperCase() + s.slice(1)
const support = (src, design, weakest) => (src === 'none' || !src ? 'nothing' : sourcePhrase(src, design, weakest))

// What the document discloses, as AACODS reads it, in plain words.
export function disclosureWords(aacods) {
  if (!aacods) return null
  const said = [
    aacods.authority && 'who is responsible',
    aacods.method && 'how the work was done',
    aacods.coverage && 'what it covered',
    aacods.date && 'when it was done',
    aacods.objectivity && 'who paid for it',
  ].filter(Boolean)
  if (!said.length) return 'The document does not say who did the work, how, or when.'
  const list = said.length === 1 ? said[0] : `${said.slice(0, -1).join(', ')} and ${said[said.length - 1]}`
  return `The document says ${list}${aacods.method ? '' : ', not how the work was done'}.`
}

/** The reason a claim is held where it is, by lane. */
export function reasonOf(r, ctx = {}) {
  const gapClause = r.gap == null ? '' : r.gap > 0 ? ` It goes ${stepsWords(r.gap)} past that.` : ''
  switch (r.lane) {
    case 'academic':
      if (r.status === 'undetermined') return 'It rests on the document’s own study, whose design could not be read.'
      if (r.source === 'none') return `Nothing in the document stands behind it.${gapClause}`
      return `Held to what ${support(r.source, r.sourceDesign, r.weakest)} can show.${gapClause}`
    case 'corporate':
      if (r.status === 'undetermined' && r.undisclosed) return `The document does not say how this was found, so it cannot be appraised. ${disclosureWords(ctx.aacods) || ''}`.trim()
      if (r.status === 'undetermined') return 'It rests on work the document reports without saying how it was done, so it cannot be appraised.'
      return `Held to what the document discloses: ${support(r.source, r.sourceDesign, r.weakest)}.${gapClause}`
    case 'marketing': {
      const row = ROW[r.row]
      if (r.status === 'exempt') return 'General praise with nothing in it to measure, so it needs no evidence.'
      const needs = r.named ? r.named.needs : row.needs
      if (r.status === 'undetermined') return `As ${row.label}, it needs ${needs}; it rests on the document’s own study, whose design could not be read.`
      return `As ${row.label}, it needs ${needs}; the document supplies ${support(r.source, r.sourceDesign, r.weakest)}.${r.gap > 0 ? ` That is ${stepsWords(r.gap)} short.` : ''}`
    }
    case 'journalism':
      if (r.attribution === 'named') return 'It is attributed to a named source and reported as theirs.'
      if (r.attribution === 'unnamed') return 'It is attributed to sources it does not name and reported as theirs.'
      return `It names no source.${gapClause}`
    default:
      return null
  }
}

/** Every distinct sentence the reasons can produce, for the copy check. */
export const REASON_FRAGMENTS = [
  'It rests on the document’s own study, whose design could not be read.',
  'Nothing in the document stands behind it.',
  'The document does not say how this was found, so it cannot be appraised.',
  'It rests on work the document reports without saying how it was done, so it cannot be appraised.',
  'General praise with nothing in it to measure, so it needs no evidence.',
  'It is attributed to a named source and reported as theirs.',
  'It is attributed to sources it does not name and reported as theirs.',
  'It names no source.',
].map(cap)
