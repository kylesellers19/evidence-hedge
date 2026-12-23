// ─────────────────────────────────────────────────────────────────────────────
// Validity battery Track J: the marketing rule's requirement table against the
// Federal Trade Commission's own worked examples (Green Guides, 16 CFR Part
// 260; Health Products Compliance Guidance, 2022; both public domain). The
// examples were parsed by fixed patterns in the research repo
// (validity/j_parse.py). This reads them beside the engine and writes counts.
//   node checks/validity/track-j.mjs
// ─────────────────────────────────────────────────────────────────────────────
import { readFileSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { homedir } from 'node:os'
import { ROOT } from '../lib/corpus.mjs'
import { classifyMarketing } from '../../src/engine/lanes/requirements.js'
import { measureClaim } from '../../src/engine/measure/index.js'
import { assertedOf } from '../../src/engine/gap.js'
import { CAUSAL_ROOT_MIN } from '../../src/engine/measure/causalRegister.js'
import { RATED_PATTERNS, EXTRA_CAUSAL, CHANGE_ROOTS } from '../../src/engine/lexicons/causal-register.js'
import { HABER_ROOT_STRENGTH } from '../../src/engine/lexicons/haber-2022.js'
import { BENEFIT_VERB, HEALTH_SAFETY, ENVIRONMENTAL, GENERAL_ENVIRONMENTAL, QUANTITY } from '../../src/engine/lexicons/lanes.js'
import { splitSentences } from '../../src/engine/extractClaims.js'
import { shareOf, sampleDocuments, run } from './lib.mjs'

const F = join(process.env.EH_RESEARCH || join(homedir(), 'Program_Devel/evidence-hedge-research'), 'data/validity/ftc')
const examples = readFileSync(join(F, 'examples.jsonl'), 'utf8').split('\n').filter(Boolean).map((l) => JSON.parse(l))

// Version 2 of the benefit-verb list, built from a stated source: every causal
// linking word the strength reader already holds (a rated root at or above its
// causal cut, every unrated causal verb, every change verb). PROVISIONAL — not ratified.
export const BENEFIT_VERB_V2 = [
  ...Object.entries(RATED_PATTERNS).filter(([root]) => (HABER_ROOT_STRENGTH[root] ?? 0) >= CAUSAL_ROOT_MIN).map(([, src]) => src),
  ...Object.values(EXTRA_CAUSAL),
  ...Object.values(CHANGE_ROOTS).map((src) => `\\b${src}\\b`),
].join('|')
const V1 = new RegExp(BENEFIT_VERB, 'i'); const V2 = new RegExp(BENEFIT_VERB_V2, 'i')
const HEALTH = new RegExp(HEALTH_SAFETY, 'i'); const ENV = new RegExp(ENVIRONMENTAL, 'i'); const GENERAL = new RegExp(GENERAL_ENVIRONMENTAL, 'i'); const QTY = new RegExp(QUANTITY, 'i')

const asserted = (text) => { const m = measureClaim({ text, citations: [] }, { design: 'none-reported', regulatory: false }); return assertedOf({ text, ...m }, m.recommendation?.strength && m.recommendation.strength !== 'none' ? 'prescriptive' : 'claim') }
const EXPECT = { 'green-guides': 'environmental', 'health-products-guidance': 'health-safety' }
const count = (xs) => xs.reduce((m, x) => ((m[x] = (m[x] || 0) + 1), m), {})

function reading(name, unitsOf) {
  const out = { units: 0, examplesWithAUnit: 0, bySource: {} }
  for (const source of Object.keys(EXPECT)) {
    const units = []
    for (const ex of examples.filter((e) => e.source === source)) {
      const us = unitsOf(ex)
      if (us.length) out.examplesWithAUnit++
      for (const text of us) {
        const a = asserted(text)
        const k = classifyMarketing(text, a)
        units.push({ ex, row: k.row, general: !!k.general, benefit1: V1.test(text) || a.reading === 'cause' || a.reading === 'change' || a.axis === 'advice', verb1: V1.test(text), verb2: V2.test(text),
          topic: (source === 'green-guides' ? ENV : HEALTH).test(text), reading: a.reading })
      }
    }
    out.units += units.length
    const want = EXPECT[source]
    const b = { units: units.length, rightRow: shareOf(units.filter((u) => u.row === want).length, units.length), rightRowOrNamesItsSupport: shareOf(units.filter((u) => u.row === want || u.row === 'establishment').length, units.length),
      rows: count(units.map((u) => u.row)), exemptedAsPraise: shareOf(units.filter((u) => u.row === 'puffery').length, units.length),
      topicWordFound: shareOf(units.filter((u) => u.topic).length, units.length), readAsABenefit: shareOf(units.filter((u) => u.benefit1).length, units.length),
      benefitVerbV1: shareOf(units.filter((u) => u.verb1).length, units.length), benefitVerbV2: shareOf(units.filter((u) => u.verb2).length, units.length),
      // With version 2 of the verb list in the same rule: the topic word and a benefit (v2 verb, or a causal, change or advice reading).
      rightRowWithV2: shareOf(units.filter((u) => u.row === 'establishment' ? false : u.topic && (u.verb2 || ['cause', 'change'].includes(u.reading))).length, units.length),
      rightRowByView: Object.fromEntries(['deceptive', 'not deceptive', 'needs qualifying', 'needs support', 'unread'].map((v) => [v, shareOf(units.filter((u) => u.ex.view === v && u.row === want).length, units.filter((u) => u.ex.view === v).length)])) }
    if (source === 'green-guides') {
      const g = units.filter((u) => u.ex.section === '260.4'); const rest = units.filter((u) => u.ex.section !== '260.4')
      b.generalClaims = { 'section 260.4 units': g.length, markedGeneral: shareOf(g.filter((u) => u.general).length, g.length),
        markedGeneralElsewhere: shareOf(rest.filter((u) => u.general).length, rest.length) }
    }
    out.bySource[source] = b
  }
  return out
}
const report = {
  _comment: "Validity battery Track J (checks/validity/track-j.mjs): the marketing rule's requirement table on the Federal Trade Commission's worked examples. Counts only. The set is small; every share has its interval.",
  parse: JSON.parse(readFileSync(join(F, 'parse-counts.json'), 'utf8')),
  examples: examples.length,
  praise: { examplesTheCommissionTreatsAsPraise: examples.filter((e) => /puff/i.test(e.text)).length, note: 'neither source has an example the Commission treats as praise, so the exemption cannot be tested on them; what is counted instead is how many of these claims, all of which the Commission treats as claims needing support, the table exempts as praise' },
  quotedClaims: reading('quoted', (ex) => ex.claims.filter((c) => /[a-z]/i.test(c))),
  firstSentence: reading('first sentence', (ex) => splitSentences(ex.text).slice(0, 1)),
  benefitVerbs: { v1Patterns: BENEFIT_VERB.split('|').length, v2Patterns: BENEFIT_VERB_V2.split('|').length, v2Source: 'causal-register.js: rated roots at or above the causal cut, the unrated causal verbs, the change verbs' },
}
// The two verb lists on firm-report statements (Track A's sample): how many statements each reads as having a benefit verb.
if (!process.argv.includes('--no-corpus')) {
  let n = 0, a = 0, b = 0, both = 0, env = 0, envA = 0, envB = 0
  for (const { corpus, text } of await sampleDocuments({ firm: 100, peer: 0 })) {
    for (const c of run(text).claims) { n++; const x = V1.test(c.text), y = V2.test(c.text); a += x; b += y; both += x && y; if (ENV.test(c.text) || HEALTH.test(c.text)) { env++; envA += x; envB += y } }
  }
  report.benefitVerbs.onFirmReportStatements = { documents: 100, statements: n, v1: shareOf(a, n), v2: shareOf(b, n), both: shareOf(both, n), withAHealthOrEnvironmentWord: env, 'of those, v1': shareOf(envA, env), 'of those, v2': shareOf(envB, env) }
}
writeFileSync(join(ROOT, 'checks/reports/validity/track-j.json'), JSON.stringify(report, null, 1) + '\n')
for (const r of ['quotedClaims', 'firstSentence']) for (const [s, b] of Object.entries(report[r].bySource)) console.log(r, s, b.units, 'right row', b.rightRow.k, '/', b.rightRow.n, 'or names support', b.rightRowOrNamesItsSupport.k, JSON.stringify(b.rows), 'praise', b.exemptedAsPraise.k, 'topic', b.topicWordFound.k, 'benefit', b.readAsABenefit.k, 'v1', b.benefitVerbV1.k, 'v2', b.benefitVerbV2.k, 'right with v2', b.rightRowWithV2.k, b.generalClaims ? JSON.stringify({ g: b.generalClaims['section 260.4 units'], marked: b.generalClaims.markedGeneral.k, elsewhere: b.generalClaims.markedGeneralElsewhere.k + '/' + b.generalClaims.markedGeneralElsewhere.n }) : '')
console.log(JSON.stringify(report.benefitVerbs))
