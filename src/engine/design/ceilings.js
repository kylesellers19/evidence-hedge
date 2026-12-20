// ─────────────────────────────────────────────────────────────────────────────
// The ceiling table (gap-score Part B; design-ceilings Part E, unchanged): the
// strongest claim each design permits. Every value PROVISIONAL — not ratified;
// all of them here.
//
// Two scales, one per kind of statement, each in steps:
//
//   claim    none −1 · describe 0 · associate 1 · change 2 · cause 3
//            describe   what was observed in the study's own case, sample or
//                       model
//            associate  two things go together
//            change     change over time, or one thing before another
//            cause      one thing makes another happen
//   advice   none 0 · weak 1 · strong 2
//            weak       "consider", "could", "may want to"
//            strong     "should", "must", an imperative
//
// `none` is the level of a claim with nothing behind it: no study of its own
// and no source. A gap is the asserted level less the ceiling, in steps on
// the statement's own scale (gap.js).
//
// What the gap measures is the distance between what a statement asserts and
// what its evidence design can support. It never says whether the statement
// is true: a true statement can sit far past what its study shows, and a
// false one inside it.
//
// Sources for the basis lines:
//   GRADE   Balshem H et al. GRADE guidelines 3: rating the quality of
//           evidence. J Clin Epidemiol 2011. Schünemann HJ et al. GRADE
//           guidelines 18: how ROBINS-I and other tools to assess risk of bias
//           in nonrandomized studies should be used to rate the certainty of a
//           body of evidence. J Clin Epidemiol 2019. Brozek JL et al. GRADE
//           Guidelines 30: the GRADE approach to assessing the certainty of
//           modeled evidence. J Clin Epidemiol 2021.
//   OCEBM   OCEBM Levels of Evidence Working Group. The Oxford 2011 Levels of
//           Evidence. Oxford Centre for Evidence-Based Medicine.
// ─────────────────────────────────────────────────────────────────────────────

export const CLAIM_LEVELS = { none: -1, describe: 0, associate: 1, change: 2, cause: 3 }
export const ADVICE_LEVELS = { none: 0, weak: 1, strong: 2 }
export const CLAIM_MAX_GAP = CLAIM_LEVELS.cause - CLAIM_LEVELS.none // 4
export const ADVICE_MAX_GAP = ADVICE_LEVELS.strong - ADVICE_LEVELS.none // 2

const C = (claim, advice, extra = {}) => ({ claim, advice, ...extra })

export const CEILINGS = {
  // GRADE: randomized trials start at high certainty (Balshem 2011). OCEBM
  // 2011: an RCT is level 2 for "does this intervention help?". Bounded to the
  // population and conditions tested: GRADE rates down for indirectness when
  // the population, setting or exposure differs.
  rct: C('cause', 'strong', { bound: 'the population and conditions it tested' }),

  // With a stated identifying assumption (parallel trends, a discontinuity, a
  // matched comparison, an instrument, or the controlled exposure of an
  // experiment): GRADE 18 (Schünemann 2019) lets a non-randomized study start
  // at high certainty when its risk of bias is addressed, and the assumption
  // is what addresses confounding; OCEBM 2011 level 3 (non-randomized
  // controlled study). The assumption is surfaced in the output, since the
  // claim holds only if it does. Without one: GRADE starts observational
  // evidence at low certainty (Balshem 2011), association only.
  quasi_experimental: {
    withAssumption: C('cause', 'strong', { bound: 'the comparison it made, if its assumption holds' }),
    withoutAssumption: C('associate', 'weak'),
  },

  // Repeated measurement puts things in time order: OCEBM 2011 level 3
  // (cohort or follow-up study). Cause only where the document says what it
  // controlled for (GRADE 18: adjustment for confounders is what lets
  // non-randomized evidence keep its certainty); otherwise temporal order and
  // association.
  cohort_longitudinal: {
    withControls: C('cause', 'strong'),
    withoutControls: C('change', 'weak'),
  },

  // One measurement in time: no temporal order, so neither change nor cause,
  // however the sentence is worded. OCEBM 2011 rates a current random-sample
  // survey level 1 for "how common is the problem?", a description; GRADE
  // starts observational evidence low (Balshem 2011).
  cross_sectional_survey: C('associate', 'weak'),

  // OCEBM 2011 level 4 (case series) at best; GRADE: case reports and series
  // are very low certainty for effects. Description of that case, nothing
  // about the class it belongs to.
  case_single_site: C('describe', 'weak', { bound: 'that case' }),

  // OCEBM 2011 level 5 (mechanism-based reasoning). GRADE 30 (Brozek 2021):
  // modeled outputs are as certain as their inputs and structure. Claims about
  // the model, conditional on its stated inputs; nothing about the world from
  // the model itself.
  simulation_model: {
    model: C('cause', 'weak', { bound: 'the model, given its inputs' }),
    world: C('none', 'none'),
  },

  // GRADE: a body of evidence starts where its studies' designs start (high
  // for randomized trials, low for observational studies); OCEBM 2011 level 1
  // is a systematic review of the designs a level below. So a review takes the
  // ceiling of the strongest design it says it reviewed, at that design's most
  // permissive reading (it cannot be checked study by study here); unstated,
  // association.
  review_synthesis: {
    byReviewed: { rct: 'cause', quasi_experimental: 'cause', cohort_longitudinal: 'cause', cross_sectional_survey: 'associate' },
    unstated: C('associate', 'weak'),
  },

  // Nothing from itself. GRADE and OCEBM rate evidence, and a document with no
  // study offers none of its own (OCEBM 2011 dropped unappraised expert
  // opinion as a level): every claim needs an outside source.
  no_own_study: C('none', 'none'),
}

// design_undetermined has no ceiling: the document's gap is NOT INTERPRETABLE.
export const NO_CEILING = null

/**
 * The ceiling a study gives one statement.
 * @param {{ class:string, identifyingAssumption?:object|null, controls?:object|null, strongestReviewed?:string|null }|null} study
 * @param {{ scope?: 'model'|'world' }} [ctx]  a simulation's statement: about the model, or the world
 * @returns {{ claim:number, advice:number, variant:string|null, bound:string|null, assumption:object|null }|null}
 */
export function ceilingOf(study, { scope = 'world' } = {}) {
  if (!study) return NO_CEILING
  const pick = (c, variant, assumption = null) => ({ claim: CLAIM_LEVELS[c.claim], advice: ADVICE_LEVELS[c.advice], variant, bound: c.bound || null, assumption })
  switch (study.class) {
    case 'rct': return pick(CEILINGS.rct, null)
    case 'quasi_experimental': return study.identifyingAssumption
      ? pick(CEILINGS.quasi_experimental.withAssumption, 'with-assumption', study.identifyingAssumption)
      : pick(CEILINGS.quasi_experimental.withoutAssumption, 'without-assumption')
    case 'cohort_longitudinal': return study.controls ? pick(CEILINGS.cohort_longitudinal.withControls, 'with-controls') : pick(CEILINGS.cohort_longitudinal.withoutControls, 'without-controls')
    case 'cross_sectional_survey': return pick(CEILINGS.cross_sectional_survey, null)
    case 'case_single_site': return pick(CEILINGS.case_single_site, null)
    case 'simulation_model': return scope === 'model' ? pick(CEILINGS.simulation_model.model, 'model') : pick(CEILINGS.simulation_model.world, 'world')
    case 'review_synthesis': {
      const r = study.strongestReviewed && CEILINGS.review_synthesis.byReviewed[study.strongestReviewed]
      return r ? pick(C(r, r === 'cause' ? 'strong' : 'weak'), `reviewed-${study.strongestReviewed}`) : pick(CEILINGS.review_synthesis.unstated, 'unstated')
    }
    case 'no_own_study': return pick(CEILINGS.no_own_study, null)
    default: return NO_CEILING
  }
}

/** What a design permits, in plain words (the brief and the Method page). */
export const PERMITS = {
  rct: 'that one thing causes another, for the people and conditions it tested',
  quasi_experimental: {
    'with-assumption': 'that one thing causes another, if the assumption its comparison rests on holds',
    'without-assumption': 'that two things go together, not that one causes the other',
  },
  cohort_longitudinal: {
    'with-controls': 'that one thing causes another, given what it controlled for',
    'without-controls': 'that things changed over time, or came one before another, and that they go together; not that one causes the other',
  },
  cross_sectional_survey: 'that two things go together; not that anything changed over time, and not that one thing causes another',
  case_single_site: 'what happened in that case; nothing about others like it',
  simulation_model: { model: 'what the model shows, given its inputs', world: 'nothing about the world on its own' },
  review_synthesis: { unstated: 'that two things go together, since it does not say which designs it reviewed' },
  no_own_study: 'nothing on its own: each claim needs a source',
}
