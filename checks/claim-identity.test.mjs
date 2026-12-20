// ─────────────────────────────────────────────────────────────────────────────
// Claim identity (claim-unit Part B): restatements grouped into claims, by I1
// (numeric anchor) and I3 (lexical), with nothing judged moving.
//
//   1. Anchors: forms read, masks hold, the transformation is recorded.
//   2. Identity on stated cases: "six in ten" joins "61%"; a different
//      referent does not; a restatement joins; a finding never joins a
//      recommendation; a chain of single links does not make one claim.
//   3. Read-only: identity reads no rung, flag or evidence; the same input
//      gives the same claims and ids.
//   4. On the benchmark documents: every sentence of the claim set is in exactly
//      one claim and no other sentence is in any; ids are unique; a claim's tier
//      is its strongest member's; the configuration's hash is recorded.
//   5. The configuration: IDENTITY.version is raised whenever the rules' source
//      changes (checks/targets/identity-config.json; re-record with --write).
// Tiers and rungs on the benchmark documents are held by check:sort.
// ─────────────────────────────────────────────────────────────────────────────

import { readFileSync, writeFileSync, existsSync } from 'node:fs'
import { join } from 'node:path'
import { createHash } from 'node:crypto'
import { ROOT } from './lib/corpus.mjs'
import { benchmarkDocs, gate, siteRun } from './lib/benchmark-docs.mjs'
import { anchorsIn, sameFigure, transformation } from '../src/engine/claims/anchors.js'
import { identifyClaims, IDENTITY, IDENTITY_CONFIG, sentenceHash } from '../src/engine/claims/identity.js'
import { sha256 } from '../src/engine/claims/hash.js'

let ok = true
const check = (name, pass, detail = '') => {
  console.log(`${pass ? 'PASS' : 'FAIL'}  ${name}${!pass && detail ? `  — ${detail}` : ''}`)
  if (!pass) ok = false
}

// ── 1. Anchors ───────────────────────────────────────────────────────────────
const A = (t) => anchorsIn(t).map((a) => `${a.form}:${a.unit}:${+a.value.toPrecision(4)}`)
const ANCHOR_CASES = [
  ['Six in ten employees prefer hybrid work.', ['k-in-n:share:0.6']],
  ['61% of employees prefer hybrid work [12].', ['percent:share:0.61']],
  ['Rents rose 12 percentage points.', ['points:pp:12']],
  ['Costs fell $4.5 billion over 15 years.', ['money:money:$:4500000000', 'quantity:time:yr:15']],
  ['Output was 2.5 times higher, and sales doubled.', ['multiple:multiple:2.5', 'multiple-word:multiple:2']],
  ['Half of the firms (1,200 respondents) reported delays.', ['fraction:share:0.5', 'quantity:count:respondent:1200']],
  ['In 2019, the 3rd phase began on 12/03/2019 at Level 4 of Table 2 and Section 4.2.', []],
]
for (const [t, want] of ANCHOR_CASES) check(`anchors: “${t}”`, JSON.stringify(A(t)) === JSON.stringify(want), JSON.stringify(A(t)))
{
  const [a] = anchorsIn('Six in ten employees'), [b] = anchorsIn('61% of employees'), [c] = anchorsIn('More than 60% of employees'), [d] = anchorsIn('75% of employees')
  check('anchors: six in ten and 61% are one figure, and the transformation is recorded', sameFigure(a, b) && transformation(a, b) === 'Six in ten ≈ 61%')
  check('anchors: "more than 60%" is a bound that holds 61%, not 75%', sameFigure(b, c) && !sameFigure(c, d))
}
check('hash: the engine\'s SHA-256 is Node\'s', ['', 'abc', 'é “61%”'.repeat(40)].every((t) => sha256(t) === createHash('sha256').update(t).digest('hex')))

// ── 2. Identity on stated cases ──────────────────────────────────────────────
const W = ['hedged', 'measured', 'assertive', 'absolute']
const mk = (rows) => rows.map(([text, sort, w], k) => ({ k, text, sort, tier: { key: W[w - 1], weight: w } }))
const groupsOf = (r) => r.units.map((u) => u.members.map((m) => m.k).join(',')).sort()
{
  const claims = mk([
    ['Six in ten employees prefer hybrid work.', 'claim', 2],
    ['Our survey found that 61% of employees prefer hybrid work over full-time office attendance.', 'claim', 4],
    ['61% of buildings missed their energy targets.', 'claim', 2],
    ['Hybrid work improves wellbeing for most employees in large organisations.', 'claim', 3],
    ['In large organisations, hybrid work clearly improves wellbeing for most employees.', 'claim', 3],
    ['Hybrid work improves wellbeing for most employees in large organisations, so firms should adopt it.', 'prescriptive', 3],
    ['Productivity rose 12% in the first year.', 'claim', 1],
  ])
  const r = identifyClaims(claims)
  const g = groupsOf(r)
  check('identity: "six in ten employees" joins "61% of employees" by I1', g.includes('0,1') && r.units.find((u) => u.statements === 2 && u.members[0].k === 0).links[0].tiers.includes('I1'))
  check('identity: "61% of buildings" stays apart (another referent)', g.includes('2'))
  check('identity: a restatement joins by I3', g.includes('3,4'))
  check('identity: a finding never joins a recommendation', g.includes('5'))
  const u01 = r.units.find((u) => u.members[0].k === 0)
  check('identity: the claim\'s tier is its strongest member\'s, with the spread recorded', u01.tier === 'absolute' && u01.tierSpread === 2 && u01.tierDisagreement === true)
  check('identity: the canonical statement is the most complete member', u01.canonical === 1)
}
{
  // A chain: each sentence restates its neighbour's figure, no two ends agree.
  const claims = mk([
    ['Noise limits were set at 35 dB for night-time assessments near homes.', 'claim', 2],
    ['Night-time assessments near homes use 35 dB measured over 10 minutes.', 'claim', 2],
    ['Measurements over 10 minutes are averaged across wind speeds at each site.', 'claim', 2],
    ['Wind speeds at each site are recorded at 10 metres above ground.', 'claim', 2],
  ])
  const r = identifyClaims(claims)
  check('identity: a chain of single links does not make one claim (average linkage)', r.counts.largest < 4, JSON.stringify(groupsOf(r)))
}

// ── 3. Read-only and deterministic ───────────────────────────────────────────
{
  const base = mk([
    ['Six in ten employees prefer hybrid work.', 'claim', 2],
    ['61% of employees prefer hybrid work, our survey found.', 'claim', 3],
    ['Hybrid work improves wellbeing for most employees in large organisations.', 'claim', 3],
  ])
  const judged = base.map((c, i) => ({ ...c, rung: { key: i ? 'none' : 'rct', rank: i ? 0 : 6 }, flag: i ? 'unsupported-assertion' : null, evidence: [{ x: i }], disclosed: !!i }))
  const a = identifyClaims(base), b = identifyClaims(judged), c = identifyClaims(base)
  const sig = (r) => JSON.stringify(r.units.map((u) => [u.id, u.members.map((m) => m.k), u.tier]))
  check('identity reads no rung, flag or evidence: the same claims with them changed', sig(a) === sig(b))
  check('identity is deterministic: the same claims and ids twice', sig(a) === sig(c))
}

// ── 4. The benchmark documents ───────────────────────────────────────────────
let ran = 0, sentences = 0, units = 0, merged = 0
for (const doc of benchmarkDocs()) {
  const got = await doc.read()
  if (!got) { console.log(`SKIP ${doc.id} — file absent`); continue }
  if (gate(got.text, got.mode)) continue
  ran++
  const { result } = siteRun(got)
  const inSet = result.claims.filter((c) => c.sort === 'claim' || c.sort === 'prescriptive')
  const memberKs = result.units.flatMap((u) => u.members.map((m) => m.k))
  const ids = new Set(result.units.map((u) => u.id))
  const byK = new Map(result.claims.map((c) => [c.k, c]))
  check(`every claim-set sentence is in exactly one claim, and only they [${doc.id}]`,
    memberKs.length === inSet.length && new Set(memberKs).size === memberKs.length && inSet.every((c) => c.claimId && ids.has(c.claimId)) &&
    result.claims.filter((c) => !inSet.includes(c)).every((c) => c.claimId === null))
  check(`claim ids are unique; each claim's tier is its strongest member's; members carry their sentence hash [${doc.id}]`,
    ids.size === result.units.length && result.units.every((u) => {
      const ms = u.members.map((m) => byK.get(m.k))
      return Math.max(...ms.map((c) => c.tier.weight)) === ms.find((c) => c.tier.key === u.tier).tier.weight &&
        u.members.every((m) => m.hash === sentenceHash(byK.get(m.k).text)) && ms.every((c) => c.sort === u.sort)
    }))
  check(`the identity configuration is recorded with the claims [${doc.id}]`, result.identity.config === IDENTITY_CONFIG && result.identity.version === IDENTITY.version)
  sentences += inSet.length; units += result.units.length; merged += result.units.filter((u) => u.statements > 1).length
}
check('benchmark documents ran', ran >= 1, `${ran}`)
console.log(`${ran} documents: ${sentences} claim-set sentences in ${units} claims (${merged} with more than one statement)`)

// ── 5. The configuration and its source ──────────────────────────────────────
const SOURCES = ['src/engine/claims/anchors.js', 'src/engine/claims/identity.js', 'src/engine/lexicons/identity.js']
const sourceHash = createHash('sha256').update(SOURCES.map((p) => readFileSync(join(ROOT, p), 'utf8')).join('\u0000')).digest('hex').slice(0, 16)
const TARGET = join(ROOT, 'checks', 'targets', 'identity-config.json')
const now = { version: IDENTITY.version, config: IDENTITY_CONFIG, source: sourceHash }
if (process.argv.includes('--write')) {
  writeFileSync(TARGET, JSON.stringify({ _comment: 'Claim identity: the version, the configuration hash recorded beside every claim id, and a hash of the rules\' source. A change to the source raises IDENTITY.version and re-records this file (node checks/claim-identity.test.mjs --write).', ...now }, null, 1) + '\n')
  console.log(`WROTE ${TARGET}`)
} else {
  const was = existsSync(TARGET) ? JSON.parse(readFileSync(TARGET, 'utf8')) : null
  check('the identity rules\' source has not changed without a new version', was && was.source === now.source && was.version === now.version && was.config === now.config,
    was ? `recorded v${was.version} ${was.config} ${was.source}, now v${now.version} ${now.config} ${now.source}: raise IDENTITY.version if the rules changed, then --write` : 'no target: run with --write')
}

if (!ok) { console.error('\nclaim identity checks failed.'); process.exit(1) }
console.log('\nclaim identity checks passed.')
