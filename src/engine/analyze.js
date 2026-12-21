// ─────────────────────────────────────────────────────────────────────────────
// analyze(document, rubric) → AnalysisResult         ── engine entry point
//
// Orchestrates the four steps, then assembles the one-page brief's three layers:
//   · verdict        — plain-language headline synthesised from the counts
//   · patterns       — named flags + 2–3 verbatim example lines from the doc
//   · distribution   — how claims spread across the rubric's evidence ladder
//
// The rubric is INJECTED. This file imports no rubric by name and contains no
// per-document-type branching — every difference between research, corporate,
// journalism and general comes from the config object passed in.
// ─────────────────────────────────────────────────────────────────────────────

import { extractClaims, splitSentences } from './extractClaims.js'
import { attributeClaims, selfCitationCounter, locateSentences } from './attribution.js'
import { linkEvidence } from './linkEvidence.js'
import { parseReferences } from './references.js'
import { buildClaimRecord } from './claimRecord.js'
import { measureAssertiveness } from './measureAssertiveness.js'
import { measureClaim, REQUIREMENT } from './measure/index.js'
import { segmentDocument } from './measure/segment.js'
import { registerRank } from './measure/causalRegister.js'
import { strengthRank } from './measure/recommendation.js'
import { profileDocument } from './profile/index.js'
import { hostOf } from './profile/provenance.js'
import { gradeEvidence } from './gradeEvidence.js'
import { ownStudyContext, inDocumentSupport } from './inDocument.js'
import { readDesign, namesDesign } from './design/read.js'
import { buildGap } from './gap.js'
import { buildLanes } from './lanes/resolve.js'
import { detectMismatch } from './detectMismatch.js'
import { PATTERN_META, FLAG_ORDER } from './patterns.js'
import { runSignals } from './signals/index.js'
import { isDisclosedAbsence } from './disclosure.js'
import { scoreDocument, SCORE_WEIGHTS } from './scoreDocument.js'
import { severityOf, levelCounts, bySeverity, CENTRAL_FUNCTIONS } from './severity.js'
import { sortSentence, sortCounts } from './claims/sort.js'
import { identifyClaims, IDENTITY, IDENTITY_CONFIG } from './claims/identity.js'
import { rankClaims, salienceView } from './claims/salience.js'
import { claimEvidence, consistencyOf, argumentOf, backgroundOf, wholeOf, claimCountsOf } from './claims/argument.js'

/** @typedef {import('./types.js').RubricConfig} RubricConfig */
/** @typedef {import('./types.js').AnalysisResult} AnalysisResult */
/** @typedef {import('./types.js').Claim} Claim */

const STRONG_WEIGHT = 3 // tier weight at/above which a claim reads as "strong"
const RULE_CITE = /\b\d+\s+(?:CFR|C\.F\.R\.|U\.S\.C\.)\b|§\s*\d|\bFinal\s+Rule\b|\b(?:Subpart|Part)\s+\d+[A-Z]?\b|\bSection\s+\d+(?:\.\d+)*\s+of\s+the\b/g
const REGULATORY_MIN = 3 // PROVISIONAL — not ratified
const DISCOUNTED_PROVENANCE = SCORE_WEIGHTS.DISCOUNTED_PROVENANCE
// Claim functions checked against the design ceiling (a method statement or a
// background claim about others' work is not this document's causal claim).
const CEILING_FUNCTIONS = new Set(['own-result', 'interpretation', 'recommendation'])

// A URL on the publisher's own site is self-reported evidence, not third-party.
function markOwnSiteUrls(citations, provenance) {
  const host = provenance.publisherHost
  const org = provenance.org.map((t) => t.toLowerCase())
  return citations.map((c) => {
    if (c.type !== 'url') return c
    const h = hostOf(c.raw)
    const own = (host && (h === host || h.endsWith('.' + host) || host.endsWith('.' + h))) || org.some((t) => /^[a-z0-9-]+$/.test(t) && h.split('.').includes(t))
    return own ? { ...c, type: 'url-own' } : c
  })
}

// causal-overreach: the claim's causal register or advice strength above what
// the design licenses. Disclosure-invariant — hedging or a limitations
// paragraph does not suppress it (self-disclaimed-causality is a zero-weight note).
// A quoted, attributed statement is the source's claim, reported — not this
// document's (the echo of an overreaching source is a known gap, not a flag).
const QUOTED = /[“"][^”"]{25,}[”"]/
const ATTRIBUTED = /\b(?:said|says|states|stated|adds|added|notes|noted|observes|explains|writes|wrote|told|according to)\b/i

function overreachOf(m, design, posture, text) {
  if (!CEILING_FUNCTIONS.has(m.function)) return null
  if (QUOTED.test(text) && ATTRIBUTED.test(text)) return null
  const ceiling = design.ceiling
  const registerOver = registerRank(m.register.register) - registerRank(ceiling.maxRegister)
  const adviceOver = strengthRank(m.recommendation.strength) - strengthRank(ceiling.maxRecommendation)
  const distance = Math.max(registerOver, adviceOver)
  if (distance <= 0) return null
  return {
    flag: 'causal-overreach',
    distance,
    explanation: {
      causalRegister: m.register.register,
      recommendation: m.recommendation.strength,
      designCeiling: ceiling,
      design: design.design,
      designEvidence: design.evidence.slice(0, 2).map((e) => e.span),
      posture,
    },
  }
}

/**
 * @param {string} document   raw pasted text
 * @param {RubricConfig} rubric
 * @param {string} [posture]  active posture; defaults to rubric.defaultPosture
 * @returns {AnalysisResult}
 */
export function analyze(document, rubric, posture = rubric.defaultPosture, options = {}) {
  // ── Measurement (rubric-invariant) ────────────────────────────────────────
  // Who is speaking and what study stands behind the text (profile/).
  const profile = profileDocument(document, { sourceUrl: options.sourceUrl || '' })
  // The reference list after its heading, and reference entries anywhere, are
  // apparatus: they go to `references`, never to claims. Markers link to them
  // (linkEvidence).
  const { body, references: listed } = segmentDocument(document)
  const references = listed.map((text) => ({ text, via: 'reference-list' }))
  // Every sentence extraction drops, with its rule: the claim sort's
  // not_a_claim outcomes that never reach judgment (claims/sort.js).
  const dropped = []
  const raw = extractClaims(body, rubric.extraction, {
    rubricId: rubric.base || rubric.id,
    publisher: profile.provenance.publisher || [],
    onDrop: (text, rule, k) => {
      if (rule === 'reference-entry') references.push({ text, via: 'pattern' })
      dropped.push({ k, rule, len: text.length })
    },
  }).map((c0) => ({ ...c0, citations: markOwnSiteUrls(c0.citations, profile.provenance) }))

  // ── Attribution: whose finding each claim reports (rubric-invariant) ──────
  // The label rides on the claim and on its flag explanations; own-prior
  // claims feed the one self-citation counter the profile and the
  // self-citation signal both read.
  const publisher = profile.provenance.publisher || []
  // Superscript markers cite only where the reference list is numbered.
  const superscriptMarkers = parseReferences(references.map((r) => r.text)).some((e) => e.number != null)
  const sentences = splitSentences(body)
  const attribution = attributeClaims(body, raw, sentences, { publisher, superscriptMarkers })

  // ── Stage 4: link each claim to the evidence it leans on ──────────────────
  // options.stubEvidence (claim-unit Part C's invariance check, never the app):
  // every claim links to nothing, so the check can show salience ignores evidence.
  const evidence = options.stubEvidence
    ? raw.map(() => ({ status: 'unlinked', links: [], tried: [], reason: 'stubbed', citations: [], ownStudy: null }))
    : linkEvidence({
      claims: raw, attribution: attribution.claims, where: attribution.where, layout: attribution.layout,
      references: references.map((r) => r.text), design: profile.design, publisher,
    })

  // One reading for the whole brief: every claim is judged at the standard's
  // strictest setting, the one the score uses, so the flags a reader sees are
  // the ones the score counts. The posture (what the document reads as) sets
  // the wording, never the judgment. Engine cleanup, Nov. 2026.
  const judgePosture = rubric.strictestPosture || rubric.defaultPosture
  const discount = DISCOUNTED_PROVENANCE.includes(profile.provenance.kind)
  const ladderDesc = [...rubric.ladder].sort((a, b) => b.rank - a.rank)

  // A document that summarizes a rule cites its sections again and again
  // ("40 CFR 112", "§ 1910.1001", "Final Rule", "Subpart F"). Its sentences in
  // the rule's language report the rule, and link to it. PROVISIONAL — not ratified.
  const regulatory = (body.match(RULE_CITE) || []).length >= REGULATORY_MIN

  const measured = raw.map((c) => measureClaim(c, { design: profile.design.inherited ? 'none-reported' : profile.design.design, regulatory }))
  // In-document evidence (evidence-detection Part 1, inDocument.js): what the
  // document's own results state, so its readings of them can link to its study.
  const own = ownStudyContext({ design: profile.design, statements: raw.map((c, i) => ({ text: c.text, function: measured[i].function })) })

  /** @type {Claim[]} */
  const claims = raw.map((c, i) => {
    const m = measured[i]
    const { citations: linkedCitations, ownStudy, ...ev } = evidence[i]
    const attr = attribution.claims[i]
    // ── Judgment (the rubric's) ─────────────────────────────────────────────
    // Grading reads the claim's links: the tokens behind them, and the
    // in-document rung its tie to the document's own study reaches: an own
    // result, an own-study link (caption or section scope), or an interpretation
    // tied to the study (inDocument.js, one rung below).
    const tier = measureAssertiveness(c, rubric, m.certainty.tier)
    // Reported speech is the speaker's claim, not the document's: it is graded
    // as attributed, as "according to …" is, so a quote stated no more firmly
    // than an attributed statement may be is not charged as citing nothing.
    // PROVISIONAL — not ratified.
    const spoken = attribution.claims[i]?.label === 'quoted' ? [{ type: 'phrase', raw: `quoted: ${attribution.claims[i].speaker || 'speaker'}` }] : []
    const ruled = regulatory && m.function === 'background' && REQUIREMENT.test(c.text) ? [{ type: 'phrase', raw: 'the rule this document summarizes' }] : []
    const linked = { text: c.text, citations: [...linkedCitations, ...spoken, ...ruled] }
    const cited = gradeEvidence(linked, rubric.ladder)
    const support = inDocumentSupport({ text: c.text, function: m.function, ownStudyLink: !!ownStudy }, own, rubric, { step: options.inDocumentStep })
    const reached = gradeEvidence(linked, rubric.ladder, { inDocumentRung: support.rung })
    // Did the rung come from the document's own evidence rather than a citation?
    const inDocument = reached.key !== cited.key
    // A firm's or a press office's own evidence counts one rung lower: it is
    // self-reported until someone else checks it.
    let rung = reached
    if (discount && inDocument) {
      const lower = ladderDesc.find((r) => r.rank < reached.rank)
      rung = lower && lower.rank >= cited.rank ? lower : cited
    }
    // A method statement reports what was done, not a claim — never flagged.
    const mismatch = m.function === 'method' ? null : detectMismatch({ tier, rung }, rubric.tolerance, judgePosture)
    let flag = mismatch ? mismatch.flag : null
    let explanation = mismatch ? { ...mismatch.explanation, attribution: attr, evidence: ev } : null

    // Disclosed-absence: an openly hedged/stated absence (right-of-reply, "we
    // did not verify", "in my experience") is honest hedging, not a hidden gap.
    // Suppress the unsupported-assertion penalty when the disclosed nullSeverity
    // falls below 'flag'. (Baseline claims disclose nothing → no change.)
    const disclosed = isDisclosedAbsence(c.text, rubric)
    if (flag === 'unsupported-assertion' && disclosed) {
      const tierIndex = rubric.tiers.findIndex(t => t.key === tier.key)
      const sev = rubric.tolerance.nullSeverity(tierIndex, judgePosture, true)
      if (sev === 'none' || sev === 'note') { flag = null; explanation = null }
    }

    const overreach = overreachOf(m, profile.design, posture, c.text)
    return {
      ...c, tier, rung, citedRung: cited, inDocument, inDocumentBasis: inDocument ? support.basis : null, discounted: rung !== reached, flag, explanation, disclosed,
      certainty: m.certainty, function: m.function, register: m.register, recommendation: m.recommendation,
      attribution: attr, evidence: ev,
      overreach: overreach ? { ...overreach, explanation: { ...overreach.explanation, attribution: attr, evidence: ev } } : null,
    }
  })
  profile.provenance.selfCitation = selfCitationCounter(profile.provenance, claims, publisher)

  // ── Document-level signals (Part C) ───────────────────────────────────────
  const citations = claims.flatMap(c => c.citations)
  const signals = runSignals(document, claims, citations, posture, rubric, profile)

  // posture-gate: experiential writing with no authority markers makes no
  // expert claims → zero flags, a first-class "no obligation" verdict.
  const gate = signals.find(s => s.gate)
  if (gate) {
    for (const c of claims) { c.flag = null; c.explanation = null; c.overreach = null }
  }

  // ── The claim sort (claim-unit Part A): four outcomes per sentence ───────
  // Read-only, after every judgment: no tier, rung, flag or count above moves.
  // Dropped sentences are kept as where they sit and why, never their text.
  for (const c of claims) { const s = sortSentence(c); c.sort = s.sort; c.sortRule = s.rule }
  // options.sortOff (the Part C repair's consequence test, never the app):
  // every judged sentence in the claim set as a claim, as before Part A.
  if (options.sortOff) for (const c of claims) { c.sort = 'claim'; c.sortRule = 'sort-off' }
  const at = locateSentences(body, sentences, attribution.layout)
  const sorted = dropped.map((d) => ({ k: d.k, offset: at[d.k]?.offset ?? null, len: d.len, rule: d.rule }))
  const sortTally = sortCounts(claims, sorted)
  if (sortTally.unsupportable > 0) signals.push(unsupportableSignal(sortTally.unsupportable))

  // ── The document's own study design, read from its method text (gap-score
  // Part A, design/read.js). Read-only: no flag, tier or rung reads it.
  // Work of its own: an own result, a confident own-current attribution, a
  // link to its own study, or an in-document tie.
  const ownWork = claims.some((c) => c.function === 'own-result' || c.inDocument || c.evidence?.ownStudy ||
    (c.attribution?.label === 'own-current' && c.attribution?.confidence === 'high'))
  const designRead = readDesign(body, { publisher, ownWork, inherited: !!profile.design.inherited, described: profile.design.inherited ? profile.design.design : null, layout: attribution.layout, superscriptMarkers })
  // Method statements stay out of the claim count and every denominator: a
  // statement that sits in a design-bearing sentence, names the design itself,
  // and asserts nothing past
  // the method (no own result, reading or advice, no causal or associative
  // wording) is a method statement, as function 'method' is.
  for (const c of claims) {
    const o = at[c.k]?.offset
    if (o == null || c.function === 'method' || CENTRAL_FUNCTIONS.has(c.function) || c.sort === 'prescriptive' || (c.register?.register || 'none') !== 'none') continue
    const len = c.text.length
    if (designRead.bearingAt.some(([b, n]) => Math.min(o + len, b + n) - Math.max(o, b) >= len / 2) && namesDesign(c.text)) c.designMethod = true
  }
  designRead.methodStatements = claims.filter((c) => c.designMethod).length

  // ── Claim identity (claim-unit Part B): restatements grouped into claims ──
  // Read-only, like the sort: reads text, sort, tier and position, never a rung
  // or a flag. Ids are stable only within IDENTITY_CONFIG, recorded with them.
  const identity = identifyClaims(claims, at)
  for (const c of claims) c.claimId = identity.idOf.get(c) ?? null

  // ── Salience and the argument (claim-unit Parts C, D and F) ───────────────
  // Read-only. Salience reads a projection of each statement (text, function,
  // sort, position) and nothing the evidence stage produced; the claim-level
  // evidence reads the statements' judgments and changes none of them.
  const salience = rankClaims(identity.units, claims.map(salienceView), attribution.layout)
  // Advice in a document reporting no study is its own outcome (Part 2).
  const noStudy = !!profile.design.inherited || profile.design.design === 'none-reported'
  const claimEv = claimEvidence(identity.units, claims, { tolerance: rubric.tolerance, posture: judgePosture, gate: !!gate, noStudy })
  const argument = { ...argumentOf(salience, claimEv), ceilings: rubric.tolerance.ceilings[judgePosture] ?? rubric.tolerance.ceilings.default, consistency: consistencyOf(identity.units, claims, claimEv) }
  const background = backgroundOf(salience, claimEv)

  // ── Severity: how much each overstatement matters (severity.js) ───────────
  // Read-only: nothing below that counts flags or scores reads it.
  for (const c of claims) c.severity = severityOf(c)

  // Every claim counted once, for the headline and the stats row (Kyle, Dec.
  // 20); the lead is the share of them that holds, when there is an argument.
  const claimCounts = claimCountsOf(identity.units, claimEv, claims, { strongWeight: STRONG_WEIGHT })
  const whole = argument.eligible ? wholeOf(claimCounts) : null

  // ── Layer 2: named patterns with verbatim examples ────────────────────────
  // The examples lead with the most serious, then follow document order.
  const flaggedAs = (flag) => claims.filter(c => (flag === 'causal-overreach' ? !!c.overreach : c.flag === flag))
  const patterns = FLAG_ORDER.flatMap(flag => {
    const hits = flaggedAs(flag)
    if (hits.length === 0) return []
    return [{
      key: flag,
      name: PATTERN_META[flag].name,
      description: PATTERN_META[flag].description,
      count: hits.length,
      levels: levelCounts(hits),
      examples: [...hits].sort(bySeverity).slice(0, 3).map(c => c.text),
    }]
  })

  // ── Layer 3: evidence-hierarchy distribution across the ladder ────────────
  const ladderLowToHigh = [...rubric.ladder].sort((a, b) => a.rank - b.rank)
  const distribution = ladderLowToHigh.map(rung => ({
    rung,
    count: claims.filter(c => c.rung.key === rung.key).length,
  }))

  // ── Summary counts ────────────────────────────────────────────────────────
  const flagCounts = {
    'unsupported-assertion': flaggedAs('unsupported-assertion').length,
    overconfident: flaggedAs('overconfident').length,
    'causal-overreach': flaggedAs('causal-overreach').length,
  }
  const strongClaims = claims.filter(c => c.tier.weight >= STRONG_WEIGHT).length

  // ── Layer 1: plain-language verdict ───────────────────────────────────────
  // The headline counts claims, each once however it is said (claimCounts;
  // Kyle, Dec. 20): those that do not hold of those judged, and how many of
  // them are serious. The brief's stats row counts the same claims. The
  // sentence counts below (a sentence is flagged when it carries any flag)
  // stay in the summary for The List's write path and the corpus tools.
  const flaggedClaims = claims.filter(c => c.flag || c.overreach).length
  const severityCounts = levelCounts(claims)
  const verdict = gate
    ? GATE_HEADLINE(rubric.documentNoun || 'document')
    : buildVerdict({ rubric, totalClaims: claimCounts.claims, flaggedClaims: claimCounts.flagged, seriousClaims: claimCounts.serious, adviceNoStudy: claimCounts.adviceNoStudy })

  // ── Overall document score (computed last) ────────────────────────────────
  const documentScore = scoreDocument({ claims, signals, posture, rubric, profile })

  // ── Claim records (change set 5): read-only, after every judgment ─────────
  const records = claims.map((c) => buildClaimRecord(c, { profile, design: profile.design }))

  const result = {
    claims,
    records,
    references,
    attribution: { sentences: attribution.sentences },
    sorted,
    units: identity.units,
    identity: { config: IDENTITY_CONFIG, version: IDENTITY.version, tiers: IDENTITY.tiers, counts: identity.counts },
    salience: { config: salience.config, version: salience.version, ranked: salience.ranked, sections: salience.sections, counts: salience.counts },
    argument,
    background,
    whole,
    designRead,
    profile,
    patterns,
    signals,
    posture,
    documentScore,
    summary: {
      verdict,
      totalClaims: claims.length,
      strongClaims,
      flaggedClaims,
      flagCounts,
      severityCounts,
      claimCounts,
      distribution,
      sortCounts: sortTally,
    },
  }
  // ── The gap (gap-score Part D): how far each key claim goes past what its
  // evidence design could show, read last from the result, changing nothing in
  // it. It never says whether a claim is true (gap.js, gapCopy.js).
  result.gap = buildGap(result)
  // ── Claim lanes (claim-lanes Parts B to E): each claim's lane, what sets
  // its limit there, the distance and the reason; its scope features. Read
  // last, changing nothing above. It never says whether a claim is true.
  result.lanes = buildLanes(result, { rubric, body, sentences, where: at })
  claims.forEach((c, i) => {
    const s = result.lanes.statements[i]
    c.lane = { lane: s.lane, by: s.by, confidence: s.confidence }
    records[i].lane = { value: s.lane, tier: 'predicted', span: s.spans[0]?.span || null, status: 'resolved', by: s.by, confidence: s.confidence }
  })
  return result
}

// Unsupportable sentences, counted as one document signal under every rubric.
// A note: it costs nothing. It replaces platitude density, whose phrases are
// now one of the sort's rules. PROVISIONAL — not ratified (wording).
export function unsupportableSignal(n) {
  return {
    id: 'unsupportable',
    severity: 'note',
    informational: true,
    count: n,
    summary: n === 1
      ? 'One sentence says something no evidence could settle: an effect with no size, scope or test, or a possibility with nothing that would show it false.'
      : `${n} sentences say something no evidence could settle: an effect with no size, scope or test, or a possibility with nothing that would show it false.`,
  }
}

// The headline: one sentence, 15 words or fewer, a non-expert can act on.
//
// Binding rule: EVERY number refers to the population it describes. The first
// two are counts of claims over the whole document (claimCountsOf: a claim
// said several ways counts once): flaggedClaims (a claim that does not hold,
// counted once however many tests it fails) of totalClaims, the claims judged. The
// third, after the comma, is how many OF THE FLAGGED are serious (severity.js),
// and says "of them" so it binds there. The per-flag counts, the other levels
// and the strong count go in the stats rows under it, where each is labeled.
// Platitudes are a document signal with their own section and stay out of the
// headline. PROVISIONAL — not ratified (templates).
export const GATE_HEADLINE = (noun) => `This ${noun} speaks from experience, so no claim in it owes a source.`

export function buildVerdict({ rubric, totalClaims, flaggedClaims, seriousClaims = 0, adviceNoStudy = 0 }) {
  const noun = rubric.documentNoun || 'document'
  const n = totalClaims
  const f = flaggedClaims
  const s = Math.min(seriousClaims, f)
  const a = adviceNoStudy
  // Every claim is advice with no study and no source: nothing to hold or fail.
  if (n === 0 && a > 0) return a === 1 ? 'Its one claim recommends action and cites nothing, with no study behind it.' : `Its ${a} claims all recommend action and cite nothing, with no study behind them.`
  if (n === 0) return `We found no claims in this ${noun} to weigh.`
  if (f === 0) return n === 1 ? 'Its one claim stays within what its evidence shows.' : `All ${n} claims stay within what their evidence shows.`
  // How many of the flagged are serious: "4 of them seriously", "none of them seriously".
  const how = f === 1 ? (s ? ', seriously' : ', though not seriously') : s ? `, ${s === f ? 'all' : s} of them seriously` : ', none of them seriously'
  if (f === n) return n === 1 ? `Its one claim says more than its evidence shows${how}.` : `All ${n} claims say more than their evidence shows${how}.`
  return f === 1 ? `1 of ${n} claims says more than its evidence shows${how}.` : `${f} of ${n} claims say more than their evidence shows${how}.`
}
