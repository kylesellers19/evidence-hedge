// ─────────────────────────────────────────────────────────────────────────────
// Part A of the claim-unit change set: every sentence sorted four ways.
//
//   claim          a reader could ask "how do you know?" and an answer could exist
//   not_a_claim    nothing to defend: headings, captions, chart and axis labels,
//                  navigation, definitions, scope statements, quotations
//                  attributed to someone else
//   prescriptive   a recommendation: in the claim set, eligible for salience,
//                  judged against the study design for overreach, exempt from
//                  the evidence ceiling (aggregation reads this)
//   unsupportable  proposition-shaped, but no observation could settle it
//                  (lexicons/unsupportable.js)
//
// The sort runs AFTER every sentence is judged, on the sentences analyze()
// already extracted, and reads only what measurement and judgment produced
// (function, attribution, recommendation strength) plus the text. It never
// changes a tier, a rung, a flag or the set of sentences judged (acceptance
// standard 1). Sentences extraction drops before judgment are not_a_claim,
// under the rule that dropped them (analyze() records them as offsets).
//
// sortRule says which rule decided, so every outcome can be measured against
// Kyle's labels (gold set 1). Rubric-invariant.
// ─────────────────────────────────────────────────────────────────────────────

import { CONSEQUENCE, POSSIBILITY, ADMITTED_ABSENCE } from '../lexicons/unsupportable.js'
import { PLATITUDES } from '../lexicons/platitudes.js'
import { EXPLICIT_ABSENCE } from '../disclosure.js'
import { SAMPLE_REF } from '../lexicons/claim-record.js'
import { phraseRe } from '../signals/util.js'

export const SORTS = ['claim', 'not_a_claim', 'prescriptive', 'unsupportable']

const words = (list) => new RegExp(`\\b(?:${list.join('|')})\\b`, 'i')
const CONSEQUENCE_RE = words(CONSEQUENCE)
const POSSIBILITY_RE = words(POSSIBILITY)
const ADMITTED_RE = ADMITTED_ABSENCE.map((src) => new RegExp(src, 'i'))
const PLATITUDE_RES = PLATITUDES.map((p) => phraseRe(p))

// ── The five anchors: any one makes a sentence settleable ───────────────────
// PROVISIONAL — not ratified (each pattern).
const NUMBER_WORDS = '(?:two|three|four|five|six|seven|eight|nine|ten|eleven|twelve|twenty|thirty|forty|fifty|hundred|hundreds|thousand|thousands|million|millions|billion|billions|dozen|dozens|half|third|thirds|quarter|quarters|majority|minority|double[sd]?|doubling|triple[sd]?|tripling|twice|percent|per\\s+cent)'
// The study's own sample, or a named group of the publisher's (any case).
const POPULATION_GROUP = new RegExp(`${SAMPLE_REF}|\\b(?:our|their|its)\\s+(?:clients|employees|staff|members|customers|projects|offices|buildings|portfolio|sites|teams|students|patients|residents|tenants|users)\\b`, 'i')
// A group in a named place: a capitalized place after "in", "across" or
// "throughout", mid-sentence (case-sensitive, so "in the office" is not one).
const POPULATION_PLACE = /\S\s+(?:in|across|throughout)\s+(?:the\s+)?(?:U\.?S\.?A?|UK|U\.K\.|EU|E\.U\.|[A-Z][a-z]{2,})\b/
export const ANCHORS = {
  // A quantity: a figure, a number word, a fraction or a multiple.
  quantity: new RegExp(`\\d|\\b${NUMBER_WORDS}\\b`, 'i'),
  // A bounded population: the study's own sample, a named group of the
  // publisher's, or a group in a named place.
  population: {
    test: (t) => POPULATION_GROUP.test(t) || POPULATION_PLACE.test(t),
  },
  // A time bound: a year (a figure, so quantity catches it too), a period, a date.
  time: /\b(?:since|until|between|during|by\s+the\s+end\s+of|over\s+the\s+(?:past|last|next|coming)|in\s+the\s+(?:past|last|next|coming)|last|next|this|each|every|per)\s+(?:\w+\s+)?(?:years?|decades?|quarters?|months?|weeks?|days?|century|season|fiscal)\b|\b(?:annually|yearly|quarterly|monthly|weekly|daily|year[- ](?:over|on)[- ]year|to\s+date|so\s+far)\b|\b(?:January|February|March|April|June|July|August|September|October|November|December)\b/i,
  // A stated method: the kind of study, measurement or data behind it.
  method: /\b(?:survey(?:s|ed)?|poll(?:s|ed)?|stud(?:y|ies|ied)|analy[sz](?:is|es|ed)|measur(?:ed|ement|ements)|data(?:set)?|interview(?:s|ed)?|experiments?|experimental|trials?|model(?:s|ed|led|ing|ling)|simulat(?:ed|ion|ions)|observ(?:ed|ation|ations)|audit(?:s|ed)?|monitor(?:ed|ing)|sampl(?:e|es|ed|ing)|regression|evaluat(?:ed|ion|ions)|assess(?:ed|ment|ments)|benchmark(?:s|ed|ing)?)\b/i,
  // A comparison class: what it is more, less or better than.
  comparison: /\b(?:than|compared|comparison|relative\s+to|versus|vs\.?|baseline|outperform\w*|underperform\w*|above\s+average|below\s+average|on\s+average)\b/i,
}

/** Which anchors a sentence carries. */
export function anchorsOf(text) {
  return Object.keys(ANCHORS).filter((k) => ANCHORS[k].test(text))
}

/** Disclosed absence: evidence that could exist and is admitted missing. */
export function isAdmittedAbsence(text) {
  return EXPLICIT_ABSENCE.test(text) || ADMITTED_RE.some((re) => re.test(text))
}

// ── not_a_claim among judged sentences ──────────────────────────────────────
// PROVISIONAL — not ratified (each pattern).
const DEFINITION = [
  /\b(?:is|are)\s+(?:defined|understood|described)\s+(?:here\s+|in\s+this\s+(?:report|study|paper|survey|guide)\s+)?as\b/i,
  /\bwe\s+(?:define|use\s+the\s+term|mean\s+by)\b/i,
  /^(?:the\s+term\s+\S+|["“‘][^"”’]{2,60}["”’])\s+(?:refers\s+to|means|describes|denotes)\b/i,
  /^[A-Z][\w-]*(?:\s+[\w-]+){0,4}\s+(?:refers\s+to|denotes)\b/,
  /\bhereafter(?:,)?\s+(?:referred\s+to\s+as|called)\b|\(hereafter[^)]{1,60}\)/i,
  /^by\s+[\w\s'’-]{2,40},?\s+we\s+mean\b/i,
]
const SCOPE = [
  /^(?:this|the|our)\s+(?:report|study|analysis|survey|paper|research|review|guide|document|white\s?paper)\s+(?:does|do|did|will)\s+not\s+(?:address|cover|consider|discuss|include|attempt|seek|aim|cover|deal\s+with)\b/i,
  /\b(?:is|are|falls?|fell|lies?)\s+(?:outside|beyond)\s+(?:the\s+)?scope\b/i,
  /^for\s+the\s+purposes?\s+of\s+this\s+(?:report|study|analysis|survey|paper|guide|document)\b/i,
  /^(?:this|the|our)\s+(?:report|study|analysis|survey|paper|research|review)\s+(?:is|was)\s+(?:limited|restricted|confined)\s+to\b/i,
]

// A quotation attributed to someone else: reported speech the attribution
// stage read with a speaker or with confidence. The speaker's claim, not the
// document's. A firm's own staff quoted in its report are read the same way:
// the attribution stage does not know who a speaker works for.
function isQuotation(c) {
  const a = c.attribution
  return !!a && a.label === 'quoted' && (a.confidence === 'high' || !!a.speaker)
}

/**
 * Sort one judged sentence.
 * @param {{ text:string, function?:string, attribution?:{label:string, confidence?:string, speaker?:string} }} c
 * @returns {{ sort: 'claim'|'not_a_claim'|'prescriptive'|'unsupportable', rule: string|null, anchors: string[] }}
 */
export function sortSentence(c) {
  const t = c.text
  const anchors = anchorsOf(t)
  if (isQuotation(c)) return { sort: 'not_a_claim', rule: 'quotation', anchors }
  if (DEFINITION.some((re) => re.test(t))) return { sort: 'not_a_claim', rule: 'definition', anchors }
  if (SCOPE.some((re) => re.test(t))) return { sort: 'not_a_claim', rule: 'scope', anchors }
  if (c.function === 'recommendation') return { sort: 'prescriptive', rule: 'recommendation', anchors }
  // A platitude's own words ("now more than ever") are not an anchor: the
  // anchors are read on the sentence with its platitudes taken out.
  const platitude = PLATITUDE_RES.some((re) => re.test(t))
  const bare = platitude ? anchorsOf(PLATITUDE_RES.reduce((x, re) => x.replace(new RegExp(re.source, 'gi'), ' '), t)) : anchors
  if (bare.length === 0) {
    const consequence = CONSEQUENCE_RE.test(t)
    const possibility = POSSIBILITY_RE.test(t)
    if (platitude || consequence || possibility) {
      // Disclosed absence holds the line: it stays a claim, and says why.
      if (isAdmittedAbsence(t)) return { sort: 'claim', rule: 'admitted-absence', anchors }
      return { sort: 'unsupportable', rule: platitude ? 'platitude' : consequence ? 'consequence' : 'possibility', anchors }
    }
  }
  return { sort: 'claim', rule: null, anchors }
}

/** Counts by sort, over the judged sentences and the dropped ones. */
export function sortCounts(claims, dropped = []) {
  const out = Object.fromEntries(SORTS.map((s) => [s, 0]))
  for (const c of claims) out[c.sort] = (out[c.sort] || 0) + 1
  out.not_a_claim += dropped.length
  return out
}
