// ─────────────────────────────────────────────────────────────────────────────
// In-document evidence (evidence-detection Part 1): which statements the
// document's own reported study supports, and at which rung.
//
// Before Part 1 only a statement the classifier calls an own result, or one a
// caption or results-section scope links to the own study (linkEvidence),
// reached the rubric's in-document rung. An abstract's or a conclusion's
// reading of the same results read as unsourced, so a paper's argument failed
// where it states its findings (claim-unit P12).
//
// Now an interpretation, or a statement the classifier names no function for
// ("other"), reaches it too when it is linked to the document's own study by
// one of three ties, recorded as its basis:
//   · reference: it names the study or its results ("our survey", "these
//     findings", "this study shows", "we found", "respondents")
//   · figure: it states a figure an own-result statement of the document states
//     (claims/anchors.js, the I1 figure match)
//   · restatement: it shares most of its content words with an own-result
//     statement (60% of the shorter's, at least four)
// No tie, no link: a document that reports a study does not pass every
// sentence in it. The study must be the document's own, by linkEvidence's rule
// (a design other than none reported or a narrative review, not inherited).
//
// An interpretation of its own results sits IN_DOCUMENT.step rungs below the
// own-result rung, for the inferential step. The firm-and-press discount
// (analyze.js: self-reported evidence one rung lower) applies after, as to any
// in-document rung.
//
// The design ceiling is not touched. analyze checks an interpretation's causal
// register and advice strength against what the design licenses (overreachOf)
// whatever rung it reaches here, so a survey of 200 people concluding about all
// workplaces still fails on overreach.
//
// Scaffolding (Kyle, Dec. 20): the general rule is that a claim is supported
// when the claims under it are supported, the tree Part 0 measures. This module
// is the one place that rule would replace: analyze asks it for a statement's
// in-document rung and its basis, and nothing else depends on how it decides.
// Rubric-invariant except for the rung it returns (the rubric's ladder).
// ─────────────────────────────────────────────────────────────────────────────

import { anchorsIn, sameFigure, contentStems } from './claims/anchors.js'

export const IN_DOCUMENT = {
  version: 1,
  // Every value and pattern PROVISIONAL — not ratified. Set Dec. 20, 2026.
  step: 1,                 // rungs an interpretation sits below the own-result rung (decided before the run; 0 measured beside it)
  functions: ['interpretation', 'other'],
  restateShare: 0.6,       // content words shared with an own-result statement, of the shorter's
  restateMin: 4,           // and at least this many
}

const NO_OWN_STUDY = new Set(['none-reported', 'narrative-review'])

// The study or its results, named. PROVISIONAL — not ratified.
const REFERENCE = new RegExp([
  String.raw`\b(?:our|this|the\s+present|the\s+current)\s+(?:study|survey|research|analysis|analyses|findings|results|data(?:set)?|sample|experiments?|evaluation|assessment|investigation|model(?:l?ing)?|simulations?|measurements?|interviews?|case\s+study|field\s+study|pilot|questionnaire)\b`,
  String.raw`\b(?:these|the\s+above|such)\s+(?:findings|results|data|outcomes|observations|measurements|estimates)\b`,
  String.raw`\b(?:this|our)\s+(?:report|paper|work)\s+(?:shows?|finds?|found|demonstrates?|suggests?|reveals?|indicates?|confirms?)\b`,
  String.raw`\bwe\s+(?:found|find|observed|observe|show|showed|shown|demonstrated?|identified|measured|recorded|estimated?|concluded?)\b`,
  String.raw`\b(?:respondents|participants|interviewees)\b`,
  String.raw`\bthe\s+(?:results|findings|data|analysis|survey|measurements)\s+(?:show|showed|shows|suggest|suggests|suggested|indicate|indicates|indicated|reveal|revealed|reveals|confirm|confirmed|demonstrate|demonstrated)\b`,
].join('|'), 'i')

/** Does the document report a study of its own? */
export function hasOwnStudy(design) {
  return !!design && !design.inherited && !NO_OWN_STUDY.has(design.design)
}

/**
 * What the document's own results state, once per document.
 * @param {{ design: object, statements: { text: string, function: string }[] }} input
 */
export function ownStudyContext({ design, statements }) {
  const own = hasOwnStudy(design)
  const results = own ? statements.filter((s) => s.function === 'own-result') : []
  return {
    own,
    figures: results.flatMap((s) => anchorsIn(s.text)),
    stems: results.map((s) => new Set(contentStems(s.text))).filter((s) => s.size >= IN_DOCUMENT.restateMin),
  }
}

// Which tie links a statement to the own study, if any.
function tieOf(text, ctx) {
  if (REFERENCE.test(text)) return 'reference'
  if (ctx.figures.length) {
    const mine = anchorsIn(text)
    if (mine.some((a) => ctx.figures.some((b) => sameFigure(a, b)))) return 'figure'
  }
  if (ctx.stems.length) {
    const mine = new Set(contentStems(text))
    if (mine.size >= IN_DOCUMENT.restateMin) {
      for (const theirs of ctx.stems) {
        let shared = 0
        for (const w of mine) if (theirs.has(w)) shared++
        if (shared >= IN_DOCUMENT.restateMin && shared >= IN_DOCUMENT.restateShare * Math.min(mine.size, theirs.size)) return 'restatement'
      }
    }
  }
  return null
}

/**
 * The in-document rung a statement reaches, and why.
 * @param {{ text: string, function: string, ownStudyLink: boolean }} statement
 * @param {ReturnType<typeof ownStudyContext>} ctx
 * @param {{ ladder: object[], ownResultRung: string }} rubric
 * @param {{ step?: number }} [options]  step: the harness's override of IN_DOCUMENT.step (never the app)
 * @returns {{ rung: string|null, basis: string|null }}
 */
export function inDocumentSupport(statement, ctx, rubric, options = {}) {
  if (statement.function === 'own-result') return { rung: rubric.ownResultRung, basis: 'own-result' }
  if (statement.ownStudyLink) return { rung: rubric.ownResultRung, basis: 'own-study-link' }
  if (!ctx.own || !IN_DOCUMENT.functions.includes(statement.function)) return { rung: null, basis: null }
  const tie = tieOf(statement.text, ctx)
  if (!tie) return { rung: null, basis: null }
  const step = options.step ?? IN_DOCUMENT.step
  const top = rubric.ladder.find((r) => r.key === rubric.ownResultRung)
  const below = [...rubric.ladder].sort((a, b) => b.rank - a.rank).find((r) => r.rank <= top.rank - step) || top
  return { rung: below.key, basis: tie }
}
