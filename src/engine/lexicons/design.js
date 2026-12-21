// ─────────────────────────────────────────────────────────────────────────────
// Study-design cues (profile/design.js). Each cue scores only in a sentence
// that frames the document's OWN study ("we", "this study", "the researchers",
// "participants") and carries no citation to other work — a review that
// mentions someone else's RCT has not run one. PROVISIONAL — not ratified.
// ─────────────────────────────────────────────────────────────────────────────

export const DESIGN_CUES = {
  rct: ['\\brandomi[sz]ed\\s+controlled\\s+trials?\\b', '\\bRCT\\b', '\\brandomly\\s+(?:assigned|allocated)\\s+to\\s+(?:\\w+\\s+){0,3}(?:groups?|arms?|conditions?|intervention|control|treatment)\\b'],
  'controlled-experiment': ['\\bdouble[- ]blind(?:ed)?\\b', '\\bcontrolled[- ]exposure\\b', '\\bcontrolled\\s+experiment\\b', '\\bwithin[- ]subjects?\\s+design\\b', '\\bcrossover\\s+(?:design|study|trial)\\b', '\\blaboratory\\s+(?:experiment|study)\\b', '\\benvironmentally\\s+controlled\\b', '\\bsimulated\\s+(?:\\w+\\s+){0,2}conditions\\b'],
  'quasi-experimental': ['\\bquasi[- ]experiment(?:al)?\\b', '\\bdifference[- ]in[- ]differences?\\b', '\\bnatural\\s+experiment\\b', '\\bregression\\s+discontinuity\\b', '\\binterrupted\\s+time[- ]series\\b', '\\bpropensity[- ]score\\b', '\\bmatched\\s+control\\s+group\\b'],
  'cohort-longitudinal': ['\\b(?:prospective|retrospective)\\s+cohort\\b', '\\bcohort\\s+study\\b', '\\blongitudinal\\s+(?:study|survey|data|design|panel)\\b', '\\bfollowed\\s+(?:up\\s+)?for\\s+\\d+\\s+(?:years|months)\\b', '\\bpanel\\s+(?:study|survey|data)\\b'],
  'repeated-cross-sectional': ['\\brepeated\\s+cross[- ]sectional\\b', '\\b(?:construction|building|cost|price|escalation)\\s+(?:cost\\s+)?index\\b', '\\b(?:quarterly|monthly|annual)\\s+(?:\\w+\\s+){0,2}(?:index|benchmark|tracker)\\b', '\\b(?:annual|biennial|yearly)\\s+(?:\\w+\\s+){0,2}survey\\b', '\\bsurvey\\s+waves?\\b', '\\bcompared\\s+with\\s+(?:the\\s+)?(?:\\d{4}|previous|last\\s+year[\'’]s|prior)\\s+(?:\\w+\\s+){0,2}survey\\b', '\\bsince\\s+(?:19|20)\\d{2},?\\s+(?:\\w+\\s+){0,4}(?:surveyed|survey)\\b'],
  'cross-sectional': ['\\bcross[- ]sectional\\b', '\\bsurvey\\s+of\\s+(?:more\\s+than\\s+|over\\s+|nearly\\s+|about\\s+)?\\d[\\d,]*\\b', '\\bsurveyed\\s+(?:more\\s+than\\s+|over\\s+|nearly\\s+)?\\d[\\d,]*\\b', '\\b\\d[\\d,]*\\s+(?:\\w+\\s+){0,2}(?:respondents|workers|adults|employees)\\s+(?:were\\s+)?surveyed\\b', '\\b(?:Global\\s+)?Workplace\\s+Survey\\b', '\\bbased\\s+on\\s+(?:over\\s+|more\\s+than\\s+|nearly\\s+)?\\d[\\d,]*\\s+(?:\\w+\\s+){0,2}(?:responses|respondents|interviews)\\b', '\\bthe\\s+survey,?\\s+(?:was\\s+)?conducted\\b', '\\b(?:workers|employees|adults|people|respondents)\\s+surveyed\\b', '\\bthe\\s+survey\\s+was\\s+(?:conducted|fielded)\\b', '\\bonline\\s+(?:survey|panel)\\b', '\\bquestionnaire\\b',
    // Firm reports name their population and count in their own words (engine cleanup, Nov. 2026; PROVISIONAL).
    '\\b(?:findings|results|insights|data)\\s+from\\s+(?:over\\s+|more\\s+than\\s+|nearly\\s+|almost\\s+)?\\d[\\d,]*\\s+(?:\\w+\\s+){0,2}(?:responses|respondents|professionals|owners|contractors|firms|leaders|executives|participants|people)\\b',
    '\\b(?:conducted|fielded|ran|launched|commissioned|administered|distributed)\\s+(?:a|an|the|our|its)\\s+(?:\\w+\\s+){0,3}(?:survey|poll|questionnaire)\\b',
    '\\b\\d[\\d,]*\\s+(?:\\w+\\s+){0,2}(?:owners|contractors|architects|engineers|professionals|firms|leaders|executives|respondents|participants|attendees)\\s+(?:\\w+\\s+){0,2}(?:responded|participated|took\\s+part|completed)\\b'],
  'pre-post-uncontrolled': ['\\bpre[- ]?(?:and|/)\\s*post[- ]?\\b', '\\bbefore\\s+and\\s+after\\b', '\\b(?:changes?\\s+associated\\s+with|following)\\s+(?:the\\s+|a\\s+|an\\s+)?(?:office\\s+)?relocation\\b', '\\bpre[- ]occupancy\\b[\\s\\S]{0,200}\\bpost[- ]occupancy\\b', '\\bno\\s+control\\s+group\\b', '\\bobservations\\s+were\\s+not\\s+controlled\\b', '\\buncontrolled\\s+(?:study|design|before|pre|comparison|experiment|field)\\b'],
  'case-qualitative': ['\\bcase\\s+stud(?:y|ies)\\b', '\\bsemi[- ]structured\\s+interviews?\\b', '\\bfocus\\s+groups?\\b', '\\bthematic\\s+analysis\\b', '\\bqualitative\\s+(?:study|research|analysis|methods?)\\b', '\\bethnograph(?:y|ic)\\b'],
  modeling: ['\\b(?:simulation|computational|energy|agent-based|economic|cost|carbon|financial|thermal|hydraulic|traffic|structural|finite\\s+element)\\s+model(?:l?ing|s)?\\b', '\\bfinite\\s+element\\s+analysis\\b|\\bFEA\\b|\\bCFD\\b|\\b(?:life[- ]cycle|whole[- ]life)\\s+(?:cost(?:ing)?|carbon)\\s+(?:analysis|assessment|model)', '\\bscenario\\s+analysis\\b', '\\bwe\\s+(?:model(?:l)?ed|simulated)\\b', '\\bmodel(?:l)?ed\\s+(?:estimates?|projections?)\\b'],
  'systematic-review': ['\\bsystematic\\s+(?:literature\\s+)?review\\b', '\\bmeta[- ]analys[ie]s\\b', '\\bPRISMA\\b', '\\bsearched\\s+(?:\\w+\\s+){0,3}(?:databases|PubMed|Scopus|Web\\s+of\\s+Science)\\b'],
  'narrative-review': ['\\b(?:narrative|literature|scoping|integrative)\\s+review\\b', '\\breview\\s+of\\s+(?:the\\s+)?(?:literature|research|evidence|science)\\b', '\\bthis\\s+(?:report|paper|white\\s*paper|review)\\s+(?:synthesi[sz]es|reviews|summari[sz]es|draws\\s+on)\\b', '\\bstate\\s+of\\s+the\\s+(?:science|evidence|field)\\b'],
}

// The sentence frames the document's own study.
export const OWN_STUDY_FRAME = '\\b(?:we|our|this\\s+(?:study|survey|report|paper|research|review|pilot|analysis|experiment|trial)|the\\s+(?:present|current|new)\\s+(?:study|survey|research)|a\\s+new\\s+(?:study|survey|report)|the\\s+(?:study|survey|researchers|research\\s+team|investigators|authors)|its\\s+(?:report|survey|study)|participants|respondents|subjects|researchers|(?:workers|employees|adults|people)\\s+surveyed)\\b'

// Limitation language that disclaims causal reading (profile/design.js
// selfDisclaimsCausality; the causal-disclaimer list in causal-register.js too).
export const SELF_DISCLAIMER = [
  '\\b(?:cannot|can\\s?not|could\\s+not|unable\\s+to|does\\s+not\\s+allow\\s+(?:us\\s+)?to|do\\s+not\\s+allow)\\s+(?:\\w+\\s+){0,3}(?:establish|infer|determine|draw|prove|demonstrate|make)\\s+(?:\\w+\\s+){0,3}(?:causa(?:l|lity|tion)|cause)',
  '\\b(?:associative|correlational|exploratory)\\s+rather\\s+than\\s+causal\\b',
  '\\bcross-sectional\\s+(?:nature|design)\\b[\\s\\S]{0,120}\\b(?:causa(?:l|lity|tion)|direction)',
  '\\bcausal\\s+(?:inferences?|relationships?|claims?|conclusions?)\\s+(?:\\w+\\s+){0,2}(?:cannot|should\\s+not|can\\s?not|are\\s+not|is\\s+not)\\b',
  '\\bcorrelation\\s+(?:is\\s+not|does\\s+not\\s+(?:imply|equal|mean))\\s+caus',
  '\\bshould\\s+be\\s+interpreted\\s+as\\s+(?:associative|correlational|exploratory)',
]

// ── Design reader (src/engine/design/read.js; gap-score Part A) ─────────────
// Each list is read only in a sentence that counts for the document's own
// study (its frame, or its own abstract or methods section) and cites no
// other work. PROVISIONAL — not ratified.

// Randomization stated: a controlled experiment that randomizes is an RCT.
export const RANDOMIZATION = '\\brandom(?:ly|i[sz]ed|i[sz]ation)\\b'

// What makes a quasi-experimental comparison valid, by kind.
export const IDENTIFYING_ASSUMPTION = {
  'parallel-trends': '\\b(?:parallel|common)[- ]trends?\\b|\\bpre-?(?:treatment|intervention|period)\\s+trends?\\b|\\bevent[- ]study\\b',
  discontinuity: '\\bdiscontinuity\\b|\\brunning\\s+variable\\b|\\bassignment\\s+variable\\b|\\bbandwidth\\b',
  'matched-comparison': '\\bpropensity[- ]score\\b|\\bmatched\\s+(?:on|for|by|using)\\b|\\bcovariate\\s+balance\\b|\\bbalanced\\s+(?:on|across)\\b|\\bstandardi[sz]ed\\s+mean\\s+differences?\\b|\\bsynthetic\\s+control\\b',
  'instrumental-variable': '\\binstrument(?:al)?\\s+variables?\\b|\\bexclusion\\s+restriction\\b',
}

// A cohort or panel study says what it controlled for.
export const CONTROLS_STATED = '\\b(?:adjust(?:ed|ing)\\s+for|controll?(?:ed|ing)\\s+for|covariates?\\b|confounders?\\b|confounding\\s+(?:factors|variables)\\b|multivariable\\b|multivariate\\s+(?:regression|models?|analys[ie]s)\\b)'

// A review names the designs it reviewed (plural: the studies it took in).
export const REVIEWED_DESIGNS = {
  rct: '\\brandomi[sz]ed\\s+(?:controlled\\s+)?trials\\b|\\bRCTs\\b',
  quasi_experimental: '\\bquasi[- ]experimental\\s+studies\\b|\\bcontrolled\\s+(?:before[- ]and[- ]after\\s+)?studies\\b',
  cohort_longitudinal: '\\b(?:cohort|longitudinal|prospective)\\s+studies\\b',
  cross_sectional_survey: '\\bcross[- ]sectional\\s+studies\\b',
}
// The vocabulary of a review's own search and selection: a design cue in such
// a sentence names designs the review took in, not one it ran.
export const REVIEW_CONTEXT = '\\b(?:included|including|eligible|eligibility|search(?:ed|es)?|retrieved|identified|screened|selected|reviewed|pooled|meta-?analy[sz]ed)\\b'

// The words that tie an own-study claim to one study when a document reports
// more than one (gap-score Part A).
export const STUDY_TIES = {
  rct: '\\b(?:trial|randomi[sz]ed|intervention\\s+group|control\\s+group|treatment\\s+group|arm)\\b',
  quasi_experimental: '\\b(?:comparison\\s+group|matched|control\\s+(?:group|condition|site)|exposure\\s+condition|before\\s+and\\s+after)\\b',
  cohort_longitudinal: '\\b(?:cohort|over\\s+time|follow[- ]up|year[- ]over[- ]year|since\\s+(?:19|20)\\d{2}|panel|index|waves?)\\b',
  cross_sectional_survey: '\\b(?:survey(?:ed)?|respondents?|poll(?:ed)?|questionnaire|percent\\s+of|%\\s+of)\\b',
  case_single_site: '\\b(?:case|interview(?:s|ed|ees)?|focus\\s+groups?|participants\\s+(?:said|described|reported)|site\\s+visits?|this\\s+(?:project|building|office|campus))\\b',
  simulation_model: '\\b(?:model(?:l?ed|s|ing)?|simulat(?:ed|ion|ions)|scenarios?|projected|projections?)\\b',
  review_synthesis: '\\b(?:studies|literature|evidence\\s+(?:base|suggests|shows)|review(?:ed)?|meta-?analys[ie]s)\\b',
}

// Design vocabulary the reader adds to the profile's cues (gap-score Part A).
// Developed on the 150 peer papers, the development set the run names: the
// ordinary words of a methods section, by the profile design each states. The
// profile's own cues are unchanged. PROVISIONAL — not ratified.
export const READER_CUES = {
  rct: ['\\brandomi[sz]ed\\s+(?:crossover|cross-over|parallel|cluster|field)\\b', '\\brandom(?:ly)?\\s+(?:allocation|assignment|allocated|assigned)\\b'],
  'controlled-experiment': [
    '\\bwere\\s+exposed\\s+(?:\\w+\\s+){0,6}to\\s+(?:each\\s+of\\s+)?(?:\\w+\\s+){0,3}(?:conditions|scenarios|settings|levels|treatments)\\b',
    '\\b(?:climate|test|environmental|exposure)\\s+chambers?\\b', '\\bwithin[- ]subjects?\\b', '\\bbetween[- ]subjects?\\b', '\\brepeated[- ]measures\\s+design\\b',
    '\\bcounterbalanced\\b', '\\bexperimental\\s+(?:conditions?|design|study|sessions?|set-?up|procedure|protocol)\\b', '\\b(?:an|the|this|our)\\s+experiment\\s+(?:was|were)\\s+(?:conducted|carried\\s+out|performed)\\b',
    '\\b(?:intervention|control)\\s+(?:group|condition|office|floor)s?\\b'],
  'cohort-longitudinal': ['\\blongitudinal(?:ly)?\\b', '\\bover\\s+(?:a|an|the)\\s+(?:\\d+|one|two|three|four|five|six|twelve)[- ](?:year|month|week)\\s+(?:period|span)\\b', '\\bfollow[- ]up\\s+(?:survey|measurements?|period|assessment)\\b', '\\bmonitor(?:ed|ing)\\s+(?:\\w+\\s+){0,4}(?:for|over|during)\\s+(?:a\\s+|an\\s+|the\\s+)?(?:\\d+|one|two|three|several)?\\s*(?:days|weeks|months|years|period|season)\\b', '\\bmonitoring\\s+(?:campaign|period|data|results)\\b'],
  'cross-sectional': ['\\bquestionnaires?\\b', '\\b(?:online|web-based|occupant|field|post-occupancy|employee|staff|national)\\s+surveys?\\b', '\\b(?:survey|questionnaire)\\s+(?:was|were)\\s+(?:administered|distributed|conducted|completed|sent)\\b', '\\b\\d[\\d,]*\\s+(?:\\w+\\s+){0,2}(?:participants|respondents|occupants|employees|workers|students|nurses|patients)\\s+(?:completed|responded|participated|took\\s+part)\\b', '\\bsurvey\\s+(?:data(?:base)?|responses|results)\\b', '\\bfield\\s+(?:measurements|study|studies|campaign)\\b', '\\bpost-occupancy\\s+evaluation\\b'],
  'case-qualitative': ['\\binterview(?:s|ed)\\b', '\\b(?:a|one|single)\\s+(?:\\w+\\s+){0,2}(?:building|office|site|hospital|school|project)\\s+(?:in|located)\\b'],
  modeling: ['\\bsimulation\\s+(?:study|software|tools?|results|was|were|program|engine)\\b', '\\b(?:Radiance|EnergyPlus|DesignBuilder|TRNSYS|DIALux|Daysim|OpenStudio|ANSYS|Fluent|ClimateStudio|Ladybug|Honeybee)\\b', '\\bsimulated\\s+(?:using|with|in)\\b', '\\bparametric\\s+(?:study|analysis|simulation)\\b', '\\bnumerical\\s+(?:model|simulation|study|analysis)\\b', '\\bcomputational\\s+fluid\\s+dynamics\\b', '\\blife[- ]cycle\\s+assessment\\b|\\bLCA\\b', '\\b(?:building|energy)\\s+performance\\s+simulation\\b'],
  'narrative-review': ['\\b(?:this|the\\s+present)\\s+(?:study|paper|article|work|chapter)\\s+(?:presents|provides|offers|conducts|undertakes)\\s+(?:a\\s+|an\\s+)?(?:comprehensive\\s+|critical\\s+|scoping\\s+|narrative\\s+|systematic\\s+)?(?:literature\\s+)?review\\b', '\\bwe\\s+review(?:ed)?\\b', '\\bthis\\s+(?:review|paper|article)\\s+(?:examines|discusses|explores|presents|provides|offers|outlines|highlights|summari[sz]es)\\b', '\\bbibliometric\\b', '\\b(?:review|overview)\\s+of\\s+(?:the\\s+)?(?:recent\\s+|current\\s+|existing\\s+|published\\s+)?(?:studies|research|literature|evidence)\\b', '\\bstate[- ]of[- ]the[- ]art\\s+review\\b'],
}

// Sentences the design reader passes over (gap-score design reader only; the
// profile does not read these, so no flag, tier or rung moves). Fixture A's
// misread (design-ceilings D13): a review read as a model from three sentences
// that were not its own method.
//   LISTING: a sentence carrying a web address lists another organization's
//   work (a directory of research centers, a contributor's lab), the way a
//   citation points at another study.
//   CAPABILITY_AFTER, read just after a design cue that opens its sentence: the
//   design is the subject of what such a method can do ("Agent-based modeling
//   and computational simulation enable the prediction of…"), a capability of
//   the method, not a design the work used. Rule 4: the reading that claims less.
// PROVISIONAL — not ratified.
export const LISTING = '\\bhttps?:\\/\\/|\\bwww\\.[a-z0-9-]+\\.[a-z]{2,}'
export const CAPABILITY_AFTER = '^(?:\\s*(?:,|and|or)\\s+[^.;,]{0,60}?)?\\s+(?:can|could|may|might|enables?|allows?|permits?|offers?|provides?|helps?|makes?\\s+it\\s+possible)\\b'
// Words before the cue, at most, for the cue to open its sentence.
export const CAPABILITY_LEAD_WORDS = 3
