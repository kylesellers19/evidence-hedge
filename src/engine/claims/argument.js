// ─────────────────────────────────────────────────────────────────────────────
// Claim-level evidence (claim-unit Part D) and the two outputs that replace the
// 0–10 score (Part F).
//
// Part D, per claim (an identity unit), from its statements' judgments, which
// it reads and never changes (acceptance standard 1):
//   · rung: the best rung any statement reaches
//   · tier: the strongest statement's (Gate 1); the spread is identity's
//   · overreach: the largest of the statements' design overreach
//   · the evidence ceiling: the rubric's detectMismatch on that tier and rung,
//     at the posture every sentence is judged at. A method statement is never
//     an assertion (as for sentences), a disclosed absence the rubric lets
//     pass passes (as for sentences), and a prescriptive claim is exempt from
//     the evidence ceiling and judged on design alone (Gate 1).
//   A claim of one statement clears exactly when its sentence carries no flag
//   (prescriptive claims aside); counts.consistency holds that on every run.
//
// Part F, per document:
//   · the argument: how many key claims (salience.js) clear their ceilings,
//     as share supported (s of N), with the weakest key claim named. Version 1
//     also read GRADE's weakest-outcome rule (Guyatt et al. 2008; 2011); it
//     failed 97% of the corpus and was dropped (Kyle, Dec. 19). The weakest key
//     claim stays named, as a pointer, not a verdict.
//   · the background: the share of the other claims that do not clear,
//     labeled as context
//
// Advice with no study (evidence-detection Part 2, Kyle, Dec. 20): a claim
// that recommends action (sorted prescriptive), in a document that reports no
// study (design none reported, or inherited from a source it cites), and cites
// no external evidence for it, is a third outcome: neither holds nor fails. It
// is not an overreach against a design that does not exist, and it is not
// supported. It is counted and named on its own, in the argument and in the
// background; the share that holds is over the claims that can hold or fail.
// Sentence flags are not touched: this is the claim's outcome, not a
// reclassification of any sentence.
// No single number. The legacy 0–10 score (scoreDocument.js) is still computed
// for The List's write path until Part G restamps it; nothing on the brief
// shows it.
// ─────────────────────────────────────────────────────────────────────────────

import { detectMismatch } from '../detectMismatch.js'

export const ARGUMENT = {
  version: 3,
}
export const OUTCOMES = ['holds', 'fails', 'advice-no-study']

// External evidence a claim's statement cites: a marker, footnote or hyperlink,
// a "Source:" caption naming someone else, or a citation token in the sentence
// its attribution did not route (a proximity link). PROVISIONAL — not ratified.
const EXTERNAL_TOKENS = new Set(['numeric', 'author-year', 'doi', 'url', 'phrase'])
export const citesExternal = (c) => (c.evidence?.links || []).some((l) =>
  ['marker', 'hyperlink', 'footnote'].includes(l.basis) ||
  (l.basis === 'caption' && l.target?.kind === 'source') ||
  (l.basis === 'proximity' && EXTERNAL_TOKENS.has(l.target?.type)))

/**
 * Part D: each claim's evidence, from its statements.
 * @param {object[]} units  identity units
 * @param {object[]} claims judged statements (k, tier, rung, flag, overreach, disclosed, function)
 * @param {{ tolerance:object, posture:string, gate?:boolean, noStudy?:boolean }} ctx
 *   noStudy: the document reports no study of its own (Part 2's advice outcome)
 * @returns {Map<string, object>}
 */
export function claimEvidence(units, claims, { tolerance, posture, gate = false, noStudy = false, ladder = null, publisher = [] }) {
  const byK = new Map(claims.map((c) => [c.k, c]))
  // The evidence union (given-claims Part A0), only when the caller passes the
  // ladder: analyze does not, so the engine's result is unchanged.
  const unions = ladder ? evidenceUnion(units, claims, { ladder, publisher }) : null
  const table = tolerance.ceilings[posture] ?? tolerance.ceilings.default
  const out = new Map()
  for (const u of units) {
    const members = u.members.map((m) => byK.get(m.k)).filter(Boolean)
    const asserted = members.filter((c) => c.function !== 'method')
    const pool = asserted.length ? asserted : members
    const strongest = pool.reduce((b, c) => (c.tier.weight > b.tier.weight ? c : b), pool[0])
    const best = members.reduce((b, c) => (c.rung.rank > b.rung.rank ? c : b), members[0])
    const tier = strongest.tier
    const rung = best.rung
    const ceiling = table[rung.rank] ?? table[table.length - 1]
    const steps = tier.weight - ceiling
    const mismatch = asserted.length ? detectMismatch({ tier, rung }, tolerance, posture) : null
    const exempt = u.sort === 'prescriptive'
    // A disclosed absence the rubric lets pass, on every statement at the claim's tier.
    const disclosed = mismatch?.flag === 'unsupported-assertion' &&
      asserted.filter((c) => c.tier.weight === tier.weight).every((c) => c.disclosed && !c.flag)
    const evidenceClear = gate || exempt || !mismatch || disclosed
    const reach = members.map((c) => c.overreach?.distance ?? null).filter((d) => d != null)
    const overreach = reach.length ? Math.max(...reach) : null
    const designClear = gate || overreach == null
    const shortfall = Math.max(evidenceClear ? 0 : steps, designClear ? 0 : overreach, 0)
    // Advice with no study and no source: its own outcome (Part 2).
    const adviceNoStudy = !gate && exempt && noStudy && !members.some(citesExternal)
    const outcome = adviceNoStudy ? 'advice-no-study' : evidenceClear && designClear ? 'holds' : 'fails'
    out.set(u.id, {
      id: u.id, sort: u.sort, statements: u.statements, canonical: u.canonical,
      tier: tier.key, tierWeight: tier.weight, tierSpread: u.tierSpread,
      rung: rung.key, rungRank: rung.rank, ceiling, steps,
      mismatch: evidenceClear ? null : mismatch.flag,
      exempt, disclosed, overreach, evidenceClear, designClear,
      outcome, supported: outcome === 'holds', shortfall,
      // How much room a claim that clears has (its ceiling less its tier); 0 at the edge.
      margin: evidenceClear && !exempt ? ceiling - tier.weight : null,
      ...(unions ? { union: unions.get(u.id) } : {}),
    })
  }
  return out
}

// ─────────────────────────────────────────────────────────────────────────────
// The evidence union, recorded for every claim (given-claims Phase 1, Part A0).
// Measurement only: it reads the statements' links, citation tokens and rungs,
// which linkEvidence and grading set, and changes none of them. Nothing on the
// brief, the score or The List reads it; the harness records it.
//
// Per link, a full type: basis and target ("marker:reference",
// "marker:unresolved", "hyperlink:url", "hyperlink:url-own", "hyperlink:doi",
// "footnote:note", "caption:source", "caption:figure", "caption:own-study",
// "section-scope:own-study", "proximity:<token type>", "speaker"), and whether
// it is independent of the publishing organization. Independent claims less
// (standing rule 4): never a link from a statement the document attributes to
// its own prior or current work, never a link to the publisher's own site,
// never a reference, note, caption or anchor that names the publisher, never a
// speaker (a quote cannot be told from the firm's own staff: claim-unit gap 3),
// never the document's own study.
//
// Per claim, over its statements:
//   rung, rungRank     the best rung (as claimEvidence reads it)
//   producer           the full type that produced that rung on the statement
//                      that holds it: a link type, "in-document:<basis>" (the
//                      document's own study), "keyword" (the rung's words, no
//                      link), "none" (the floor), or "other" (a token with no
//                      link, such as an "et al." phrase, or a rule citation)
//   types              every link type across the statements, sorted
//   citations          distinct citation links (marker, footnote, hyperlink,
//                      source caption); proximity links counted apart; cites
//                      splits them: resolved, unresolved markers, own-site URLs
//   independent        any independent link that reaches a rung above the floor
//   reach              the best rank each link class reaches on its own, read
//                      on the ladder by token type only (never pooled): resolved
//                      (marker:reference, footnote, hyperlink, caption:source),
//                      unresolved (marker:unresolved), proximity, speaker,
//                      ownStudy (the engine's in-document rung), keyword
//   reachIndependent   the same for independent links, resolved and proximity
//
// Every value PROVISIONAL — not ratified. Set Dec. 20, 2026, before the run.
// ─────────────────────────────────────────────────────────────────────────────

export const UNION = { version: 1 }
export const RESOLVED_TYPES = ['marker:reference', 'footnote:note', 'hyperlink:url', 'hyperlink:doi', 'caption:source']
const RESOLVED = new Set(RESOLVED_TYPES)
const CITATION_BASES = new Set(['marker', 'footnote', 'hyperlink'])
const escapeRe = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
const namesPublisher = (text, names) => !!text && names.some((n) => n && new RegExp(`\\b${escapeRe(n)}`, 'i').test(text))
const OWN_VOICE = /\b(?:our|we|us)\b/i

// The token type a note is graded as (linkEvidence's noteCitation, read the same way).
function noteType(text = '') {
  if (/\b10\.\d{4,}\//.test(text)) return 'doi'
  if (/https?:\/\//.test(text)) return 'url'
  if (/\b(?:19|20)\d{2}\b/.test(text) && /[A-Z][\p{L}'’-]+/u.test(text)) return 'author-year'
  return 'phrase'
}

/** A link's full type, the citation token types it hands grading, and its independence. */
export function linkRecord(l, c, publisher = []) {
  const kind = l.target?.kind
  const tok = (raw) => (c.citations || []).find((t) => t.raw === raw || t.raw.slice(0, 120) === raw || t.raw.slice(0, 200) === raw)
  let type
  let tokens = []
  if (l.basis === 'marker') {
    type = kind === 'reference' ? 'marker:reference' : 'marker:unresolved'
    tokens = [/[A-Za-z]/.test(l.anchor || '') ? 'author-year' : 'numeric']
    if (kind === 'reference' && l.target.doi && l.confidence === 'high') tokens.push('doi')
  } else if (l.basis === 'hyperlink') {
    const t = tok(l.anchor) || tok(l.target?.url)
    const tt = t?.type || (/\b10\.\d{4,}\/|doi\.org\//i.test(l.anchor || '') ? 'doi' : 'url')
    type = `hyperlink:${tt === 'url-own' ? 'url-own' : tt === 'doi' ? 'doi' : 'url'}`
    tokens = [tt]
  } else if (l.basis === 'footnote') {
    type = 'footnote:note'
    tokens = [noteType(l.target?.text)]
  } else if (l.basis === 'caption') {
    type = kind === 'source' ? 'caption:source' : kind === 'figure' ? 'caption:figure' : 'caption:own-study'
    tokens = kind === 'source' ? ['phrase'] : []
  } else if (l.basis === 'section-scope') {
    type = 'section-scope:own-study'
  } else if (l.basis === 'proximity') {
    type = `proximity:${l.target?.type || 'unknown'}`
    tokens = [l.target?.type].filter(Boolean)
  } else if (l.basis === 'speaker') {
    type = 'speaker'
    tokens = ['phrase']
  } else type = `${l.basis}:${kind || 'unknown'}`
  const label = c.attribution?.label
  const citing = CITATION_BASES.has(l.basis) || type === 'caption:source' || l.basis === 'proximity'
  const text = l.target?.text || l.anchor || ''
  const independent = citing && label !== 'own-prior' && label !== 'own-current' &&
    !tokens.includes('url-own') && !namesPublisher(text, publisher) &&
    !(type === 'caption:source' && OWN_VOICE.test(text))
  return { type, tokens, independent }
}

// The best rank a set of token types reaches on the ladder, by type only.
function rankOf(tokens, ladder) {
  if (!tokens.length) return 0
  const have = new Set(tokens)
  let best = 0
  for (const r of ladder) if (r.rank > best && r.match?.types?.some((t) => have.has(t))) best = r.rank
  return best
}
const wordHit = (rung, text) => (rung.match?.keywords || []).some((k) => new RegExp(`\\b${escapeRe(k)}\\b`, 'i').test(text))

/** One statement's union fields. */
function statementUnion(c, ladder, publisher) {
  const recs = (c.evidence?.links || []).map((l) => ({ ...linkRecord(l, c, publisher), key: `${l.basis}|${l.anchor}|${l.target?.index ?? l.target?.number ?? l.target?.url ?? ''}` }))
  const of = (pred) => recs.filter(pred).flatMap((r) => r.tokens)
  const reach = {
    resolved: rankOf(of((r) => RESOLVED.has(r.type)), ladder),
    unresolved: rankOf(of((r) => r.type === 'marker:unresolved'), ladder),
    proximity: rankOf(of((r) => r.type.startsWith('proximity:')), ladder),
    speaker: rankOf(of((r) => r.type === 'speaker'), ladder),
    ownStudy: c.inDocument ? c.rung.rank : 0,
    keyword: 0,
  }
  const reachIndependent = {
    resolved: rankOf(of((r) => r.independent && RESOLVED.has(r.type)), ladder),
    proximity: rankOf(of((r) => r.independent && r.type.startsWith('proximity:')), ladder),
  }
  // What produced the statement's rung.
  let producer
  if (!c.rung || c.rung.rank === 0) producer = 'none'
  else if (c.inDocument) producer = `in-document:${c.inDocumentBasis || 'unknown'}`
  else {
    const want = new Set(c.rung.match?.types || [])
    const order = (t) => (RESOLVED.has(t) ? 0 : t === 'marker:unresolved' ? 1 : t === 'speaker' ? 3 : t.startsWith('proximity:') ? 2 : 4)
    const hit = recs.filter((r) => r.tokens.some((t) => want.has(t))).sort((a, b) => order(a.type) - order(b.type) || (a.type < b.type ? -1 : a.type > b.type ? 1 : 0))[0]
    if (hit) producer = hit.type
    else if (wordHit(c.rung, c.text)) { producer = 'keyword'; reach.keyword = c.rung.rank }
    else producer = 'other'
  }
  return { recs, reach, reachIndependent, producer }
}

/**
 * The evidence union for every claim (Part A0).
 * @param {object[]} units   identity units
 * @param {object[]} claims  judged statements
 * @param {{ ladder: object[], publisher?: string[] }} ctx
 * @returns {Map<string, object>}
 */
export function evidenceUnion(units, claims, { ladder, publisher = [] }) {
  const byK = new Map(claims.map((c) => [c.k, c]))
  const out = new Map()
  for (const u of units) {
    const members = u.members.map((m) => byK.get(m.k)).filter(Boolean)
    if (!members.length) continue
    // The best rung, as claimEvidence picks it (first of the highest).
    const best = members.reduce((b, c) => (c.rung.rank > b.rung.rank ? c : b), members[0])
    const per = new Map(members.map((c) => [c.k, statementUnion(c, ladder, publisher)]))
    const types = new Set()
    const cites = new Set()
    const near = new Set()
    const byClass = { resolved: new Set(), unresolved: new Set(), ownSite: new Set() }
    for (const c of members) {
      const s = per.get(c.k)
      for (const r of s.recs) {
        types.add(r.type)
        if (CITATION_BASES.has(r.type.split(':')[0]) || r.type === 'caption:source') cites.add(r.key)
        if (r.type.startsWith('proximity:')) near.add(r.key)
        if (RESOLVED.has(r.type)) byClass.resolved.add(r.key)
        else if (r.type === 'marker:unresolved') byClass.unresolved.add(r.key)
        else if (r.type === 'hyperlink:url-own') byClass.ownSite.add(r.key)
      }
      if (c.inDocument) types.add(`in-document:${c.inDocumentBasis || 'unknown'}`)
    }
    const max = (f) => Math.max(0, ...members.map((c) => f(per.get(c.k))))
    const reach = Object.fromEntries(['resolved', 'unresolved', 'proximity', 'speaker', 'ownStudy', 'keyword'].map((k) => [k, max((s) => s.reach[k])]))
    const reachIndependent = { resolved: max((s) => s.reachIndependent.resolved), proximity: max((s) => s.reachIndependent.proximity) }
    out.set(u.id, {
      rung: best.rung.key, rungRank: best.rung.rank,
      producer: per.get(best.k).producer,
      types: [...types].sort(),
      citations: cites.size, proximity: near.size,
      cites: { resolved: byClass.resolved.size, unresolved: byClass.unresolved.size, ownSite: byClass.ownSite.size },
      independent: reachIndependent.resolved > 0 || reachIndependent.proximity > 0,
      reach, reachIndependent,
    })
  }
  return out
}

/** A claim of one statement clears exactly when its sentence carries no flag. */
export function consistencyOf(units, claims, evidence) {
  const byK = new Map(claims.map((c) => [c.k, c]))
  let singletons = 0
  const disagree = []
  for (const u of units) {
    if (u.statements !== 1 || u.sort !== 'claim') continue
    const c = byK.get(u.members[0].k)
    singletons++
    if (evidence.get(u.id).supported !== !(c.flag || c.overreach)) disagree.push(u.members[0].k)
  }
  return { singletons, disagree: disagree.length, at: disagree.slice(0, 10) }
}

// The weakest key claim: the furthest past its ceiling; among those that clear,
// the least room; then the more salient.
const weaker = (a, b) => b.shortfall - a.shortfall || (a.margin ?? Infinity) - (b.margin ?? Infinity) || a.rank - b.rank

/**
 * Part F: the argument and the background.
 * @param {ReturnType<import('./salience.js').rankClaims>} salience
 * @param {Map<string, object>} evidence  claimEvidence's result
 */
export function argumentOf(salience, evidence) {
  if (!salience.counts.eligible) {
    return { version: ARGUMENT.version, eligible: false, reason: `its claim set holds ${salience.counts.claims} ${salience.counts.claims === 1 ? 'claim' : 'claims'}, fewer than the three an argument needs`, keyClaims: [] }
  }
  const keyClaims = salience.ranked.filter((r) => r.key).map((r) => ({
    ...evidence.get(r.id), rank: r.rank, score: r.score, filled: r.filled, reason: r.reason,
  }))
  const n = keyClaims.length
  const supported = keyClaims.filter((c) => c.outcome === 'holds').length
  const advice = keyClaims.filter((c) => c.outcome === 'advice-no-study').length
  const judged = n - advice
  // The weakest key claim among those that can hold or fail: a pointer, not a verdict.
  const weakest = [...keyClaims].filter((c) => c.outcome !== 'advice-no-study').sort(weaker)[0] || null
  return {
    version: ARGUMENT.version, eligible: true,
    share: { supported, of: judged, value: judged ? supported / judged : null, keyClaims: n, adviceNoStudy: advice },
    weakest: weakest ? { id: weakest.id, k: weakest.canonical, rank: weakest.rank, steps: weakest.shortfall } : null,
    keyClaims,
  }
}

/** The background: how the claims outside the argument fare. Context, not a verdict. */
export function backgroundOf(salience, evidence) {
  const rest = salience.ranked.filter((r) => !r.key).map((r) => evidence.get(r.id))
  const advice = rest.filter((c) => c.outcome === 'advice-no-study').length
  const judged = rest.length - advice
  const notClear = rest.filter((c) => c.outcome === 'fails').length
  return { label: 'context', claims: judged, notClear, adviceNoStudy: advice, rate: judged ? notClear / judged : null }
}
