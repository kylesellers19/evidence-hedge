// ─────────────────────────────────────────────────────────────────────────────
// The top of the evidence brief, and every number's link to its definition.
//
//   1. The headline's counts reconcile with the stats row: "F of N claims…"
//      names the stats row's flagged and weighed counts, both in claims, each
//      counted once (Kyle, Dec. 20, 2026), and unsupported +
//      overconfident + overreach − (claims with two flags) = flagged. The
//      levels (serious + moderate + minor) add up to flagged, the line by level
//      opens on the flagged count, and the headline's "S of them seriously"
//      names the serious count (a ledger row from before the levels is held to
//      the line by kind as it was). Run on
//      every gold-corpus document and Fixture C, and on every row of the latest
//      corpus-audit ledger that records the new top (checks/data/audit/, when
//      present; it is gitignored). The lead box's "h of m claims hold" is
//      the row's claims less its flagged, of its claims; the "Not counted"
//      line names the advice left out of both. The 0–10 score follows from
//      the sentence counts The List keeps (statsOf), not from the row.
//   2. No verdict (Kyle, Dec. 23, 2026, accepting the validity battery's
//      memo): the top has no box, mark, furthest claim or count sentence.
//      The List and the add-to-list panel still print the furthest key
//      claim's distance (their change set is separate): every one they print
//      links to /method#gap, read from source.
//   3. Every anchor a brief links to exists on the Method page, rendered to
//      markup: #argument and #background, #score-1 … #score-10, the count
//      labels, each flag type, each document signal any standard or hybrid can
//      raise, each standard.
// ─────────────────────────────────────────────────────────────────────────────

import { readFileSync, readdirSync, existsSync, mkdirSync, rmSync } from 'node:fs'
import { join } from 'node:path'
import { pathToFileURL } from 'node:url'
import { build } from 'esbuild'
import { ROOT, loadCorpus, loadDocText } from './lib/corpus.mjs'
import { loadFixture, FIXTURES } from './lib/fixtures.mjs'
import { routeDocument } from '../src/rubrics/route.js'
import { judgmentFor } from '../src/rubrics/index.js'
import { analyze } from '../src/engine/analyze.js'
import { noVerdictHeadline } from '../src/engine/gapCopy.js'
import { briefTop, statsOf, ANCHORS, scoreAnchor, standardAnchor } from '../src/components/results/briefTop.js'
import { RUBRIC_ORDER, getRubric, HYBRIDS } from '../src/rubrics/index.js'
import { FLAG_ORDER } from '../src/engine/patterns.js'
import { LEVELS } from '../src/engine/severity.js'

let ok = true
const log = (label, pass, extra = '') => { if (!pass) ok = false; console.log(`${pass ? 'PASS ✅' : 'FAIL ❌'}  ${label}${extra ? ' — ' + extra : ''}`) }

// ── 1. reconciliation ────────────────────────────────────────────────────────
function reconciles(top, sentence) {
  const st = top.stats
  // The count sentence: the headline before the gap score, then a line in the
  // stats row; since the no-verdict change set it is off the page and read
  // from the engine (result.summary.verdict). A ledger row keeps its own.
  const h = sentence ?? top.counts ?? top.headline
  const sum = st.unsupported + st.overconfident + st.overreach - st.twoFlags === st.flagged
  let head
  if (/no expert claims|speaks from experience/.test(h)) head = st.flagged === 0
  else if (st.claims === 0) head = /no claims|recommends? action/.test(h)
  else if (st.flagged === 0) head = st.claims === 1 ? /^Its one claim stays/.test(h) : h.startsWith(`All ${st.claims} claims stay`)
  else if (st.flagged === st.claims) head = st.claims === 1 ? /^Its one claim says/.test(h) : h.startsWith(`All ${st.claims} claims say`)
  else head = h.startsWith(`${st.flagged} of ${st.claims} claims`)
  const leveled = st.serious !== undefined
  let breakdown
  if (st.flagged === 0) breakdown = top.breakdown === null && (!leveled || top.levels === null)
  else if (!leveled) breakdown = top.breakdown.startsWith(`Of the ${st.flagged} flagged,`)
  else breakdown = st.serious + st.moderate + st.minor === st.flagged && top.levels.startsWith(`Of the ${st.flagged} flagged,`) && (/speaks from experience/.test(h) || h.endsWith(seriousClause(st)))
  return { sum, head, breakdown, all: sum && head && breakdown }
}
// How the headline ends: how many of the flagged are serious.
function seriousClause(st) {
  if (st.flagged === 1) return st.serious ? ', seriously.' : ', though not seriously.'
  if (!st.serious) return ', none of them seriously.'
  return `, ${st.serious === st.flagged ? 'all' : st.serious} of them seriously.`
}

const runs = []
for (const doc of loadCorpus()) {
  const loaded = await loadDocText(doc)
  if (loaded.status !== 'ok') { console.log(`SKIP ${doc.id} — ${loaded.reason}`); continue }
  runs.push({ id: doc.id, text: loaded.text, sourceUrl: doc.url || '' })
}
for (const f of FIXTURES.filter((x) => !x.corpusId)) {
  const loaded = await loadFixture(f)
  if (loaded.status !== 'ok') { console.log(`SKIP ${f.id} — ${loaded.reason}`); continue }
  runs.push({ id: f.id, text: loaded.text, sourceUrl: loaded.sourceUrl || '' })
}
// The score follows from the sentence counts The List keeps: ten times the
// share of sentences that hold (claims − flagged), less the whole-document
// problems, at least 1.
function scoreFollows(result) {
  const s = result.documentScore
  if (s.score == null || s.breakdown.gate) return true
  const st = statsOf(result)
  const expected = Math.max(1, Math.round((100 * (st.claims - st.flagged)) / st.claims) / 10 - (s.breakdown.problemPenalty || 0))
  return Math.abs(expected - s.score) < 0.051
}

// No verdict (Dec. 23, 2026): the top has no box, no furthest claim and no
// count sentence; its headline is the one fixed sentence, or the line for a
// document that speaks from experience. Advice left out of the counts is
// always named on the "Not counted" line.
function noVerdict(result, top, rubric) {
  const st = top.stats, n = result.summary.claimCounts
  const bare = !('verdictBox' in top) && !('headlineClaim' in top) && !('counts' in top)
  const head = /speaks from experience/.test(result.summary.verdict) ? top.headline === result.summary.verdict : top.headline === noVerdictHeadline(rubric.documentNoun || 'document') && !/\d/.test(top.headline)
  const advice = n.adviceNoStudy && st.claims
    ? top.scoreLine === `Not counted: ${n.adviceNoStudy} ${n.adviceNoStudy === 1 ? 'claim recommends' : 'claims recommend'} action, citing nothing, in a document that reports no study of its own.`
    : top.scoreLine === null
  return bare && head && advice
}

let bad = []
let unfollowed = []
let unled = []
for (const r of runs) {
  const route = routeDocument(r.text, { sourceUrl: r.sourceUrl })
  const { rubric } = judgmentFor(route.profile.genre.roles, route.judgment.genres)
  const result = analyze(r.text, rubric, route.posture, { sourceUrl: r.sourceUrl })
  const top = briefTop(result, rubric)
  if (!reconciles(top, result.summary.verdict).all) bad.push(`${r.id}: ${top.headline} | ${JSON.stringify(top.stats)}`)
  if (!scoreFollows(result)) unfollowed.push(`${r.id}: ${result.documentScore.score} from ${statsOf(result).flagged} of ${statsOf(result).claims}`)
  if (!noVerdict(result, top, rubric)) unled.push(`${r.id}: ${top.headline} | ${top.scoreLine} | ${JSON.stringify(top.stats)}`)
}
log(`the engine's count sentence reconciles with the stats row on ${runs.length} corpus and fixture documents`, bad.length === 0, bad.slice(0, 3).join(' · '))
log(`the score follows from the sentence counts The List keeps on ${runs.length} corpus and fixture documents`, unfollowed.length === 0, unfollowed.slice(0, 3).join(' · '))
log(`no verdict: the top has no box, furthest claim or count sentence, and names the advice it leaves out, on ${runs.length} corpus and fixture documents`, unled.length === 0, unled.slice(0, 3).join(' · '))

// The latest corpus-audit ledger that records the new top (gitignored).
const AUDIT = join(ROOT, 'checks', 'data', 'audit')
const ledgers = existsSync(AUDIT) ? readdirSync(AUDIT).filter((f) => /^ledger-[^.]+\.jsonl$/.test(f)).sort() : []
const withTop = ledgers.map((f) => ({ f, rows: readFileSync(join(AUDIT, f), 'utf8').trim().split('\n').map((l) => JSON.parse(l)) }))
  .filter(({ rows }) => rows.some((r) => r.rendered?.stats?.flagged !== undefined && r.rendered?.breakdown !== undefined))
if (withTop.length) {
  const { f, rows } = withTop[withTop.length - 1]
  const scored = rows.filter((r) => r.status === 'ok')
  bad = scored.filter((r) => !reconciles(r.rendered).all).map((r) => r.id)
  log(`headline counts reconcile with the stats row on every corpus-audit document (${f})`, bad.length === 0, `${scored.length - bad.length}/${scored.length}${bad.length ? ' · ' + bad.slice(0, 3).join(', ') : ''}`)
} else console.log('SKIP corpus-audit ledger — none records the new brief top (run scripts/audit-corpus.mjs)')

// ── render components to markup (esbuild bundles JSX for Node) ──────────────
// The bundle sits under node_modules/.cache so React and the router load from
// node_modules as themselves (packages stay external).
const tmp = join(ROOT, 'node_modules', '.cache', 'eh-brief-top')
mkdirSync(tmp, { recursive: true })
async function bundle(entry, name) {
  const out = join(tmp, `${name}.mjs`)
  await build({
    stdin: { contents: entry, resolveDir: ROOT, loader: 'jsx' },
    bundle: true, format: 'esm', platform: 'node', outfile: out, jsx: 'automatic',
    loader: { '.css': 'empty', '.json': 'json' }, logLevel: 'error',
    define: { 'import.meta.env.BASE_URL': '"/"' },
    packages: 'external',
  })
  return import(pathToFileURL(out).href)
}
const { renderMethod } = await bundle(`
  import React from 'react'
  import { renderToStaticMarkup } from 'react-dom/server'
  import { MemoryRouter } from 'react-router-dom'
  import MethodPage from './src/pages/MethodPage.jsx'
  const wrap = (el) => renderToStaticMarkup(React.createElement(MemoryRouter, null, el))
  export const renderMethod = () => wrap(React.createElement(MethodPage))
`, 'render')

// ── 2. no verdict mark: the component is gone, and the page renders none ────
log('the brief has no verdict mark: no component, and the results page imports none',
  !existsSync(join(ROOT, 'src/components/results/VerdictMark.jsx')) && !/VerdictMark|verdictBox/.test(readFileSync(join(ROOT, 'src/pages/ResultsPage.jsx'), 'utf8')))

// The List and the add-to-list panel: they print the gap, never a score, and
// every gap printed links to /method#gap (briefTop.js GAP_HREF).
const SOURCES = { 'src/pages/ListPage.jsx': '{gapWords}', 'src/components/results/AddToList.jsx': '{said}' }
for (const [p, shown] of Object.entries(SOURCES)) {
  const src = readFileSync(join(ROOT, p), 'utf8')
  const printed = src.split(`>${shown}<`).length - 1
  const linked = src.split(`to={GAP_HREF}>${shown}</Link>`).length - 1
  log(`${p}: every gap printed links to /method#gap, and no score is printed`,
    printed > 0 && linked === printed && !/toFixed|scoreAnchor/.test(src) && /gapLabel\(/.test(src), `${linked}/${printed}`)
}

// ── 3. every anchor a brief links to exists on Method ───────────────────────
const method = renderMethod()
const ids = new Set([...method.matchAll(/\sid="([^"]+)"/g)].map((m) => m[1]))
const dup = [...method.matchAll(/\sid="([^"]+)"/g)].map((m) => m[1]).filter((id, i, all) => all.indexOf(id) !== i)
log('Method has #score-1 through #score-10', [1, 2, 3, 4, 5, 6, 7, 8, 9, 10].every((n) => ids.has(scoreAnchor(n))), [1, 2, 3, 4, 5, 6, 7, 8, 9, 10].filter((n) => !ids.has(scoreAnchor(n))).join(' '))
log('Method has #argument, #background, #gap and #own-work', ids.has(ANCHORS.argument) && ids.has(ANCHORS.background) && ids.has(ANCHORS.gap) && ids.has(ANCHORS.ownWork))
const counts = [ANCHORS.readAs, ANCHORS.claims, ANCHORS.strong, ANCHORS.flagged, ANCHORS.strictest]
log('Method has an anchor for every count label', counts.every((a) => ids.has(a)), counts.filter((a) => !ids.has(a)).join(' '))
log('Method has an anchor for every flag type', FLAG_ORDER.every((k) => ids.has(ANCHORS.flag(k))), FLAG_ORDER.filter((k) => !ids.has(ANCHORS.flag(k))).join(' '))
log('Method has an anchor for every severity level', LEVELS.every((k) => ids.has(ANCHORS.level(k))) && ids.has('severity'), LEVELS.filter((k) => !ids.has(ANCHORS.level(k))).join(' '))
const signalIds = [...new Set([...RUBRIC_ORDER.flatMap((id) => getRubric(id).documentSignals), ...HYBRIDS.flatMap((h) => h.audits)])]
log('Method has an anchor for every document signal', signalIds.every((id) => ids.has(ANCHORS.signal(id))), signalIds.filter((id) => !ids.has(ANCHORS.signal(id))).join(' '))
log('Method has an anchor for every standard', RUBRIC_ORDER.every((id) => ids.has(standardAnchor(id))), RUBRIC_ORDER.filter((id) => !ids.has(standardAnchor(id))).join(' '))
log('no anchor is used twice on Method', dup.length === 0, dup.join(' '))

rmSync(tmp, { recursive: true, force: true })
if (!ok) { console.error('\nbrief-top checks failed.'); process.exit(1) }
console.log('\nAll brief-top checks passed.')
process.exit(0)
