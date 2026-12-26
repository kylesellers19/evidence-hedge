// ─────────────────────────────────────────────────────────────────────────────
// Step 1 — extractClaims(text, extraction) → Claim[]
//
// Splits prose into candidate sentences, detects rubric-agnostic citation tokens
// (a `[1]` is a `[1]` regardless of document type — RANKING those tokens into an
// evidence grade is the ladder's job, in gradeEvidence), and keeps only lines
// assertive/declarative enough to clear the shared extraction sensitivity.
// Reference entries, affiliations, correspondence, dates, licence lines and
// contributor blocks are dropped (measure/segment.js); `onDrop` receives each.
// ─────────────────────────────────────────────────────────────────────────────

import { isDropped, demotionPenalty, isTitleCaseHeading, classifyNonClaim, FINITE_VERB as PROBE_VERB } from './nonClaimFilter.js'
import { nonClaimRule, sectionOpenedBy, isAffiliationBlock } from './measure/segment.js'
import { escapeRe } from './signals/util.js'

/** @typedef {import('./types.js').ExtractionConfig} ExtractionConfig */
/** @typedef {import('./types.js').Citation} Citation */

// Sentence splitter — breaks on .!? followed by whitespace + a capital/quote,
// while leaving common abbreviations intact. A short paragraph that neither
// ends a sentence nor leads into the next (a heading, a label, a cover line)
// also ends at its paragraph break, so it never runs into the sentence below
// it; a next paragraph that starts in lower case still continues it.
// A block of author affiliations stands apart from the text on both sides,
// whatever its length (measure/segment.js).
const ABBREV = /\b(?:e\.g|i\.e|vs|etc|al|Dr|Mr|Mrs|Ms|Inc|Ltd|Corp|Fig|No|pp|cf)\.$/i
// "U.S." (U.K., U.N.) can end a sentence or sit inside a name, so it is not in
// ABBREV: "across the U.S. The market …" is two sentences, "the U.S. Census
// Bureau" is one name. It rejoins what follows when that opens with the name of
// a public body, or when nothing but "The U.S." or "According to the U.S."
// stands before it, which is no sentence. A word that can also open a sentence
// of its own (Congress, EPA) rejoins unless the country closes a phrase of
// place ("in the U.S."). Read from what follows "U.S." in the cached firm
// reports, Dec. 26, 2026. PROVISIONAL — not ratified.
const COUNTRY_END = /\b(?:U\.\s?S|U\.\s?K|U\.\s?N)\.$/
const COUNTRY_ALONE = /^["'“(›•]*(?:(?:according\s+to|per|source:)\s+)?(?:the\s+)?U\.\s?[SKN]\.$/i
const COUNTRY_OF_PLACE = /\b(?:in|across|throughout|within|around|outside|over|to|from)\s+the\s+(?:\w+\s+)?U\.\s?[SKN]\.$/i
const PUBLIC_BODY = new RegExp('^(?:' + [
  'Departments?\\b', 'Dept\\b', 'Bureau\\s+of\\b', 'Census\\b', 'Office\\s+(?:of|for)\\b', 'Environmental\\s+Protection\\b',
  'Energy\\s+(?:Information|Department|Administration)\\b', 'General\\s+(?:Services|Accounting)\\b', 'Government\\s+Accountability\\b',
  'Geological\\s+Survey\\b', 'Green\\s+Building\\s+Council\\b', 'Chamber\\s+of\\b', 'Army\\b', 'Navy\\b', 'Air\\s+Force\\b', 'Marine\\s+Corps\\b', 'Coast\\s+Guard\\b',
  'Senate\\b', 'House\\s+of\\b', 'Supreme\\s+Court\\b', 'Treasury\\b', 'Postal\\s+Service\\b', 'Forest\\s+Service\\b', 'Fish\\s+(?:and|&)\\s+Wildlife\\b',
  'Food\\s+and\\s+Drug\\b', 'Federal\\s+(?:Reserve|Highway|Transit|Aviation|Railroad|Emergency|Energy|Housing|Trade)\\b', 'Customs\\s+(?:and|&)\\b',
  'Small\\s+Business\\s+Administration\\b', 'Securities\\s+and\\s+Exchange\\b', 'National\\s+(?:Institutes?|Library|Park|Oceanic|Science|Renewable|Weather|Center|Highway)\\b',
  'Centers\\s+for\\s+Disease\\b', 'Access\\s+Board\\b', 'Global\\s+Change\\b', 'International\\s+Trade\\b', 'Surgeon\\s+General\\b',
  'Environment\\s+Programme\\b', 'Sustainable\\s+Development\\s+Goals\\b',
].join('|') + ')', 'i')
const PUBLIC_BODY_OR_OPENER = /^(?:Congress(?:ional)?|Government|EPA|DOE|DOT|GSA|HUD|FDA|CDC|EIA|USDA)\b/i
const endsInsideName = (before, after) => COUNTRY_END.test(before) && (
  PUBLIC_BODY.test(after)
  || (COUNTRY_ALONE.test(before) && /^[A-Z]/.test(after))
  || (PUBLIC_BODY_OR_OPENER.test(after) && !COUNTRY_OF_PLACE.test(before)))
export const HEADING_MAX_WORDS = 12 // PROVISIONAL — not ratified
const ENDS_OR_LEADS_ON = /[.!?:;,]["'”’)]?$/

export function splitSentences(text) {
  const paras = text.split(/\n\s*\n/).map((p) => p.replace(/\s+/g, ' ').trim()).filter(Boolean)
  const blocks = []
  let open = []
  paras.forEach((p, i) => {
    const next = paras[i + 1]
    const breaks = next && !/^\p{Ll}/u.test(next) && !ENDS_OR_LEADS_ON.test(p)
    const affiliations = breaks && isAffiliationBlock(p)
    if (affiliations && open.length) {
      blocks.push(open.join(' '))
      open = []
    }
    open.push(p)
    if (affiliations || (breaks && p.split(' ').length <= HEADING_MAX_WORDS)) {
      blocks.push(open.join(' '))
      open = []
    }
  })
  if (open.length) blocks.push(open.join(' '))
  return blocks.flatMap(splitBlock)
}

function splitBlock(text) {
  const rough = text
    // A superscript marker may follow the stop ("jobs.¹ The …").
    .split(/(?<=[.!?](?:[⁰¹²³⁴⁵⁶⁷⁸⁹]+(?:[,–-][⁰¹²³⁴⁵⁶⁷⁸⁹]+)*)?)\s+(?=["'“(]?[A-Z0-9])/)
  // Re-join fragments that split on a known abbreviation.
  const out = []
  for (const frag of rough) {
    if (out.length && (ABBREV.test(out[out.length - 1]) || endsInsideName(out[out.length - 1], frag))) {
      out[out.length - 1] += ' ' + frag
    } else {
      out.push(frag)
    }
  }
  return out.map(s => s.trim()).filter(Boolean)
}

// Rubric-agnostic citation detectors. Order matters only for labelling.
const CITATION_PATTERNS = [
  { type: 'doi',         re: /\b(?:doi:\s*)?10\.\d{4,}\/\S+|doi\.org\/\S+/gi },
  { type: 'url',         re: /https?:\/\/[^\s)]+/gi },
  // "[3]", "[3, 5]", "[3-10]", and as some PDFs set them, "[ 73 ]", "[ 3 – 10 ]".
  { type: 'numeric',     re: /\[\s*\d+(?:\s*[-–—,]\s*\d+)*\s*\]/g },
  // "(Allen 2016)", "(Allen et al. 2016)", "(Allen & Ma, 2016; Satish et al. 2012)"
  { type: 'author-year', re: /\([A-Z][\p{L}.'’-]+(?:\s+(?:et al\.?|and|&)(?:\s+[A-Z][\p{L}.'’-]+)?)?,?\s*(?:19|20)\d{2}[a-z]?(?:[;,][^()]{0,120})?\)/gu },
  { type: 'year',        re: /\((?:19|20)\d{2}[a-z]?\)/g },
  // Attribution phrases that signal a cited source even without a formal ref.
  { type: 'phrase',      re: /\b(?:according to|cited in|as reported by|per the|source:|published in|data from|drawn from|based on (?:a|the|our)|et al\.?)\b[^.;]*/gi },
  // A named organization reporting it ("Reuters notes", "the EIA projects",
  // "a study by the National Renewable Energy Lab", "the latest CBRE figures
  // show"): an attribution, as "according to" is. Generic subjects ("research
  // shows", "experts say") name no one. PROVISIONAL — not ratified.
  { type: 'phrase',      re: /\b(?:(?:a|an|the)\s+(?:\d{4}\s+)?(?:study|report|survey|analysis|review|paper|forecast|outlook)\s+(?:by|from)\s+(?:the\s+)?[A-Z][\w&.'’-]*(?:\s+(?:of|for|and|&|on)?\s*[A-Z][\w&.'’-]*){0,6}|(?:the\s+latest\s+)?(?:(?:the\s+)?[A-Z]{2,8}|[A-Z][a-z]+(?:\s+[A-Z][\w&.'’-]*){0,5})(?:['’]s)?\s+(?:\d{4}\s+)?(?:data|figures|statistics|estimates|survey|report|analysis|forecast|index)\s+(?:show|shows|showed|indicate|indicates|indicated|suggest|suggests|found|finds|put|puts|estimate|estimates|project|projects)|(?:(?:the\s+)?[A-Z]{2,8}|[A-Z][a-z]+(?:\s+[A-Z][\w&.'’-]*){0,5})\s+(?:reports?|reported|found|finds|estimates?|estimated|projects?|projected|forecasts?|forecasted|predicts?|predicted|notes?|noted|says|said)\b)[^.;]*/g },
]
// Subjects that name no one ("Research shows", "Experts say", "Studies found").
const GENERIC_SOURCE = /^(?:the\s+latest\s+)?(?:The\s+)?(?:Research|Data|Evidence|Studies|Study|Experts?|Analysts?|Science|History|Experience|Surveys?|Reports?|Analysis|It|This|That|One|Many|Most|Some|Others?|Everyone|People|Industry|Demand|Growth|Prices?|Costs?|Spending|Construction|Employment|Inflation|Activity|Output|Revenue|Sales|Investment|Management|Leadership|Everybody|Nobody|He|She|They|We|You|I)\b/

/** @returns {Citation[]} */
function detectCitations(sentence) {
  /** @type {Citation[]} */
  const found = []
  for (const { type, re } of CITATION_PATTERNS) {
    const matches = sentence.match(re)
    if (matches) for (const raw of matches) if (!GENERIC_SOURCE.test(raw.trim())) found.push({ type, raw: raw.trim() })
  }
  return found
}

// A line is "claim-like" if it reads as a declarative assertion rather than a
// question, heading, or fragment. Score is 0–1 and compared to sensitivity.
const FINITE_VERB = /\b(?:is|are|was|were|will|would|can|cannot|can't|does|do|did|has|have|had|shows?|proves?|demonstrates?|means?|results?|leads?|causes?|remains?|represents?|makes?|drives?|delivers?|ensures?|confirms?|suggests?|indicates?|reflects?)\b/i

// A label: no closing punctuation and no finite verb on either list. Once
// headings stop running into the sentence below them they stand alone, and so
// do chart labels, table rows and titles; none of them asserts anything.
// Journalism keeps its headlines, as it does for title-case headings.
// PROVISIONAL — not ratified.
export function isLabel(sentence) {
  const t = sentence.trim()
  return !/[.!?]["'”’)]?$/.test(t) && !FINITE_VERB.test(t) && !PROBE_VERB.test(t)
}

// A heading fused to the sentence it heads ("ADVANCED INDUSTRIES Within the
// team, …", "Market Overview The economy grew …"): the claim is the sentence.
// Two or more words in capitals, or a short run of capitalized words before a
// sentence's opening word, are the heading. A headline that stands alone is
// untouched (journalism weighs it as a claim); one fused to a sentence is an
// extraction defect under every standard. PROVISIONAL — not ratified.
const CAPS_HEADING = /^(?:[A-Z0-9][A-Z0-9&'’.,:/+–-]*\s+){2,}(?=[A-Z][a-z])/
const OPENER = '(?:The|A|An|In|On|At|Our|This|These|Those|We|It|Its|As|For|With|While|When|Over|After|Since|Despite|Although|According|By|From|Many|Most|Some|Today|Recent|Across|During|Each|Every|One|Two|Three)'
const TITLE_HEADING = new RegExp(`^(?:[A-Z][\\p{L}'’&-]*\\s+){2,5}(?=${OPENER}\\s)`, 'u')
export function stripHeadingPrefix(s) {
  let t = s.replace(CAPS_HEADING, '')
  const m = t.match(TITLE_HEADING)
  if (m && !/[.,;:]/.test(m[0])) t = t.slice(m[0].length)
  return t.length >= 20 && t !== s ? t : s
}

// The publisher describing itself ("About Arup …", "AECOM is a global
// infrastructure firm …"): the boilerplate block at a report's end, not part
// of its argument. PROVISIONAL — not ratified.
const SELF_NOUN = /\b(?:firm|company|consultancy|consultants?|provider|practice|contractor|builder|organi[sz]ation|leader|group|partnership|collective|business|agency|enterprise|network|studio|corporation|manufacturer|developer)s?\b/i
export function isSelfDescription(s, publisher = []) {
  const t = s.trim()
  return publisher.some((name) => {
    if (!name || name.length < 3) return false
    const n = escapeRe(name)
    if (new RegExp(`^about\\s+${n}\\b`, 'i').test(t)) return true
    return new RegExp(`^${n}(?:\\s*\\([^)]*\\))?,?\\s+(?:is|are|has been)\\s+(?:a|an|the|one of)\\b`, 'i').test(t) && SELF_NOUN.test(t.slice(0, 220))
  })
}

const METHOD_SUBHEADING = /\b(?:methods?|methodology|samples?|sampling|surveys?|panel|weights?|weighting|design|data|measures?|measurement|procedures?|analys[ie]s|questionnaires?|participants|respondents|fieldwork|interviews?|instruments?|recruitment|response\s+rates?|limitations|statistical|variables|coding|protocols?|materials|setting|dispositions|margin\s+of\s+error|appendix|topline|exposures?|simulations?|monitoring|apparatus|stimuli|calibration|instrumentation|chambers?|laborator(?:y|ies))\b/i

function claimLikelihood(sentence) {
  let score = 0.35
  const words = sentence.split(/\s+/).length
  if (FINITE_VERB.test(sentence)) score += 0.30
  if (/[.!]$/.test(sentence)) score += 0.10
  if (/\b\d/.test(sentence)) score += 0.10          // numbers read as factual
  if (words >= 6 && words <= 60) score += 0.15
  if (/\?$/.test(sentence)) score -= 0.6            // questions aren't claims
  if (/^[A-Z][A-Z\s]{4,}$/.test(sentence)) score -= 0.5 // ALL-CAPS heading
  if (words < 4) score -= 0.4
  return Math.max(0, Math.min(1, score))
}

/**
 * @param {string} text
 * @param {ExtractionConfig} extraction
 * @param {{ rubricId?: string, onDrop?: (sentence:string, rule:string, k:number) => void, publisher?: string[] }} [options]
 *   rubricId gates the journalism heading exemption; onDrop sees every sentence
 *   extraction drops, with the rule that dropped it and its index among the
 *   split sentences (the claim sort records them as not_a_claim; dropping is
 *   unchanged); publisher names the document's publisher, whose
 *   self-description is boilerplate
 * @returns {Array<{ id:number, k:number, text:string, citations:Citation[], section:string|null }>}
 */
export function extractClaims(text, extraction, options = {}) {
  const { rubricId, onDrop, publisher = [] } = options
  const sentences = splitSentences(text || '')
  const claims = []
  let id = 0
  let section = null
  const drop = (sentence, rule, k) => { if (onDrop) onDrop(sentence, rule, k) }
  for (const [k, whole] of sentences.entries()) {
    // Track the IMRaD section a claim sits in (headings are often too short to
    // be claims). A method section ends at any heading that does not name
    // method work: a firm report's "Methodology" or "Acknowledgements" up front
    // must not make the whole report a method section, whose sentences are
    // never judged, while a paper's "Sample design" or "Weighting" stays in it.
    // A heading stands alone (a label, a title-case line) or is fused to its
    // sentence's front. Engine cleanup, Nov. 2026. PROVISIONAL — not ratified.
    const sentence = stripHeadingPrefix(whole)
    const opened = sectionOpenedBy(whole)
    if (opened) section = opened
    else if (section === 'method' && (sentence !== whole || isLabel(whole) || isTitleCaseHeading(whole)) && !METHOD_SUBHEADING.test(whole.slice(0, whole.length - sentence.length) || whole)) section = null
    if (sentence.length < extraction.minClaimLength) { drop(sentence, 'short', k); continue }
    if (isSelfDescription(sentence, publisher)) { drop(sentence, 'self-description', k); continue }
    // Non-claim filter — DROP hard exclusions, then DEMOTE via the likelihood.
    if (isDropped(sentence)) { if (onDrop) drop(sentence, classifyNonClaim(sentence, rubricId).rule, k); continue }
    const rule = nonClaimRule(sentence)
    if (rule) { drop(sentence, rule, k); continue }
    if (rubricId !== 'journalism' && isLabel(sentence)) { drop(sentence, 'label', k); continue }
    const penalty = demotionPenalty(sentence, rubricId)
    const likelihood = claimLikelihood(sentence) - penalty
    if (likelihood < extraction.sensitivity) { if (onDrop) drop(sentence, penalty > 0 ? `low-likelihood:${classifyNonClaim(sentence, rubricId).rule}` : 'low-likelihood', k); continue }
    // `sentence` keeps the body sentence a claim came from (its text may have
    // lost a fused heading), so attribution can find it in the body. `k` is its
    // index among the split sentences.
    claims.push({ id: id++, k, text: sentence, sentence: whole, citations: detectCitations(sentence), section })
  }
  return claims
}
