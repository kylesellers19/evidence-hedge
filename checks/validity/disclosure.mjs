// ─────────────────────────────────────────────────────────────────────────────
// Validity battery Track E5: what a report says about its own work. A reader
// that sits beside the engine and changes nothing in it.
//
// Eight items, each with the sentences that state it:
//   who     who did the work
//   how     how the work was done
//   howMany how many were studied
//   whom    who or what was studied
//   when    when the work was done
//   paid    who paid for it
//   asked   what was asked or measured
//   limits  what limits the report states
//
// Basis: AACODS, the grey-literature checklist (authority, accuracy, coverage,
// objectivity, date, significance; Tyndall, 2010), and the disclosure items of
// the American Association for Public Opinion Research's Transparency
// Initiative (who sponsored and who conducted the research, the population
// and how it was sampled, the dates, the sample size, the question wording,
// the mode, and the limits of the estimates). The cue lists below are written
// from those items' definitions; none was chosen from a document this session
// tested. Every list is PROVISIONAL — not ratified.
//
// The items are never summed: counting is not a score. The result is a state,
// "can be appraised" or "cannot be appraised", with what is stated and what
// is omitted. It never says whether a claim is true.
// ─────────────────────────────────────────────────────────────────────────────
import { segmentDocument } from '../../src/engine/measure/segment.js'
import { splitSentences } from '../../src/engine/extractClaims.js'

const MONTH = '(?:January|February|March|April|May|June|July|August|September|October|November|December|Jan\\.?|Feb\\.?|Mar\\.?|Apr\\.?|Jun\\.?|Jul\\.?|Aug\\.?|Sept?\\.?|Oct\\.?|Nov\\.?|Dec\\.?|spring|summer|fall|autumn|winter|Q[1-4]|(?:19|20)\\d\\d)'
const APPROX = '(?:more\\s+than\\s+|over\\s+|nearly\\s+|approximately\\s+|about\\s+|some\\s+|almost\\s+)?'
const UNITS = '(?:respondents|participants|interviews|interviewees|responses|executives|employees|workers|professionals|firms|companies|organi[sz]ations|households|consumers|adults|leaders|buildings|projects|properties|offices|sites|patients|students|teachers|schools|hospitals|homes|cities|occupants|tenants|owners|architects|engineers|contractors|developers|investors|managers|people|individuals|members|residents)'
const DID = '(?:surveyed|interviewed|analy[sz]ed|polled|collected|measured|monitored|reviewed|model(?:l)?ed|simulated|sampled|tracked|examined|compared|studied|tested|benchmarked|audited|assessed|evaluated)'

// PROVISIONAL — not ratified: each item's cues (regular expressions, case ignored).
export const DISCLOSURE_CUES = {
  who: [
    `\\b(?:conducted|carried\\s+out|fielded|prepared|authored|written|produced|researched|compiled|developed)\\s+by\\b`,
    `\\bin\\s+(?:partnership|collaboration|association|conjunction)\\s+with\\b`,
    `\\babout\\s+the\\s+authors?\\b`, `\\b(?:lead\\s+)?authors?\\s*:`, `\\bresearch\\s+team\\b`, `\\bprincipal\\s+investigators?\\b`,
  ],
  how: [
    `\\b(?:we|the\\s+(?:firm|team|researchers|authors|study|survey|research|report|analysis))\\s+(?:also\\s+)?${DID}\\b`,
    `\\b(?:online|telephone|phone|web(?:-based)?|in-person|face-to-face|mail|email|mobile)\\s+(?:survey|interviews?|poll|questionnaire|panel)\\b`,
    `\\b(?:survey|poll|study|research|analysis|fieldwork)\\s+(?:was|were)\\s+(?:conducted|fielded|carried\\s+out|administered|undertaken|performed)\\b`,
    `\\bmethodolog(?:y|ies|ical)\\b`, `\\bresearch\\s+(?:design|method|approach)\\b`, `\\bhow\\s+we\\s+did\\s+it\\b`, `\\babout\\s+(?:this|the)\\s+(?:research|study|survey|report|data|analysis)\\b`,
    `\\bdata\\s+(?:was|were|is|are)\\s+(?:collected|gathered|drawn|sourced|obtained|compiled|weighted)\\b`,
    `\\bbased\\s+on\\s+(?:a|an|the|our)\\s+(?:\\w+\\s+){0,2}(?:survey|poll|analysis|review|study|interviews?|sample|data\\s?set|data|case\\s+stud(?:y|ies)|focus\\s+groups?)\\s+of\\b`,
    `\\bfocus\\s+groups?\\b`, `\\b(?:random(?:ly)?|stratified|convenience|purposive|quota)\\s+(?:sampl\\w+|select\\w+|assign\\w+)\\b`, `\\bweighted\\s+(?:to|by)\\b`,
    `\\b(?:regression|statistical|quantitative|qualitative|thematic|content)\\s+analys[ie]s\\b`,
  ],
  howMany: [
    `\\bn\\s*=\\s*[\\d,]+`, `\\b(?:surveyed|interviewed|polled|sampled|analy[sz]ed|studied|reviewed)\\s+${APPROX}[\\d,]{2,}`,
    `\\b[\\d,]{2,}\\+?\\s+(?:[\\w-]+\\s+){0,3}${UNITS}\\b`,
    `\\b(?:sample|panel|survey|poll|base|dataset|data\\s+set)\\s+(?:size\\s+)?of\\s+${APPROX}[\\d,]{2,}`, `\\bresponse\\s+rate\\b`, `\\bsample\\s+size\\b`,
  ],
  whom: [
    `\\b(?:respondents|participants|interviewees|the\\s+sample|panelists)\\s+(?:were|was|included|comprised|represent(?:ed|s)?|came\\s+from|span(?:ned|s)?|work(?:ed)?\\s+in)\\b`,
    `\\b(?:survey|poll|study|sample|panel|interviews?|analysis)\\s+(?:of|with)\\s+${APPROX}(?:[\\d,]+\\s+)?(?:[\\w.-]+\\s+){0,4}${UNITS}\\b`,
    `\\bacross\\s+${APPROX}(?:\\d+|two|three|four|five|six|seven|eight|nine|ten|twelve)\\s+(?:countries|markets|cities|industries|sectors|regions|states|sites|firms|offices)\\b`,
    `\\b(?:nationally\\s+)?representative\\s+(?:sample|of)\\b`, `\\b(?:target\\s+)?population\\b`, `\\binclusion\\s+criteria\\b`, `\\bsampling\\s+frame\\b`,
  ],
  when: [
    `\\b(?:conducted|fielded|collected|surveyed|carried\\s+out|gathered|interviewed|undertaken|ran|administered)\\s+(?:[\\w,]+\\s+){0,6}(?:in|between|from|during|throughout|over)\\s+(?:the\\s+)?(?:(?:early|mid|late)[- ])?${MONTH}\\b`,
    `\\b(?:fieldwork|field\\s+work|data\\s+collection)\\s+(?:\\w+\\s+){0,4}(?:took\\s+place|ran|occurred|was\\s+conducted|dates?|period)\\b`,
    `\\bbetween\\s+${MONTH}\\s+(?:\\d{1,2},?\\s+)?(?:(?:19|20)\\d\\d\\s+)?(?:and|to|through|[–-])\\s+${MONTH}\\b`,
    `\\b(?:as\\s+of|data\\s+(?:as\\s+of|through|from))\\s+${MONTH}\\b`,
  ],
  paid: [
    `\\b(?:sponsored|funded|commissioned|underwritten|financed|paid\\s+for)\\s+by\\b`, `\\b(?:funding|financial\\s+support|grant)\\s+(?:was\\s+|is\\s+)?(?:provided|received|from|by)\\b`,
    `\\bon\\s+behalf\\s+of\\b`, `\\bconflicts?\\s+of\\s+interest\\b`, `\\bcompeting\\s+interests?\\b`, `\\bindependent(?:ly)?\\s+(?:research|conducted|funded|of)\\b`, `\\bsupported\\s+by\\s+(?:a\\s+)?(?:grant|funding)\\b`,
  ],
  asked: [
    `\\b(?:respondents|participants|interviewees|employees|executives|people|they|we)\\s+were\\s+asked\\b`, `\\bwe\\s+asked\\b`, `\\basked\\s+(?:respondents|participants|them|employees|executives|people|workers|leaders)\\b`,
    `\\bquestionnaire\\b`, `\\b(?:question|survey)\\s+(?:wording|items?|instrument|questions?)\\b`, `\\bmeasured\\s+(?:by|using|with|as|through|in|on)\\b`,
    `\\b(?:metrics?|indicators?|variables?|measures)\\s+(?:include|included|were|are|used)\\b`, `\\bon\\s+a\\s+(?:\\d+|five|seven|ten)[- ]point\\s+scale\\b`, `\\b(?:is|are|was|were)\\s+defined\\s+as\\b`, `\\bLikert\\b`,
  ],
  limits: [
    `\\blimitations?\\b`, `\\bmargin\\s+of\\s+(?:sampling\\s+)?error\\b`, `\\bnot\\s+(?:be\\s+)?(?:nationally\\s+|statistically\\s+|necessarily\\s+)?representative\\b`,
    `\\bshould\\s+be\\s+(?:interpreted|read|treated|viewed)\\s+with\\s+caution\\b`, `\\bcaveats?\\b`, `\\bself[- ]reported\\b`,
    `\\bmay\\s+not\\s+(?:be\\s+generali[sz]able|reflect|generali[sz]e|sum|add\\s+up|total)\\b`, `\\bsample\\s+(?:size\\s+)?(?:is|was)\\s+(?:small|limited)\\b`,
    `\\b(?:does|do|did)\\s+not\\s+(?:imply|establish|prove|demonstrate)\\s+caus`, `\\bconfidence\\s+(?:interval|level)\\b`, `\\bfurther\\s+(?:research|study)\\s+is\\s+needed\\b`,
  ],
}
export const ITEMS = Object.keys(DISCLOSURE_CUES)
export const ITEM_LABEL = { who: 'who did the work', how: 'how the work was done', howMany: 'how many were studied', whom: 'who or what was studied', when: 'when the work was done', paid: 'who paid for it', asked: 'what was asked or measured', limits: 'the limits it states' }
const RES = Object.fromEntries(ITEMS.map((k) => [k, DISCLOSURE_CUES[k].map((src) => new RegExp(src, 'i'))]))

// E1's heading probe: a short line that names a method section.
export const METHOD_HEADING = /^\s*(?:(?:appendix|annex)\s*(?:[A-Z0-9]+)?\s*[:.–-]?\s*)?(?:\d+(?:\.\d+)*\.?\s+)?(?:(?:research|survey|study|our|data\s+and|sample\s+and|notes?\s+on|technical|a\s+note\s+on)\s+)?(?:methodolog(?:y|ical\s+notes?)|methods?|approach(?:\s+and\s+methodology)?|about\s+(?:this|the|our)\s+(?:research|study|survey|report|data|analysis)|how\s+we\s+did\s+it|how\s+the\s+(?:research|study|survey)\s+was\s+(?:done|conducted)|survey\s+(?:design|details)|research\s+(?:design|approach)|data\s+sources?(?:\s+and\s+methods?)?|technical\s+(?:notes?|appendix))\s*:?\s*$/i
export const HEADING_MAX_WORDS = 8 // PROVISIONAL — not ratified

// The state. PROVISIONAL — not ratified: a report can be appraised when it says how the
// work was done and either how many were studied or who or what was studied.
export const canAppraise = (has) => has.how && (has.howMany || has.whom)

/** @param {string} text  the document as the site reads it */
export function disclosureOf(text) {
  const body = segmentDocument(text).body
  const sentences = splitSentences(body)
  const spans = Object.fromEntries(ITEMS.map((k) => [k, []]))
  sentences.forEach((s, i) => { for (const k of ITEMS) if (RES[k].some((re) => re.test(s))) spans[k].push(i) })
  const headings = body.split('\n').map((l) => l.trim()).filter((l) => l && l.split(/\s+/).length <= HEADING_MAX_WORDS && METHOD_HEADING.test(l))
  const has = Object.fromEntries(ITEMS.map((k) => [k, spans[k].length > 0]))
  const ok = canAppraise(has)
  return {
    has, spans, sentences,
    methodHeading: headings.length,
    figures: { percentages: (body.match(/\d+(?:\.\d+)?\s?(?:%|percent\b)/g) || []).length, numbers: (body.match(/\b\d[\d,]*(?:\.\d+)?\b/g) || []).length },
    state: ok ? 'can be appraised' : 'cannot be appraised',
    states: ITEMS.filter((k) => has[k]), omits: ITEMS.filter((k) => !has[k]),
  }
}
