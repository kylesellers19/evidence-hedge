// ─────────────────────────────────────────────────────────────────────────────
// Page furniture among the main claims (brief-headline Part D), plus the
// inputs of Part B's candidate top lines and Part C's excluded share, in one
// corpus run. Measurement only: it reads the engine's result and changes
// nothing the engine or the filters do. Definitions and CHROME_LEAK_MAX are in
// checks/brief-headline-predictions.json, committed before the first run.
//
//   node scripts/chrome-leak.mjs --tag <tag> [--shard 1/6] [--corpus peer] [--only <id>,<id>]
//   node scripts/chrome-leak.mjs --read <tag>[,<peer-tag>]
//
// The documents, and how each is read, are scripts/sentence-baseline.mjs's
// (scripts/audit-corpus.mjs, the site's gates, the site's rubric and posture).
// Writes checks/data/audit/chrome-leak-<tag>.shard-k.jsonl (gitignored; no
// text: claims are named by sentence index and rank). --read writes
// checks/reports/brief-headline/chrome-leak-<tag>.json (aggregates, and the
// five documents with the highest leak share named by id).
// ─────────────────────────────────────────────────────────────────────────────

import { readFileSync, writeFileSync, appendFileSync, readdirSync, existsSync, mkdirSync } from 'node:fs'
import { join } from 'node:path'
import { execSync } from 'node:child_process'
import { ROOT } from '../checks/lib/corpus.mjs'
import { listDocuments, listPeerDocuments, textOf } from './audit-corpus.mjs'
import { validateText } from '../src/ingest/validateText.js'
import { routeDocument } from '../src/rubrics/route.js'
import { judgmentFor } from '../src/rubrics/index.js'
import { classifyPosture } from '../src/engine/classifyPosture.js'
import { analyze } from '../src/engine/analyze.js'
import { claimCountsOf } from '../src/engine/claims/argument.js'
import { isChromeLine, CHROME_MAX_WORDS } from '../src/ingest/chromeLines.js'
import { CHROME_LINES, CHROME_PHRASES } from '../src/engine/lexicons/site-chrome.js'
import { NAV_CTA } from '../src/engine/lexicons/nav-cta.js'
import { FINITE_VERB, isCallToAction, hasAdviceGuard, classifyNonClaim } from '../src/engine/nonClaimFilter.js'
import { phraseRe } from '../src/engine/signals/util.js'
import { claimEvidenceOf, failingClaims, topLineCandidates } from '../src/components/results/topLineCandidates.js'
import { excludedShare, boxCarriesLeftOut, EXCLUDED_SHARE_PROMINENCE } from '../src/components/results/briefTop.js'
import { sha } from '../checks/lib/sentences.mjs'

const arg = (name, dflt = null) => { const i = process.argv.indexOf(`--${name}`); return i < 0 ? dflt : process.argv[i + 1] }
const OUT = join(ROOT, 'checks', 'data', 'audit')
const REPORTS = join(ROOT, 'checks', 'reports', arg('reports') || 'brief-headline')
const PRED = JSON.parse(readFileSync(join(ROOT, 'checks', 'brief-headline-predictions.json'), 'utf8'))
const CHROME_LEAK_MAX = PRED.CHROME_LEAK_MAX.value

// ── test (a): a site-clutter pattern, kept one test short of removal ─────────
const LINE_SET = new Set(CHROME_LINES)
const PHRASE_RES = CHROME_PHRASES.map(phraseRe)
const NAV_RES = NAV_CTA.map(phraseRe)
const norm = (s) => s.toLowerCase().replace(/[»›→]+/g, ' ').replace(/\s+/g, ' ').trim()
const words = (s) => s.trim().split(/\s+/).filter(Boolean).length
const READER_TERMINAL = /[.!?]["')\]]?$/   // chromeLines.js
const FILTER_TERMINAL = /[.!?]["')]?$/     // nonClaimFilter.js

/** chromeLines.js's lexicon test alone, without its three structural tests. */
function chromeLexicon(t) {
  const n = norm(t)
  if (LINE_SET.has(n)) return true
  const parts = n.split(/\s*[|•·]\s*|\s{2,}/).filter(Boolean)
  if (parts.length > 1 && parts.every((p) => LINE_SET.has(p))) return true
  const ws = n.split(' ')
  if (ws.length > 1 && ws.every((w) => LINE_SET.has(w))) return true
  return PHRASE_RES.some((re) => re.test(t))
}

/** Which test-(a) rules a kept sentence meets. */
function patternRules(text, rubricId) {
  const t = String(text || '').trim()
  const out = []
  if (chromeLexicon(t)) {
    const fails = [words(t) > CHROME_MAX_WORDS, READER_TERMINAL.test(t), FINITE_VERB.test(t)].filter(Boolean).length
    if (fails === 1) out.push('reader-chrome-near')
  }
  if (NAV_RES.some((re) => re.test(t))) {
    const fails = [words(t) > 4, FINITE_VERB.test(t), FILTER_TERMINAL.test(t), hasAdviceGuard(t)].filter(Boolean).length
    if (fails === 1) out.push('nav-near')
  }
  if (isCallToAction(t) && hasAdviceGuard(t)) out.push('cta-guarded')
  if (classifyNonClaim(t, rubricId).action === 'demote') out.push('demoted-kept')
  return out
}

// ── test (b): beside something removed as furniture ──────────────────────────
const FURNITURE = new Set(['nav-chrome', 'call-to-action', 'boilerplate', 'copyright', 'byline-meta', 'contents-line', 'caption',
  'title-line', 'self-description', 'affiliation', 'contributors', 'correspondence'])
const furniture = (rule) => !!rule && FURNITURE.has(rule.replace(/^low-likelihood:/, ''))

/** A reader page's raw lines, which the stripper removed, and a sentence locator. */
function readerLines(doc) {
  const p = (doc.readerIds || []).find((x) => existsSync(x))
  if (!p) return null
  const lines = readFileSync(p, 'utf8').replace(/\r\n?/g, '\n').split('\n')
  const removed = lines.map((l) => isChromeLine(l))
  const blank = lines.map((l) => !l.trim())
  // The page as letters and digits only, each mapped to its raw line: the
  // normalizer joins lines and changes quotes and spacing, so a sentence is
  // found by its letters, across the lines it was joined from.
  const chars = [], lineOf = []
  lines.forEach((l, i) => { for (const ch of l.toLowerCase()) if (/[a-z0-9]/.test(ch)) { chars.push(ch); lineOf.push(i) } })
  const hay = chars.join('')
  const nearest = (i, step) => { for (let j = i + step; j >= 0 && j < lines.length; j += step) if (!blank[j]) return j; return -1 }
  return {
    // Whether the nearest non-blank raw line above the sentence's first line, or
    // below its last, was removed; null when the sentence cannot be found.
    beside(text) {
      const s = String(text).toLowerCase().replace(/[^a-z0-9]/g, '')
      if (s.length < 8) return null
      const head = s.slice(0, 40), tail = s.slice(-25)
      const start = hay.indexOf(head)
      if (start < 0) return null
      const end = hay.indexOf(tail, start)
      const first = lineOf[start]
      const last = end >= 0 && end - start < s.length + 200 ? lineOf[end + tail.length - 1] : lineOf[start + head.length - 1]
      const above = nearest(first, -1), below = nearest(last, 1)
      return (above >= 0 && removed[above]) || (below >= 0 && removed[below])
    },
  }
}

// ── one document ─────────────────────────────────────────────────────────────
function gate(text, mode) {
  if (!text.trim()) return 'empty'
  const first = mode === 'upload' ? validateText(text, { path: 'file' }) : validateText(text, { path: mode })
  if (!first.ok && !(mode === 'upload' && first.reason === 'empty')) return first.reason
  const branch = validateText(text)
  return branch.ok ? null : branch.reason
}

function siteRun(text, sourceUrl) {
  const route = routeDocument(text, { sourceUrl })
  const { rubric } = judgmentFor(route.profile.genre.roles, route.judgment.genres)
  const cls = classifyPosture(text, rubric)
  return { rubric, result: analyze(text, rubric, cls.posture, { sourceUrl }) }
}

function measure(doc, text) {
  const { rubric, result: r } = siteRun(text, doc.mode === 'link' ? doc.url : '')
  const rubricId = rubric.base || rubric.id
  const byK = new Map(r.claims.map((c) => [c.k, c]))
  const droppedAt = new Map((r.sorted || []).map((d) => [d.k, d.rule]))
  const reader = doc.mode === 'link' ? readerLines(doc) : null
  let unlocated = 0

  // Every claim-set sentence's tests.
  const testsOf = new Map()
  const nearOf = new Map() // the furniture rules beside a sentence, for reading which drive test (b)
  for (const c of r.claims) {
    if (!c.claimId) continue
    const t = patternRules(c.text, rubricId)
    const near = [droppedAt.get(c.k - 1), droppedAt.get(c.k + 1)].filter(furniture).map((x) => x.replace(/^low-likelihood:/, ''))
    if (near.length) { t.push('sentence-neighbor'); nearOf.set(c.k, near) }
    if (reader) {
      const b = reader.beside(c.text)
      if (b == null) unlocated++
      else if (b) t.push('reader-line-neighbor')
    }
    if (t.length) testsOf.set(c.k, t)
  }
  const unitTests = (u) => [...new Set(u.members.flatMap((m) => testsOf.get(m.k) || []))]

  const ranked = r.salience?.ranked || []
  const key = ranked.filter((x) => x.key)
  const unitOf = new Map(r.units.map((u) => [u.id, u]))
  const keyRows = key.map((x) => {
    const u = unitOf.get(x.id)
    const near = [...new Set(u.members.flatMap((m) => nearOf.get(m.k) || []))]
    return { rank: x.rank, k: u.canonical, tests: unitTests(u), ...(near.length ? { near } : {}) }
  })
  const allLeak = r.units.filter((u) => unitTests(u).length).length

  // Part B: the candidates' inputs, and the rebuilt outcomes against the engine's counts.
  const ev = claimEvidenceOf(r, rubric)
  const want = r.summary.claimCounts
  const got = claimCountsOf(r.units, ev, r.claims, { strongWeight: Infinity })
  const rebuilt = Object.keys(want).filter((k) => k !== 'strong').every((k) => got[k] === want[k])
  const cands = topLineCandidates(r, rubric)
  const failing = failingClaims(r, rubric, ev)
  const held = want.claims - want.flagged
  const worstUnit = cands ? unitOf.get(cands.worst.claim) : null
  const partB = cands ? {
    top: cands.breadth.level, nTop: failing.filter((c) => c.level === cands.breadth.level).length, failing: cands.failing,
    far: cands.distance.steps, breadthShows: cands.breadth.shows, coincidesWithHeld: cands.breadth.shows != null && cands.breadth.shows === held,
    worstKey: !!cands.worst.key, worstLeaks: worstUnit ? unitTests(worstUnit) : [],
  } : null

  const x = excludedShare(r)
  return {
    rubric: rubric.id, base: rubricId, posture: typeof r.posture === 'string' ? r.posture : r.posture?.posture ?? null,
    eligible: !!r.argument?.eligible, units: r.units.length, unlocated,
    key: keyRows, keyLeak: keyRows.filter((k) => k.tests.length).length, allLeak,
    counts: { claims: want.claims, flagged: want.flagged, held, adviceNoStudy: want.adviceNoStudy, methods: want.methods, serious: want.serious, moderate: want.moderate, minor: want.minor },
    rebuilt, partB,
    partC: x ? { share: x.share, advice: x.advice, total: x.total, inBox: boxCarriesLeftOut(r) } : null,
  }
}

async function run(tag) {
  let engine = 'unknown'
  try { engine = execSync('git rev-parse --short=7 HEAD', { cwd: ROOT, stdio: ['ignore', 'pipe', 'ignore'] }).toString().trim() } catch {}
  try { if (execSync('git status --porcelain src', { cwd: ROOT }).toString().trim()) engine += '-dirty' } catch {}
  const [k, n] = arg('shard', '1/1').split('/').map(Number)
  const only = arg('only') ? new Set(arg('only').split(',')) : null
  const docs = (arg('corpus') === 'peer' ? listPeerDocuments() : listDocuments()).filter((d) => !only || only.has(d.id)).filter((_, i) => i % n === k - 1)
  mkdirSync(OUT, { recursive: true })
  const file = join(OUT, `chrome-leak-${tag}.shard-${k}.jsonl`)
  const done = new Set(existsSync(file) ? readFileSync(file, 'utf8').trim().split('\n').filter(Boolean).map((l) => JSON.parse(l).id) : [])
  let i = 0
  for (const doc of docs) {
    i++
    if (done.has(doc.id)) continue
    let out
    try {
      const got = await textOf(doc)
      if (got.missing) out = { id: doc.id, engine, status: 'missing' }
      else {
        const refused = gate(got.text, doc.mode)
        out = refused
          ? { id: doc.id, engine, status: refused, textSha: sha(got.text).slice(0, 24) }
          : { id: doc.id, corpus: doc.corpus, mode: doc.mode, engine, status: 'ok', textSha: sha(got.text).slice(0, 24), ...measure(doc, got.text) }
      }
    } catch (e) {
      out = { id: doc.id, engine, status: 'error', reason: String(e?.stack || e).slice(0, 400) }
    }
    appendFileSync(file, JSON.stringify(out) + '\n')
    if (i % 100 === 0 || out.status === 'error') console.log(`[${k}/${n}] ${i}/${docs.length} ${doc.id} ${out.status}`)
  }
  console.log(`[${k}/${n}] done: ${docs.length}`)
}

// ── reading ──────────────────────────────────────────────────────────────────
const pct = (s, p) => s.length ? s[Math.min(s.length - 1, Math.floor((p / 100) * s.length))] : null
const r4 = (x) => (x == null ? null : Math.round(x * 10000) / 10000)

function rowsOf(tag) {
  const files = readdirSync(OUT).filter((f) => f.startsWith(`chrome-leak-${tag}.shard-`))
  return files.flatMap((f) => readFileSync(join(OUT, f), 'utf8').trim().split('\n').filter(Boolean).map((l) => JSON.parse(l)))
}

function leakSummary(rows) {
  const el = rows.filter((d) => d.status === 'ok' && d.eligible)
  const keys = el.reduce((m, d) => m + d.key.length, 0)
  const leaks = el.reduce((m, d) => m + d.keyLeak, 0)
  const units = el.reduce((m, d) => m + d.units, 0)
  const allLeak = el.reduce((m, d) => m + d.allLeak, 0)
  const byTest = {}
  for (const d of el) for (const k of d.key) for (const t of k.tests) byTest[t] = (byTest[t] || 0) + 1
  return {
    documents: el.length, keyClaims: keys, leaking: leaks, rate: r4(keys ? leaks / keys : null),
    documentsWithALeak: el.filter((d) => d.keyLeak > 0).length, documentShare: r4(el.length ? el.filter((d) => d.keyLeak > 0).length / el.length : null),
    allClaims: units, allLeaking: allLeak, allRate: r4(units ? allLeak / units : null),
    keyClaimsByTest: byTest,
    // Which removed furniture sits beside the key claims test (b) caught (rows from the detail pass on).
    keyNeighborRules: el.reduce((m, d) => { for (const k of d.key) for (const r of k.near || []) m[r] = (m[r] || 0) + 1; return m }, {}),
    // Test (a) alone and test (b) alone, for reading which side drives the rate.
    patternOnly: el.reduce((m, d) => m + d.key.filter((k) => k.tests.some((t) => !t.endsWith('neighbor'))).length, 0),
    neighborOnly: el.reduce((m, d) => m + d.key.filter((k) => k.tests.some((t) => t.endsWith('neighbor'))).length, 0),
  }
}

function shareSummary(rows) {
  const s = rows.filter((d) => d.status === 'ok' && d.eligible && d.partC).map((d) => d.partC.share).sort((a, b) => a - b)
  const bins = [[0, 1e-12, '0'], [1e-12, 0.05, '0–5%'], [0.05, 0.1, '5–10%'], [0.1, 0.15, '10–15%'], [0.15, 0.2, '15–20%'], [0.2, 0.25, '20–25%'], [0.25, 0.3, '25–30%'], [0.3, 0.4, '30–40%'], [0.4, 0.5, '40–50%'], [0.5, 1.01, '50% and up']]
  return {
    documents: s.length, withAdviceLeftOut: s.filter((x) => x > 0).length,
    percentiles: Object.fromEntries([50, 75, 90, 95, 99].map((p) => [`p${p}`, r4(pct(s, p))])), max: r4(s[s.length - 1] ?? null),
    above: Object.fromEntries([0.1, 0.15, 0.2, 0.25, 0.3, 0.4].map((t) => [t, s.filter((x) => x > t).length])),
    histogram: Object.fromEntries(bins.map(([lo, hi, label]) => [label, s.filter((x) => x >= lo && x < hi).length])),
    threshold: EXCLUDED_SHARE_PROMINENCE, boxSaysSo: rows.filter((d) => d.status === 'ok' && d.partC?.inBox).length,
  }
}

function candidateSummary(rows) {
  const ok = rows.filter((d) => d.status === 'ok')
  const b = ok.filter((d) => d.partB).map((d) => d.partB)
  const tally = (f) => b.reduce((m, x) => { const k = String(f(x)); m[k] = (m[k] || 0) + 1; return m }, {})
  return {
    documents: ok.length, withCandidates: b.length, rebuiltExactly: ok.filter((d) => d.rebuilt).length,
    topLevel: tally((x) => x.top), furthestSteps: tally((x) => x.far),
    breadthDropsItsNumber: b.filter((x) => x.breadthShows == null).length,
    breadthNumberEqualsHeld: b.filter((x) => x.coincidesWithHeld).length,
    worstIsKey: b.filter((x) => x.worstKey).length, worstLeaks: b.filter((x) => x.worstLeaks.length).length,
  }
}

function read(tags) {
  const [tag, peerTag] = tags.split(',')
  const rows = rowsOf(tag)
  const peer = peerTag ? rowsOf(peerTag) : []
  const status = rows.reduce((m, d) => ({ ...m, [d.status]: (m[d.status] || 0) + 1 }), {})
  const byType = {}
  for (const d of rows.filter((x) => x.status === 'ok')) (byType[d.rubric] ||= []).push(d)
  const worst = rows.filter((d) => d.status === 'ok' && d.eligible && d.keyLeak > 0)
    .map((d) => ({ id: d.id, rubric: d.rubric, keyClaims: d.key.length, leaking: d.keyLeak, share: r4(d.keyLeak / d.key.length), tests: [...new Set(d.key.flatMap((k) => k.tests))] }))
    .sort((a, b) => b.share - a.share || b.leaking - a.leaking || a.id.localeCompare(b.id)).slice(0, 5)
  const overall = leakSummary(rows)
  const report = {
    tag, peerTag: peerTag || null, engine: [...new Set(rows.map((d) => d.engine))], status,
    CHROME_LEAK_MAX, decision: overall.rate > CHROME_LEAK_MAX ? 'above: the main-claim constants are not offered for ratification' : 'at or below: the main-claim constants may be offered',
    partD: {
      overall, byCorpus: Object.fromEntries(['aec', 'gold'].map((c) => [c, leakSummary(rows.filter((d) => d.corpus === c))])),
      peer: peer.length ? leakSummary(peer) : null,
      byType: Object.fromEntries(Object.entries(byType).sort((a, b) => b[1].length - a[1].length).map(([k, v]) => [k, leakSummary(v)])),
      worstFive: worst,
      readerSentencesUnlocated: rows.reduce((m, d) => m + (d.unlocated || 0), 0),
    },
    partC: { corpus: shareSummary(rows), peer: peer.length ? shareSummary(peer) : null },
    partB: { corpus: candidateSummary(rows), peer: peer.length ? candidateSummary(peer) : null },
  }
  mkdirSync(REPORTS, { recursive: true })
  const out = join(REPORTS, `chrome-leak-${tag}.json`)
  writeFileSync(out, JSON.stringify(report, null, 2) + '\n')
  console.log(JSON.stringify({ status, overall, decision: report.decision, worstFive: worst }, null, 1))
  console.log(`wrote ${out.slice(ROOT.length + 1)}`)
}

if (arg('read')) read(arg('read'))
else if (arg('tag')) await run(arg('tag'))
else { console.error('usage: --tag <tag> [--shard k/n] [--corpus peer] | --read <tag>[,<peer-tag>]'); process.exit(1) }
