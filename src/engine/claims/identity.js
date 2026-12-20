// ─────────────────────────────────────────────────────────────────────────────
// Part B of the claim-unit change set: claim identity. Sentences that state the
// same claim are grouped into one claim, so a claim stated five times counts once.
//
//   I1 anchor    the same numeric anchor after normalization: value and unit
//                (claims/anchors.js), referent compared apart, and enough shared
//                words that the figure is said of the same thing
//   I3 lexical   character n-gram overlap, or one sentence's content words
//                contained in the other's, within one document
//   I2 (coined term) is deferred until gold set 2 and I4 measure the gap I1 and
//   I3 leave (Gate 1, Decision 4). I4 (SPICED) runs in the research repo only.
//
// Only the claim set is grouped: sentences sorted claim or prescriptive, never
// across the two (a recommendation and a finding are judged differently).
// A pair that passes either tier is linked. Linked sentences join into claims
// by average linkage on the links: two groups join only when at least half of
// the pairs between them are linked (IDENTITY.linkDensity). Single linkage
// chained a long technical review's recurring parameters ("10 minutes",
// "35 dB") into one 116-statement claim; a claim restated in several places is
// densely linked and still joins. Every direct link records which tiers made
// it, so gold set 2 can measure over-merging and under-merging per tier.
//
// Reads text, sort, tier and position only: never a rung, a flag or anything
// the evidence stage makes, so salience (Part C) can run with evidence stubbed.
// Changes no judgment. The same code runs in the app and in the corpus harness.
//
// A claim id is stable only within one identity configuration: it hashes the
// configuration (IDENTITY_CONFIG) with the canonical sentence, and the
// configuration's hash is recorded beside every id (Gate 1 correction). Gold
// set 2 is anchored to sentence hashes, never to claim ids.
// ─────────────────────────────────────────────────────────────────────────────

import { sha256 } from './hash.js'
import { anchorsIn, sameFigure, transformation, contentStems } from './anchors.js'
import { STOPWORDS, NUMBER_WORDS, FRACTIONS, UNITS, QUALIFIERS } from '../lexicons/identity.js'

// Every threshold PROVISIONAL — not ratified. `version` is raised on any change
// to the rules' code (checks/claim-identity.test.mjs holds the source to it).
export const IDENTITY = {
  version: 5,
  tiers: ['I1', 'I3'],
  sameSortOnly: true,
  linkDensity: 0.5,                      // share of cross pairs linked for two groups to join
  i1: {
    predicateJaccard: 0.15,              // shared content words when the referents agree
    predicateJaccardUnknownReferent: 0.25, // ... when one figure's referent is unread
  },
  i3: {
    ngram: 5,                            // character n-grams of the normalized text
    charJaccard: 0.5,
    containment: 0.8,                    // share of the shorter sentence's content words in the longer
    containmentMinWords: 5,
    containmentJaccard: 0.3,
    candidateDfShare: 0.05,              // words in more than this share of the document's sentences do not propose pairs
    candidateMinShared: 2,
  },
}

export const IDENTITY_CONFIG = sha256(JSON.stringify({
  IDENTITY,
  lexicon: { stopwords: [...STOPWORDS].sort(), numbers: NUMBER_WORDS, fractions: FRACTIONS, units: UNITS, qualifiers: QUALIFIERS.map((q) => [q.re.source, q.span]) },
})).slice(0, 12)

export const sentenceHash = (text) => sha256(text).slice(0, 16)

const norm = (t) => String(t).toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim()
function grams(t, n) {
  const s = ` ${norm(t)} `
  const out = new Set()
  for (let i = 0; i + n <= s.length; i++) out.add(s.slice(i, i + n))
  return out
}
function overlap(a, b) {
  let n = 0
  const [small, big] = a.size <= b.size ? [a, b] : [b, a]
  for (const x of small) if (big.has(x)) n++
  return n
}
const jaccard = (a, b) => { const i = overlap(a, b); return a.size + b.size - i ? i / (a.size + b.size - i) : 0 }

/** I1: do two sentences state the same figure of the same thing? */
function i1(a, b) {
  const cfg = IDENTITY.i1
  let best = null
  for (const x of a.anchors) for (const y of b.anchors) {
    if (!sameFigure(x, y)) continue
    const rx = new Set(x.referent), ry = new Set(y.referent)
    const referent = !rx.size || !ry.size ? 'unknown' : overlap(rx, ry) ? 'same' : 'different'
    if (referent === 'different') continue
    const j = jaccard(a.words, b.words)
    if (j < (referent === 'same' ? cfg.predicateJaccard : cfg.predicateJaccardUnknownReferent)) continue
    if (!best || j > best.score) best = { score: +j.toFixed(3), transform: transformation(x, y), referent, unit: x.unit }
  }
  return best
}

/** I3: do two sentences say the same words? */
function i3(a, b) {
  const cfg = IDENTITY.i3
  const shared = overlap(a.words, b.words)
  const small = Math.min(a.words.size, b.words.size)
  const union = a.words.size + b.words.size - shared
  const wj = union ? shared / union : 0
  const contained = small ? shared / small : 0
  if (small >= cfg.containmentMinWords && contained >= cfg.containment && wj >= cfg.containmentJaccard) return { score: +contained.toFixed(3), how: 'containment' }
  if (wj < 0.2 && contained < 0.5) return null      // cannot reach the n-gram threshold; skip the costly test
  const cj = jaccard(a.grams, b.grams)
  return cj >= cfg.charJaccard ? { score: +cj.toFixed(3), how: 'ngram' } : null
}

/**
 * Group the claim set into claims.
 * @param {Array<{ k:number, text:string, sort:string, tier:{key:string, weight:number} }>} claims  result.claims, in order
 * @param {Array<{ paragraph:number, offset:number }>} [where]  locateSentences' positions, by sentence index k
 * @param {{ extraLinks?: Array<[number, number]>, linkDensity?: number }} [measure]
 *   For measurement only, never passed by the app: extraLinks adds links (by
 *   sentence index k, tier 'I4') from the research repo's semantic tier, so
 *   I4's additional merges are counted under the same join rule; linkDensity
 *   replaces the join threshold (near 0 is single linkage). Ids from a run
 *   with either are not valid claim ids.
 * @returns {{ units: object[], idOf: Map<object,string>, links: object[], counts: object }}
 */
export function identifyClaims(claims, where = [], measure = {}) {
  const set = claims.filter((c) => c.sort === 'claim' || c.sort === 'prescriptive').map((c) => {
    const stems = contentStems(c.text)
    return { c, anchors: anchorsIn(c.text), words: new Set(stems), grams: grams(c.text, IDENTITY.i3.ngram), hash: sentenceHash(c.text) }
  })
  const n = set.length

  // Candidate pairs: sharing two of the document's less common words, or a figure in the same unit.
  const df = new Map()
  for (const s of set) for (const w of s.words) df.set(w, (df.get(w) || 0) + 1)
  const maxDf = Math.max(3, Math.ceil(IDENTITY.i3.candidateDfShare * n))
  const postings = new Map()
  set.forEach((s, i) => { for (const w of s.words) if (df.get(w) <= maxDf) { if (!postings.has(w)) postings.set(w, []); postings.get(w).push(i) } })
  const sharedCount = new Map()
  for (const list of postings.values()) for (let x = 0; x < list.length; x++) for (let y = x + 1; y < list.length; y++) {
    const key = list[x] * n + list[y]
    sharedCount.set(key, (sharedCount.get(key) || 0) + 1)
  }
  const candidates = new Set([...sharedCount].filter(([, v]) => v >= IDENTITY.i3.candidateMinShared).map(([key]) => key))
  // Identical sentences are always candidates: a sentence of common words
  // repeated thirty times proposes no pair through the word index.
  const sameText = new Map()
  set.forEach((s, i) => { const t = norm(s.c.text); if (!sameText.has(t)) sameText.set(t, []); sameText.get(t).push(i) })
  for (const list of sameText.values()) for (let x = 0; x < list.length; x++) for (let y = x + 1; y < list.length; y++) candidates.add(list[x] * n + list[y])
  const byUnit = new Map()
  set.forEach((s, i) => { for (const a of s.anchors) { if (!byUnit.has(a.unit)) byUnit.set(a.unit, new Set()); byUnit.get(a.unit).add(i) } })
  for (const ids of byUnit.values()) { const list = [...ids]; for (let x = 0; x < list.length; x++) for (let y = x + 1; y < list.length; y++) candidates.add(Math.min(list[x], list[y]) * n + Math.max(list[x], list[y])) }

  // Links.
  const links = []
  for (const key of [...candidates].sort((p, q) => p - q)) {
    const x = Math.floor(key / n), y = key % n
    const a = set[x], b = set[y]
    if (IDENTITY.sameSortOnly && a.c.sort !== b.c.sort) continue
    const one = i1(a, b), three = i3(a, b)
    if (!one && !three) continue
    links.push({ x, y, tiers: [one && 'I1', three && 'I3'].filter(Boolean), i1: one, i3: three })
  }

  if (measure.extraLinks?.length) {
    const at = new Map(set.map((s, i) => [s.c.k, i]))
    const known = new Map(links.map((l) => [`${l.x}|${l.y}`, l]))
    for (const [ka, kb] of measure.extraLinks) {
      const p = at.get(ka), q = at.get(kb)
      if (p == null || q == null || p === q) continue
      const [x, y] = p < q ? [p, q] : [q, p]
      if (IDENTITY.sameSortOnly && set[x].c.sort !== set[y].c.sort) continue
      const l = known.get(`${x}|${y}`)
      if (l) { if (!l.tiers.includes('I4')) l.tiers.push('I4') } else { const n4 = { x, y, tiers: ['I4'], i1: null, i3: null }; links.push(n4); known.set(`${x}|${y}`, n4) }
    }
  }
  const density = measure.linkDensity ?? IDENTITY.linkDensity

  // Claims: average linkage on the links. Repeated passes in a fixed order
  // (links made by both tiers first, then by position) until nothing joins.
  const parent = set.map((_, i) => i)
  const size = set.map(() => 1)
  const find = (i) => { while (parent[i] !== i) { parent[i] = parent[parent[i]]; i = parent[i] } return i }
  const between = new Map()                // group → Map(group → links between them)
  const bump = (g, h, v) => { if (!between.has(g)) between.set(g, new Map()); between.get(g).set(h, (between.get(g).get(h) || 0) + v) }
  for (const l of links) { bump(l.x, l.y, 1); bump(l.y, l.x, 1) }
  const order = [...links].sort((p, q) => q.tiers.length - p.tiers.length || p.x - q.x || p.y - q.y)
  for (let joined = true; joined;) {
    joined = false
    for (const l of order) {
      const g = find(l.x), h = find(l.y)
      if (g === h) continue
      const count = between.get(g)?.get(h) || 0
      if (count / (size[g] * size[h]) < density) continue
      // Join h into g: g takes h's links to every other group.
      parent[h] = g
      size[g] += size[h]
      for (const [other, v] of between.get(h) || []) {
        if (other === g) continue
        bump(g, other, v); bump(other, g, v)
        between.get(other).delete(h)
      }
      between.get(g)?.delete(h)
      between.delete(h)
      joined = true
    }
  }

  const groups = new Map()
  set.forEach((_, i) => { const r = find(i); if (!groups.has(r)) groups.set(r, []); groups.get(r).push(i) })
  const linksOf = new Map()
  for (const l of links) { const r = find(l.x); if (r !== find(l.y)) continue; if (!linksOf.has(r)) linksOf.set(r, []); linksOf.get(r).push(l) }

  const idOf = new Map()
  const idsUsed = new Map()               // two claims may share a canonical text; the second gets #2
  const units = [...groups.entries()].sort(([, p], [, q]) => set[p[0]].c.k - set[q[0]].c.k).map(([root, members]) => {
    // Canonical: the most complete member: most figures, then most content words, then the earliest.
    const canonical = [...members].sort((p, q) => set[q].anchors.length - set[p].anchors.length || set[q].words.size - set[p].words.size || set[p].c.k - set[q].c.k)[0]
    const weights = members.map((i) => set[i].c.tier.weight)
    const strongest = members.reduce((best, i) => (set[i].c.tier.weight > set[best].c.tier.weight ? i : best), members[0])
    const seenTimes = (idsUsed.get(set[canonical].hash) || 0) + 1
    idsUsed.set(set[canonical].hash, seenTimes)
    const id = `c${sha256(`${IDENTITY_CONFIG}:${set[canonical].hash}${seenTimes > 1 ? `#${seenTimes}` : ''}`).slice(0, 12)}`
    for (const i of members) idOf.set(set[i].c, id)
    const spread = Math.max(...weights) - Math.min(...weights)
    return {
      id,
      sort: set[canonical].c.sort,
      statements: members.length,
      canonical: set[canonical].c.k,
      members: members.map((i) => ({ k: set[i].c.k, hash: set[i].hash, paragraph: where[set[i].c.k]?.paragraph ?? null, offset: where[set[i].c.k]?.offset ?? null })),
      links: (linksOf.get(root) || []).map((l) => ({
        a: set[l.x].c.k, b: set[l.y].c.k, tiers: l.tiers,
        ...(l.i1 ? { anchor: { transform: l.i1.transform, unit: l.i1.unit, referent: l.i1.referent, score: l.i1.score } } : {}),
        ...(l.i3 ? { lexical: { how: l.i3.how, score: l.i3.score } } : {}),
      })),
      anchors: set[canonical].anchors.map((a) => ({ text: a.text, unit: a.unit, value: +a.value.toPrecision(6) })),
      // Claim-level tier: the strongest member's (Gate 1, Decision 2), and how far the members disagree.
      tier: set[strongest].c.tier.key,
      tierSpread: spread,
      tierDisagreement: spread > 1,
    }
  }).sort((p, q) => p.members[0].k - q.members[0].k)

  const merged = units.filter((u) => u.statements > 1)
  return {
    units, idOf,
    // Every direct link, joined or not, by sentence index: for measuring each tier on its own.
    links: links.map((l) => ({ a: set[l.x].c.k, b: set[l.y].c.k, tiers: l.tiers })),
    counts: {
      sentences: n, claims: units.length, merged: merged.length,
      statementsInMerged: merged.reduce((s, u) => s + u.statements, 0),
      largest: units.reduce((m, u) => Math.max(m, u.statements), 0),
      links: { total: links.length, I1: links.filter((l) => l.tiers.includes('I1')).length, I3: links.filter((l) => l.tiers.includes('I3')).length, both: links.filter((l) => l.tiers.length === 2).length,
        withinClaims: [...linksOf.values()].reduce((s, ls) => s + ls.length, 0) },
      tierDisagreements: units.filter((u) => u.tierDisagreement).length,
    },
  }
}
