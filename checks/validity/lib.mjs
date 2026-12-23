// ─────────────────────────────────────────────────────────────────────────────
// Validity battery: what every track shares. The fixed sample of documents,
// the candidates read from one analysis, the test of whether a candidate
// moved, and helpers that find a sentence in a document's text.
//
// Nothing here changes the engine: every reading is taken from the result of
// siteRun (the route the site takes) or from a read-only reader beside it.
// Seed 20261222 fixes every sample and shuffle.
// ─────────────────────────────────────────────────────────────────────────────
import { createHash } from 'node:crypto'
import { listDocuments, listPeerDocuments, textOf, siteRun } from '../../scripts/audit-corpus.mjs'
import { validateText } from '../../src/ingest/validateText.js'
import { buildGap } from '../../src/engine/gap.js'
import { laneSummary, claimInputs } from '../../src/engine/lanes/resolve.js'

export const SEED = 20261222
export const FIRM_SAMPLE = 400 // PROVISIONAL — not ratified: firm reports in the document tests
export const PEER_SAMPLE = 150 // PROVISIONAL — not ratified: every peer paper

// When a candidate "moved" (session log, set before any run).
export const MOVE = { // PROVISIONAL — not ratified
  share: 0.005, // a share, a rate: an absolute change above this
  score: 0.05, // the 0–10 score: its one-decimal value changes
  gap: 0, // a gap: any change in value, or scored ↔ not measured
}

export const sha = (s, n = 16) => createHash('sha256').update(s).digest('hex').slice(0, n)
export const words = (s) => (s.match(/\S+/g) || []).length
export const squash = (s) => s.replace(/\s+/g, ' ').trim()

export function rng(tag) {
  let a = parseInt(sha(`${SEED}:${tag}`, 8), 16) >>> 0
  return () => { a = (a + 0x6d2b79f5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296 }
}
export function shuffled(xs, tag) {
  const out = [...xs]
  const rand = rng(tag)
  for (let i = out.length - 1; i > 0; i--) { const j = Math.floor(rand() * (i + 1)); [out[i], out[j]] = [out[j], out[i]] }
  return out
}

/** The fixed sample: firm reports and peer papers, each in a seeded shuffle, duplicates by text removed. */
export async function sampleDocuments({ firm = FIRM_SAMPLE, peer = PEER_SAMPLE } = {}) {
  const out = []
  for (const [corpus, list, want] of [['aec', listDocuments().filter((d) => d.corpus === 'aec'), firm], ['peer', listPeerDocuments(), peer]]) {
    const seen = new Set()
    let n = 0
    for (const doc of shuffled(list.sort((a, b) => (a.id < b.id ? -1 : 1)), `sample:${corpus}`)) {
      if (n >= want) break
      const loaded = await textOf(doc)
      if (loaded.missing || !loaded.text?.trim() || !validateText(loaded.text).ok) continue
      const h = sha(loaded.text)
      if (seen.has(h)) continue
      seen.add(h)
      out.push({ doc, corpus, key: sha(doc.id), text: loaded.text })
      n++
    }
  }
  return out
}

export const run = (text) => siteRun(text, '').result

const gapView = (g) => ({
  st: g?.status === 'scored' ? 1 : 0,
  worst: g?.status === 'scored' ? g.worst?.gap ?? null : null,
  median: g?.status === 'scored' ? g.median ?? null : null,
  keys: (g?.keyGaps || []).map((k) => k.gap),
})

/** Every candidate, read from one analysis. Numbers only. */
export function candidatesOf(result, text) {
  const g = gapView(result.gap)
  const h = gapView(buildGap(result, { hedgeLowered: true }))
  const st = result.claims || []
  const w = result.gap?.status === 'scored' ? result.gap.worst : null
  const lane = result.lanes ? laneSummary(result.lanes) : { share: null }
  return {
    score: result.documentScore?.score ?? null,
    share: result.whole?.value ?? null,
    argShare: result.argument?.eligible ? result.argument.share?.value ?? null : null,
    gapSt: g.st, worst: g.worst, median: g.median, keys: g.keys,
    gapStH: h.st, worstH: h.worst, medianH: h.median, keysH: h.keys,
    lane: lane.share,
    method: (result.designRead?.designBearing || 0) > 0 ? 1 : 0,
    design: result.designRead?.class ?? null,
    citeRate: st.length ? st.filter((c) => (c.citations || []).length > 0).length / st.length : null,
    words: words(text),
    statements: st.length,
    keyN: (result.argument?.keyClaims || []).length,
    // The furthest claim, as a hash of its wording (never the wording).
    worstId: w ? sha(squash(typeof w.canonical === 'string' ? w.canonical : (w.canonical?.text ?? String(w.canonical ?? w.id)))) : null,
    worstSource: w ? w.source : null,
    why: result.gap?.status === 'scored' ? null : (result.gap?.why || '').slice(0, 40),
  }
}

// Other ways to turn the key claims' gaps into one figure (Track K).
export function aggregates(keys) {
  const xs = (keys || []).filter((x) => x != null).sort((a, b) => b - a)
  if (!xs.length) return { worst: null, second: null, median: null, top3: null, sharePast: null }
  const asc = [...xs].reverse()
  const median = asc.length % 2 ? asc[(asc.length - 1) / 2] : (asc[asc.length / 2 - 1] + asc[asc.length / 2]) / 2
  return { worst: xs[0], second: xs.length > 1 ? xs[1] : null, median, top3: xs.slice(0, 3).reduce((a, b) => a + b, 0) / Math.min(3, xs.length), sharePast: xs.filter((x) => x > 0).length / xs.length }
}

/** Did a candidate move, and which way? +1 better, -1 worse, 0 the same; null when unread both times. */
export const CANDIDATES = [
  { id: 'score', label: 'Old 0–10 score', better: +1, tol: MOVE.score },
  { id: 'share', label: 'Share of claims that hold', better: +1, tol: MOVE.share },
  { id: 'argShare', label: 'Argument share', better: +1, tol: MOVE.share },
  { id: 'worst', label: 'Worst key-claim gap', better: -1, tol: MOVE.gap, status: 'gapSt' },
  { id: 'worstH', label: 'Worst key-claim gap, hedge-aware scale', better: -1, tol: MOVE.gap, status: 'gapStH' },
  { id: 'median', label: 'Median key-claim gap', better: -1, tol: MOVE.gap, status: 'gapSt' },
  { id: 'lane', label: 'Lane measure', better: -1, tol: MOVE.share },
  { id: 'method', label: 'Method stated', better: +1, tol: 0 },
  { id: 'citeRate', label: 'Null: citation rate', better: +1, tol: MOVE.share },
]
export function movement(c, before, after) {
  const a = before[c.id]
  const b = after[c.id]
  if (a == null && b == null) return null // not read either time
  if (a == null || b == null) return { moved: true, dir: 0, lost: b == null, gained: a == null }
  const d = b - a
  if (Math.abs(d) <= c.tol) return { moved: false, dir: 0 }
  return { moved: true, dir: Math.sign(d) * c.better }
}

// ── Finding a sentence in the document's own text ───────────────────────────
// The engine's sentences have their line breaks collapsed; the document's text
// keeps them. A sentence is found by its words with any white space between.
const esc = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
export const flexible = (s) => new RegExp(esc(squash(s)).replace(/ /g, '\\s+'), 'g')
/** Every place a sentence occurs: [[start, end]]. */
export function occurrences(text, sentence, limit = 3) {
  if (!sentence || sentence.length < 8) return []
  const re = flexible(sentence)
  const out = []
  let m
  while ((m = re.exec(text)) && out.length < limit) { out.push([m.index, m.index + m[0].length]); if (m[0].length === 0) re.lastIndex++ }
  return out
}
/** The one place a sentence occurs, or null when it occurs never or more than once. */
export function locateOnce(text, sentence) {
  const o = occurrences(text, sentence, 2)
  return o.length === 1 ? o[0] : null
}
/** Each sentence's place, walking the document in order; null where it cannot be found ahead of the last one. */
export function locateInOrder(text, sentences) {
  const out = []
  let cursor = 0
  for (const s of sentences) {
    if (!s || s.length < 2) { out.push(null); continue }
    const re = flexible(s)
    re.lastIndex = cursor
    const m = re.exec(text)
    if (m) { out.push([m.index, m.index + m[0].length]); cursor = m.index + m[0].length } else out.push(null)
  }
  return out
}

/** The claim that holds statement k, as the gap and the lanes read it. */
export function claimAt(result, k) {
  const input = claimInputs(result).find((x) => x.members.some((m) => m.k === k))
  if (!input) return null
  const pick = (g) => g.claims.find((c) => c.id === input.id)
  const today = pick(result.gap)
  const hedge = pick(buildGap(result, { hedgeLowered: true }))
  const lane = result.lanes?.claims.find((c) => c.id === input.id)
  const key = (result.argument?.keyClaims || []).some((kc) => kc.id === input.id)
  return {
    key: key ? 1 : 0,
    axis: today?.axis ?? null,
    level: today?.assertedLevel ?? null, ceiling: today?.ceiling ?? null, gap: today?.gap ?? null, asserted: today?.asserted ?? null, source: today?.source ?? null,
    levelH: hedge?.assertedLevel ?? null, gapH: hedge?.gap ?? null,
    laneGap: lane?.status === 'scored' ? lane.gap ?? null : null, lane: lane?.lane ?? null, laneStatus: lane?.status ?? null,
  }
}

export const wilson = (k, n, z = 1.96) => {
  if (!n) return [null, null]
  const p = k / n
  const d = 1 + (z * z) / n
  const c = (p + (z * z) / (2 * n)) / d
  const h = (z * Math.sqrt((p * (1 - p)) / n + (z * z) / (4 * n * n))) / d
  return [Math.round(Math.max(0, c - h) * 1000) / 1000, Math.round(Math.min(1, c + h) * 1000) / 1000]
}
export const shareOf = (k, n) => ({ k, n, share: n ? Math.round((k / n) * 1000) / 1000 : null, interval: wilson(k, n) })
