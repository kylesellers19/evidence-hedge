// ─────────────────────────────────────────────────────────────────────────────
// I1, claim identity by numeric anchor (claim-unit Part B): the figures a
// sentence states, each normalized to a value, a unit and a referent, so that
// "six in ten employees" and "61% of employees" are recognized as one figure
// and the transformation between them is recorded.
//
// A figure is an anchor only when it carries a unit: a percent sign, a currency,
// "in ten", a multiple, or a unit word (lexicons/identity.js). Years, figure and
// table numbers, reference markers, ordinals and list numbers are masked first.
// Each anchor is an interval [lo, hi]: the rounding its written precision allows
// ("six in ten" is 55% to 65%; "61%" is 60.5% to 61.5%), widened by a bound or
// an approximation before it ("more than 60%"). Two figures match when their
// units agree and their intervals overlap. Rubric-invariant; reads only text.
// ─────────────────────────────────────────────────────────────────────────────

import { NUMBER_WORDS, FRACTIONS, UNITS, QUALIFIERS, STOPWORDS } from '../lexicons/identity.js'

// ── Content words: lowercased, function words out, light suffix stemming ────
export function stem(w) {
  let s = w.toLowerCase().replace(/[’']s$/, '').replace(/[’']/g, '')
  if (s.length > 4 && s.endsWith('ies')) s = s.slice(0, -3) + 'y'
  else if (s.length > 4 && /(?:sses|xes|ches|shes)$/.test(s)) s = s.slice(0, -2)
  else if (s.length > 3 && s.endsWith('s') && !s.endsWith('ss') && !s.endsWith('us') && !s.endsWith('is')) s = s.slice(0, -1)
  if (s.length > 5 && s.endsWith('ing')) s = s.slice(0, -3)
  else if (s.length > 4 && s.endsWith('ed')) s = s.slice(0, -2)
  else if (s.length > 5 && s.endsWith('ly')) s = s.slice(0, -2)
  return s
}
export function contentStems(text) {
  return (String(text).match(/[A-Za-z][A-Za-z’'-]*[A-Za-z]|[A-Za-z]/g) || [])
    .flatMap((w) => w.split('-'))
    .filter((w) => w.length > 1 && !STOPWORDS.has(w.toLowerCase()))
    .map(stem)
}

// ── Masks: digits that are not figures ──────────────────────────────────────
const MASKS = [
  /https?:\/\/\S+|\bwww\.\S+/gi,
  /\b(?:fig(?:ure)?s?|tables?|sections?|chapters?|pages?|pp?|appendix|exhibit|phase|level|stage|step|no|number|version|item|chart|box|annex|note|ref|q)\.?\s*[\dIVX][\d.\-–]*[a-z]?\b/gi,
  /\[\s*\d[\d,\s\-–]*\]/g,
  /[⁰¹²³⁴⁵⁶⁷⁸⁹]+/g,
  /\b\d+(?:st|nd|rd|th)\b/gi,
  /^\s*\d{1,2}[.)]\s/,
  /\b(?:1[5-9]\d\d|20\d\d|2100)s?\b(?!\s*(?:%|per\s?cent))/g,
  /\b\d{1,2}([/.-])\d{1,2}\1\d{2,4}\b/g,               // dates: 12/03/2019, 12.03.19
  /\b\d{1,2}:\d{2}(?::\d{2})?\b/g,                       // times: 9:30
]
const mask = (text) => MASKS.reduce((t, re) => t.replace(re, (m) => ' '.repeat(m.length)), String(text))

const NUM = '(\\d{1,3}(?:,\\d{3})+(?:\\.\\d+)?|\\d+(?:\\.\\d+)?)'
const WORD = `(${Object.keys(NUMBER_WORDS).join('|')}|\\d{1,4})`
const num = (s) => parseFloat(String(s).replace(/,/g, ''))
const decimals = (s) => (String(s).includes('.') ? String(s).split('.')[1].length : 0)
const asNum = (s) => (/^\d/.test(s) ? num(s) : NUMBER_WORDS[s.toLowerCase()])
const SCALE = { k: 1e3, thousand: 1e3, m: 1e6, mm: 1e6, mn: 1e6, million: 1e6, b: 1e9, bn: 1e9, billion: 1e9, t: 1e12, tn: 1e12, trillion: 1e12 }

/** The words after a figure, up to four content stems: what it counts. */
function referentAfter(text, end) {
  const rest = text.slice(end).replace(/^\s*(?:of\s+)?(?:the|all|our|their|its|these|those|surveyed|polled|u\.?s\.?)?\s*/i, '')
  return contentStems(rest.split(/[.;:,()]/)[0]).slice(0, 4)
}

/** Widen an interval for a bound or an approximation just before the figure. */
function qualified(text, start, value, lo, hi, absolute) {
  const before = text.slice(Math.max(0, start - 30), start)
  const q = QUALIFIERS.find((x) => x.re.test(before))
  if (!q) return [lo, hi, null]
  const size = absolute ? 1 : Math.abs(value)
  return [Math.min(lo, value - q.span[0] * size), Math.max(hi, value + q.span[1] * size), before.match(q.re)[0].trim().toLowerCase()]
}

/**
 * The anchors a sentence states.
 * @returns {Array<{ unit:string, value:number, lo:number, hi:number, form:string, text:string, qualifier:string|null, referent:string[], at:number }>}
 */
export function anchorsIn(text) {
  const t = mask(text)
  const out = []
  const taken = []                      // spans already read, so a figure is read once
  const free = (a, b) => !taken.some(([x, y]) => a < y && b > x)
  const add = (m, start, end, a) => {
    if (!free(start, end)) return
    taken.push([start, end])
    const share = a.unit === 'share'
    const [lo, hi, qualifier] = qualified(t, start, a.value, a.lo, a.hi, share)
    out.push({ ...a, lo, hi, qualifier, text: String(text).slice(start, end).trim(), referent: a.referent ?? referentAfter(text, end), at: start })
  }
  let m
  // "six in ten", "3 out of 4", "one of every five"
  const kin = new RegExp(`\\b${WORD}\\s+(?:in|out\\s+of|of\\s+every)\\s+${WORD}\\b`, 'gi')
  while ((m = kin.exec(t))) {
    const k = asNum(m[1]), n = asNum(m[2])
    if (!(n >= 2 && k >= 1 && k <= n && (n <= 20 || n === 100 || n === 1000))) continue
    add(m, m.index, m.index + m[0].length, { unit: 'share', value: k / n, lo: (k - 0.5) / n, hi: (k + 0.5) / n, form: 'k-in-n' })
  }
  // 61%, 61 percent, 12 percentage points, 40 bps
  const pct = new RegExp(`${NUM}\\s*(%|per\\s?cent\\b|percentage\\s+points?\\b|pp\\b|bps\\b|basis\\s+points\\b)`, 'gi')
  while ((m = pct.exec(t))) {
    const v = num(m[1]), d = decimals(m[1]), u = m[2].toLowerCase()
    const e = 0.5 * 10 ** -d
    if (/^(?:%|per\s?cent$)/.test(u)) add(m, m.index, m.index + m[0].length, { unit: 'share', value: v / 100, lo: (v - e) / 100, hi: (v + e) / 100, form: 'percent' })
    else {
      const p = /bps|basis/.test(u) ? v / 100 : v
      const pe = /bps|basis/.test(u) ? e / 100 : e
      add(m, m.index, m.index + m[0].length, { unit: 'pp', value: p, lo: p - pe, hi: p + pe, form: 'points' })
    }
  }
  // half of, a third of, two-thirds of
  const frac = /\b(?:(?:a|one)[\s-])?(half|third|quarter|fourth|fifth|tenth|two[\s-]thirds|three[\s-]quarters|three[\s-]fourths)\s+of\b/gi
  while ((m = frac.exec(t))) {
    const v = FRACTIONS[m[1].toLowerCase().replace(/\s/, '-')]
    if (v == null) continue
    add(m, m.index, m.index + m[0].length - 2, { unit: 'share', value: v, lo: v - 0.03, hi: v + 0.03, form: 'fraction' })
  }
  // $4.5 billion, £200m, €1,200
  const money = new RegExp(`([$£€¥])\\s?${NUM}\\s*(k|mm|mn|m|bn|b|tn|t|thousand|million|billion|trillion)?\\b`, 'gi')
  while ((m = money.exec(t))) {
    const scale = m[3] ? SCALE[m[3].toLowerCase()] : 1
    const v = num(m[2]) * scale, e = 0.5 * 10 ** -decimals(m[2]) * scale
    add(m, m.index, m.index + m[0].length, { unit: `money:${m[1]}`, value: v, lo: v - e, hi: v + e, form: 'money' })
  }
  // 2x, 3.5 times higher, twice, doubled
  const mult = new RegExp(`${NUM}\\s*(?:x\\b|×|-?fold\\b|times\\s+(?=more|less|higher|lower|greater|larger|smaller|as|faster|slower|the|over))`, 'gi')
  while ((m = mult.exec(t))) {
    const v = num(m[1]), e = 0.5 * 10 ** -decimals(m[1])
    add(m, m.index, m.index + m[0].length, { unit: 'multiple', value: v, lo: v - e, hi: v + e, form: 'multiple' })
  }
  const mw = /\b(twice|doubl(?:e|ed|es|ing)|tripl(?:e|ed|es|ing)|quadrupl(?:e|ed|es|ing))\b/gi
  while ((m = mw.exec(t))) {
    const v = /^tw|^doub/i.test(m[1]) ? 2 : /^tri/i.test(m[1]) ? 3 : 4
    add(m, m.index, m.index + m[0].length, { unit: 'multiple', value: v, lo: v, hi: v, form: 'multiple-word' })
  }
  // 30 minutes, 4,000 square feet, 1,200 respondents, 45 dB
  const unitWords = Object.keys(UNITS).sort((a, b) => b.length - a.length).map((u) => u.replace(/[.*+?^${}()|[\]\\]/g, '\\$&').replace(/\s+/g, '\\s+'))
  const qty = new RegExp(`${NUM}[\\s-]*(${unitWords.join('|')})(?![A-Za-z])`, 'gi')
  while ((m = qty.exec(t))) {
    const unit = UNITS[m[2].toLowerCase().replace(/\s+/g, ' ')]
    if (!unit) continue
    const v = num(m[1]), e = 0.5 * 10 ** -decimals(m[1])
    add(m, m.index, m.index + m[0].length, { unit, value: v, lo: v - e, hi: v + e, form: 'quantity', ...(unit.startsWith('count:') ? { referent: [stem(m[2])] } : {}) })
  }
  return out.sort((a, b) => a.at - b.at)
}

/** Do two anchors state the same figure? Value and unit; the referent is compared apart. */
export function sameFigure(a, b) {
  return a.unit === b.unit && a.lo <= b.hi && b.lo <= a.hi
}

/** How two matched anchors' forms relate: 'same', or "six in ten ≈ 61%". */
export function transformation(a, b) {
  if (a.text.toLowerCase() === b.text.toLowerCase()) return 'same'
  return `${a.text} ≈ ${b.text}`
}
