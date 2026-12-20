// ─────────────────────────────────────────────────────────────────────────────
// Salience (claim-unit Part C): which claims carry the document's argument.
//
// Position and claim function lead; restatement count and spread only break
// ties (decided after the I4 reading, Dec. 19: over 90% of claims are stated
// once, so a restatement count has almost no range). Signals, per claim (the
// union over its statements):
//   · position: in a summary section (abstract, executive summary, highlights,
//     key takeaways or findings, summary), in a close (conclusions, looking
//     ahead, closing thoughts, what the findings mean), in the title block, the
//     first claim after a heading, in the opening; for a group with no heading,
//     the opening or closing paragraphs (positional fallbacks, sections.js)
//   · claim function (measure/claimFunction.js, unvalidated: how often it
//     fires, and how often it says "other", is recorded with the result)
//   · a figure or an uncommon term the title block also carries
//   · restatement: statements, then the paragraphs they span (tiebreak only)
// Typographic prominence needs layout the normalizer discards (a logged gap).
//
// The argument is the claims scoring at or above THRESHOLD, at most CAP; when
// fewer than FLOOR reach it, the next-ranked fill to FLOOR. A document whose
// claim set holds fewer than FLOOR claims has no argument (analyze, argument.js).
//
// Salience never knows what was supported: it reads a projection of each
// statement (text, function, sort, position) and nothing from the evidence
// stage (links, rungs, flags, overreach). checks/claim-salience.test.mjs
// stubs the evidence stage and holds the ranks identical. Read-only.
// ─────────────────────────────────────────────────────────────────────────────

import { readSalienceSections, fallbackSections, sectionAt, SECTION_WORDS, SALIENCE_SECTIONS, SECTIONS, END_MATTER } from './sections.js'
import { anchorsIn, sameFigure, contentStems } from './anchors.js'
import { sha256 } from './hash.js'

export const SALIENCE = {
  version: 2,
  // Every value PROVISIONAL — not ratified. Version 2 (the Part C repair, Dec.
  // 19, set before its first corpus run): a summary section the authors headed
  // makes a key claim on its own (4, the threshold); a headed close counts more
  // than before (3); the positional fallbacks count less than a heading (2), so
  // a claim found only by position needs a second signal.
  position: { summary: 4, conclusion: 3, titleBlock: 3, sectionLead: 1, opening: 1, summaryFallback: 2, conclusionFallback: 2 },
  titleTerm: 2,
  function: { 'own-result': 2, interpretation: 2, recommendation: 2, background: 0, other: 0, method: -3 },
  threshold: 4,          // a key claim scores at least this
  floor: 3,              // fewer reach it: the next-ranked fill to three; a claim set under three has no argument
  cap: 12,               // at most this many key claims
  titleBlockChars: 300,  // the title block: the body's first paragraph, at most this long
  openingChars: 1500,    // the opening: what follows the title block, up to this offset
  titleTermMinShared: 2, // uncommon content words a claim must share with the title block
  titleTermMaxShare: 0.05, // uncommon: in at most this share of the claim set's statements
}
// The config hashes every constant and pattern that can move a key claim, the
// section reader's included.
export const SALIENCE_CONFIG = sha256(JSON.stringify({
  SALIENCE, SECTIONS, sections: SALIENCE_SECTIONS.map((x) => [x.kind, x.group, x.line.source, x.runIn.source]), endMatter: END_MATTER.source,
})).slice(0, 12)

const FUNCTION_WORDS = {
  'own-result': "reports the document's own result", interpretation: "interprets the document's results",
  recommendation: "is the document's advice", background: 'describes background', other: 'has no function the classifier names', method: 'describes a method',
}

/** What salience may read of a statement: nothing from the evidence stage. */
export function salienceView(c) {
  return { k: c.k, text: c.text, function: c.function, sort: c.sort }
}

/**
 * @param {object[]} units  claim identity's units (id, statements, members [{k, offset, paragraph}])
 * @param {{k:number,text:string,function:string,sort:string}[]} views  salienceView of each judged statement
 * @param {object} layout  attribution's documentLayout of the body
 */
export function rankClaims(units, views, layout) {
  const view = new Map(views.map((v) => [v.k, v]))
  const headed = readSalienceSections(layout)
  const norm = layout?.norm || ''
  // The title block: the first paragraph, at most titleBlockChars.
  const firstBreak = (layout?.paraStarts || []).find((p) => p > 0) ?? norm.length
  const titleEnd = Math.min(firstBreak, SALIENCE.titleBlockChars)
  // A group with no heading falls back on position (Part C repair).
  const claimOffsets = units.flatMap((u) => u.members.map((m) => m.offset)).filter((o) => o != null).sort((a, b) => a - b)
  const sections = [...headed, ...fallbackSections(layout, headed, claimOffsets, titleEnd)].sort((a, b) => a.start - b.start)
  const coverageOf = (g) => (headed.some((x) => x.group === g) ? 'heading' : sections.some((x) => x.group === g) ? 'fallback' : 'none')
  const coverage = { summary: coverageOf('summary'), conclusion: coverageOf('conclusion') }
  coverage.document = headed.length ? 'heading' : sections.length ? 'fallback' : 'neither'
  const titleText = norm.slice(0, titleEnd)
  const titleFigures = anchorsIn(titleText)
  // Uncommon words: in at most titleTermMaxShare of the claim set's statements.
  const members = units.flatMap((u) => u.members)
  const df = new Map()
  for (const m of members) for (const s of new Set(contentStems(view.get(m.k)?.text || ''))) df.set(s, (df.get(s) || 0) + 1)
  const maxDf = Math.max(1, Math.floor(SALIENCE.titleTermMaxShare * members.length))
  const titleStems = new Set(contentStems(titleText).filter((s) => (df.get(s) || 0) <= maxDf))
  // The first claim after each heading (any tracker's, or this reader's).
  const headingStarts = [...(layout?.headings || []).map((h) => h.start), ...headed.map((s) => s.start)].sort((a, b) => a - b)
  const offsets = members.map((m) => m.offset).filter((o) => o != null).sort((a, b) => a - b)
  const leads = new Set()
  for (const h of headingStarts) { const o = offsets.find((x) => x > h); if (o != null) leads.add(o) }

  const ranked = units.map((u) => {
    const parts = { positions: [], sections: [], function: null, titleTerm: false }
    let functionWeight = -Infinity
    for (const m of u.members) {
      const v = view.get(m.k) || {}
      const s = sectionAt(sections, m.offset)
      if (s) { parts.positions.push(s.how === 'fallback' ? `${s.group}Fallback` : s.group); parts.sections.push(s.kind) }
      if (m.offset != null && m.offset < titleEnd) parts.positions.push('titleBlock')
      else if (m.offset != null && m.offset < SALIENCE.openingChars && s?.kind !== 'opening-fallback') parts.positions.push('opening')
      if (leads.has(m.offset)) parts.positions.push('sectionLead')
      const w = SALIENCE.function[v.function] ?? 0
      if (w > functionWeight) { functionWeight = w; parts.function = v.function || 'other' }
      if (!parts.titleTerm) {
        const shared = new Set(contentStems(v.text || '').filter((x) => titleStems.has(x)))
        const figure = titleFigures.length && anchorsIn(v.text || '').some((a) => titleFigures.some((t) => sameFigure(a, t)))
        if (shared.size >= SALIENCE.titleTermMinShared || figure) parts.titleTerm = true
      }
    }
    parts.positions = [...new Set(parts.positions)]
    parts.sections = [...new Set(parts.sections)]
    const score = parts.positions.reduce((s, p) => s + SALIENCE.position[p], 0) + (parts.titleTerm ? SALIENCE.titleTerm : 0) + (Number.isFinite(functionWeight) ? functionWeight : 0)
    const spread = new Set(u.members.map((m) => m.paragraph)).size
    const first = Math.min(...u.members.map((m) => (m.offset == null ? Infinity : m.offset)))
    return { id: u.id, score, statements: u.statements, spread, first, canonical: u.canonical, parts }
  })
  // Position and function first; restatement and spread break ties; then document order.
  ranked.sort((a, b) => b.score - a.score || b.statements - a.statements || b.spread - a.spread || a.first - b.first || a.canonical - b.canonical)
  const above = ranked.filter((r) => r.score >= SALIENCE.threshold).length
  const eligible = ranked.length >= SALIENCE.floor
  const keyCount = !eligible ? 0 : Math.min(SALIENCE.cap, Math.max(SALIENCE.floor, above))
  ranked.forEach((r, i) => {
    r.rank = i + 1
    r.key = i < keyCount
    r.filled = r.key && r.score < SALIENCE.threshold
    r.reason = r.key ? reasonFor(r) : null
  })
  const fn = {}
  for (const v of views) if (v.sort === 'claim' || v.sort === 'prescriptive') fn[v.function || 'other'] = (fn[v.function || 'other'] || 0) + 1
  const keyFn = {}
  for (const r of ranked.filter((x) => x.key)) keyFn[r.parts.function] = (keyFn[r.parts.function] || 0) + 1
  return {
    config: SALIENCE_CONFIG, version: SALIENCE.version,
    ranked: ranked.map(({ first, canonical, ...r }) => r),
    key: ranked.filter((r) => r.key).map((r) => r.id),
    sections: sections.map((s) => ({ kind: s.kind, group: s.group, how: s.how, start: s.start, end: s.end, ...(s.head != null ? { head: s.head } : {}) })),
    counts: {
      claims: ranked.length, aboveThreshold: above, key: keyCount, eligible,
      // Where the reader found the argument's sections: by heading, by position, or neither.
      coverage,
      floorBound: eligible && above < SALIENCE.floor, capBound: above > SALIENCE.cap,
      // Claim function, unvalidated: how often each value fires in the claim set and among key claims.
      functionInClaimSet: fn, functionInKeyClaims: keyFn,
    },
  }
}

// Why a key claim was chosen, in words a reader can disagree with. PROVISIONAL — not ratified (template).
function reasonFor(r) {
  const p = r.parts
  const where = []
  if (p.sections.length) where.push(`it sits in ${p.sections.map((s) => SECTION_WORDS[s]).join(' and ')}`)
  if (p.positions.includes('titleBlock')) where.push('it is in the title block')
  else if (p.positions.includes('opening')) where.push("it is in the document's opening")
  if (p.positions.includes('sectionLead')) where.push('it opens a section')
  if (p.titleTerm) where.push('it repeats a figure or term from the title')
  const bits = [...where, `it ${FUNCTION_WORDS[p.function] || FUNCTION_WORDS.other}`]
  if (r.statements > 1) bits.push(`it is stated ${r.statements} times`)
  const text = bits.length > 1 ? `${bits.slice(0, -1).join('; ')}; and ${bits[bits.length - 1]}` : bits[0]
  return `${text[0].toUpperCase()}${text.slice(1)}.${r.filled ? ' It scores below the line for a key claim, and is included so the argument has three key claims.' : ''}`
}
