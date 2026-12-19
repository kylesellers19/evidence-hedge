// ─────────────────────────────────────────────────────────────────────────────
// Unsupportable sentences — proposition-shaped, but no observation could settle
// them ("We believe design can change lives." "This may have profound
// implications."). They are not unsupported: flagging them as missing evidence
// is a false positive. The claim sort (src/engine/claims/sort.js) counts them,
// reports them as a document signal, and keeps them out of the claims weighed.
//
// The test: state the observation that would make the sentence false. If none
// can be stated, the sentence is unsupportable. In rules: it asserts a state of
// the world, carries none of a quantity, a bounded population, a time bound, a
// stated method or a comparison class (the anchors, sort.js), and its predicate
// comes from the open-ended consequence list below or a possibility frame.
// The platitudes list (lexicons/platitudes.js, unchanged) is one more input.
//
// Kept apart from every tier and rung lexicon: nothing here changes how firmly
// a sentence is stated or what evidence it reaches.
// ─────────────────────────────────────────────────────────────────────────────

// Open-ended consequence: an effect with no stated size, scope or test.
// Regex sources, matched case-insensitively at word boundaries.
// PROVISIONAL — not ratified (the list and its size: 52 entries).
export const CONSEQUENCE = [
  'impacts?', 'impactful', 'transform(?:s|ed|ing)?', 'transformative', 'transformation(?:al|s)?',
  'profound(?:ly)?', '(?<!statistically\\s)significant(?:ly)?', 'unprecedented', 'fundamental(?:ly)?',
  'revolutioni[sz](?:e|es|ed|ing)', 'revolutionary', 'reshap(?:e|es|ed|ing)', 'redefin(?:e|es|ed|ing)',
  'reimagin(?:e|es|ed|ing)', 'game[- ]chang(?:er|ers|ing)', 'paradigm shifts?', 'breakthroughs?',
  'groundbreaking', 'far[- ]reaching', 'lasting', 'enduring', 'life[- ]changing',
  'chang(?:e|es|ed|ing) (?:lives|the world|everything|the way)', 'improv(?:e|es|ed|ing) lives',
  'enrich(?:es|ed|ing)?', 'empower(?:s|ed|ing)?', 'elevat(?:e|es|ed|ing)', 'inspir(?:e|es|ed|ing)',
  'unlock(?:s|ed|ing)?', 'meaningful', 'powerful', 'remarkable', 'extraordinary', 'dramatic(?:ally)?',
  'immense(?:ly)?', 'tremendous(?:ly)?', 'incredible', 'limitless', 'endless', 'boundless', 'holistic',
  'shap(?:e|es|ed|ing) the future', 'the future of', 'a new era', 'next[- ]generation', 'world[- ]class',
  'unparalleled', 'unmatched', 'exceptional', 'seamless(?:ly)?', 'thriv(?:e|es|ed|ing)', 'flourish(?:es|ed|ing)?',
]

// A possibility frame: what may, could or might be, with nothing that would
// show it is not. "can" states ability, not possibility, and is left out.
// PROVISIONAL — not ratified.
export const POSSIBILITY = [
  'may', 'might', 'could', 'potentially', 'ha(?:s|ve) the potential to', 'holds? (?:the |great |much )?promise',
  'promis(?:e|es) to', 'it is possible that', 'there is potential',
]

// Disclosed absence stays a claim: evidence that could exist and is admitted
// missing ("we did not test for X"). Nothing matching these is ever sorted
// unsupportable. The explicit-absence phrases of disclosure.js are read too;
// its hedge test is not, since any hedge would pass it. PROVISIONAL — not ratified.
export const ADMITTED_ABSENCE = [
  '\\b(?:we|this\\s+(?:study|report|survey|analysis|paper)|the\\s+(?:study|survey|analysis|authors?))\\s+(?:did|does|do|could|was|were|has|have)\\s+not\\s+(?:yet\\s+)?(?:test|measure|assess|evaluate|examine|verify|control\\s+for|collect|account\\s+for|track|capture|observe|investigate|study|quantify|confirm)\\b',
  '\\b(?:was|were|has|have|had)\\s+not\\s+(?:yet\\s+)?been\\s+(?:tested|measured|assessed|evaluated|examined|verified|studied|investigated|quantified|confirmed)\\b',
  '\\bno\\s+(?:data|evidence|studies|study|research|measurements?)\\s+(?:was|were|is|are|exists?|has\\s+been|have\\s+been)\\s+(?:yet\\s+)?(?:available|collected|found|published|done)\\b',
  '\\b(?:remains?|is|are)\\s+(?:untested|unmeasured|unverified|unproven|unknown|unclear)\\b',
  '\\bwe\\s+(?:cannot|can\'t|could\\s+not|are\\s+unable\\s+to|were\\s+unable\\s+to)\\s+(?:say|tell|confirm|determine|establish|conclude|verify|measure)\\b',
  '\\b(?:further|more|additional)\\s+(?:research|study|studies|work|data)\\s+(?:is|are|would\\s+be|will\\s+be)\\s+(?:needed|required|necessary)\\b',
  '\\b(?:not|never)\\s+(?:been\\s+)?(?:independently\\s+)?(?:verified|validated|peer[- ]reviewed)\\b',
]
