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
//   2. The verdict mark leads with the share of all claims that hold (Kyle,
//      Dec. 20, 2026), the argument underneath, never a 0–10 score, and links
//      it to /method#argument, rendered to markup for every share of key
//      claims that hold and for a document with no argument.
//      The List and the add-to-list panel print the gap, not a score (Part
//      G): every gap they print links to /method#gap, read from source.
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
import { gapBox } from '../src/engine/gapCopy.js'
import { briefTop, argumentBox, gapVerdictBox, statsOf, ANCHORS, scoreAnchor, standardAnchor, EXCLUDED_SHARE_PROMINENCE, excludedShare, notCountedParts } from '../src/components/results/briefTop.js'
import { RUBRIC_ORDER, getRubric, HYBRIDS } from '../src/rubrics/index.js'
import { FLAG_ORDER } from '../src/engine/patterns.js'
import { LEVELS } from '../src/engine/severity.js'

let ok = true
const log = (label, pass, extra = '') => { if (!pass) ok = false; console.log(`${pass ? 'PASS ✅' : 'FAIL ❌'}  ${label}${extra ? ' — ' + extra : ''}`) }

// ── 1. reconciliation ────────────────────────────────────────────────────────
function reconciles(top) {
  const st = top.stats
  // The count sentence: the headline before the gap score, a description in
  // the stats row since (top.counts; gap-score Part E).
  const h = top.counts ?? top.headline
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

// The lead box and the "Not counted" line count the row's claims. Above
// EXCLUDED_SHARE_PROMINENCE the box names the advice itself and the line goes.
function leadFollows(result, top) {
  const st = top.stats, n = result.summary.claimCounts
  // The box leads with the worst gap (gap-score Part E); the share of claims
  // that hold stays in it as a description, counting the row's claims.
  const g = gapBox(result.gap, result.argument.eligible ? result.whole : null)
  const box = top.verdictBox.score === g.score && (!result.argument.eligible || st.claims === 0 || top.verdictBox.summary.includes(`${st.claims - st.flagged} of ${st.claims} ${st.claims === 1 ? 'claim stays' : 'claims stay'} within what their evidence shows`))
  const inBox = !!(result.argument.eligible && st.claims && n.adviceNoStudy && n.adviceNoStudy / (st.claims + n.adviceNoStudy) > EXCLUDED_SHARE_PROMINENCE)
  const advice = inBox
    ? top.scoreLine === null && top.verdictBox.leftOut?.rest === `${n.adviceNoStudy} of its ${st.claims + n.adviceNoStudy} claims, which recommend action, citing nothing, in a document that reports no study of its own.`
    : n.adviceNoStudy && st.claims
      ? top.scoreLine === `Not counted: ${n.adviceNoStudy} ${n.adviceNoStudy === 1 ? 'claim recommends' : 'claims recommend'} action, citing nothing, in a document that reports no study of its own.` && !top.verdictBox?.leftOut
      : top.scoreLine === null && !top.verdictBox?.leftOut
  return box && advice
}

let bad = []
let unfollowed = []
let unled = []
for (const r of runs) {
  const route = routeDocument(r.text, { sourceUrl: r.sourceUrl })
  const { rubric } = judgmentFor(route.profile.genre.roles, route.judgment.genres)
  const result = analyze(r.text, rubric, route.posture, { sourceUrl: r.sourceUrl })
  const top = briefTop(result, rubric)
  if (!reconciles(top).all) bad.push(`${r.id}: ${top.headline} | ${JSON.stringify(top.stats)}`)
  if (!scoreFollows(result)) unfollowed.push(`${r.id}: ${result.documentScore.score} from ${statsOf(result).flagged} of ${statsOf(result).claims}`)
  if (!leadFollows(result, top)) unled.push(`${r.id}: ${top.verdictBox.score} | ${top.scoreLine} | ${JSON.stringify(top.stats)}`)
}
log(`headline counts reconcile with the stats row on ${runs.length} corpus and fixture documents`, bad.length === 0, bad.slice(0, 3).join(' · '))
log(`the score follows from the sentence counts The List keeps on ${runs.length} corpus and fixture documents`, unfollowed.length === 0, unfollowed.slice(0, 3).join(' · '))
log(`the lead box and the "Not counted" line count the stats row's claims on ${runs.length} corpus and fixture documents`, unled.length === 0, unled.slice(0, 3).join(' · '))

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
const { renderMark, renderMethod } = await bundle(`
  import React from 'react'
  import { renderToStaticMarkup } from 'react-dom/server'
  import { MemoryRouter } from 'react-router-dom'
  import VerdictMark from './src/components/results/VerdictMark.jsx'
  import MethodPage from './src/pages/MethodPage.jsx'
  const wrap = (el) => renderToStaticMarkup(React.createElement(MemoryRouter, null, el))
  export const renderMark = (whole, box) => wrap(React.createElement(VerdictMark, { whole, box, rubricId: 'corporate' }))
  export const renderMethod = () => wrap(React.createElement(MethodPage))
`, 'render')

// ── 2. the verdict mark leads with all claims, the argument underneath ──────
const markBad = []
for (let n = 3; n <= 12; n++) for (let k = 0; k <= n; k++) {
  const argument = { eligible: true, share: { supported: k, of: n, value: k / n }, weakest: { k: 0, rank: 1, steps: k === n ? 0 : 1 } }
  const whole = { held: k + 7, of: n + 20, adviceNoStudy: 0, value: (k + 7) / (n + 20) }
  const box = argumentBox({ argument, whole, claims: [{ k: 0, text: 'A claim.' }] })
  const html = renderMark(whole, box)
  const keyLine = k === n ? `All ${n} of its key claims hold.` : k === 0 ? `None of its ${n} key claims holds.` : `${k} of its ${n} key claims ${k === 1 ? 'holds' : 'hold'}.`
  if (!html.includes('href="/method#argument"') || !html.includes(`${k + 7} of ${n + 20} claims hold`) || !html.includes(keyLine) || /\/ 10|method#score-/.test(html)) markBad.push(`${k}/${n}`)
}
log('the verdict mark shows "h of m claims hold" with the key claims underneath, for every share, links it to /method#argument, and shows no score', markBad.length === 0, markBad.slice(0, 5).join(', '))
// Above EXCLUDED_SHARE_PROMINENCE the box names the advice its count leaves
// out, links it to /method#background, and the line under the row goes.
{
  const argument = { eligible: true, share: { supported: 1, of: 3, value: 1 / 3 }, weakest: { k: 0, rank: 1, steps: 1 } }
  const at = (advice, claims) => {
    const r = { argument, whole: { held: 5, of: claims, adviceNoStudy: advice, value: 5 / claims }, claims: [{ k: 0, text: 'A claim.' }],
      summary: { claimCounts: { claims, adviceNoStudy: advice } } }
    return { r, box: argumentBox(r), share: excludedShare(r).share }
  }
  const above = at(30, 40), edge = at(10, 40), below = at(4, 35)
  const html = renderMark(above.r.whole, above.box)
  log(`above ${EXCLUDED_SHARE_PROMINENCE} (30 of 70 left out) the box says so, links it, and the line under the row goes`,
    above.share > EXCLUDED_SHARE_PROMINENCE && html.includes('href="/method#background"') && html.includes('30 of its 70 claims, which recommend action') && notCountedParts(above.r) === null)
  log(`at ${EXCLUDED_SHARE_PROMINENCE} exactly (10 of 50) and below (4 of 39) the box does not, and the line stays`,
    edge.share === EXCLUDED_SHARE_PROMINENCE && !edge.box.leftOut && !below.box.leftOut && notCountedParts(below.r)?.advice === 4 && notCountedParts(edge.r)?.advice === 10)
  // The gap box (gap-score): the share sits in its description, so the line
  // follows the description, and the same threshold decides it.
  const gap = { status: 'scored', why: null, median: 1, worst: { gap: 2, max: 4, axis: 'claim', canonical: 0 } }
  const g = (r) => gapVerdictBox({ ...r, gap })
  const gHtml = renderMark(above.r.whole, g(above.r))
  const order = gHtml.indexOf('5 of 40 claims stay within') < gHtml.indexOf('30 of its 70 claims, which recommend action')
  log(`the gap box carries the same line under its description above ${EXCLUDED_SHARE_PROMINENCE}, and not at or below it`,
    !!g(above.r).leftOut && order && gHtml.includes('href="/method#background"') && !g(edge.r).leftOut && !g(below.r).leftOut)
}
const none = { eligible: false, keyClaims: [] }
const unscored = renderMark(null, argumentBox({ argument: none, claims: [] }))
log('no argument: says so, links to /method#argument, shows no score', unscored.includes('No argument') && unscored.includes('href="/method#argument"') && !/method#score-|\/ 10/.test(unscored))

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
log('Method has #argument and #background', ids.has(ANCHORS.argument) && ids.has(ANCHORS.background))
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
