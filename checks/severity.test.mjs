// ─────────────────────────────────────────────────────────────────────────────
// node checks/severity.test.mjs — how much each overstatement matters
// (src/engine/severity.js, checks/severity-predictions.json).
//
//   1. the rule: central (own result, reading, advice) and large (two or more
//      steps past its evidence, or a cause stated outright citing nothing) is
//      serious; one of the two, moderate; neither, minor; a claim that holds
//      has no level
// On every gold-corpus document and benchmark fixture that loads:
//   2. every flagged claim has one level and no other claim has one; the
//      summary's counts by level add up to the flagged
//   3. the score never reads a level: stripped of every level, the same claims
//      give the same score
//   4. Check these first: no quotable claim follows a quotable claim of a
//      lower level, and where a quotable serious claim exists, the list opens
//      on one
//   5. each pattern's examples lead with its most serious
//   6. the headline's serious count is the claims' (summary.claimCounts:
//      each claim counted once, at the most serious level of its sentences);
//      the claims' levels add up to the claims flagged, and no failing claim
//      lacks a flagged sentence
// And the Method page's worked paragraph:
//   7. the survey's causal finding is serious, its advice moderate, its scene-
//      setting line minor, as the page's definitions say
// ─────────────────────────────────────────────────────────────────────────────

import { loadCorpus, loadDocText } from './lib/corpus.mjs'
import { FIXTURES, runFixture } from './lib/fixtures.mjs'
import { routeDocument } from '../src/rubrics/route.js'
import { analyze } from '../src/engine/analyze.js'
import { scoreDocument } from '../src/engine/scoreDocument.js'
import { buildEvidenceSection } from '../src/engine/evidenceSection.js'
import { severityOf, levelRank, LEVELS } from '../src/engine/severity.js'

let failed = 0
const check = (name, ok, detail = '') => {
  console.log(`${ok ? 'PASS ✅' : 'FAIL ❌'}  ${name}${detail ? ' — ' + detail : ''}`)
  if (!ok) failed++
}

// ── 1. the rule ──────────────────────────────────────────────────────────────
const claim = ({ fn = 'other', flag = 'unsupported-assertion', weight = 2, ceiling = 1, distance = 0, register = 'none' } = {}) => ({
  function: fn, flag,
  explanation: flag ? { tierAsserted: { weight }, ceiling } : null,
  overreach: distance ? { distance } : null,
  register: { register },
})
const CASES = [
  ['a plain sentence citing nothing, passing', claim(), 'minor'],
  ['a plain sentence citing nothing, the document’s own reading', claim({ fn: 'interpretation' }), 'moderate'],
  ['"proves" citing nothing, passing (two steps)', claim({ weight: 4, ceiling: 2 }), 'moderate'],
  ['"proves" citing nothing, its own result', claim({ fn: 'own-result', weight: 4, ceiling: 2 }), 'serious'],
  ['a cause stated outright citing nothing, passing', claim({ register: 'direct-causal' }), 'moderate'],
  ['a cause stated outright citing a weak source, passing', claim({ flag: 'overconfident', weight: 3, ceiling: 2, register: 'direct-causal' }), 'minor'],
  ['advice one step past a survey', claim({ fn: 'recommendation', flag: null, distance: 1 }), 'moderate'],
  ['a cause from a survey, its own result (two steps)', claim({ fn: 'own-result', flag: null, distance: 2 }), 'serious'],
  ['a cited source overstated one step, background', claim({ fn: 'background', flag: 'overconfident', weight: 3, ceiling: 2 }), 'minor'],
]
const wrong = CASES.filter(([, c, want]) => severityOf(c)?.level !== want)
check('the rule: central and large serious, one of them moderate, neither minor', wrong.length === 0,
  wrong.map(([name, c, want]) => `${name}: ${severityOf(c)?.level} not ${want}`).join(' | '))
check('a claim that holds has no level', severityOf({ function: 'own-result', flag: null, overreach: null }) === null)

// ── 2–6, on the corpus and the fixtures ─────────────────────────────────────
const runs = []
for (const doc of loadCorpus()) {
  const loaded = await loadDocText(doc)
  if (loaded.status !== 'ok') { console.log(`SKIP ${doc.id} — ${loaded.reason}`); continue }
  const route = routeDocument(loaded.text, { sourceUrl: doc.url || '' })
  runs.push({ id: doc.id, rubric: route.judgment.rubric, result: analyze(loaded.text, route.judgment.rubric, route.posture, { sourceUrl: doc.url || '' }), pages: null })
}
for (const f of FIXTURES.filter((x) => !x.corpusId)) {
  const run = await runFixture(f)
  if (run.status !== 'ok') { console.log(`SKIP ${f.id} — ${run.reason}`); continue }
  runs.push({ id: f.id, rubric: run.rubric, result: run.analysis, pages: run.loaded.pages || null })
}

const bad = { levels: [], score: [], first: [], order: [], patterns: [], headline: [], claimLevels: [] }
let flaggedTotal = 0
const byLevel = { serious: 0, moderate: 0, minor: 0 }
for (const { id, rubric, result, pages } of runs) {
  const claims = result.claims
  const flagged = claims.filter((c) => c.flag || c.overreach)
  flaggedTotal += flagged.length
  for (const l of LEVELS) byLevel[l] += result.summary.severityCounts[l]
  // 2
  const mislevelled = claims.filter((c) => (c.flag || c.overreach ? !LEVELS.includes(c.severity?.level) || c.severity.level !== severityOf(c).level : c.severity !== null))
  const sc = result.summary.severityCounts
  if (mislevelled.length || sc.serious + sc.moderate + sc.minor !== flagged.length) bad.levels.push(`${id} (${mislevelled.length})`)
  // 3
  const stripped = claims.map((c) => ({ ...c, severity: null }))
  const again = scoreDocument({ claims: stripped, signals: result.signals, posture: result.posture, rubric, profile: result.profile })
  if (again.score !== result.documentScore.score) bad.score.push(id)
  // 4
  const s = buildEvidenceSection(result, rubric, { pages })
  if (!s.gated) {
    const listed = s.checkFirst.map((i) => s.claims[i]).filter((c) => c.quotable)
    for (let k = 1; k < listed.length; k++) if (levelRank(listed[k].level) < levelRank(listed[k - 1].level)) { bad.order.push(id); break }
    const quotableSerious = s.claims.some((c) => c.quotable && c.level === 'serious')
    if (quotableSerious && s.claims[s.checkFirst[0]].level !== 'serious') bad.first.push(id)
  }
  // 5
  for (const p of result.patterns) {
    const lv = p.examples.map((t) => levelRank(claims.find((c) => c.text === t && (p.key === 'causal-overreach' ? c.overreach : c.flag === p.key))?.severity?.level))
    const top = Math.min(...claims.filter((c) => (p.key === 'causal-overreach' ? c.overreach : c.flag === p.key)).map((c) => levelRank(c.severity?.level)))
    if (lv[0] !== top || lv.some((x, k) => k > 0 && x < lv[k - 1])) bad.patterns.push(`${id}:${p.key}`)
  }
  // 6
  const h = result.summary.verdict
  const cc = result.summary.claimCounts
  const f = cc.flagged
  const want = cc.serious === 0 ? (f === 1 ? 'though not seriously' : 'none of them seriously') : f === 1 ? ', seriously.' : `${cc.serious === f ? 'all' : cc.serious} of them seriously`
  if (f > 0 && !/speaks from experience/.test(h) && !h.includes(want)) bad.headline.push(id)
  if (cc.serious + cc.moderate + cc.minor !== f || cc.unleveled) bad.claimLevels.push(`${id} (${cc.unleveled} unleveled)`)
}
check(`one level for each flagged claim, none for the rest; counts add up [${runs.length} documents]`, bad.levels.length === 0, bad.levels.slice(0, 3).join(', '))
check(`the score never reads a level [${runs.length} documents]`, bad.score.length === 0, bad.score.slice(0, 3).join(', '))
check(`check these first: levels never rise along the quotable list [${runs.length} documents]`, bad.order.length === 0, bad.order.slice(0, 3).join(', '))
check(`check these first opens on a serious claim where a quotable one exists [${runs.length} documents]`, bad.first.length === 0, bad.first.slice(0, 3).join(', '))
check(`each pattern's examples lead with its most serious [${runs.length} documents]`, bad.patterns.length === 0, bad.patterns.slice(0, 3).join(', '))
check(`the headline names the serious count [${runs.length} documents]`, bad.headline.length === 0, bad.headline.slice(0, 3).join(', '))
check(`each claim flagged has one level, from a flagged sentence; they add up [${runs.length} documents]`, bad.claimLevels.length === 0, bad.claimLevels.slice(0, 3).join(', '))
console.log(`  ${flaggedTotal} flagged: ${byLevel.serious} serious, ${byLevel.moderate} moderate, ${byLevel.minor} minor`)

// ── 7. the Method page's worked paragraph ────────────────────────────────────
{
  const EXAMPLE = 'Hybrid work is transforming how companies grow. In our survey of 412 office workers, 61% said they were more productive at home. These results show that hybrid work causes higher productivity. According to industry commentary, hybrid schedules clearly improve retention. Employees who work from home two days a week may report less burnout (Bloom et al. 2024). Companies should adopt a hybrid policy now.'
  const route = routeDocument(EXAMPLE, {})
  const r = analyze(EXAMPLE, route.judgment.rubric, route.posture, {})
  const lv = (start) => r.claims.find((c) => c.text.startsWith(start))?.severity?.level
  check('worked paragraph: the causal finding serious, the advice moderate, the scene-setting line minor',
    lv('These results show') === 'serious' && lv('Companies should') === 'moderate' && lv('Hybrid work is transforming') === 'minor',
    ['These results show', 'Companies should', 'Hybrid work is transforming'].map((t) => `${t}: ${lv(t)}`).join(' | '))
}

if (failed) { console.error(`\n${failed} severity check(s) failed.`); process.exit(1) }
console.log('\nAll severity checks passed.')
