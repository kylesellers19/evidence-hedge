// ─────────────────────────────────────────────────────────────────────────────
// Automated validation of claim-unit Part C (salience) and Part B (identity)
// against what the authors marked themselves (Part C repair brief, section 2).
// Gold sets 1 to 4 are cancelled; nothing here is labeled by anyone.
//
//   node scripts/salience-validate.mjs --engine <root> --tag <tag> [--corpus aec|peer] [--shard 1/4] [--pairs <dir>]
//
// Per document whose summary the section reader finds by its heading (an
// abstract or an executive summary; never a positional fallback):
//
//   · Held out (P13). Every summary section found by heading (abstract,
//     executive summary, highlights, key takeaways or findings, summary) is
//     cut from the text, heading and all, and the document is run again: no
//     member, no section and no restatement count comes from it. The cut
//     run's key claims are matched against the held-out summary's claim-set
//     statements: a claim appears in the summary when any of its statements
//     links to a summary statement by I1 or I3 (identity's own tiers, sort
//     ignored), or, as a second rule, when 60% of the shorter's content words
//     (at least 4) are in the other. Baselines from the same cut run: claims
//     drawn at random from the claim set (expected hits k x the claim set's
//     hit rate), the same draw matched on statement count, the first k claims
//     in document order, the k most restated, and the top k by position alone
//     and by claim function alone.
//   · Pairs (P14). Abstract statements paired with body statements by an
//     aligner none of I1, I3 or I4 uses: character 3-gram TF-IDF cosine over
//     the document's claim set, mutual best match, cosine at least 0.35, and a
//     margin of 0.05 over the next best. Each pair's I1/I3 link is tested on the
//     pair alone; the pair texts go to --pairs (the research repo's gitignored
//     data/, for SPICED), never to this repo.
//
// Writes checks/data/audit/validate-<tag>.shard-k.jsonl (gitignored, no text):
// counts and sentence hashes only.
// ─────────────────────────────────────────────────────────────────────────────

import { appendFileSync, existsSync, mkdirSync, readFileSync } from 'node:fs'
import { join, resolve } from 'node:path'
import { pathToFileURL } from 'node:url'
import { execSync } from 'node:child_process'
import { ROOT } from '../checks/lib/corpus.mjs'
import { listDocuments, listPeerDocuments, textOf } from './audit-corpus.mjs'
import { validateText } from '../src/ingest/validateText.js'
import { sha } from '../checks/lib/sentences.mjs'

const arg = (name, dflt = null) => { const i = process.argv.indexOf(`--${name}`); return i < 0 ? dflt : process.argv[i + 1] }
const OUT = join(ROOT, 'checks', 'data', 'audit')
const SUMMARY_KINDS = new Set(['abstract', 'executive-summary'])
const ALIGN = { minCos: 0.35, margin: 0.05, gram: 3 }        // PROVISIONAL — not ratified (fixed with P14)
const CONTAIN = { share: 0.6, minWords: 4 }                  // PROVISIONAL — not ratified (the second matching rule)

function gate(text, mode) {
  if (!text.trim()) return 'empty'
  const first = mode === 'upload' ? validateText(text, { path: 'file' }) : validateText(text, { path: mode })
  if (!first.ok && !(mode === 'upload' && first.reason === 'empty')) return first.reason
  const branch = validateText(text)
  return branch.ok ? null : branch.reason
}

const root = resolve(arg('engine', ROOT))
const at = (p) => import(pathToFileURL(join(root, p)).href)
const [{ routeDocument }, { judgmentFor }, { classifyPosture }, { analyze }, { identifyClaims }, { contentStems }, { SALIENCE, FUNCTION_LABEL }, { segmentDocument }, { documentLayout }] = await Promise.all([
  at('src/rubrics/route.js'), at('src/rubrics/index.js'), at('src/engine/classifyPosture.js'), at('src/engine/analyze.js'),
  at('src/engine/claims/identity.js'), at('src/engine/claims/anchors.js'), at('src/engine/claims/salience.js'),
  at('src/engine/measure/segment.js'), at('src/engine/attribution.js'),
])
function siteRun(text, sourceUrl) {
  const route = routeDocument(text, { sourceUrl })
  const { rubric } = judgmentFor(route.profile.genre.roles, route.judgment.genres)
  return analyze(text, rubric, classifyPosture(text, rubric).posture, { sourceUrl })
}

// The layout's collapsed offsets back to the body's own (documentLayout's walk).
function rawOffsets(body) {
  const rawAt = []
  let i = 0
  while (i < body.length) {
    if (/\s/.test(body[i])) { rawAt.push(i); while (i < body.length && /\s/.test(body[i])) i++ } else { rawAt.push(i); i++ }
  }
  rawAt.push(body.length)
  return rawAt
}

// Claim-set statements of a run, with their positions: [{k, text, offset, unit}].
function claimSet(r) {
  const byK = new Map(r.claims.map((c) => [c.k, c]))
  return r.units.flatMap((u, ui) => u.members.map((m) => ({ k: m.k, text: byK.get(m.k).text, offset: m.offset, unit: ui, sort: u.sort })))
}

const placeholder = (k, text) => ({ k, text, sort: 'claim', tier: { key: 'x', weight: 0 } })
// Which of `body` statements link (I1 or I3) to any of `summary`: identity's own tiers, run on the two sets together, sort ignored.
function linkedTo(summary, body) {
  if (!summary.length || !body.length) return new Set()
  const OFF = 1e7
  const set = [...summary.map((s, j) => placeholder(OFF + j, s.text)), ...body.map((b) => placeholder(b.k, b.text))]
  const { links } = identifyClaims(set, [])
  const hit = new Set()
  for (const l of links) {
    const [p, q] = [l.a, l.b]
    if ((p >= OFF) !== (q >= OFF)) hit.add(p >= OFF ? q : p)
  }
  return hit
}
function containedTo(summary, body) {
  const S = summary.map((s) => new Set(contentStems(s.text)))
  const hit = new Set()
  for (const b of body) {
    const B = new Set(contentStems(b.text))
    for (const s of S) {
      const small = Math.min(B.size, s.size)
      if (small < CONTAIN.minWords) continue
      let n = 0
      for (const w of B.size <= s.size ? B : s) if ((B.size <= s.size ? s : B).has(w)) n++
      if (n / small >= CONTAIN.share) { hit.add(b.k); break }
    }
  }
  return hit
}

// Character 3-gram TF-IDF cosine aligner (P14), over one document's claim set.
const normT = (t) => ` ${String(t).toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim()} `
function vectors(texts) {
  const grams = texts.map((t) => { const s = normT(t); const m = new Map(); for (let i = 0; i + ALIGN.gram <= s.length; i++) { const g = s.slice(i, i + ALIGN.gram); m.set(g, (m.get(g) || 0) + 1) } return m })
  const df = new Map()
  for (const m of grams) for (const g of m.keys()) df.set(g, (df.get(g) || 0) + 1)
  const N = texts.length
  return grams.map((m) => {
    const v = new Map()
    let norm = 0
    for (const [g, tf] of m) { const w = (1 + Math.log(tf)) * Math.log((1 + N) / (1 + df.get(g))); v.set(g, w); norm += w * w }
    norm = Math.sqrt(norm) || 1
    for (const [g, w] of v) v.set(g, w / norm)
    return v
  })
}
const cosine = (a, b) => { let s = 0; const [x, y] = a.size <= b.size ? [a, b] : [b, a]; for (const [g, w] of x) { const o = y.get(g); if (o) s += w * o } return s }
function align(A, B, all) {
  const vec = vectors(all.map((x) => x.text))
  const ix = new Map(all.map((x, i) => [x.k, i]))
  const sim = A.map((a) => B.map((b) => cosine(vec[ix.get(a.k)], vec[ix.get(b.k)])))
  const pairs = []
  A.forEach((a, i) => {
    let best = -1, second = -1, bj = -1
    sim[i].forEach((c, j) => { if (c > best) { second = best; best = c; bj = j } else if (c > second) second = c })
    if (bj < 0 || best < ALIGN.minCos || best - Math.max(second, 0) < ALIGN.margin) return
    // Mutual: the body statement's best abstract statement is this one.
    let ai = -1, abest = -1
    A.forEach((_, i2) => { if (sim[i2][bj] > abest) { abest = sim[i2][bj]; ai = i2 } })
    if (ai !== i) return
    pairs.push({ a: A[i], b: B[bj], cos: +best.toFixed(4) })
  })
  return pairs
}
const pairLinked = (a, b, sameSort) => {
  if (sameSort && a.sort !== b.sort) return []
  const { links } = identifyClaims([placeholder(0, a.text), placeholder(1, b.text)], [])
  return links.length ? links[0].tiers : []
}

// One document.
function validate(doc, text) {
  const r = siteRun(text, doc.mode === 'link' ? doc.url : '')
  const headed = r.salience.sections.filter((s) => s.how !== 'fallback')
  const coverage = r.salience.counts.coverage
  const cs = claimSet(r)
  const inSec = (o, secs) => o != null && secs.some((s) => o >= s.start && o < s.end)
  const sources = {}
  for (const kind of SUMMARY_KINDS) {
    const secs = headed.filter((s) => s.kind === kind)
    if (!secs.length) continue
    const held = cs.filter((x) => inSec(x.offset, secs))
    sources[kind] = { sections: secs.length, chars: secs.reduce((n, s) => n + s.end - s.start, 0), held }
  }
  const base = { id: doc.id, corpus: doc.corpus, coverage, claims: r.units.length, key: r.salience.counts.key }
  if (!Object.keys(sources).length) return { ...base, status: 'no-summary' }

  // Cut every summary section found by heading, heading and all.
  const { body } = segmentDocument(text)
  if (!text.startsWith(body)) return { ...base, status: 'body-not-prefix' }
  const L = documentLayout(body)
  const rawAt = rawOffsets(body)
  const cuts = headed.filter((s) => s.group === 'summary').map((s) => [rawAt[s.head ?? s.start] ?? body.length, rawAt[s.end] ?? body.length]).sort((a, b) => b[0] - a[0])
  let cut = text
  for (const [a, b] of cuts) cut = `${cut.slice(0, a)}\n\n${cut.slice(b)}`
  const r2 = siteRun(cut, doc.mode === 'link' ? doc.url : '')
  const left = r2.salience.sections.filter((s) => s.how !== 'fallback' && s.group === 'summary').length
  const cs2 = claimSet(r2)
  const unitIx = new Map(r2.units.map((u, i) => [u.id, i]))
  const keyUnits = r2.salience.ranked.filter((u) => u.key).map((u) => unitIx.get(u.id))
  const K = keyUnits.length
  const C = r2.units.length
  const sizeOf = (ui) => Math.min(3, r2.units[ui].statements)

  const out = { ...base, status: 'ok', cutLeft: left, claims2: C, key2: K, eligible2: r2.salience.counts.eligible, coverage2: r2.salience.counts.coverage, sources: {} }
  for (const [kind, src] of Object.entries(sources)) {
    const heldClaims = src.held
    const row = { sections: src.sections, chars: src.chars, held: heldClaims.length, heldHashes: heldClaims.map((h) => sha(h.text).slice(0, 12)) }
    if (heldClaims.length < 2 || !r2.salience.counts.eligible) { out.sources[kind] = { ...row, read: false, why: heldClaims.length < 2 ? 'summary holds fewer than two claim-set statements' : 'the cut document has no argument' }; continue }
    const rules = { identity: linkedTo(heldClaims, cs2), containment: containedTo(heldClaims, cs2) }
    row.read = true
    for (const [rule, hitK] of Object.entries(rules)) {
      const hitUnit = new Set(cs2.filter((x) => hitK.has(x.k)).map((x) => x.unit))
      const p = hitUnit.size / C
      const bySize = [1, 2, 3].map((s) => { const us = r2.units.map((_, i) => i).filter((i) => sizeOf(i) === s); return us.length ? us.filter((i) => hitUnit.has(i)).length / us.length : 0 })
      const topBy = (score) => [...r2.salience.ranked].map((u, i) => ({ ui: unitIx.get(u.id), s: score(u), first: i })).sort((a, b) => b.s - a.s || a.first - b.first).slice(0, K).map((x) => x.ui)
      const hitsOf = (list) => list.filter((ui) => hitUnit.has(ui)).length
      const posScore = (u) => u.parts.positions.reduce((s, q) => s + (SALIENCE.position[q] || 0), 0)
      // Version 3 scores no function; the baseline keeps the version 2 weights.
      const fnScore = (u) => (SALIENCE.function || FUNCTION_LABEL)[u.parts.function] ?? 0
      const docOrder = r2.units.map((u, i) => ({ i, o: Math.min(...u.members.map((m) => m.offset ?? Infinity)) })).sort((a, b) => a.o - b.o).slice(0, K).map((x) => x.i)
      const restated = r2.units.map((u, i) => ({ i, s: u.statements, o: Math.min(...u.members.map((m) => m.offset ?? Infinity)) })).sort((a, b) => b.s - a.s || a.o - b.o).slice(0, K).map((x) => x.i)
      row[rule] = {
        claimsHit: hitUnit.size, keyHit: hitsOf(keyUnits),
        expectedRandom: +(K * p).toFixed(4),
        expectedSizeMatched: +keyUnits.reduce((s, ui) => s + bySize[sizeOf(ui) - 1], 0).toFixed(4),
        filledHit: hitsOf(r2.salience.ranked.filter((u) => u.key && u.filled).map((u) => unitIx.get(u.id))),
        filled: r2.salience.ranked.filter((u) => u.key && u.filled).length,
        firstK: hitsOf(docOrder), restatedK: hitsOf(restated), positionK: hitsOf(topBy(posScore)), functionK: hitsOf(topBy(fnScore)),
        // Each list's expected hits drawn at random with the same statement counts (restated claims have more chances to match).
        sizeMatched: Object.fromEntries([['key', keyUnits], ['firstK', docOrder], ['restatedK', restated], ['positionK', topBy(posScore)], ['functionK', topBy(fnScore)]].map(([name, list]) => [name, +list.reduce((s, ui) => s + bySize[sizeOf(ui) - 1], 0).toFixed(4)])),
      }
    }
    out.sources[kind] = row
  }

  // P14: abstract statements against body statements, in the full run.
  if (sources.abstract && sources.abstract.held.length) {
    const sumSecs = headed.filter((s) => s.group === 'summary')
    const A = sources.abstract.held
    const B = cs.filter((x) => !inSec(x.offset, sumSecs))
    const pairs = align(A, B, cs)
    out.pairs = pairs.map((p) => ({ a: sha(p.a.text).slice(0, 12), b: sha(p.b.text).slice(0, 12), cos: p.cos, tiers: pairLinked(p.a, p.b, false), sameSortTiers: pairLinked(p.a, p.b, true), sameSort: p.a.sort === p.b.sort }))
    out.abstractStatements = A.length
    if (pairsDir && pairs.length) appendFileSync(join(pairsDir, `abstract-pairs-${tag}.shard-${k}.jsonl`), JSON.stringify({ id: doc.id, pairs: pairs.map((p, j) => [j, p.a.text, p.b.text, p.cos]) }) + '\n')
  }
  return out
}

const tag = arg('tag', 'validate')
const [k, n] = arg('shard', '1/1').split('/').map(Number)
const pairsDir = arg('pairs') ? resolve(arg('pairs')) : null
if (pairsDir) mkdirSync(pairsDir, { recursive: true })
let engine = process.env.ENGINE_SHA || 'unknown'
if (!process.env.ENGINE_SHA) try { engine = execSync('git rev-parse --short=7 HEAD', { cwd: root, stdio: ['ignore', 'pipe', 'ignore'] }).toString().trim() } catch {}
const docs = (arg('corpus') === 'peer' ? listPeerDocuments() : listDocuments()).filter((_, i) => i % n === k - 1)
mkdirSync(OUT, { recursive: true })
const file = join(OUT, `validate-${tag}.shard-${k}.jsonl`)
const done = new Set(existsSync(file) ? readFileSync(file, 'utf8').trim().split('\n').filter(Boolean).map((l) => JSON.parse(l).id) : [])
let i = 0
for (const doc of docs) {
  i++
  if (done.has(doc.id)) continue
  let out
  try {
    const got = await textOf(doc)
    if (got.missing) out = { id: doc.id, status: 'missing' }
    else if (gate(got.text, doc.mode)) out = { id: doc.id, status: gate(got.text, doc.mode) }
    else out = validate(doc, got.text)
  } catch (e) { out = { id: doc.id, status: 'error', reason: String(e?.stack || e).slice(0, 400) } }
  appendFileSync(file, JSON.stringify({ engine, ...out }) + '\n')
  if (i % 100 === 0 || out.status === 'error') console.log(`[${k}/${n}] ${i}/${docs.length} ${doc.id} ${out.status}`)
}
console.log(`[${k}/${n}] done: ${docs.length}`)
