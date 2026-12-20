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
  flag: (key) => `flag-${key}`,
  level: (key) => `severity-${key}`,
  signal: (id) => `signal-${id}`,
}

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
 * The stats row. `flagged` counts claims with any flag once; a claim can be
 * both unsupported (or overconfident) and an overreach, so
 * unsupported + overconfident + overreach − twoFlags = flagged. Every claim is
 * judged once, at the standard's strictest setting, so these are the counts
 * the score is made from.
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
 * The argument (claim-unit Part F): how many key claims hold, with the weakest
 * key claim named. Replaces the 0–10 score on the brief. PROVISIONAL — not
 * ratified (templates).
 */
// Advice with no study and no source, counted on its own (evidence-detection
// Part 2). PROVISIONAL — not ratified (template).
export const adviceText = (n, more = true) => `${n}${more ? ' more' : ''} ${n === 1 ? 'recommends' : 'recommend'} action, citing nothing, in a document that reports no study of its own.`

export function argumentBox(result) {
  const a = result.argument
  if (!a) return null
  if (!a.eligible) return { score: 'No argument', summary: 'The document makes fewer than three claims, too few to read an argument from.', weakest: null, href: `${METHOD}#${ANCHORS.argument}` }
  const { supported: s, of: n, adviceNoStudy: adv = 0 } = a.share
  if (n === 0) {
    return {
      score: `${adv} of ${adv} key claims are advice`,
      summary: 'Each recommends action, citing nothing, and the document reports no study of its own.',
      weakest: null,
      href: `${METHOD}#${ANCHORS.argument}`,
    }
  }
  const weakest = s < n && a.weakest ? result.claims.find((c) => c.k === a.weakest.k) : null
  const summary = s === n ? `${adv ? (n === 1 ? 'It is' : 'Each is') : 'Each key claim is'} stated no more strongly than its evidence supports.`
    : s === 0 ? 'No key claim is stated within what its evidence supports.'
      : `${s} of the ${n} key claims ${s === 1 ? 'is' : 'are'} stated within what ${s === 1 ? 'its' : 'their'} evidence supports.`
  return {
    score: `${s} of ${n} key claims hold`,
    summary: adv ? `${summary} ${adviceText(adv)}` : summary,
    weakest: weakest ? weakest.text : null,
    href: `${METHOD}#${ANCHORS.argument}`,
  }
}

/** The background: the claims outside the argument, as context. PROVISIONAL — not ratified (template). */
export function backgroundParts(result) {
  const b = result.background
  const advice = b?.adviceNoStudy || 0
  if (!b || !result.argument?.eligible || !(b.claims + advice)) return null
  return { notClear: b.notClear, claims: b.claims, pct: b.claims ? Math.round((100 * b.notClear) / b.claims) : null, advice }
}
export function backgroundText(result) {
  const p = backgroundParts(result)
  if (!p) return null
  const held = p.claims ? `${p.notClear} of the ${p.claims} other ${plural(p.claims, 'claim', 'claims')} (${p.pct}%) ${plural(p.notClear, 'does', 'do')} not hold.` : null
  const advice = p.advice ? (held ? ` ${adviceText(p.advice)}` : `the other ${p.advice === 1 ? 'claim' : `${p.advice} claims`} ${adviceText(p.advice, false).replace(/^\d+ /, '')}`) : ''
  return `Context, not part of the argument: ${held || ''}${advice}`
}

/** Every string at the top of the brief, as the page shows it. */
export function briefTop(result, rubric) {
  const reading = readingOf(rubric, result.posture)
  const s = result.documentScore
  const st = statsOf(result)
  return {
    kicker: 'Evidence brief',
    readAs: reading.readAs,
    heldTo: reading.heldTo,
    headline: result.summary.verdict,
    dek: s?.genreNote || null,
    // The argument replaces the 0–10 score (claim-unit Part F); the score stays
    // in the result, unread here, for The List's write path until Part G.
    verdictBox: argumentBox(result),
    stats: st,
    levels: levelsText(st),
    breakdown: breakdownText(st),
    scoreLine: backgroundText(result),
  }
}
