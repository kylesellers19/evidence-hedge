// ─────────────────────────────────────────────────────────────────────────────
// Validity battery Track I: version 2 of the scope reader, beside version 1
// (src/engine/claimRecord.js scopeMarkers and src/engine/lanes/scope.js, which
// this file reads and never changes). Detection only; nothing the site shows
// reads this file. PROVISIONAL — not ratified.
//
// Version 1 has two known gaps: a leading percentage is not read as a
// quantifier, and present tense is a list of result verbs. Version 2 closes
// both from stated sources. Every rule below was written before any corpus
// sentence was read through it.
//
// QUANTIFIERS. The closed classes the Universal Dependencies English
// guidelines list (universaldependencies.org, English: NUM, and DET with
// PronType=Ind, Neg or Tot): cardinal and fractional numerals (digits, number
// words, "half", "a third of", "two-thirds", "one in five", "N of M"),
// percentages ("%", "percent", "per cent"), and the quantifying determiners
// (QUANT_DETERMINERS and QUANT_PHRASES below). A quantifier counts when it is
// in the subject, read here as the words before the first finite verb (the
// whole statement when no finite verb is found).
//   Our own guards, not from the grammar: a four-digit year, a number inside
//   brackets (a citation or a note), a number after a label word ("Figure 2"),
//   a number joined to letters ("COVID-19", "3D") and a list number at the
//   start are not counted.
//   Limits: every word before the verb is taken as the subject, so a number in
//   an opening phrase ("Of 1,200 staff surveyed, …") counts; "more", "less",
//   "little", "much", "no" and "one" count in every use, also as an adverb,
//   adjective or pronoun.
//
// TENSE. From the form of the statement's first finite verb, read left to
// right, not from a list of result verbs:
//   present  the present forms of be, have and do (the Penn Treebank tag set's
//            VBZ and VBP: am, is, are, has, have, does, do, with n't and the
//            clitics 's, 're, 've, 'm), and every modal the tag set lists as MD
//            (can, could, may, might, must, shall, should, will, would, ought,
//            'll): a modal is read as present, whichever modal it is;
//   past     was, were, had, did; a word in the table of irregular past forms
//            (irregular-past.json: made by the research repository's
//            validity/i_irregular.py from the lemmatizer tables of the spaCy
//            model en_core_web_lg, MIT, which derive from WordNet 3.0); or a
//            word in "-ed" whose stem is a verb in the same word list;
//   present, with no auxiliary: a third-person "-s" form after a word that
//            does not look plural, or a base form after a word that looks
//            plural (ends in "s") or a plural pronoun. To tell that a word can
//            be a verb at all, its stem is looked up among every verb lemma of
//            the same public word list (8,430 words, the whole class), which is
//            not a list of result verbs. This is one reading of "not from a
//            list of verbs"; the other (no word list at all) cannot read a
//            verb that has no auxiliary and no "-ed".
//   Guards: a word after a determiner, a preposition, "and"/"or" or a degree
//   word is a noun or a modifier ("the increased demand"); "-ed" after be,
//   been, being is a participle; the first word, a capitalised word after the
//   first, a word in brackets and a word joined by a hyphen are never a verb
//   without an auxiliary; an "-s" word followed at once by an auxiliary, a
//   modal or a past form is a noun ("costs increased"); "have" or "do" after
//   "to" is not finite.
//   Limits: it reads the first finite verb of the statement, not of its main
//   clause, so a clause that comes first decides ("While costs were high, …");
//   a noun that is also a verb can be taken for the verb ("survey results
//   show": the tense comes out the same, the place of the verb does not);
//   "shows increased demand" is read as past by the guard just named; a past
//   form that is also a base form (put, set, cost, read) is read as a base
//   form; "lay", "found", "saw", "fell", "left", "felt" are read as past.
//
// The sample word and the action-guiding reading are version 1's, unchanged.
// ─────────────────────────────────────────────────────────────────────────────
import { readFileSync } from 'node:fs'
import { recommendationStrength } from '../../src/engine/measure/recommendation.js'
import { SAMPLE_REF, ACTION_GUIDING } from '../../src/engine/lexicons/claim-record.js'

const TABLE = JSON.parse(readFileSync(new URL('./irregular-past.json', import.meta.url), 'utf8'))
const PAST = new Map(Object.entries(TABLE.past))
const PAST_OF = new Map(Object.entries(TABLE.past_of))
const VERBS = new Set(TABLE.verbs)
export const WORD_LIST = TABLE._comment

const set = (s) => new Set(s.trim().split(/\s+/))

// Penn Treebank: VBZ/VBP and VBD forms of be, have, do; MD. PROVISIONAL — not ratified.
export const AUX_PRESENT = set('am is are has have does do')
export const AUX_PAST = set('was were had did')
export const MODALS = set('can could may might must shall should will would ought')
const NT = { ca: 'can', wo: 'will', sha: 'shall' }
const S_HOSTS = set('it that there he she what who here this which where how')

// Universal Dependencies English: the quantifying determiners. PROVISIONAL — not ratified.
export const QUANT_DETERMINERS = set('all both each every some any no many much few several most either neither enough little less more')
export const QUANT_PHRASES = /\b(?:(?:a|the)\s+majority\s+of|a\s+minority\s+of|a\s+number\s+of|a\s+few|a\s+lot\s+of|lots\s+of|plenty\s+of|(?:dozens|hundreds|thousands|millions)\s+of)\b/i // PROVISIONAL — not ratified
export const NUMBER_WORDS = set('zero one two three four five six seven eight nine ten eleven twelve thirteen fourteen fifteen sixteen seventeen eighteen nineteen twenty thirty forty fifty sixty seventy eighty ninety hundred thousand million billion trillion dozen hundreds thousands millions billions dozens') // PROVISIONAL — not ratified
const FRACTION_ONE = set('third quarter fifth sixth seventh eighth ninth tenth')
const FRACTION_MANY = set('half halves thirds quarters fifths sixths sevenths eighths ninths tenths')
// Our own guards (not from the grammar). PROVISIONAL — not ratified.
const LABELS = set('figure fig table section chapter appendix exhibit phase step page part box note stage level grade type version no number wave round study experiment')
const YEAR = /^(?:1[5-9]|20)\d\d$/
const APPROX = set('about around approximately over under only just at least an a the estimated')

// Words that make the next word a noun or a modifier. PROVISIONAL — not ratified.
const DETERMINERS = set('the a an this that these those my your his her its our their whose no some any each every all both many most more less few several such other another much little enough either neither what which')
const PREPOSITIONS = set('of in on at by for with from to into onto about among between through over under across against during without within toward towards per than as like via upon after before since until despite including regarding versus vs')
const CONJUNCTIONS = set('and or nor but')
const DEGREE = set('very highly well newly so too quite least better best poorly')
const BEFORE_NOUN = new Set([...DETERMINERS, ...PREPOSITIONS, ...CONJUNCTIONS, ...DEGREE])
const NONFINITE_BEFORE = set('be been being having')
// After these an "-s" form is a verb ("this suggests"); after these a base form is ("they report").
const SINGULAR_PRONOUNS = set('it he she this that which who what everyone everybody someone somebody anyone anybody nobody each one')
const PLURAL_SUBJECTS = set('we they you i who which people men women children staff data police media others both many most some few several all')
// Closed-class words and adverbs the word list also holds as verbs: never a verb without an auxiliary here.
const FUNCTION = new Set([...DETERMINERS, ...PREPOSITIONS, ...CONJUNCTIONS, ...DEGREE, ...NUMBER_WORDS, ...AUX_PRESENT, ...AUX_PAST, ...MODALS,
  ...set('be been being it he she we they you i me us them him who whom not also still even just only back further forward up down out off away again here there now then however while when where if because although though whether yet last next first second third own same thus hence plus minus whereas unless once always often never sometimes perhaps yes across besides else rather instead overall together today')])

const SAMPLE = new RegExp(SAMPLE_REF, 'i')
const ACTION = new RegExp(ACTION_GUIDING, 'i')
const TOKEN = /[A-Za-z]+(?:[’'][A-Za-z]+)*|\d+(?:[.,]\d+)*|[^\sA-Za-z\d]/g

/** Words, numbers and marks, each with its place; `inside` marks what sits in brackets. */
export function tokensOf(text) {
  const out = []
  let depth = 0
  for (const m of text.matchAll(TOKEN)) {
    const t = m[0]
    if (t === '(' || t === '[') depth++
    out.push({ t, low: t.toLowerCase().replace(/’/g, "'"), start: m.index, end: m.index + t.length, word: /^[A-Za-z]/.test(t), num: /^\d/.test(t), inside: depth > 0 })
    if ((t === ')' || t === ']') && depth > 0) depth--
  }
  if (depth > 0) for (const k of out) k.inside = false // a bracket that never closes hides nothing
  return out
}

// An auxiliary or modal by its form: { base, neg, clitic }.
function closedForm(low) {
  if (low === 'cannot') return { base: 'can', neg: true }
  if (low.endsWith("n't")) { const s = low.slice(0, -3); return { base: NT[s] || s, neg: true } }
  const m = low.match(/^([a-z]+)'(s|re|ve|m|ll)$/)
  if (m) {
    if (m[2] === 's') return S_HOSTS.has(m[1]) ? { base: 'is', clitic: m[2] } : null
    return { base: { re: 'are', ve: 'have', m: 'am', ll: 'will' }[m[2]], clitic: m[2] }
  }
  return low.includes("'") ? null : { base: low }
}
const allCaps = (t) => t.length > 1 && t === t.toUpperCase()
const pluralLooking = (low) => low.length > 3 && low.endsWith('s') && !/(?:ss|us|is)$/.test(low) && !FUNCTION.has(low)

// The word right before token i: the token itself, or the word before a bracketed note. Null after any other mark.
function wordBefore(toks, i) {
  let j = i - 1
  if (j >= 0 && (toks[j].t === ')' || toks[j].t === ']')) { while (j >= 0 && toks[j].inside) j--; }
  if (j < 0) return null
  const k = toks[j]
  return k.word || k.num || k.t === '%' ? k : null
}
const glued = (text, k) => (/[-‑–]/.test(text[k.start - 1] || '') && /[A-Za-z\d]/.test(text[k.start - 2] || '')) || (/[-‑]/.test(text[k.end] || '') && /[A-Za-z]/.test(text[k.end + 1] || ''))

function closedAt(toks, i, first) {
  const k = toks[i]
  if (!k || !k.word || k.inside || allCaps(k.t)) return null
  const n = closedForm(k.low)
  if (!n) return null
  const prev = wordBefore(toks, i)
  if (AUX_PRESENT.has(n.base) || AUX_PAST.has(n.base)) {
    if (!n.clitic && !n.neg && (n.base === 'have' || n.base === 'do') && prev?.low === 'to') return null
    if (n.base === 'am' && !n.clitic && prev?.low !== 'i') return null // "9 am"
    return { tense: AUX_PRESENT.has(n.base) ? 'present' : 'past', kind: 'auxiliary', base: n.base, neg: !!n.neg, clitic: n.clitic || null }
  }
  if (MODALS.has(n.base)) {
    if (i !== first && /^[A-Z]/.test(k.t)) return null // May, Will: a month or a name
    if (k.t === 'May' && toks[i + 1]?.num) return null
    if (!n.neg && !n.clitic && prev && DETERMINERS.has(prev.low)) return null // "the will", "a must"
    return { tense: 'present', kind: 'modal', base: n.base, neg: !!n.neg, clitic: n.clitic || null }
  }
  return null
}

/** The lemma when a word is a past form (the irregular table, or "-ed" on a verb of the word list). */
export function pastLemma(low) {
  if (PAST.has(low)) return PAST.get(low)
  if (VERBS.has(low)) return null // feed, need, seed: a base form
  if (low.length > 3 && low.endsWith('ed')) {
    for (const s of [low.slice(0, -2), low.slice(0, -1), low.endsWith('ied') ? `${low.slice(0, -3)}y` : null]) if (s && VERBS.has(s)) return s
  }
  return null
}
/** The lemma when a word is a third-person "-s" form of a verb of the word list. */
export function sLemma(low) {
  if (low.length < 3 || !low.endsWith('s') || low.endsWith('ss') || FUNCTION.has(low)) return null
  for (const s of [low.endsWith('ies') ? `${low.slice(0, -3)}y` : null, low.endsWith('es') ? low.slice(0, -2) : null, low.slice(0, -1)]) if (s && VERBS.has(s) && !FUNCTION.has(s)) return s
  return null
}
export const isVerbLemma = (low) => VERBS.has(low) && !FUNCTION.has(low)
/** The past form the rewrite template writes for a lemma. */
export function pastOf(lemma) {
  if (PAST_OF.has(lemma)) return PAST_OF.get(lemma)
  if (lemma.endsWith('e')) return `${lemma}d`
  if (/[^aeiou]y$/.test(lemma)) return `${lemma.slice(0, -1)}ied`
  return `${lemma}ed`
}

function lexicalAt(text, toks, i, first) {
  const k = toks[i]
  if (!k.word || k.inside || i === first || k.t !== k.low || k.low.includes("'") || FUNCTION.has(k.low) || glued(text, k)) return null
  const prev = wordBefore(toks, i)
  if (!prev) return null
  const past = pastLemma(k.low)
  if (past) {
    if (prev.word && (BEFORE_NOUN.has(prev.low) || NONFINITE_BEFORE.has(prev.low))) return null
    return { tense: 'past', kind: 'lexical past', lemma: past }
  }
  const s = sLemma(k.low)
  if (s) {
    const pronoun = prev.word && SINGULAR_PRONOUNS.has(prev.low)
    if (!pronoun && prev.word && (BEFORE_NOUN.has(prev.low) || pluralLooking(prev.low))) return null
    if (closedAt(toks, i + 1, first)) return null
    const next = toks[i + 1]
    if (!pronoun && next?.word && !next.inside && next.t === next.low && pastLemma(next.low)) return null
    return { tense: 'present', kind: 'lexical -s', lemma: s }
  }
  if (isVerbLemma(k.low)) {
    if (!prev.word || !(PLURAL_SUBJECTS.has(prev.low) || (pluralLooking(prev.low) && !BEFORE_NOUN.has(prev.low)))) return null
    if (closedAt(toks, i + 1, first)) return null
    return { tense: 'present', kind: 'lexical base', lemma: k.low }
  }
  return null
}

/**
 * The statement's first finite verb, by form.
 * @returns {{ tense:'present'|'past'|'none', kind:?string, index:number, start:number, end:number, word:?string, base?:string, lemma?:string, neg?:boolean, clitic?:?string }}
 */
export function firstFiniteVerb(text, toks = tokensOf(text)) {
  const first = toks.findIndex((k) => k.word && !k.inside)
  for (let i = 0; i < toks.length; i++) {
    const r = closedAt(toks, i, first) || lexicalAt(text, toks, i, first)
    if (r) return { ...r, index: i, start: toks[i].start, end: toks[i].end, word: toks[i].t }
  }
  return { tense: 'none', kind: null, index: -1, start: -1, end: -1, word: null }
}

// One token as a quantity: 'percent' | 'numeral' | 'fraction' | null.
function quantityAt(text, toks, i) {
  const k = toks[i]
  if (k.inside) return null
  const next = toks[i + 1]
  const prev = toks[i - 1]
  const percentNext = next && (next.t === '%' || next.low === 'percent' || (next.low === 'per' && toks[i + 2]?.low === 'cent'))
  if (k.t === '%' || k.low === 'percent' || (k.low === 'per' && next?.low === 'cent')) return 'percent'
  if (k.num) {
    if (percentNext) return 'percent'
    if (YEAR.test(k.t)) return null
    if (/[A-Za-z]/.test(text[k.start - 1] || '') || /[A-Za-z]/.test(text[k.end] || '')) return null
    if (/[-‑–]/.test(text[k.start - 1] || '') && /[A-Za-z]/.test(text[k.start - 2] || '')) return null
    if (prev?.word && LABELS.has(prev.low.replace(/\.$/, ''))) return null
    if (prev?.t === '.' && toks[i - 2]?.word && LABELS.has(toks[i - 2].low)) return null
    return 'numeral'
  }
  if (!k.word) return null
  if (NUMBER_WORDS.has(k.low)) return percentNext ? 'percent' : 'numeral'
  if (FRACTION_MANY.has(k.low)) return 'fraction'
  if (FRACTION_ONE.has(k.low) && ((prev?.word && (prev.low === 'a' || prev.low === 'one') && next?.low === 'of') || (/[-‑]/.test(text[k.start - 1] || '') && prev?.t !== undefined && NUMBER_WORDS.has(toks[i - 2]?.low || '')))) return 'fraction'
  return null
}
// Where the statement's own words start: after a list number or letter.
function startOf(toks) {
  if (toks.length > 2 && (toks[0].num || (toks[0].word && toks[0].t.length === 1)) && (toks[1].t === '.' || toks[1].t === ')')) return 2
  return 0
}

/**
 * The first quantifier in the subject (the words before the first finite verb).
 * @returns {?{ span:string, kind:'percent'|'numeral'|'fraction'|'determiner', index:number }}
 */
export function subjectQuantifier(text, toks = tokensOf(text), verb = firstFiniteVerb(text, toks)) {
  const end = verb.index >= 0 ? verb.index : toks.length
  const limit = verb.index >= 0 ? verb.start : text.length
  let best = null
  for (let i = startOf(toks); i < end; i++) {
    const k = toks[i]
    if (k.inside) continue
    const q = quantityAt(text, toks, i) || (k.word && QUANT_DETERMINERS.has(k.low) ? 'determiner' : null)
    if (q) { best = { span: k.t, kind: q, index: i, at: k.start }; break }
  }
  const from = toks[startOf(toks)]?.start ?? 0
  const phrase = text.slice(from, limit).match(QUANT_PHRASES)
  if (phrase && (!best || from + phrase.index < best.at)) {
    const at = from + phrase.index
    const inside = toks.find((k) => k.start === at)?.inside
    if (!inside) best = { span: phrase[0], kind: 'determiner', index: toks.findIndex((k) => k.start === at), at }
  }
  return best
}

/** A percentage, numeral or fraction that opens the statement (after a list number and words such as "about", "only", "an estimated"). */
export function leadingQuantity(text, toks = tokensOf(text)) {
  let i = startOf(toks)
  while (i < toks.length && (!toks[i].word && !toks[i].num)) i++ // a bullet or an opening quotation mark
  while (i < toks.length && toks[i].word && APPROX.has(toks[i].low)) i++
  if (i >= toks.length) return null
  return quantityAt(text, toks, i)
}

const resolved = (value, tier, span = null, extra = {}) => ({ value, tier, span: span ? String(span).slice(0, 160) : null, status: 'resolved', ...extra })
const hit = (re, text) => { const m = text.match(re); return m ? m[0] : null }

/** Scope markers on one sentence, version 2. The same shape as scopeMarkers; present_tense also says the tense and the form it was read from. */
export function scopeMarkersV2(text, recommendation = recommendationStrength(text)) {
  const toks = tokensOf(text)
  const verb = firstFiniteVerb(text, toks)
  const presentTense = verb.tense === 'present'
  const quant = subjectQuantifier(text, toks, verb)
  const sample = hit(SAMPLE, text)
  const action = recommendation.strength !== 'none' ? recommendation.cues[0] || 'recommendation' : hit(ACTION, text)
  return {
    generic: resolved(presentTense && !quant && !sample, 'predicted', presentTense ? verb.word : null, { ...(quant ? { bound: quant.span, boundKind: quant.kind } : {}), ...(sample ? { sample } : {}) }),
    present_tense: resolved(presentTense, 'predicted', presentTense ? verb.word : null, { tense: verb.tense, form: verb.kind, at: verb.start }),
    action_guiding: resolved(!!action, 'predicted', action),
  }
}

// The supports that rest on a study (src/engine/lanes/scope.js, copied so the two readings differ only in the markers).
const STUDY_SOURCES = new Set(['own-study', 'design_stated', 'design_inferable', 'design_unknown', 'self'])
/** scopeOf with version 2's markers: the same rule for "present over a past study". */
export function scopeOfV2(statement, academic, design) {
  const m = scopeMarkersV2(statement.text || '', statement.recommendation || { strength: 'none', cues: [] })
  const onStudy = STUDY_SOURCES.has(academic?.source) && !(academic.source === 'own-study' && design?.status !== 'determined')
  const present = m.present_tense.value === true
  return { generic: m.generic.value === true, presentPast: present && onStudy, actionGuiding: m.action_guiding.value === true, onStudy, markers: m }
}
