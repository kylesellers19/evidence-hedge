// ─────────────────────────────────────────────────────────────────────────────
// Validity battery Track B: the engine's readings of PubMed abstracts, for
// comparison with labels people assigned (the design labels of the indexers at
// the National Library of Medicine; the strength labels of Yu, Li and Wang).
// This script only reads; the comparison is computed in the research repo
// (validity/b_analysis.py), where the labels and the texts are.
//
//   node checks/validity/track-b.mjs --sample      the 12,000 sampled abstracts
//   node checks/validity/track-b.mjs --yu          the abstracts that hold Yu's labeled sentences
//   node checks/validity/track-b.mjs --fulltext    the methods sections and bodies of the open-access subset
//   node checks/validity/track-b.mjs --ceilings    the limit each design class permits, from design/ceilings.js
//
// Input: the research repo's gitignored data/validity/ (EH_RESEARCH names the
// repo). Output: rows of numbers and labels in the same folder; the
// conclusion sentences (text) go there too, for the published model to label.
// Nothing here changes the engine or says a claim is true.
// ─────────────────────────────────────────────────────────────────────────────
import { readFileSync, writeFileSync, existsSync } from 'node:fs'
import { join } from 'node:path'
import { homedir } from 'node:os'
import { siteRun } from '../../scripts/audit-corpus.mjs'
import { splitSentences } from '../../src/engine/extractClaims.js'
import { readDesign } from '../../src/engine/design/read.js'
import { ceilingOf } from '../../src/engine/design/ceilings.js'
import { measureClaim } from '../../src/engine/measure/index.js'
import { assertedOf } from '../../src/engine/gap.js'
import { candidatesOf, claimAt, squash, words } from './lib.mjs'

const RESEARCH = process.env.EH_RESEARCH || join(homedir(), 'Program_Devel/evidence-hedge-research')
const DATA = join(RESEARCH, 'data/validity')
const DESIGNS = ['rct', 'cross_sectional', 'cohort', 'case_control', 'case_report', 'systematic_review']
const lines = (p) => readFileSync(p, 'utf8').split('\n').filter(Boolean).map((l) => JSON.parse(l))
const out = (p, rows) => writeFileSync(p, rows.map((r) => JSON.stringify(r)).join('\n') + '\n')

const designView = (d) => ({ status: d.status, class: d.class, confidence: d.confidence, bearing: d.designBearing, studies: d.studies.map((s) => [s.class, s.controls ? 1 : 0, s.strongestReviewed ?? null, s.identifyingAssumption ? 1 : 0]) })
// The limit the document's own study gives a claim about the world: the weakest of its studies.
function ownLimit(d) {
  if (d.status !== 'determined' || !d.studies.length) return null
  const cs = d.studies.map((s) => ceilingOf(s, { scope: 'world' })).filter(Boolean)
  return cs.length ? Math.min(...cs.map((c) => c.claim)) : null
}
// One sentence read alone: its register and its step on the claim scale.
function alone(text) {
  const m = measureClaim({ text, citations: [] }, { design: 'none-reported', regulatory: false })
  const a = assertedOf({ text, ...m }, 'claim')
  return { reg: m.register?.register || 'none', level: a.level, hedged: a.hedged ? 1 : 0, advice: m.recommendation?.strength || 'none', fn: m.function }
}
// The same sentence inside the document's analysis, when the engine kept it as a statement.
function inContext(result, sentence) {
  const want = squash(sentence)
  const c = result.claims.find((x) => squash(x.text) === want) || result.claims.find((x) => squash(x.text).includes(want) || want.includes(squash(x.text)))
  if (!c) return null
  const at = claimAt(result, c.k)
  return at ? { level: at.level, ceiling: at.ceiling, gap: at.gap, levelH: at.levelH, gapH: at.gapH, key: at.key, source: at.source, axis: at.axis } : { unread: 1 }
}
const asDocument = (title, parts) => `${title}\n\nAbstract\n\n${parts.join('\n\n')}`

if (process.argv.includes('--ceilings')) {
  const classes = ['rct', 'quasi_experimental', 'cohort_longitudinal', 'cross_sectional_survey', 'case_single_site', 'simulation_model', 'review_synthesis']
  const table = {}
  for (const cls of classes) {
    table[cls] = { default: ceilingOf({ class: cls }, { scope: 'world' }) }
    if (cls === 'cohort_longitudinal') table[cls].withControls = ceilingOf({ class: cls, controls: { span: 'x' } }, { scope: 'world' })
    if (cls === 'review_synthesis') for (const r of ['rct', 'quasi_experimental', 'cohort_longitudinal', 'cross_sectional_survey']) table[cls][`reviewed:${r}`] = ceilingOf({ class: cls, strongestReviewed: r }, { scope: 'world' })
  }
  writeFileSync(join(DATA, 'ceilings.json'), JSON.stringify(table, null, 1) + '\n')
  console.log(JSON.stringify(table))
}

if (process.argv.includes('--sample')) {
  const rows = []
  const sentences = []
  for (const design of DESIGNS) {
    for (const r of lines(join(DATA, 'b1', `sample-${design}.jsonl`))) {
      const parts = r.sections.map((s) => (s.label ? `${s.label}: ${s.text}` : s.text))
      const plain = r.sections.map((s) => s.text).join('\n\n')
      const methods = r.sections.filter((s) => s.role === 'METHODS').map((s) => s.text).join('\n\n')
      const text = asDocument(r.title, parts)
      const result = siteRun(text, '').result
      const concl = r.sections.filter((s) => s.role === 'CONCLUSIONS').flatMap((s) => splitSentences(s.text))
      const row = {
        pmid: r.pmid, design, year: r.year, words: words(plain),
        passage: designView(readDesign(plain, { scope: 'section' })), passageLimit: ownLimit(readDesign(plain, { scope: 'section' })),
        methods: methods ? designView(readDesign(methods, { scope: 'section' })) : null,
        doc: designView(result.designRead), docLimit: ownLimit(result.designRead),
        c: candidatesOf(result, text),
        concl: concl.map((s, i) => ({ i, w: words(s), ...alone(s), ctx: inContext(result, s) })),
      }
      rows.push(row)
      concl.forEach((s, i) => sentences.push({ pmid: r.pmid, design, i, text: s }))
    }
    console.log(design, rows.length)
  }
  out(join(DATA, 'b1', 'engine-sample.jsonl'), rows)
  out(join(DATA, 'b1', 'conclusion-sentences.jsonl'), sentences)
  console.log('rows', rows.length, 'conclusion sentences', sentences.length)
}

if (process.argv.includes('--yu')) {
  const rows = []
  const seen = new Map()
  for (const r of lines(join(DATA, 'b3', 'yu-join.jsonl'))) {
    const text = asDocument(r.title || '', [r.abstract])
    let hit = seen.get(r.pmid)
    if (!hit) { const result = siteRun(text, '').result; hit = { result, passage: readDesign(r.abstract, { scope: 'section' }) }; seen.set(r.pmid, hit) }
    rows.push({
      id: r.id, pmid: r.pmid, label: r.label, mesh: r.mesh, pubTypes: r.pubTypes, year: r.year, words: words(r.abstract),
      alone: alone(r.sentence), ctx: inContext(hit.result, r.sentence),
      passage: designView(hit.passage), passageLimit: ownLimit(hit.passage),
      doc: designView(hit.result.designRead), docLimit: ownLimit(hit.result.designRead),
      gapSt: hit.result.gap?.status === 'scored' ? 1 : 0,
    })
  }
  out(join(DATA, 'b3', 'engine-yu.jsonl'), rows)
  console.log('rows', rows.length, 'abstracts', seen.size)
}

// Creative Commons BY, BY-SA, BY-ND and CC0 allow this use; no stated license is treated as the research repo treats it (read locally, never redistributed).
const licenseAllows = (l) => { const t = (l || '').toLowerCase(); if (!t) return true; if (/publicdomain/.test(t)) return true; const m = t.match(/creativecommons\.org\/licenses\/([a-z-]+)/); return !!m && !/nc/.test(m[1]) }
if (process.argv.includes('--fulltext')) {
  const rows = []; const setAside = {}
  for (const design of DESIGNS) {
    const p = join(DATA, 'b1', `fulltext-${design}.jsonl`)
    if (!existsSync(p)) continue
    for (const r of lines(p)) {
      // Decision D11: an article whose stated license bars commercial use, or points at a publisher's own terms, is set aside.
      if (!licenseAllows(r.license)) { setAside[design] = (setAside[design] || 0) + 1; continue }
      const body = siteRun(r.body, '').result
      rows.push({
        pmid: r.pmid, design, words: words(r.body), methodsWords: words(r.methods || ''),
        methods: r.methods ? designView(readDesign(r.methods, { scope: 'section' })) : null,
        doc: designView(body.designRead), docLimit: ownLimit(body.designRead),
        c: candidatesOf(body, r.body),
      })
    }
    console.log(design, rows.length)
  }
  out(join(DATA, 'b1', 'engine-fulltext.jsonl'), rows)
  writeFileSync(join(DATA, 'b1', 'fulltext-set-aside.json'), JSON.stringify({ setAsideForTheirLicense: setAside, read: rows.length }, null, 1) + '\n')
  console.log('set aside for their license', JSON.stringify(setAside))
}
