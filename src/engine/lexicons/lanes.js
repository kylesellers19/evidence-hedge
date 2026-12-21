// ─────────────────────────────────────────────────────────────────────────────
// Claim-lane lexicons (claim-lanes Parts B, C and D; src/engine/lanes/).
// Lexicon and structure only: no model. Every list and weight here is
// PROVISIONAL — not ratified, and each is in docs/claim-lanes' ratification
// table.
//
// A lane says what sets a claim's limit:
//   academic    the study design (GRADE, the Oxford levels, CASP)
//   corporate   what the document discloses (AACODS)
//   marketing   the claim's own type sets the evidence it needs (the FTC's
//               substantiation doctrine, the Pfizer factors)
//   journalism  whether it is attributed (Trust Project signals)
// None of them says whether a claim is true: the lane layer never says whether a claim is true.
// ─────────────────────────────────────────────────────────────────────────────

// PROVISIONAL — not ratified.
export const LANES = ['academic', 'corporate', 'marketing', 'journalism']

// ── Part B: signals, per statement and its immediate context ────────────────

// Nouns that name a product or service.
const PRODUCT_NOUNS = '(?:products?|platforms?|services?|solutions?|software|systems?|tools?|offerings?|suite|apps?|applications?|technolog(?:y|ies)|programs?|methodolog(?:y|ies)|approach|team|experts|consultants|portfolio|package|toolkit|framework|designs?|design\\s+process|process|buildings?|projects?|spaces?|workplaces?|workspaces?|furniture|sensors?|devices?|materials?|equipment|fixtures?)'
// The document's own product or service named as a subject: "our platform",
// "our design team", "its software", or a trademark sign.
// PROVISIONAL — not ratified.
export const OWN_PRODUCT = `\\b(?:our|its)\\s+(?:[\\w-]+\\s+){0,2}?${PRODUCT_NOUNS}\\b|[™®]`
// "Acme's platform", "Acme software": the publisher's name before a product noun.
// PROVISIONAL — not ratified.
export const publisherProduct = (name) => `\\b${name}(?:['’]s)?\\s+(?:[\\w-]+\\s+){0,2}?${PRODUCT_NOUNS}\\b`
// The publisher itself as the subject of a benefit verb ("Acme helps clients…").
// PROVISIONAL — not ratified.
export const publisherSubject = (name) => `^(?:\\W*\\w+\\W+){0,2}?${name}(?:['’]s)?\\s+(?:[\\w-]+\\s+){0,1}?`
// What a product does for its buyer.
// PROVISIONAL — not ratified.
export const BENEFIT_VERB = '\\b(?:help(?:s|ed)?|improv(?:e|es|ed)|reduc(?:e|es|ed)|increas(?:e|es|ed)|boost(?:s|ed)?|deliver(?:s|ed)?|enabl(?:e|es|ed)|sav(?:e|es|ed)|ensur(?:e|es|ed)|protect(?:s|ed)?|optimi[sz](?:e|es|ed)|streamlin(?:e|es|ed)|transform(?:s|ed)?|enhanc(?:e|es|ed)|cuts?|eliminat(?:e|es|ed)|lower(?:s|ed)?|maximi[sz](?:e|es|ed)|minimi[sz](?:e|es|ed)|accelerat(?:e|es|ed)|empower(?:s|ed)?|guarantee(?:s|d)?|prevent(?:s|ed)?|drives?|unlock(?:s|ed)?|provid(?:e|es|ed)|support(?:s|ed)?|creat(?:e|es|ed)|lets?|allow(?:s|ed)?|makes?)\\b'
// The subject: at most this many words before the benefit verb.
// PROVISIONAL — not ratified.
export const SUBJECT_WORDS = 12

// An imperative call to action opening a sentence in the same paragraph.
// PROVISIONAL — not ratified.
export const CALL_TO_ACTION = '^\\W*(?:contact\\s+(?:us|our)|call\\s+(?:us|today|now)|email\\s+us|get\\s+in\\s+touch|reach\\s+out|request\\s+(?:a|your)\\s+(?:demo|quote|consultation|proposal|trial)|book\\s+(?:a|your)\\s+(?:demo|call|consultation|meeting)|schedule\\s+(?:a|your)\\s+(?:demo|call|consultation|meeting|visit)|sign\\s+up|subscribe|register\\s+(?:now|today|for)|get\\s+started|start\\s+(?:your|a)\\s+(?:free|trial)|try\\s+(?:it|us)\\s+(?:free|today|now)|learn\\s+more|find\\s+out\\s+(?:more|how)|talk\\s+to\\s+(?:us|our|an?)|speak\\s+(?:to|with)\\s+(?:us|our|an?)|visit\\s+(?:us|our)|discover\\s+how|see\\s+how|join\\s+(?:us|our|the)|download\\s+(?:now|our|the\\s+free))\\b'

// Promotional superlatives: praise with no measure in it (puffery's words).
// PROVISIONAL — not ratified.
export const PROMO_SUPERLATIVE = '\\bbest[- ]in[- ]class\\b|\\bworld[- ]class\\b|\\b(?:industry|market|sector)[- ]leading\\b|\\baward[- ]winning\\b|\\bunmatched\\b|\\bunparall?ell?ed\\b|\\bunrivall?ed\\b|\\bsecond\\s+to\\s+none\\b|\\bnumber\\s+one\\b|#\\s?1\\b|\\bpremier\\b|\\bstate[- ]of[- ]the[- ]art\\b|\\bcutting[- ]edge\\b|\\bleading[- ]edge\\b|\\bthe\\s+most\\s+(?:trusted|innovative|advanced|comprehensive|reliable|experienced|respected|complete|powerful)\\b|\\bthe\\s+best\\s+(?:solution|service|product|platform|team|choice|partner|value|option|people|talent|experience|quality|in\\s+the\\s+(?:business|industry))\\b|\\b(?:a|the)\\s+leading\\s+(?:global\\s+|international\\s+|national\\s+|independent\\s+)?(?:provider|firm|company|developer|supplier|manufacturer|platform|expert|authority|consultancy)\\b'
// A comparator makes a superlative a comparison, not puffery.
// PROVISIONAL — not ratified.
export const COMPARATOR = '\\bthan\\b|\\bcompared\\s+(?:to|with)\\b|\\bamong\\s+\\d|\\bof\\s+(?:all\\s+)?(?:the\\s+)?\\d+\\b|\\branked\\s+(?:by|in)\\b|\\baccording\\s+to\\b|\\bin\\s+(?:the|a)\\s+(?:19|20)\\d{2}\\s+(?:survey|ranking|study|report)\\b'
// Second-person address, outside a quotation.
// PROVISIONAL — not ratified.
export const SECOND_PERSON = '\\byou(?:r|rs|rself|rselves)?\\b|\\byou[’\']?(?:ll|re|ve|d)\\b'
// A performance claim against competitors nobody names.
// PROVISIONAL — not ratified.
export const UNNAMED_COMPARISON = '\\b(?:faster|better|cheaper|stronger|safer|smarter|easier|quicker|more\\s+(?:efficient|effective|reliable|accurate|affordable|durable|sustainable|productive)|less\\s+(?:expensive|costly|wasteful)|superior)\\s+(?:\\w+\\s+){0,3}?than\\s+(?:(?:other|traditional|conventional|competing|competitive|typical|standard|legacy|ordinary|leading)\\b|the\\s+competition\\b|(?:our\\s+)?competitors?\\b|alternatives?\\b|rivals?\\b|any\\s+other\\b)|\\boutperform(?:s|ed|ing)?\\s+(?:the\\s+)?(?:competition|competitors?|other|traditional|conventional|alternatives?|legacy|rivals?)\\b|\\b(?:compared|relative)\\s+(?:to|with)\\s+(?:traditional|conventional|other|competing|legacy|standard)\\s+(?:\\w+\\s+){0,2}?(?:methods?|approaches|products?|systems?|solutions?|tools?|providers?|firms?|platforms?)\\b'

// The words that bind a statement to a named party (journalism).
// PROVISIONAL — not ratified.
export const ATTRIBUTION_VERB = '\\b(?:said|says|told|tells|according\\s+to|reported|reports|found|finds|noted|notes|argued|argues|wrote|writes|explained|explains|warned|warns|estimated|estimates|predicted|predicts|concluded|concludes|stated|states|announced|announces|claimed|claims|added|adds|cautioned|believes|believed)\\b'
// The attribution cues that name another party (attribution.js).
// PROVISIONAL — not ratified.
export const NAMED_PARTY_CUES = ['named-source', 'according-to', 'study-by', 'published-in']
// The own-study cues that make a statement's subject the document's own study.
// PROVISIONAL — not ratified.
export const OWN_STUDY_CUES = ['first-person-verb', 'possessive-own', 'current-study', 'this-study', 'authors-verb', 'publisher-verb']
// The document lanes the corporate signal (a stated finding, no design
// anywhere) overrides: the academic rule needs a design, and corporate is the
// default where there is none. A journalism or marketing document keeps its
// own rule, which does not need one (session log D9). PROVISIONAL — not ratified.
export const NO_DESIGN_OVERRIDES = ['academic', 'corporate']
// The regions where a document reports and reads its own results.
// PROVISIONAL — not ratified.
export const RESULTS_REGIONS = ['results', 'discussion']

// How strongly each signal assigns its lane (noisy-or within a lane:
// 1 − Π(1 − w)). Stated defaults: no labeled set exists to fit them to, and
// none is made (session log D6). PROVISIONAL — not ratified.
export const SIGNAL_WEIGHTS = {
  'product-benefit': 0.6, // marketing: a named product or service as the subject of a benefit claim
  'promo-superlative': 0.5, // marketing: a promotional superlative with no comparator
  'unnamed-comparison': 0.4, // marketing: a performance claim against unnamed competitors
  'call-to-action': 0.3, // marketing: an imperative call to action in the same paragraph
  'second-person': 0.3, // marketing: the reader addressed as "you"
  'own-study-results': 0.8, // academic: the document's own study, in a results or discussion region
  'named-attribution': 0.7, // journalism: an attribution verb binds it to a named party
  'quoted-speaker': 0.7, // journalism: a quotation with a named speaker
  'no-design-finding': 0.6, // corporate: a stated finding in a document that describes no design anywhere
}
// Below this the document's lane (its prior) wins. Stated default; the share
// of claims assigned by signal is reported at 0.3 to 0.9 for information,
// never chosen from (session log D6). PROVISIONAL — not ratified.
export const LANE_CONFIDENCE_MIN = 0.5
// On a tie in confidence, the order that decides. PROVISIONAL — not ratified.
export const LANE_TIE_ORDER = ['marketing', 'journalism', 'academic', 'corporate']

// The document's lane from the standard it was held to (rubrics/hybrids.js).
// A promotional scenario (sponsored content, a vendor study, brand journalism,
// content marketing, a firm's release about a study) speaks for a seller.
// General web pages are grey literature, appraised as the corporate lane
// appraises (session log D7). PROVISIONAL — not ratified.
export const PRIOR_BY_STANDARD = { research: 'academic', corporate: 'corporate', journalism: 'journalism', general: 'corporate' }
// PROVISIONAL — not ratified.
export const PROMOTIONAL_PRIOR = 'marketing'

// ── Part C: marketing claim types ───────────────────────────────────────────

// "Studies show", "tests prove", "clinically proven": a claim that asserts a
// level of support. Named support that fixes a level (below) raises it.
// PROVISIONAL — not ratified.
export const ESTABLISHMENT = '\\b(?:studies|research|tests?|testing|trials?|data|science|evidence|experts?|engineers?|doctors?|scientists?|independent\\s+(?:tests?|studies|research|testing)|lab(?:oratory)?\\s+(?:tests?|testing|results))\\s+(?:\\w+\\s+){0,2}?(?:show|shows|showed|shown|prove|proves|proved|proven|confirm|confirms|confirmed|demonstrate|demonstrates|demonstrated|recommend|recommends|recommended|back|backs)\\b|\\b(?:clinically|scientifically|independently|laboratory|lab|third[- ]party)\\s+(?:proven|tested|validated|verified|certified|shown|backed)\\b|\\bproven\\s+to\\b|\\bscience[- ]backed\\b|\\bresearch[- ]backed\\b|\\bevidence[- ]based\\b'
// Named support that fixes the level the claim needs, on the claim scale.
// PROVISIONAL — not ratified.
export const ESTABLISHMENT_LEVELS = [
  ['\\bclinical(?:ly)?\\b|\\btrials?\\b|\\bdoctors?\\s+recommend', 'cause', 'randomized, controlled human testing'],
  ['\\bproven\\b|\\bprove[sd]?\\b|\\bscientifically\\b', 'cause', 'evidence that one thing causes the other'],
]

// A health or safety benefit: the outcome words.
// PROVISIONAL — not ratified.
export const HEALTH_SAFETY = '\\b(?:health(?:ier|y)?|well-?being|wellness|illness(?:es)?|diseases?|sick(?:ness)?|stress(?:ed)?|anxiety|depression|sleep|cognitive|cognition|immun(?:e|ity)|respiratory|asthma|allerg(?:y|ies|ens?)|cancer|mortality|injur(?:y|ies)|fatalit(?:y|ies)|safe(?:r|ty)?|hazard(?:s|ous)?|toxi(?:c|ns?)|pathogens?|virus(?:es)?|bacteria|infections?|air\\s+quality|indoor\\s+air|mental\\s+health|physical\\s+health|blood\\s+pressure|heart\\s+rate|cortisol|fatigue|ergonomic|musculoskeletal|pain|healing|recovery|patient\\s+outcomes?)\\b'
// An environmental benefit: the outcome words.
// PROVISIONAL — not ratified.
export const ENVIRONMENTAL = '\\b(?:carbon|emissions?|CO2|CO₂|greenhouse|GHGs?|net[- ]zero|carbon[- ]neutral|climate|sustainab(?:le|ility)|eco[- ]friendly|green(?:er)?|environment(?:al|ally)?|energy\\s+(?:use|consumption|efficiency|savings?|performance)|energy[- ]efficient|renewable|recycl(?:ed|able|ing)|compostable|biodegradable|waste|embodied|water\\s+(?:use|savings?|consumption)|LEED|BREEAM|low[- ]carbon|non[- ]toxic|biodiversity|resilien(?:t|ce))\\b'
// A general environmental benefit with no attribute named (Green Guides 260.4).
// PROVISIONAL — not ratified.
export const GENERAL_ENVIRONMENTAL = '\\b(?:eco[- ]friendly|green(?:er)?|sustainable|environmentally\\s+(?:friendly|responsible|sound|safe))\\b'
// A quantity: a figure the claim puts on its benefit.
// PROVISIONAL — not ratified.
export const QUANTITY = '\\b\\d[\\d,.]*\\s*(?:%|percent|x\\b|times\\b|fold\\b|hours?|days?|weeks?|months?|years?|minutes?|dollars|million|billion|kwh|tons?|tonnes?)|[$£€]\\s?\\d|\\b(?:double[sd]?|triple[sd]?|halve[sd]?|in\\s+half)\\b'
// General praise that asserts nothing measurable (puffery), besides PROMO_SUPERLATIVE.
// PROVISIONAL — not ratified.
export const PUFFERY_WORDS = `${PROMO_SUPERLATIVE}|\\b(?:exceptional|outstanding|unique|innovative|passionate|dedicated|committed\\s+to\\s+excellence|trusted|renowned|seamless|unbeatable|superb|incredible|amazing|remarkable|excellence|exemplary|visionary|pioneering|transformative)\\b`

// ── Part D: what the corporate lane records (AACODS, Tyndall 2010) ──────────
// Authority, Accuracy, Coverage, Objectivity, Date, Significance. Read from
// the document's words; Significance needs a reader's judgment and is not
// read. Recorded and shown in the reason; only Accuracy's stated method moves
// a claim's limit (session log D8). PROVISIONAL — not ratified.
export const AACODS = {
  // Authority: who is responsible, besides the publisher the profile knows.
  authority: '\\b(?:written\\s+by|authored\\s+by|prepared\\s+by|by\\s+[A-Z][a-z]+\\s+[A-Z][a-z]+|authors?:|contributors?:|about\\s+the\\s+authors?)\\b',
  // Coverage: the sample, its size, or the limits of the work.
  coverage: '\\b(?:n\\s*=\\s*\\d|\\d[\\d,]*\\s+(?:respondents|participants|interviews|interviewees|projects|buildings|firms|companies|organizations|employees|workers|people|owners|contractors|sites)|sample\\s+(?:size|of)|limitations?|caveats?|margin\\s+of\\s+error|scope\\s+of\\s+(?:this|the)\\s+(?:study|survey|report|research))\\b',
  // Objectivity: who paid, or an interest declared.
  objectivity: '\\b(?:funded\\s+by|sponsored\\s+by|commissioned\\s+by|in\\s+partnership\\s+with|conflicts?\\s+of\\s+interest|competing\\s+interests?|disclosure|no\\s+funding|grant\\s+from)\\b',
  // Date: when the work was done.
  date: '\\b(?:conducted|fielded|carried\\s+out|collected|surveyed|administered|ran)\\s+(?:\\w+\\s+){0,4}?(?:in|between|from|during)\\s+(?:(?:January|February|March|April|May|June|July|August|September|October|November|December|spring|summer|fall|autumn|winter|Q[1-4]|early|late|mid)\\s+)?(?:19|20)\\d{2}\\b|\\bas\\s+of\\s+(?:(?:January|February|March|April|May|June|July|August|September|October|November|December)\\s+)?(?:19|20)\\d{2}\\b|\\bdata\\s+(?:from|as\\s+of)\\s+(?:19|20)\\d{2}\\b',
}
