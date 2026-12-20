// ─────────────────────────────────────────────────────────────────────────────
// The gap score (gap-score Parts A to E): what it measures, and what it never
// says.
//
//   1. Nothing reads as a challenge to whether a claim is true. Every string
//      the gap's copy builds (gapCopy.js) for every gold-corpus document and
//      fixture (the headline, the design line, the top box, every key claim's
//      line, the distribution), and the gap section and the Method page as
//      rendered, holds no word in TRUTH_WORDS once the disclaimer is taken
//      out, and none of the words never shown to readers.
//   2. The disclaimer is on the brief (the gap section) and on the Method
//      page, and the code comments in gap.js, gapCopy.js and GapSection.jsx
//      say the gap never says whether a claim is true.
//   3. The arithmetic: every scored key claim's gap is its asserted level less
//      its limit, never below zero, within its scale; the worst is the largest
//      key-claim gap, ties to the more salient; the median is the key claims'
//      median; a document that can't be read says why and has no worst.
//   4. The headline names the claim and the design: when the worst gap is
//      above zero the brief quotes the furthest claim, and the headline names
//      what sets its limit.
//   5. The design reading is read-only and pinned on the gold corpus: the
//      randomized trial reads rct, the Pew survey cross_sectional_survey, the
//      press releases and news no_own_study; method statements are out of the
//      claim count.
// ─────────────────────────────────────────────────────────────────────────────
import { readFileSync, mkdirSync } from 'node:fs'
import { join } from 'node:path'
import { pathToFileURL } from 'node:url'
import { build } from 'esbuild'
import { ROOT, loadCorpus, loadDocText } from './lib/corpus.mjs'
import { loadFixture, FIXTURES } from './lib/fixtures.mjs'
import { routeDocument } from '../src/rubrics/route.js'
import { judgmentFor } from '../src/rubrics/index.js'
import { analyze } from '../src/engine/analyze.js'
import { briefTop } from '../src/components/results/briefTop.js'
import { DISCLAIMER, TRUTH_WORDS, gapHeadline, gapBox, designLine, keyClaimLine, distributionOf, sourcePhrase, MEDIAN_WORDINGS, medianClause, gapHeadlineWithMedian } from '../src/engine/gapCopy.js'
import { CLAIM_LEVELS, ADVICE_LEVELS, CLAIM_MAX_GAP, ADVICE_MAX_GAP } from '../src/engine/design/ceilings.js'

let ok = true
const log = (label, pass, extra = '') => { if (!pass) ok = false; console.log(`${pass ? 'PASS ✅' : 'FAIL ❌'}  ${label}${extra ? ' — ' + extra : ''}`) }

// Words never shown to readers (docs/evidence-section.md), in any form.
const NEVER = /\b(?:reach(?:es)?|carr(?:y|ies)|rungs?|tiers?|grounds?|grades?|ceilings?|postures?|outruns?)\b/i
const clean = (s) => String(s || '').split(DISCLAIMER).join(' ')
const badWords = (s) => { const t = clean(s); const m = t.match(TRUTH_WORDS) || t.match(NEVER); return m ? m[0] : null }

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

// ── render the gap section and the Method page (esbuild bundles JSX) ────────
const tmp = join(ROOT, 'node_modules', '.cache', 'eh-gap')
mkdirSync(tmp, { recursive: true })
const out = join(tmp, 'render.mjs')
await build({
  stdin: {
    contents: `
      import React from 'react'
      import { renderToStaticMarkup } from 'react-dom/server'
      import { MemoryRouter } from 'react-router-dom'
      import GapSection from './src/components/results/GapSection.jsx'
      import MethodPage from './src/pages/MethodPage.jsx'
      const wrap = (el) => renderToStaticMarkup(React.createElement(MemoryRouter, null, el))
      export const renderGap = (result) => wrap(React.createElement(GapSection, { result }))
      export const renderMethod = () => wrap(React.createElement(MethodPage))
    `,
    resolveDir: ROOT, loader: 'jsx',
  },
  bundle: true, format: 'esm', platform: 'node', outfile: out, jsx: 'automatic',
  loader: { '.css': 'empty', '.json': 'json' }, logLevel: 'error',
  define: { 'import.meta.env.BASE_URL': '"/"' }, packages: 'external',
})
const { renderGap, renderMethod } = await import(pathToFileURL(out).href)
const text = (html) => html.replace(/<[^>]+>/g, ' ').replace(/&#x27;|&#39;/g, '’').replace(/&quot;/g, '"').replace(/&amp;/g, '&').replace(/\s+/g, ' ')

const worded = []
const sectionBad = []
const arith = []
const named = []
const medianOff = [], medianTwice = []
const unread = []
let scored = 0
const design = {}
for (const r of runs) {
  const route = routeDocument(r.text, { sourceUrl: r.sourceUrl })
  const { rubric } = judgmentFor(route.profile.genre.roles, route.judgment.genres)
  const result = analyze(r.text, rubric, route.posture, { sourceUrl: r.sourceUrl })
  const g = result.gap
  design[r.id] = result.designRead?.status === 'determined' ? result.designRead.class : result.designRead?.status
  const top = briefTop(result, rubric)
  // 1. Every string, minus the claims' own words (quoted, never ours).
  const strings = [
    gapHeadline(g, { noun: rubric.documentNoun, gateHeadline: result.summary.verdict }), designLine(g),
    gapBox(g, result.whole)?.score, gapBox(g, result.whole)?.summary, top.headline, top.design, top.verdictBox?.score, top.verdictBox?.summary,
    ...g.keyGaps.map(keyClaimLine), ...distributionOf(g).map((d) => d.label),
    // The median's three candidate wordings (consolidation Part E), each joined to the headline.
    ...Object.keys(MEDIAN_WORDINGS).map((w) => gapHeadlineWithMedian(g, { noun: rubric.documentNoun, gateHeadline: result.summary.verdict }, w)),
  ]
  for (const s of strings) { const w = badWords(s); if (w) worded.push(`${r.id}: "${w}" in ${s}`) }
  const html = renderGap(result)
  const claimText = new Set(result.claims.map((c) => c.text))
  let shown = text(html)
  for (const t of claimText) shown = shown.split(t).join(' ')
  const w = badWords(shown)
  if (w) sectionBad.push(`${r.id}: "${w}"`)
  if (!text(html).includes(DISCLAIMER)) sectionBad.push(`${r.id}: no disclaimer`)

  // 3. Arithmetic.
  if (g.status === 'scored') {
    scored++
    for (const k of g.keyGaps) {
      const max = k.axis === 'advice' ? ADVICE_MAX_GAP : CLAIM_MAX_GAP
      const level = k.axis === 'advice' ? ADVICE_LEVELS[k.asserted] : CLAIM_LEVELS[k.asserted]
      if (k.gap !== Math.max(0, level - k.ceiling) || k.gap < 0 || k.gap > max || k.max !== max) arith.push(`${r.id} #${k.rank}`)
    }
    const top1 = [...g.keyGaps].sort((a, b) => b.gap - a.gap || a.rank - b.rank)[0]
    const gaps = g.keyGaps.map((k) => k.gap).sort((a, b) => a - b)
    const med = gaps.length % 2 ? gaps[(gaps.length - 1) / 2] : (gaps[gaps.length / 2 - 1] + gaps[gaps.length / 2]) / 2
    if (g.worst.id !== top1.id || g.worst.gap !== top1.gap || g.median !== med) arith.push(`${r.id} worst/median`)
    // 4. The claim and the design, named.
    if (g.worst.gap > 0) {
      const furthest = result.claims.find((c) => c.k === g.worst.canonical)
      const phrase = g.worst.source === 'none' || g.worst.source == null ? 'nothing behind it' : sourcePhrase(g.worst.source, g.worst.sourceDesign, g.worst.weakest)
      if (!furthest || top.headlineClaim !== furthest.text || !top.headline.includes(phrase)) named.push(r.id)
      // 5. The median on the headline's line, and nowhere else (consolidation Part E).
      if (!top.headline.endsWith(`; ${medianClause(g)}.`)) medianOff.push(r.id)
    }
    if (/median/i.test(text(html)) || /median/i.test(top.verdictBox?.summary || '')) medianTwice.push(r.id)
  } else if (!g.why || g.worst || g.median != null) unread.push(r.id)
}
log(`no gap string reads as a challenge to a claim's truth, or uses a word kept from readers [${runs.length} documents]`, worded.length === 0, worded.slice(0, 3).join(' · '))
log(`the gap section, as rendered, carries the disclaimer and no such word [${runs.length} documents]`, sectionBad.length === 0, sectionBad.slice(0, 3).join(' · '))
log(`every scored key claim's gap is its asserted level less its limit; the worst and the median follow [${scored} scored]`, arith.length === 0, arith.slice(0, 3).join(', '))
log('a gap that can’t be read says why and shows no worst or median', unread.length === 0, unread.join(', '))
log('the headline names the furthest claim’s limit, and the brief quotes the claim', named.length === 0, named.join(', '))
log('the median key claim is on the headline’s line, and not repeated in the box or the section below', medianOff.length === 0 && medianTwice.length === 0, [...medianOff, ...medianTwice].join(', '))

// 2. The Method page and the code comments.
const method = text(renderMethod())
log('the Method page carries the disclaimer, and its gap section no word kept from readers or truth word',
  method.includes(DISCLAIMER) && !badWords(method.slice(method.indexOf('How far each claim goes past its evidence'), method.indexOf('How much of it holds, and the argument'))))
const COMMENT = /never (?:says|challenges|judges) whether (?:a|the) claim is true|NEVER says whether a claim is true|never says whether a claim is true/
for (const p of ['src/engine/gap.js', 'src/engine/gapCopy.js', 'src/components/results/GapSection.jsx']) {
  log(`${p}: a comment says the gap never says whether a claim is true`, COMMENT.test(readFileSync(join(ROOT, p), 'utf8')))
}

// 5. The design reading on the gold corpus, pinned.
const PINS = { 'allen-ehp-2016': 'rct', 'fixture-b-pew-report': 'cross_sectional_survey', 'hsph-press-2015': 'no_own_study', 'sciencedaily-2015': 'no_own_study', 'gba-news-2015': 'no_own_study' }
const missed = Object.entries(PINS).filter(([id, want]) => design[id] && design[id] !== want).map(([id, want]) => `${id}: ${design[id]} (want ${want})`)
log(`the design reading holds on the gold corpus [${Object.keys(PINS).filter((id) => design[id]).length} pinned]`, missed.length === 0, missed.join(', '))

if (!ok) process.exit(1)
console.log('check:gap: the gap measures distance from evidence, never truth; its arithmetic holds')
