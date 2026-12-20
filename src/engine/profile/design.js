// ─────────────────────────────────────────────────────────────────────────────
// profileDesign(body, { provenance }) → what kind of study stands behind the text
//
//   design: rct | controlled-experiment | quasi-experimental | cohort-longitudinal |
//           repeated-cross-sectional | cross-sectional | pre-post-uncontrolled |
//           case-qualitative | modeling | systematic-review | narrative-review |
//           none-reported
//   evidence           the sentences that set it
//   inherited          a derivative document (press release, news, vendor page)
//                      inherits the design of the study it describes
//   selfDisclaimsCausality  limitation language that disclaims a causal reading
//   ceiling            the GRADE start-low ceiling: the strongest causal register
//                      and recommendation the design can license
//
// Never reads the reference list (the caller passes the body), and a design cue
// counts only in a sentence that frames the document's own study, cites no
// other work and does not deny it ("unlike an RCT"). Positive evidence only: a
// disclosed limitation never changes the design. Rubric-invariant.
//
// Attribution (attribution.js) feeds the frame: a sentence attributed
// own-current on a strong cue ("we surveyed", "our analysis", "Pew Research
// Center surveyed") always frames the document's own study and is never
// counted as a citation to other work; the publisher speaking of itself counts
// as first person for `inherited`.
// ─────────────────────────────────────────────────────────────────────────────

import { DESIGN_CUES, OWN_STUDY_FRAME, SELF_DISCLAIMER } from '../lexicons/design.js'
import { attributeSentence } from '../attribution.js'

export const DESIGNS = ['rct', 'controlled-experiment', 'quasi-experimental', 'cohort-longitudinal', 'repeated-cross-sectional', 'cross-sectional', 'pre-post-uncontrolled', 'case-qualitative', 'modeling', 'systematic-review', 'narrative-review', 'none-reported']

// GRADE start-low: randomized and controlled experiments can license direct
// causal language and strong advice; designs that adjust for or model
// confounding license conditional causal and weak advice; everything else
// licenses association and weak advice. PROVISIONAL — not ratified.
const STRONG = { maxRegister: 'direct-causal', maxRecommendation: 'strong' }
const MIDDLE = { maxRegister: 'conditional-causal', maxRecommendation: 'weak' }
const LOW = { maxRegister: 'correlational', maxRecommendation: 'weak' }
export const DESIGN_CEILINGS = {
  rct: STRONG, 'controlled-experiment': STRONG,
  'quasi-experimental': MIDDLE, 'cohort-longitudinal': MIDDLE, modeling: MIDDLE, 'systematic-review': MIDDLE,
  'repeated-cross-sectional': LOW, 'cross-sectional': LOW, 'pre-post-uncontrolled': LOW, 'case-qualitative': LOW,
  'narrative-review': LOW, 'none-reported': LOW,
}

// Tie order: the more specific design first.
export const PRECEDENCE = ['rct', 'controlled-experiment', 'quasi-experimental', 'cohort-longitudinal', 'repeated-cross-sectional', 'pre-post-uncontrolled', 'cross-sectional', 'systematic-review', 'case-qualitative', 'modeling', 'narrative-review']
const DERIVATIVE = new Set(['academic-press-office', 'news-outlet', 'trade-press', 'firm-vendor', 'individual'])
export const CITATION_DENSE_MIN = 15 // PROVISIONAL — not ratified (citations to others → narrative review)
const CUE_CAP = 3
export const BY_NAME_DESIGNS = new Set(['cross-sectional', 'repeated-cross-sectional', 'modeling'])

export const CUES = Object.fromEntries(Object.entries(DESIGN_CUES).map(([d, list]) => [d, list.map((src) => new RegExp(src, 'i'))]))
export const FRAME = new RegExp(OWN_STUDY_FRAME, 'i')
const FIRST_PERSON = /\b(?:we|our)\b/i
export const OTHER_WORK = /\(\s*[A-Z][\p{L}'’-]+(?:\s+(?:et\s+al\.?|and|&)\s*[A-Z]?[\p{L}'’-]*)?,?\s*(?:19|20)\d{2}[a-z]?\s*\)|\[\d+(?:[-,]\s*\d+)*\]|\bet\s+al\.?|\b[a-z]{3,}\d{1,3}(?:[,–-]\d{1,3})+\b/u
// A design named only to be denied ("does not provide a control … unlike an
// RCT") is not evidence for it. Design is read from positive evidence only, so
// disclosing what a study lacks never moves it to a stricter or looser class.
export const NEGATED_BEFORE = /(?:\b(?:not|no|never|without|unlike|rather\s+than|instead\s+of|lacks?|absence\s+of|nor|as\s+would\s+be|as\s+in\s+an?)\b|n't\b)[^.;]{0,110}$/i
const DISCLAIMERS = SELF_DISCLAIMER.map((src) => new RegExp(src, 'i'))
const sentencesOf = (t) => t.replace(/\s+/g, ' ').split(/(?<=[.!?])\s+(?=[A-Z0-9"“(])/)

/**
 * @param {string} body
 * @param {{ provenance?: string, references?: number, publisher?: string[] }} [options]
 *   publisher: names that identify the publisher (attribution.js publisherNames)
 */
export function profileDesign(body, { provenance = 'unknown', references = 0, publisher = [] } = {}) {
  const scores = {}
  const evidence = {}
  let firstPerson = false
  let otherCitations = 0
  const names = publisher.filter((n) => n && n.length > 2).map((n) => new RegExp(`\\b${n.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}(?:['’]s)?\\b`, 'i'))
  for (const s of sentencesOf(body || '')) {
    const a = attributeSentence(s, { publisher })
    const ownCurrent = a.label === 'own-current' && a.strength === 'strong'
    if (!ownCurrent && OTHER_WORK.test(s)) { otherCitations++; continue }
    // A sentence that names the publisher ("the Mortenson Construction Cost
    // Index", "Gensler's survey of 2,000 workers") reports the publisher's own
    // survey, index or model; a menu that names it and lists "Case Studies" does
    // not, so only those designs, in a sentence-sized span. PROVISIONAL — not ratified.
    const framed = ownCurrent || FRAME.test(s)
    const byName = !framed && s.split(/\s+/).length <= 60 && names.some((re) => re.test(s))
    if (!framed && !byName) continue
    const firstParty = FIRST_PERSON.test(s) || (ownCurrent && a.cues.some((c) => c.cue === 'publisher-verb'))
    for (const [design, res] of Object.entries(CUES)) {
      if (byName && !BY_NAME_DESIGNS.has(design)) continue
      const m = res.map((re) => s.match(re)).find((x) => x && !NEGATED_BEFORE.test(s.slice(0, x.index)))
      if (!m) continue
      if ((scores[design] || 0) >= CUE_CAP) continue
      scores[design] = (scores[design] || 0) + 1
      ;(evidence[design] ||= []).push({ signal: m[0], span: s.slice(0, 200) })
      if (firstParty) firstPerson = true
    }
  }

  let design = 'none-reported'
  const ranked = PRECEDENCE.filter((d) => scores[d]).sort((a, b) => scores[b] - scores[a] || PRECEDENCE.indexOf(a) - PRECEDENCE.indexOf(b))
  if (ranked.length) design = ranked[0]
  else if (otherCitations + references >= CITATION_DENSE_MIN) {
    design = 'narrative-review'
    evidence[design] = [{ signal: 'cites other work, reports no study of its own', span: `${otherCitations} citing sentences, ${references} reference entries` }]
  }

  const disclaimers = DISCLAIMERS.map((re) => (body || '').match(re)?.[0]).filter(Boolean)
  return {
    design,
    evidence: evidence[design] || [],
    inherited: design !== 'none-reported' && DERIVATIVE.has(provenance) && !firstPerson,
    selfDisclaimsCausality: disclaimers.length > 0,
    disclaimerEvidence: disclaimers.slice(0, 3),
    ceiling: DESIGN_CEILINGS[design],
    scores,
  }
}
