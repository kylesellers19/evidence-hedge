// ─────────────────────────────────────────────────────────────────────────────
// The eight design classes the gap score reads (gap-score Part A), and how the
// engine's twelve profile designs (profile/design.js) map onto them.
//
// Two values sit beside the classes and are never collapsed into one:
//   no_own_study         the document reports no work of its own
//   design_undetermined  it reports work of its own, and no design reaches
//                        DESIGN_CONFIDENCE_MIN
//
// Where two mappings are defensible both are computed (SECONDARY_MAP), and the
// primary is the one that claims less. docs/gap-score/SESSION_LOG.md, D5.
// ─────────────────────────────────────────────────────────────────────────────

export const CLASSES = ['rct', 'quasi_experimental', 'cohort_longitudinal', 'cross_sectional_survey', 'case_single_site', 'simulation_model', 'review_synthesis', 'no_own_study']
export const UNDETERMINED = 'design_undetermined'

// The primary reading. `controlled-experiment` is resolved in read.js: rct
// when randomization is stated, else quasi_experimental with the assumption
// `controlled-exposure`.
export const PRIMARY_MAP = {
  rct: 'rct',
  'controlled-experiment': 'controlled-experiment',
  'quasi-experimental': 'quasi_experimental',
  'cohort-longitudinal': 'cohort_longitudinal',
  'repeated-cross-sectional': 'cohort_longitudinal',
  'cross-sectional': 'cross_sectional_survey',
  'pre-post-uncontrolled': 'cohort_longitudinal',
  'case-qualitative': 'case_single_site',
  modeling: 'simulation_model',
  'systematic-review': 'review_synthesis',
  'narrative-review': 'review_synthesis',
}
// The secondary reading differs only here.
export const SECONDARY_MAP = { ...PRIMARY_MAP, 'repeated-cross-sectional': 'cross_sectional_survey', 'pre-post-uncontrolled': 'case_single_site' }

// Tie order when two classes have as many sentences: the more specific first.
export const CLASS_PRECEDENCE = ['rct', 'quasi_experimental', 'cohort_longitudinal', 'cross_sectional_survey', 'review_synthesis', 'case_single_site', 'simulation_model']

// PROVISIONAL — not ratified. Started at 0.70; swept on the peer papers'
// abstracts against their methods sections (scripts/design-validate.mjs), and
// the criterion stated before the sweep (the lowest threshold at which the two
// agree on at least 0.85 of the papers determined from both) chose 0.50:
// agreement 45/52, 0.865 [0.747, 0.933]. At 0.70 only 7 papers were
// determined from both. Session log, D9 and the sweep table.
export const DESIGN_CONFIDENCE_MIN = 0.5
// One half-sentence of doubt in every study's confidence: s / (s + k + o).
// PROVISIONAL — not ratified (stated default; nothing sets it apart from the threshold).
export const DESIGN_PSEUDO_COUNT = 0.5

// 2: sentences carrying a web address, and a design as the subject of what
// such a method can do, are passed over (Fixture A, design-ceilings D13).
// 3: a sentence the attribution layer gives to someone else's work casts no
// vote (claim-lanes Part A); it still marks a method statement.
export const DESIGN_READER_VERSION = 3
