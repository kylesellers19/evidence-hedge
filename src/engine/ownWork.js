// ─────────────────────────────────────────────────────────────────────────────
// What a report says about its own work (no-verdict change set, Dec. 23, 2026;
// not disclosure.js, which reads a stated absence of evidence in one claim;
// the reader the validity battery tested as Track E5, docs/validity on branch
// validity-battery). It reads the document and changes nothing in the result.
//
// Nine items, each with the sentences that state it:
//   who     who did the work
//   how     how the work was done
//   howMany how many were studied
//   whom    who or what was studied
//   when    when the work was done
//   paid    who paid for it
//   asked   what was asked or measured
//   limits  the limits it states
//   checked whether anyone checked the work, or that no one did (added
//           Dec. 26, 2026; not one of the battery's eight: docs/outside-check.md)
//
// Basis: AACODS, the grey-literature checklist (authority, accuracy, coverage,
// objectivity, date, significance; Tyndall, 2010), and the disclosure items of
// the American Association for Public Opinion Research's Transparency
// Initiative. The cue lists are written from those items' definitions; none
// was chosen from a document the battery tested.
//
// The items are never summed and never rolled into one answer: counted as one
// yes or no, the reading followed a report's length (the battery's E5). An
// item "not found" means no sentence matched a cue; the report may state it in
// words these lists lack. It never says whether a claim is true.
// ─────────────────────────────────────────────────────────────────────────────
import { segmentDocument } from './measure/segment.js'
import { splitSentences, HEADING_MAX_WORDS } from './extractClaims.js'

const MONTH = '(?:January|February|March|April|May|June|July|August|September|October|November|December|Jan\\.?|Feb\\.?|Mar\\.?|Apr\\.?|Jun\\.?|Jul\\.?|Aug\\.?|Sept?\\.?|Oct\\.?|Nov\\.?|Dec\\.?|spring|summer|fall|autumn|winter|Q[1-4]|(?:19|20)\\d\\d)'
const APPROX = '(?:more\\s+than\\s+|over\\s+|nearly\\s+|approximately\\s+|about\\s+|some\\s+|almost\\s+)?'
const UNITS = '(?:respondents|participants|interviews|interviewees|responses|executives|employees|workers|professionals|firms|companies|organi[sz]ations|households|consumers|adults|leaders|buildings|projects|properties|offices|sites|patients|students|teachers|schools|hospitals|homes|cities|occupants|tenants|owners|architects|engineers|contractors|developers|investors|managers|people|individuals|members|residents)'
const DID = '(?:surveyed|interviewed|analy[sz]ed|polled|collected|measured|monitored|reviewed|model(?:l)?ed|simulated|sampled|tracked|examined|compared|studied|tested|benchmarked|audited|assessed|evaluated)'

const CHECKED_NOUN = '(?:reports?|study|paper|publication|document|draft|manuscript|findings|results|methods|methodology|guide|guidance|article|survey|white\\s+paper|analysis|data)'
const NOT_ETHICS = '(?![^.]{0,90}\\b(?:institutional\\s+review|IRB|ethics?|ethical)\\b)'

// PROVISIONAL — not ratified: each item's cues (regular expressions, case ignored).
export const OWN_WORK_CUES = {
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
  // Each cue ties the check to this document: its own noun, a reviewers' list
  // or byline, thanks to its reviewers, its journal, or a line saying its data
  // was not verified. Not an ethics board's approval. docs/outside-check.md.
  checked: [
    `^\\W*(?:(?:peer|technical|external|independent|expert|scientific)[\\s-]+)?reviewers?\\s*(?::|\\.{3,}|$)`,
    `^\\W*(?:(?:peer|technically|externally|independently)[\\s-]+)?(?:reviewed|verified)\\s+by\\s*:`, `^\\W*checked\\s+by\\s*:\\s*(?!checker)\\w`,
    `\\b(?:this|the|our|these)\\s+(?:[\\w’'-]+\\s+){0,2}${CHECKED_NOUN}\\s+(?:has|have|was|were|is|are)\\s+(?:(?:not|also|been|then|further|independently|externally|formally|technically)\\s+){0,3}(?:peer[- ]reviewed|(?:reviewed|verified|validated|audited|assured|checked|vetted)\\s+(?:and\\s+\\w+\\s+)?by)\\b${NOT_ETHICS}`,
    `\\bjournals?\\b[^.]{0,90}\\b(?:is|are)\\s+(?:an?\\s+)?(?:(?:fully|externally|double|blind|scholarly|international)[\\s,-]+){0,3}peer[- ]review`, `\\b(?:papers|articles)\\s+published\\s+in\\b[^.]{0,60}\\bare\\s+peer[- ]review`,
    `\\b(?:thank\\w*|acknowledg\\w*|grateful\\w*|appreciation|gratitude)\\b[^.]{0,220}\\b(?:reviewers?|peer[- ]review\\w*|technical\\s+review|review(?:ed|ing)\\s+(?:this|the|earlier|early|drafts?))\\b`,
    `\\b(?:reviewers?|peer[- ]review\\w*)\\b[^.]{0,120}\\b(?:thank\\w*|acknowledg\\w*|this\\s+(?:report|study|paper|guide|publication|document))\\b(?![^.]{0,20}\\bjournal\\b)`,
    `\\b(?:information|data|report|figures|findings|materials?|sources|statements?)\\b[^.]{0,140}\\b(?:has|have|had|was|were|is|are)\\s+not\\s+(?:been\\s+)?(?:independently\\s+)?(?:checked|verified|audited)\\b`,
    `\\b(?:has|have|did)\\s+not\\s+(?:sought\\s+to\\s+)?(?:independently\\s+)?(?:verif(?:y|ied)|audit(?:ed)?|check(?:ed)?)\\s+(?:the|this|any|such|all)\\b[^.]{0,60}\\b(?:information|data|accuracy|figures)\\b`,
    `\\banonymous\\s+(?:peer\\s+)?reviewers?\\b`, `\\b(?:authors?|contributors?|editors?)\\s+(?:and\\s+)?(?:peer\\s+)?reviewers\\b`, `\\breviewers\\s+and\\s+contributors\\b`,
    `\\b(?:methods?|methodology|scenarios?|items|questionnaire|survey|instrument|report|findings|results)\\b[^.]{0,120}\\b(?:reviewed|validated|verified)\\s+by\\s+(?:an?\\s+|the\\s+|our\\s+)?(?:[\\w-]+\\s+){0,3}(?:steering\\s+group|advisory\\s+(?:group|board|panel|committee)|panel|experts)\\b${NOT_ETHICS}`,
    `\\b(?:following|after)\\s+(?:an?\\s+)?(?:(?:external|independent|technical)\\s+)?peer\\s+review\\b`,
    `\\bcritical(?:ly)?\\s+review(?:ed)?\\s+(?:panel|statement|by)\\b`,
    `\\bindependent\\s+(?:(?:limited|practitioner|auditor|accountant)[’'s]*\\s+)*assurance\\s+(?:report|statement|opinion)\\b`, `\\b(?:limited|reasonable)\\s+assurance\\s+(?:engagement|over|on|of|report|conclusion)\\b`,
  ],
}
export const ITEMS = Object.keys(OWN_WORK_CUES)
const RES = Object.fromEntries(ITEMS.map((k) => [k, OWN_WORK_CUES[k].map((src) => new RegExp(src, 'i'))]))

/** The page's label for each item, as the object of "It says …". */
export const ITEM_LABEL = {
  who: 'Who did the work', how: 'How the work was done', howMany: 'How many were studied', whom: 'Who or what was studied',
  when: 'When the work was done', paid: 'Who paid for it', asked: 'What was asked or measured', limits: 'The limits it states',
  checked: 'Whether the work was checked',
}

// PROVISIONAL — not ratified: sentences quoted under an item that is found.
export const OWN_WORK_QUOTES = 1

// A heading, as the sentence splitter sets one apart (extractClaims.js): a
// short line that does not end as a sentence does. A heading can match a cue
// ("Methodology"), and it counts toward the item being found, but it is not
// the sentence that says the thing: the quote is the first match that is a
// sentence. Only when every match is a heading is a heading quoted, and the
// item says so (headingOnly), so the page can.
const ENDS_AS_SENTENCE = /[.!?]["'”’)\]]*$/
export const isHeading = (s) => s.trim().split(/\s+/).length <= HEADING_MAX_WORDS && !ENDS_AS_SENTENCE.test(s.trim())

/**
 * @param {string} body  the document's body, as analyze() segments it
 * @param {string[]} [sentences]  the body's sentences, when already split
 * @returns {{ items: { key: string, label: string, found: boolean, count: number, quotes: string[], headingOnly: boolean }[], found: number, of: number }}
 */
export function ownWorkOf(body, sentences = splitSentences(body)) {
  const items = ITEMS.map((key) => {
    const hits = sentences.filter((s) => RES[key].some((re) => re.test(s)))
    const said = hits.filter((s) => !isHeading(s))
    const headingOnly = hits.length > 0 && said.length === 0
    return { key, label: ITEM_LABEL[key], found: hits.length > 0, count: hits.length, quotes: (headingOnly ? hits : said).slice(0, OWN_WORK_QUOTES), headingOnly }
  })
  return { items, found: items.filter((i) => i.found).length, of: items.length }
}

/** The same reading from a whole document, for callers outside analyze(). */
export const ownWorkOfDocument = (text) => ownWorkOf(segmentDocument(text).body)
