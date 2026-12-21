// ─────────────────────────────────────────────────────────────────────────────
// Claim lanes (claim-lanes Parts B to E): which rule each claim is held to,
// what it needs and what the document supplies. Read-only; nothing ships.
//
//   1. General praise needs nothing and raises no flag. Every puffery row,
//      read alone and in a document, is exempt: no requirement, gap 0, no
//      flag, out of the unmet count; and praise with a figure, a comparison
//      or named support in it is not puffery.
//   2. The requirement table: the six rows the spec names and the catch-all,
//      each citing its authority; a health benefit needs randomized,
//      controlled human testing; an unnamed "studies show" supplies nothing;
//      named support raises the need to what it names.
//   3. resolveCeiling has four branches and no shared fallthrough: every
//      claim, read under each lane, takes that lane's source of limit
//      (design or citation, disclosure, requirement, attribution).
//   4. Corporate: a claim whose document never says how it was found cannot
//      be appraised, has no gap, and is never averaged in: the document's
//      share is over scored claims only.
//   5. Journalism: a claim attributed to a named party is the party's,
//      reported; an unattributed one has nothing behind it.
//   6. Lanes: the document's standard is the prior; a signal decides only at
//      or above the threshold, and keeps the spans that decided it.
//   7. Scope (detection only): generic framing, present tense over a past
//      study, action-guiding language, each with its span.
//   8. Copy: no reason, requirement label or disclosure line, for any claim
//      under any lane over the gold corpus, the fixtures and the cases here,
//      holds a truth word or a word kept from readers, nor does any line
//      Part H drafted (docs/claim-lanes/COPY_CANDIDATES.md); every lanes module
//      says in a comment that it never says whether a claim is true; every
//      lexicon constant is marked PROVISIONAL.
//   9. Read-only: the gap the brief reads is the gap buildGap computes,
//      untouched by the lanes.
// ─────────────────────────────────────────────────────────────────────────────
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { ROOT, loadCorpus, loadDocText } from './lib/corpus.mjs'
import { loadFixture, FIXTURES } from './lib/fixtures.mjs'
import { routeDocument } from '../src/rubrics/route.js'
import { analyze } from '../src/engine/analyze.js'
import { buildGap } from '../src/engine/gap.js'
import { TRUTH_WORDS } from '../src/engine/gapCopy.js'
import { CLAIM_LEVELS, ADVICE_LEVELS } from '../src/engine/design/ceilings.js'
import { LANES, LANE_CONFIDENCE_MIN } from '../src/engine/lexicons/lanes.js'
import { REQUIREMENTS, ROW, classifyMarketing, requiredLevel } from '../src/engine/lanes/requirements.js'
import { buildLanes, resolveCeiling, claimInputs, documentOf, laneSummary, flagOf } from '../src/engine/lanes/resolve.js'
import { documentPrior } from '../src/engine/lanes/assign.js'
import { scopeOf } from '../src/engine/lanes/scope.js'
import { REASON_FRAGMENTS, disclosureWords } from '../src/engine/lanes/copy.js'

let ok = true
const log = (label, pass, extra = '') => { if (!pass) ok = false; console.log(`${pass ? 'PASS ✅' : 'FAIL ❌'}  ${label}${extra ? ' — ' + extra : ''}`) }
const NEVER = /\b(?:reach(?:es)?|carr(?:y|ies)|rungs?|tiers?|grounds?|grades?|ceilings?|postures?|outruns?)\b/i
const badWords = (s) => { const t = String(s || ''); const m = t.match(TRUTH_WORDS) || t.match(NEVER); return m ? m[0] : null }

const run = (text, rubric) => {
  const route = routeDocument(text, {})
  const result = analyze(text, route.judgment.rubric, route.posture, {})
  const lanes = rubric ? buildLanes(result, { rubric, body: text, sentences: [], where: [] }) : result.lanes
  return { result, lanes, text, of: (needle) => lanes.claims.filter((c) => result.claims.find((x) => x.k === c.k)?.text.includes(needle)) }
}
const PROMOTIONAL = { id: 'hybrid:vendor-study', base: 'corporate', promotional: true }

// ── constructed cases (made up here; no fixture text) ────────────────────────
const CASES = {
  vendor: `Acme Workplace Solutions\n\nSmarter offices start here.\n\nOur world-class team delivers exceptional results for every client. Acme is the most trusted partner in the industry. Our innovative solutions are second to none. We deliver world-class service to every client.\n\nOur workplace design improves employee wellbeing and reduces stress. Our platform reduces energy use by 30% compared with traditional systems. Studies show our sensors cut heating costs. Our software is clinically proven to improve sleep.\n\nWe surveyed 400 facility managers in 2024 in an online survey. 62% of respondents said comfort matters most.\n\nYou can cut costs and boost productivity. Contact us today to request a demo.`,
  news: `City construction spending rises\n\nConstruction spending in the city rose 5% last year, according to the Census Bureau. "Demand for housing drove the increase," said Maria Lopez, an economist at the bureau. Builders expect more growth next year. Rents are rising across the region.`,
  grey: `Trends in construction 2025\n\nLabor shortages are the biggest challenge facing contractors. Material costs rose 12% in 2024. Modular construction reduces project timelines by 20%. Firms that adopt digital tools win more work. Safety incidents fell across the industry.`,
}

// 1. Puffery ─────────────────────────────────────────────────────────────────
const describe = { axis: 'claim', reading: 'describe', level: CLAIM_LEVELS.describe }
const PUFFERY = [
  'Acme is the most trusted partner in the industry.',
  'Our innovative solutions are second to none.',
  'We deliver world-class service to every client.',
  'Our people are passionate about great design.',
  'The industry-leading choice for modern workplaces.',
  'Our award-winning team brings unparalleled expertise.',
]
const NOT_PUFFERY = [
  ['Our industry-leading platform cuts energy use by 30%.', { axis: 'claim', reading: 'change', level: CLAIM_LEVELS.change }, 'environmental'],
  ['Our world-class platform is faster than competing tools.', describe, 'comparative'],
  ['Our innovative system is used by 40% of hospitals.', describe, 'objective'],
  ['Studies show our world-class software improves focus.', { axis: 'claim', reading: 'change', level: CLAIM_LEVELS.change }, 'establishment'],
  ['Our exceptional lighting reduces stress.', { axis: 'claim', reading: 'change', level: CLAIM_LEVELS.change }, 'health-safety'],
]
{
  const rows = PUFFERY.map((t) => [t, classifyMarketing(t, describe)])
  const wrong = rows.filter(([, k]) => k.row !== 'puffery' || requiredLevel(k, describe) !== null)
  log(`general praise, read alone, is puffery and needs nothing [${PUFFERY.length} variants]`, wrong.length === 0, wrong.map(([t, k]) => `${t} → ${k.row}`).join(' · '))
  const leaked = NOT_PUFFERY.map(([t, a, want]) => [t, classifyMarketing(t, a).row, want]).filter(([, got, want]) => got !== want)
  log(`praise with a figure, a comparison, named support or a health benefit in it is not puffery [${NOT_PUFFERY.length}]`, leaked.length === 0, leaked.map(([t, got, want]) => `${t} → ${got}, wanted ${want}`).join(' · '))

  // In a document: the promotional prior puts every claim in the marketing lane.
  const v = run(CASES.vendor, PROMOTIONAL)
  const praise = v.lanes.claims.filter((c) => c.row === 'puffery')
  const named = ['Acme is the most trusted partner', 'Our innovative solutions are second to none']
  const missing = named.filter((n) => !v.of(n).some((c) => c.row === 'puffery'))
  log('in a vendor document, each praise sentence that is a claim is read as puffery', missing.length === 0 && praise.length >= named.length, missing.join(' · '))
  const flagged = praise.filter((c) => c.lane !== 'marketing' || c.status !== 'exempt' || c.flag !== null || c.gap !== 0 || c.required !== null || flagOf(c) !== null)
  log(`puffery is exempt: no requirement, gap 0, and no flag [${praise.length}]`, flagged.length === 0, flagged.map((c) => `${c.k}: ${c.status} ${c.flag}`).join(' · '))
  const s = laneSummary(v.lanes)
  log('puffery stays out of the unmet count, the flagged count and the share', v.lanes.counts.unmet === v.lanes.claims.filter((c) => c.status === 'scored' && c.gap > 0).length &&
    v.lanes.counts.flagged === v.lanes.claims.filter((c) => c.flag).length && praise.every((c) => !c.flag) && s.scored + s.undetermined + s.exempt === s.claims && s.exempt === praise.length)
  // The statements the analysis already sets aside as unsupportable have no lane claim, so no flag either.
  const aside = ['Our world-class team', 'We deliver world-class service'].map((t) => v.result.claims.find((c) => c.text.startsWith(t)))
  log('praise the analysis sets aside as not a claim raises no lane flag', aside.every((c) => c && c.sort === 'unsupportable' && !v.lanes.claims.some((x) => x.k === c.k && x.flag)), aside.map((c) => c?.sort).join(', '))
  // Under the document's own prior, praise is still exempt whenever it is read in the marketing lane.
  const own = run(CASES.vendor)
  const praiseOwn = own.lanes.claims.filter((c) => named.some((n) => own.result.claims.find((x) => x.k === c.k)?.text.includes(n)))
  log('read under the marketing lane, praise is exempt whatever lane it falls in', praiseOwn.length >= named.length && praiseOwn.every((c) => c.under.marketing[0] === 'x' && (c.lane !== 'marketing' || c.flag === null)))
}

// 2. The requirement table ────────────────────────────────────────────────────
{
  const ids = REQUIREMENTS.map((r) => r.id)
  log('the rows: establishment (first, the strictest), health and safety, environmental, comparative, quantified, puffery, and the catch-all',
    JSON.stringify(ids) === JSON.stringify(['establishment', 'health-safety', 'environmental', 'comparative', 'quantified', 'puffery', 'objective']))
  const AUTHORITY = /(?:F\.T\.C\.|C\.F\.R\.|F\.3d|Guidance|Policy Statement).*\(\d{4}\)|\(\d{4}\).*(?:F\.T\.C\.|C\.F\.R\.|F\.3d)/
  const uncited = REQUIREMENTS.filter((r) => !AUTHORITY.test(r.authority || ''))
  log('every row cites its authority, with the source and its year', uncited.length === 0, uncited.map((r) => r.id).join(', '))
  log('puffery is the only row that needs nothing', REQUIREMENTS.filter((r) => r.required === null).map((r) => r.id).join() === 'puffery')
  const health = classifyMarketing('Our lighting reduces stress and improves sleep.', { axis: 'claim', reading: 'change', level: CLAIM_LEVELS.change })
  log('a health benefit needs randomized, controlled human testing (the cause level)', health.row === 'health-safety' && requiredLevel(health, { axis: 'claim', level: CLAIM_LEVELS.change }) === CLAIM_LEVELS.cause &&
    requiredLevel(health, { axis: 'advice', level: ADVICE_LEVELS.weak }) === ADVICE_LEVELS.strong)
  const clinical = classifyMarketing('Our software is clinically proven to improve sleep.', describe)
  log('named support ("clinically proven") raises the need to what it names', clinical.row === 'establishment' && requiredLevel(clinical, describe) === CLAIM_LEVELS.cause)
  const v = run(CASES.vendor)
  const studies = v.of('Studies show our sensors')
  log('an unnamed "studies show" supplies nothing', studies.length === 1 && studies[0].row === 'establishment' && studies[0].supplied === CLAIM_LEVELS.none && studies[0].gap > 0,
    JSON.stringify(studies.map((c) => [c.lane, c.row, c.supplied, c.gap])))
  const wellbeing = v.of('improves employee wellbeing')
  log('in a document, a product\'s health benefit is a marketing claim held to the cause level', wellbeing.length === 1 && wellbeing[0].lane === 'marketing' && wellbeing[0].row === 'health-safety' && wellbeing[0].required === CLAIM_LEVELS.cause,
    JSON.stringify(wellbeing.map((c) => [c.lane, c.row, c.required])))
}

// ── every document: gold corpus, fixtures, cases ─────────────────────────────
const runs = []
for (const doc of loadCorpus()) {
  const loaded = await loadDocText(doc)
  if (loaded.status !== 'ok') { console.log(`SKIP ${doc.id} — ${loaded.reason}`); continue }
  runs.push({ id: doc.id, ...run(loaded.text) })
}
for (const f of FIXTURES.filter((x) => !x.corpusId)) {
  const loaded = await loadFixture(f)
  if (loaded.status !== 'ok') { console.log(`SKIP ${f.id} — ${loaded.reason}`); continue }
  runs.push({ id: f.id, ...run(loaded.text) })
}
for (const [id, text] of Object.entries(CASES)) { runs.push({ id: `case:${id}`, ...run(text) }); runs.push({ id: `case:${id}:promotional`, ...run(text, PROMOTIONAL) }) }

// 3. Four branches ─────────────────────────────────────────────────────────────
{
  const PREFIX = { academic: /^(?:design:|citation:|nothing$)/, corporate: /^disclosure:/, marketing: /^requirement:/, journalism: /^attribution:/ }
  const wrong = []
  let n = 0
  for (const r of runs) {
    const document = documentOf(r.result, r.text)
    for (const claim of claimInputs(r.result)) {
      for (const lane of LANES) {
        const x = resolveCeiling(claim, lane, document)
        n++
        const sourceOk = x.ceilingSource == null ? lane === 'academic' && x.status === 'undetermined' : PREFIX[lane].test(x.ceilingSource)
        const fields = ['lane', 'ceilingSource', 'ceiling', 'asserted', 'gap', 'required', 'supplied', 'status', 'reason'].every((f) => f in x)
        if (x.lane !== lane || !sourceOk || !fields) wrong.push(`${r.id} ${claim.id} ${lane}: ${x.ceilingSource}`)
      }
    }
  }
  log(`every claim, read under each lane, takes that lane's source of limit and keeps lane, ceilingSource, ceiling, asserted and gap [${n} readings]`, wrong.length === 0, wrong.slice(0, 3).join(' · '))
  let threw = false
  try { resolveCeiling(claimInputs(runs[0].result)[0], 'none', documentOf(runs[0].result, runs[0].text)) } catch { threw = true }
  log('a lane with no branch is an error, not a fallthrough', threw)
}

// 4. Corporate ───────────────────────────────────────────────────────────────
{
  const g = run(CASES.grey)
  const all = g.lanes.claims
  log(`a document that never says how anything was found: every claim is corporate and cannot be appraised [${all.length}]`,
    all.length > 0 && all.every((c) => c.lane === 'corporate' && c.status === 'undetermined' && c.gap === null && c.flag === 'cannot-be-appraised' && c.ceilingSource === 'disclosure:none'))
  const s = laneSummary(g.lanes)
  log('a claim that cannot be appraised is never averaged in: the share is over scored claims, and none here are', s.scored === 0 && s.share === null && s.undetermined === all.length)
  const mixed = runs.map((r) => laneSummary(r.lanes)).filter((x) => x.scored && x.undetermined)
  log(`the share counts only scored claims wherever both kinds sit together [${mixed.length} documents]`, mixed.every((x) => x.share === x.unmet / x.scored))
  const undet = runs.flatMap((r) => r.lanes.claims.filter((c) => c.status === 'undetermined'))
  log(`no claim that cannot be appraised carries a gap [${undet.length}]`, undet.every((c) => c.gap === null && c.supplied === null))
}

// 5. Journalism ──────────────────────────────────────────────────────────────
{
  const n = run(CASES.news)
  const census = n.of('according to the Census Bureau')
  log('a claim attributed to a named party is reported as theirs: gap 0', census.length === 1 && census[0].lane === 'journalism' && census[0].attribution === 'named' && census[0].gap === 0 && census[0].ceilingSource === 'attribution:named',
    JSON.stringify(census.map((c) => [c.lane, c.attribution, c.gap])))
  const rents = n.of('Rents are rising')
  log('an unattributed claim in news has nothing behind it', rents.length === 1 && rents[0].lane === 'journalism' && rents[0].attribution === 'none' && rents[0].supplied === CLAIM_LEVELS.none,
    JSON.stringify(rents.map((c) => [c.lane, c.attribution, c.supplied])))
}

// 6. Lanes ───────────────────────────────────────────────────────────────────
{
  const priors = [['research', 'academic'], ['corporate', 'corporate'], ['journalism', 'journalism'], ['general', 'corporate']]
  log('the document\'s standard is the prior; a promotional mix is marketing',
    priors.every(([id, lane]) => documentPrior({ id }).lane === lane) && documentPrior(PROMOTIONAL).lane === 'marketing' && documentPrior({ id: 'hybrid:firm-research', base: 'corporate' }).lane === 'corporate')
  const all = runs.flatMap((r) => r.lanes.claims)
  const off = all.filter((c) => !LANES.includes(c.lane) || !['signal', 'prior'].includes(c.by) || (c.by === 'signal' && (c.confidence < LANE_CONFIDENCE_MIN || !c.spans.length)) || (c.by === 'prior' && c.confidence >= LANE_CONFIDENCE_MIN))
  log(`a signal decides only at or above the threshold, and keeps its spans; below it the prior holds [${all.length} claims]`, off.length === 0, off.slice(0, 3).map((c) => `${c.lane}/${c.by} ${c.confidence}`).join(' · '))
  const st = runs.flatMap((r) => r.result.claims.map((c, i) => [c, r.result.records[i]]))
  log(`every judged statement and claim record carries its lane [${st.length}]`, st.every(([c, rec]) => LANES.includes(c.lane?.lane) && rec?.lane?.value === c.lane.lane))
}

// 7. Scope ───────────────────────────────────────────────────────────────────
{
  const stmt = (text, strength = 'none') => ({ text, recommendation: { strength, cues: [] } })
  const own = { source: 'own-study' }
  const det = { status: 'determined' }
  const a = scopeOf(stmt('Open offices reduce focus.'), own, det)
  const b = scopeOf(stmt('Most open offices reduce focus.'), own, det)
  const c = scopeOf(stmt('Open offices reduce focus.'), own, det)
  const d = scopeOf(stmt('Open offices reduce focus.'), own, { status: 'design_undetermined' })
  const e = scopeOf(stmt('Open offices reduce focus.'), { source: 'none' }, det)
  const f = scopeOf(stmt('Firms should adopt hybrid schedules.', 'strong'), { source: 'none' }, det)
  log('generic framing: a bare plural subject is generic, a quantified one ("most") is not, each with its span', a.generic && !!a.spans.generic && !b.generic && b.spans.generic === null)
  log('present tense over a past study: only when the claim rests on a study whose design was read', c.presentPast && !!c.spans.presentPast && !d.presentPast && !e.presentPast)
  log('action-guiding language, with its span', f.actionGuiding && !!f.spans.actionGuiding && !a.actionGuiding)
}

// 8. Copy ────────────────────────────────────────────────────────────────────
{
  const bad = []
  let n = 0
  for (const r of runs) {
    const document = documentOf(r.result, r.text)
    for (const claim of claimInputs(r.result)) {
      for (const lane of LANES) {
        const x = resolveCeiling(claim, lane, document)
        n++
        const w = badWords(x.reason)
        if (w) bad.push(`${r.id} ${lane} "${w}": ${x.reason}`)
        if (!x.reason) bad.push(`${r.id} ${lane}: no reason`)
      }
    }
    for (const c of r.lanes.claims) { const w = badWords(c.reason); if (w) bad.push(`${r.id} "${w}": ${c.reason}`) }
  }
  log(`no reason, for any claim under any lane, holds a truth word or a word kept from readers [${n} readings, ${runs.length} documents]`, bad.length === 0, bad.slice(0, 3).join(' · '))
  const table = REQUIREMENTS.flatMap((r) => [r.label, r.needs]).concat(REASON_FRAGMENTS)
  const flags = [true, false]
  for (const authority of flags) for (const method of flags) for (const coverage of flags) for (const date of flags) for (const objectivity of flags) table.push(disclosureWords({ authority, method, coverage, date, objectivity }))
  const tableBad = table.filter((s) => badWords(s))
  log(`no requirement label, need or disclosure line holds such a word [${table.length}]`, tableBad.length === 0, tableBad.join(' · '))
  // Part H's drafts (docs/claim-lanes/COPY_CANDIDATES.md): every quoted candidate line.
  const drafts = readFileSync(join(ROOT, 'docs/claim-lanes/COPY_CANDIDATES.md'), 'utf8').split('\n').filter((l) => l.startsWith('> '))
  const draftBad = drafts.filter((l) => badWords(l))
  log(`no drafted report-page line holds such a word [${drafts.length}]`, drafts.length > 0 && draftBad.length === 0, draftBad.join(' · '))
  const COMMENT = /never says whether a claim is true/
  const files = ['src/engine/lanes/resolve.js', 'src/engine/lanes/assign.js', 'src/engine/lanes/requirements.js', 'src/engine/lanes/scope.js', 'src/engine/lanes/copy.js', 'src/engine/lexicons/lanes.js']
  const silent = files.filter((p) => !COMMENT.test(readFileSync(join(ROOT, p), 'utf8')))
  log('every lanes module says in a comment that it never says whether a claim is true', silent.length === 0, silent.join(', '))
  // Every constant the lexicon exports is marked PROVISIONAL in its own comment block.
  const lex = readFileSync(join(ROOT, 'src/engine/lexicons/lanes.js'), 'utf8').split('\n')
  const unmarked = []
  lex.forEach((line, i) => {
    const m = line.match(/^export const (\w+)/)
    if (!m) return
    let j = i - 1
    let block = line
    while (j >= 0 && lex[j].startsWith('//')) block += lex[j--]
    if (!/PROVISIONAL/.test(block)) unmarked.push(m[1])
  })
  log('every constant the lanes lexicon exports is marked PROVISIONAL — not ratified', unmarked.length === 0, unmarked.join(', '))
}

// 9. Read-only ───────────────────────────────────────────────────────────────
{
  const moved = runs.filter((r) => JSON.stringify(r.result.gap) !== JSON.stringify(buildGap(r.result)))
  log(`the gap the brief reads is buildGap's, untouched by the lanes [${runs.length} documents]`, moved.length === 0, moved.map((r) => r.id).join(', '))
  log('ROW and REQUIREMENTS agree', REQUIREMENTS.every((r) => ROW[r.id] === r))
}

console.log(ok ? '\nclaim lanes: every claim is held to its lane\'s rule, and nothing says whether a claim is true' : '\nclaim lanes: FAILED')
process.exit(ok ? 0 : 1)
