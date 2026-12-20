// ─────────────────────────────────────────────────────────────────────────────
// The eight design classes the gap score reads (gap-score Part A; brought to
// design-ceilings Part D, docs/design-ceilings/SESSION_LOG.md D1, D8), and how the
// engine's twelve profile designs (profile/design.js) map onto them.
//
// Two values sit beside the classes and are never collapsed into one:
//   no_own_study         the document reports no work of its own
//   design_undetermined  it reports work of its own, and no design reaches
//                        DESIGN_CONFIDENCE_MIN
//
// Where two mappings are defensible both are computed (SECONDARY_MAP), and the
// primary is the one that claims less (gap-score's session log, D5).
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

// PROVISIONAL — not ratified. 0.70, as the design-ceilings prompt states it,
// not chosen by a sweep (D8). With one half-sentence of doubt (below), a
// design stated in a single sentence reads 0.667 and stays undetermined: a
// study needs its design stated twice, or once with nothing contradicting it
// and a second sentence agreeing. gap-score swept this on the same papers and
// chose 0.50; scripts/design-validate.mjs prints the sweep for information.
export const DESIGN_CONFIDENCE_MIN = 0.7
// One half-sentence of doubt in every study's confidence: s / (s + k + o).
// PROVISIONAL — not ratified (stated default; nothing sets it apart from the threshold).
export const DESIGN_PSEUDO_COUNT = 0.5

export const DESIGN_READER_VERSION = 1
