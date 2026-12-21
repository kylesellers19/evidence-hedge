// ─────────────────────────────────────────────────────────────────────────────
// Scope, detection only (claim-lanes Part E): a second axis recorded per claim
// and not scored. Three features from the generalization-bias work (Peters &
// Chin-Yee's generic statements, present tense, action-guiding language):
//
//   generic       a bare plural or mass subject with no quantifier ("workers
//                 prefer…", not "62% of workers…"); claimRecord.js's generic
//   presentPast   present tense where the study it rests on was in the past
//                 (a claim resting on a study, its own or a cited one, stated
//                 in the present: "open offices reduce focus" from a 2023
//                 survey)
//   actionGuiding a recommendation or instruction
//
// Each feature keeps its span. This axis records only how widely a claim is
// stated beside what the document itself did;
// it never says whether a claim is true.
// PROVISIONAL — not ratified.
// ─────────────────────────────────────────────────────────────────────────────

import { scopeMarkers } from '../claimRecord.js'

// The supports that rest on a study, which happened before the writing.
const STUDY_SOURCES = new Set(['own-study', 'design_stated', 'design_inferable', 'design_unknown', 'self'])

/**
 * @param {object} statement  the judged statement that sets the claim's asserted level
 * @param {{ source:string|null, ownUndetermined?:boolean }} academic  the claim's gap entry
 * @param {{ status:string }} design  the document's design reading
 */
export function scopeOf(statement, academic, design) {
  const m = scopeMarkers(statement.text || '', statement.recommendation || { strength: 'none', cues: [] })
  const onStudy = STUDY_SOURCES.has(academic?.source) && !(academic.source === 'own-study' && design?.status !== 'determined')
  const present = m.present_tense.value === true
  return {
    generic: m.generic.value === true,
    presentPast: present && onStudy,
    actionGuiding: m.action_guiding.value === true,
    spans: {
      generic: m.generic.value ? m.generic.span : null,
      presentPast: present && onStudy ? m.present_tense.span : null,
      actionGuiding: m.action_guiding.value ? m.action_guiding.span : null,
    },
  }
}
