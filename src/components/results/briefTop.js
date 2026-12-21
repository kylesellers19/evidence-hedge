// ─────────────────────────────────────────────────────────────────────────────
// The top of the evidence brief, as values. ResultsPage renders them and the
// corpus audit records them (checks/lib/brief-top.mjs), so a template change
// shows on every document.
//
// One value sets how the document was read and the standard it was held to:
// the confirmed rubric (a genre's own, or a hybrid composed in
// rubrics/hybrids.js). "Read as" is the hybrid scenario's name, or the
// single genre's reading for its posture; "Held to" is the standard's name;
// the headline and the verdict box name the same rubric's documentNoun. The
// line under the headline is advice only and never names a standard.
//
// Every number links to its definition on the Method page.
// PROVISIONAL — not ratified (labels, anchors, the reconciling lines).
// ─────────────────────────────────────────────────────────────────────────────

import { getRubric } from '../../rubrics/index.js'
import { READ_AS } from '../../engine/scoreDocument.js'
import { gapHeadline, gapHeadlineWithMedian, gapBox, designLine, DISCLAIMER } from '../../engine/gapCopy.js'

export const METHOD = '/method'
export const scoreAnchor = (display) => `score-${display}`
export const standardAnchor = (id) => `standard-${id}`

// Method anchors for every count label, flag type and document signal.
export const ANCHORS = {
  readAs: 'read-as',
  claims: 'claims-weighed',
  strong: 'read-as-strong',
  flagged: 'flagged',
  strictest: 'strictest-setting',
  scale: 'scale',
  argument: 'argument',
  background: 'background',
  gap: 'gap',
  designs: 'study-designs',
  flag: (key) => `flag-${key}`,
  level: (key) => `severity-${key}`,
  signal: (id) => `signal-${id}`,
}
// What the gap means, on the Method page: the brief's box, the add form and
// The List all link a gap here.
export const GAP_HREF = `${METHOD}#${ANCHORS.gap}`

const plural = (n, one, many) => (n === 1 ? one : many)

/** What the document was read as and the standard it was held to. */
export function readingOf(rubric, posture) {
  const standard = getRubric(rubric.base || rubric.id)
  return {
    readAs: rubric.hybrid ? rubric.readAs : READ_AS[posture] || standard.label,
    heldTo: `The ${standard.label.toLowerCase()} standard${rubric.stub ? ', still a draft' : ''}`,
    standardId: standard.id,
    noun: rubric.documentNoun || 'document',
  }
}

/**
 * The sentence counts The List's entries carry (AddToList, scripts/list-load):
 * `flagged` counts sentences with any flag once; a sentence can be both
 * unsupported (or overconfident) and an overreach, so
 * unsupported + overconfident + overreach − twoFlags = flagged. These are the
 * counts the 0–10 score is made from. The brief's own row counts claims
 * (claimStatsOf); The List keeps these beside the gap (Part G).
 */
export function statsOf(result) {
  const s = result.summary
  const fc = s.flagCounts
  return {
    claims: s.totalClaims,
    strong: s.strongClaims,
    flagged: s.flaggedClaims,
    unsupported: fc['unsupported-assertion'],
    overconfident: fc.overconfident,
    overreach: fc['causal-overreach'] || 0,
    twoFlags: (result.claims || []).filter((c) => c.flag && c.overreach).length,
    serious: s.severityCounts?.serious || 0,
    moderate: s.severityCounts?.moderate || 0,
    minor: s.severityCounts?.minor || 0,
  }
}

/**
 * The brief's stats row, in claims, each counted once however it is said
 * (Kyle, Dec. 20, 2026): the same claims as the headline. A claim that fails
 * both tests counts under both, so the same sum holds as for sentences.
 */
export function claimStatsOf(result) {
  const n = result.summary.claimCounts
  if (!n) return statsOf(result)
  return {
    claims: n.claims, strong: n.strong, flagged: n.flagged,
    unsupported: n.unsupported, overconfident: n.overconfident, overreach: n.overreach, twoFlags: n.twoFlags,
    serious: n.serious, moderate: n.moderate, minor: n.minor,
  }
}

/** The stats row's labels, with the Method anchor each links to. */
export function statsLabels(st) {
  return {
    claims: [plural(st.claims, 'claim weighed', 'claims weighed'), ANCHORS.claims],
    strong: ['read as strong', ANCHORS.strong],
    flagged: ['flagged', ANCHORS.flagged],
    unsupported: [plural(st.unsupported, 'cites nothing', 'cite nothing'), ANCHORS.flag('unsupported-assertion')],
    overconfident: [plural(st.overconfident, 'cites too little', 'cite too little'), ANCHORS.flag('overconfident')],
    overreach: [plural(st.overreach, 'claims more cause than the study shows', 'claim more cause than the study shows'), ANCHORS.flag('causal-overreach')],
    serious: ['serious', ANCHORS.level('serious')],
    moderate: ['moderate', ANCHORS.level('moderate')],
    minor: ['minor', ANCHORS.level('minor')],
  }
}

/**
 * The flagged by level (engine/severity.js), the line under the stats row:
 * "Of the 117 flagged, 4 are serious, 30 moderate and 83 minor." The levels
 * present are listed, most serious first; with no serious claim the line ends
 * "; none is serious". As parts, so the page can link each level.
 * PROVISIONAL — not ratified (template).
 */
export function levelParts(st) {
  if (!st.flagged) return null
  const present = ['serious', 'moderate', 'minor'].filter((k) => st[k] > 0).map((k, i) => ({
    key: k, n: st[k], lead: i === 0 ? (st[k] === 1 ? 'is ' : 'are ') : '',
  }))
  return { flagged: st.flagged, present, noneSerious: st.serious === 0 }
}
export function levelsText(st) {
  const p = levelParts(st)
  if (!p) return null
  const items = p.present.map((x) => `${x.n} ${x.lead}${x.key}`)
  const list = items.length > 1 ? `${items.slice(0, -1).join(', ')} and ${items[items.length - 1]}` : items[0]
  return `Of the ${p.flagged} flagged, ${list}${p.noneSerious ? '; none is serious' : ''}.`
}

/** The line by kind, under the line by level, as text (the page renders it with links). */
export function breakdownText(st) {
  if (!st.flagged) return null
  const L = statsLabels(st)
  const parts = [
    st.unsupported && `${st.unsupported} ${L.unsupported[0]}`,
    st.overconfident && `${st.overconfident} ${L.overconfident[0]}`,
    st.overreach && `${st.overreach} ${L.overreach[0]}`,
  ].filter(Boolean)
  const list = parts.length > 1 ? `${parts.slice(0, -1).join(', ')} and ${parts[parts.length - 1]}` : parts[0]
  const two = st.twoFlags ? ` (${st.twoFlags} ${plural(st.twoFlags, 'claim has', 'claims have')} two flags)` : ''
  return `${list[0].toUpperCase()}${list.slice(1)}${two}.`
}

/**
 * How the score follows from the counts: the claims that hold, as a share of
 * ten, less a point for each problem with the document as a whole (at most
 * two). PROVISIONAL — not ratified (template).
 */
export function scoreParts(result) {
  const s = result.documentScore
  const b = s?.breakdown
  if (!s || s.score == null || !b || b.gate || b.unscored || b.holding == null) return null
  const base = Math.round((100 * b.holding) / b.claimCount) / 10
  return { holding: b.holding, claims: b.claimCount, base, less: b.problemPenalty || 0, floored: base - (b.problemPenalty || 0) < 1 }
}
const one = (x) => (Number.isInteger(x) ? `${x}.0` : String(x))
export function scoreText(result) {
  const p = scoreParts(result)
  if (!p) return null
  const less = p.less ? `, less ${p.less} for ${p.less === 1 ? 'a problem' : 'problems'} with the document as a whole` : ''
  return `${p.holding} of ${p.claims} claims hold, which gives ${one(p.base)} of 10${less}${p.floored ? '; the scale stops at 1' : ''}.`
}

/**
 * The lead (Kyle, Dec. 20, 2026; evidence-detection Part 5): how many of the
 * document's claims hold, key and context together. The argument sits
 * underneath as the explanation: how many of the key claims hold, and the
 * weakest of them named. PROVISIONAL — not ratified (templates).
 */
// Advice with no study and no source, counted on its own (evidence-detection
// Part 2): "4 claims recommend action, …". PROVISIONAL — not ratified (template).
export const adviceClaims = (n) => `${n} ${n === 1 ? 'claim recommends' : 'claims recommend'} action, citing nothing, in a document that reports no study of its own.`

// The argument, as one sentence under the lead.
function argumentLine(share) {
  const { supported: s, of: n, adviceNoStudy: adv = 0 } = share
  if (n === 0) return `Its ${adv === 1 ? 'key claim recommends' : `${adv} key claims recommend`} action, citing nothing, and the document reports no study of its own.`
  if (n === 1) return `Its one key claim ${s ? 'holds' : 'does not hold'}.`
  if (s === n) return n === 2 ? 'Both of its key claims hold.' : `All ${n} of its key claims hold.`
  if (s === 0) return n === 2 ? 'Neither of its key claims holds.' : `None of its ${n} key claims holds.`
  return `${s} of its ${n} key claims ${s === 1 ? 'holds' : 'hold'}.`
}

export function argumentBox(result) {
  const a = result.argument
  if (!a) return null
  const href = `${METHOD}#${ANCHORS.argument}`
  if (!a.eligible) return { score: 'No argument', summary: 'The document makes fewer than three claims, too few to read an argument from.', weakest: null, href }
  const w = result.whole
  if (!w || w.of === 0) {
    return { score: 'Only advice', summary: 'Every claim recommends action, citing nothing, and the document reports no study of its own.', weakest: null, href }
  }
  const weakest = a.share.of > a.share.supported && a.weakest ? result.claims.find((c) => c.k === a.weakest.k) : null
  const x = boxCarriesLeftOut(result) ? excludedShare(result) : null
  return {
    score: `${w.held} of ${w.of} claims hold`,
    // Above EXCLUDED_SHARE_PROMINENCE the box says what its count leaves out.
    leftOut: x ? { lead: 'Not counted', rest: leftOutRest(x.advice, x.total) } : null,
    summary: argumentLine(a.share),
    weakest: weakest ? weakest.text : null,
    href,
  }
}

/**
 * When the box must say what its count leaves out (brief-headline Part C).
 * Advice with no study is left out of the count; above this share of the
 * claims the box could count (those it counts and that advice), the box names
 * it itself instead of leaving it to a line under the stats row, so a count of
 * part of the document is not read as the whole of it. Set against the
 * ed-lead ledger (1,850 reports with an argument): 0.20 sits near its 94th
 * percentile, 118 reports above it; the 150 peer papers have 1.
 * PROVISIONAL — not ratified.
 */
export const EXCLUDED_SHARE_PROMINENCE = 0.2

/** Advice with no study, as a share of the claims the box could count. */
export function excludedShare(result) {
  const n = result.summary?.claimCounts
  if (!n) return null
  const total = n.claims + n.adviceNoStudy
  return total ? { advice: n.adviceNoStudy, total, share: n.adviceNoStudy / total } : null
}

/** Whether the box itself names the advice its count leaves out. */
export function boxCarriesLeftOut(result) {
  const x = excludedShare(result)
  return !!(result.argument?.eligible && result.whole?.of && x && x.advice > 0 && x.share > EXCLUDED_SHARE_PROMINENCE)
}

// The box's line, after "Not counted: ". PROVISIONAL — not ratified (template).
const leftOutRest = (n, total) => `${n} of its ${total} claims, which recommend action, citing nothing, in a document that reports no study of its own.`
export const leftOutText = (leftOut) => (leftOut ? `${leftOut.lead}: ${leftOut.rest}` : null)

/**
 * Claims the lead leaves out: advice with no study and no source, which
 * neither holds nor fails. PROVISIONAL — not ratified (template).
 */
export function notCountedParts(result) {
  const n = result.summary.claimCounts?.adviceNoStudy || 0
  // When the box names it (EXCLUDED_SHARE_PROMINENCE), it is not said twice.
  if (boxCarriesLeftOut(result)) return null
  return n && result.summary.claimCounts.claims ? { advice: n } : null
}
export function notCountedText(result) {
  const p = notCountedParts(result)
  if (!p) return null
  return `Not counted: ${adviceClaims(p.advice)}`
}

/**
 * The top box from the gap (gap-score Part E): the worst key claim's distance
 * as the score, the median beside it, the share of claims that hold as a
 * description only, and the furthest claim named. It never says whether a
 * claim is true (gapCopy.js). PROVISIONAL — not ratified (template).
 */
export function gapVerdictBox(result) {
  const b = gapBox(result.gap, result.argument?.eligible ? result.whole : null)
  if (!b) return null
  // The furthest claim is quoted under the headline, so the box doesn't repeat it.
  const w = result.gap.worst
  // Above EXCLUDED_SHARE_PROMINENCE the box says what the share in its
  // description leaves out (brief-headline Part C, carried in consolidation
  // Part A). The line follows the description, where the count is, so it is
  // not read as something the gap leaves out.
  const x = boxCarriesLeftOut(result) ? excludedShare(result) : null
  return {
    score: b.score, summary: b.summary, weakest: null, href: GAP_HREF,
    leftOut: x ? { lead: 'Not counted', rest: leftOutRest(x.advice, x.total) } : null,
    leftOutAfter: true,
    ariaLabel: 'How far its claims go past their evidence',
    // The mark's value: how close the furthest key claim stays, 1 less its gap
    // over its scale's largest; none when the gap can't be read.
    mark: w ? 1 - w.gap / w.max : null,
  }
}

/** Every string at the top of the brief, as the page shows it. */
export function briefTop(result, rubric) {
  const reading = readingOf(rubric, result.posture)
  const s = result.documentScore
  const st = claimStatsOf(result)
  const gap = result.gap || null
  const worst = gap?.worst?.gap > 0 ? result.claims.find((c) => c.k === gap.worst.canonical) : null
  return {
    kicker: 'Evidence brief',
    readAs: reading.readAs,
    heldTo: reading.heldTo,
    // The headline states the worst gap in words and names the design that
    // sets it, with the median key claim on the same line (consolidation
    // Part E); the claim is quoted under it (gap-score Part E). The count
    // sentence stays as a description in the stats row (counts).
    headline: gap ? gapHeadlineWithMedian(gap, { noun: reading.noun, gateHeadline: result.summary.verdict }) : result.summary.verdict,
    headlineClaim: worst ? worst.text : null,
    counts: gap && !/speaks from experience/.test(result.summary.verdict) ? result.summary.verdict : null,
    design: gap ? designLine(gap) : null,
    disclaimer: gap ? DISCLAIMER : null,
    dek: s?.genreNote || null,
    // The worst gap leads (gap-score Part D); the share of claims that hold
    // stays as a description inside the box. The 0–10 score stays in the
    // result, unread here; The List carries the gap (Part G).
    verdictBox: gap ? gapVerdictBox(result) : argumentBox(result),
    stats: st,
    levels: levelsText(st),
    breakdown: breakdownText(st),
    scoreLine: notCountedText(result),
  }
}
