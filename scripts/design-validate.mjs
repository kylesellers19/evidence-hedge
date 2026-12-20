// ─────────────────────────────────────────────────────────────────────────────
// Design ceilings Part D (from gap-score Part A), validation. Computed; nobody
// labels anything.
//
// The 150 peer-reviewed papers state their design in the abstract and again in
// the methods section. Each passage is classified on its own (design/read.js,
// scope 'section'), and agreement between the two is reported as precision:
//   · DESIGN_CONFIDENCE_MIN is fixed (0.70, the prompt's value); the sweep,
//     0.50 to 0.95, is printed for information and chooses nothing (D8)
//   · at that threshold, the confusion matrix (abstract × methods) and
//     each class's agreement with a Wilson 95% interval, both ways
//   · the same under the secondary mapping, never pooled with the primary
// With --tag, the whole-document readings a corpus run recorded (run rows'
// designRead): the share of AEC documents with no design-bearing sentence at
// all, and the classes by corpus.
//
//   node scripts/design-validate.mjs [--tag <run tag>]
// Writes checks/reports/design-ceilings/partD-design.json. Counts only, no text.
// ─────────────────────────────────────────────────────────────────────────────

import { readFileSync, readdirSync, writeFileSync, mkdirSync, existsSync } from 'node:fs'
import { join } from 'node:path'
import { ROOT } from '../checks/lib/corpus.mjs'
import { listPeerDocuments, textOf } from './audit-corpus.mjs'
import { documentLayout } from '../src/engine/attribution.js'
import { readSalienceSections } from '../src/engine/claims/sections.js'
import { readDesign } from '../src/engine/design/read.js'
import { CLASSES, UNDETERMINED, DESIGN_CONFIDENCE_MIN } from '../src/engine/design/classes.js'

const arg = (name) => { const i = process.argv.indexOf(`--${name}`); return i < 0 ? null : process.argv[i + 1] }
const TARGET = 0.85
const START = DESIGN_CONFIDENCE_MIN
const THRESHOLDS = Array.from({ length: 10 }, (_, i) => Math.round((0.5 + 0.05 * i) * 100) / 100)

export function wilson(k, n, z = 1.96) {
  if (!n) return [null, null]
  const p = k / n, d = 1 + z * z / n
  const c = (p + z * z / (2 * n)) / d, h = (z * Math.sqrt(p * (1 - p) / n + z * z / (4 * n * n))) / d
  return [Math.round((c - h) * 1000) / 1000, Math.round((c + h) * 1000) / 1000]
}

const METHOD_HEAD = /^(?:\d+(?:\.\d+)*\.?\s+)?(?:Experimental\s+(?:set-?up|design|procedure|methods?)|Research\s+(?:design|methodology|methods?)|Case\s+stud(?:y|ies)\s*(?:description)?|Study\s+(?:area|site|population|participants|setting)|Simulation\s+(?:set-?up|model|method(?:ology)?)|Data\s+collection|Participants(?:\s+and\s+procedure)?|Procedure|Materials)\s*$/i
function passages(text) {
  const layout = documentLayout(text)
  const abs = readSalienceSections(layout).find((s) => s.kind === 'abstract')
  // The engine's section headings, and the methods headings papers also use
  // (validation scaffolding: the engine's layout is unchanged).
  const extra = layout.lines.filter((l) => l.text && l.text.length <= 80 && METHOD_HEAD.test(l.text) && !layout.headings.some((h) => h.start === l.start)).map((l) => ({ start: l.start, text: l.text, kind: 'methods' }))
  const heads = [...layout.headings, ...extra].sort((a, b) => a.start - b.start)
  const m = heads.findIndex((h) => h.kind === 'methods')
  let methods = null
  if (m >= 0) {
    const end = heads.slice(m + 1).find((h) => h.kind !== 'methods')
    methods = layout.norm.slice(heads[m].start, end ? end.start : layout.norm.length)
  }
  return { abstract: abs ? layout.norm.slice(abs.start, abs.end) : null, methods }
}

// Every candidate study at confidence 0, so a threshold can be applied after.
function candidates(passage) {
  if (!passage) return null
  const d = readDesign(passage, { scope: 'section', min: 0 })
  return {
    primary: d.studies.map((s) => [s.class, s.confidence]),
    secondary: d.secondary.studies.map((s) => [s.class, s.confidence]),
    bearing: d.designBearing,
  }
}
const classAt = (c, reading, t) => (!c ? 'no passage' : c[reading][0] && c[reading][0][1] >= t ? c[reading][0][0] : UNDETERMINED)

const papers = []
for (const doc of listPeerDocuments()) {
  const { text } = await textOf(doc)
  if (!text) { papers.push({ id: doc.id, theme: doc.theme, missing: true }); continue }
  const p = passages(text)
  papers.push({ id: doc.id, theme: doc.theme, abstract: candidates(p.abstract), methods: candidates(p.methods) })
}

function sweep(reading) {
  return THRESHOLDS.map((t) => {
    let both = 0, agree = 0
    for (const p of papers) {
      if (p.missing) continue
      const a = classAt(p.abstract, reading, t), m = classAt(p.methods, reading, t)
      if (CLASSES.includes(a) && CLASSES.includes(m)) { both++; if (a === m) agree++ }
    }
    return { threshold: t, both, agree, agreement: both ? Math.round((agree / both) * 1000) / 1000 : null, interval: wilson(agree, both), coverage: Math.round((both / papers.length) * 1000) / 1000 }
  })
}
function matrix(reading, t) {
  const rows = {}
  for (const p of papers) {
    if (p.missing) continue
    const a = classAt(p.abstract, reading, t), m = classAt(p.methods, reading, t)
    rows[a] ||= {}
    rows[a][m] = (rows[a][m] || 0) + 1
  }
  const perClass = {}
  for (const c of CLASSES) {
    let aN = 0, aK = 0, mN = 0, mK = 0
    for (const p of papers) {
      if (p.missing) continue
      const a = classAt(p.abstract, reading, t), m = classAt(p.methods, reading, t)
      if (a === c && CLASSES.includes(m)) { aN++; if (m === c) aK++ }
      if (m === c && CLASSES.includes(a)) { mN++; if (a === c) mK++ }
    }
    if (aN || mN) perClass[c] = { byAbstract: { n: aN, agree: aK, interval: wilson(aK, aN) }, byMethods: { n: mN, agree: mK, interval: wilson(mK, mN) } }
  }
  return { rows, perClass }
}

const primarySweep = sweep('primary')
const reached = primarySweep.find((r) => r.agreement != null && r.agreement >= TARGET)
const chosen = START
// A second reading, never pooled: each passage's top class at any confidence,
// on the papers where both passages name one.
function topAgreement() {
  let both = 0, agree = 0
  for (const p of papers) {
    if (p.missing) continue
    const a = p.abstract?.primary[0]?.[0], m = p.methods?.primary[0]?.[0]
    if (a && m) { both++; if (a === m) agree++ }
  }
  return { both, agree, agreement: both ? Math.round((agree / both) * 1000) / 1000 : null, interval: wilson(agree, both) }
}
const report = {
  _comment: 'Design ceilings Part D: design classification on the 150 peer papers, abstract against methods section (scripts/design-validate.mjs). Counts only, no text.',
  papers: papers.length,
  missing: papers.filter((p) => p.missing).length,
  withAbstract: papers.filter((p) => p.abstract).length,
  withMethods: papers.filter((p) => p.methods).length,
  byTheme: papers.reduce((m, p) => ({ ...m, [p.theme || 'unknown']: (m[p.theme || 'unknown'] || 0) + 1 }), {}),
  threshold: chosen, chosenBy: 'stated in the prompt (0.70); the sweep below chooses nothing',
  sweepForInformation: { firstReachingAgreement085: reached ? reached.threshold : null },
  noDesignSentence: { abstract: papers.filter((p) => p.abstract && !p.abstract.bearing).length, methods: papers.filter((p) => p.methods && !p.methods.bearing).length },
  topClassAnyConfidence: { ...topAgreement(), ...matrix('primary', 0) },
  sweep: { primary: primarySweep, secondary: sweep('secondary') },
  atChosen: { primary: matrix('primary', chosen), secondary: matrix('secondary', chosen) },
  atStart: START === chosen ? 'same as chosen' : { primary: matrix('primary', START) },
}

// The whole-document readings a corpus run recorded.
const TAG = arg('tag')
if (TAG) {
  const OUT = join(ROOT, 'checks', 'data', 'audit')
  const rows = (prefix) => readdirSync(OUT).filter((f) => f.startsWith(`${prefix}.shard-`))
    .flatMap((f) => readFileSync(join(OUT, f), 'utf8').split('\n').filter((l) => l.trim()).map((l) => JSON.parse(l)))
  const seen = new Set()
  const aec = rows(`argument-${TAG}`).filter((d) => d.id.startsWith('aec:') && d.designRead && !seen.has(d.textSha) && seen.add(d.textSha))
  const peer = rows(`argument-${TAG}-peer`).filter((d) => d.designRead)
  const tally = (xs, f) => xs.reduce((m, d) => { const k = f(d); m[k] = (m[k] || 0) + 1; return m }, {})
  const share = (xs, f) => { const k = xs.filter(f).length; return { k, n: xs.length, share: Math.round((k / xs.length) * 1000) / 1000, interval: wilson(k, xs.length) } }
  report.documents = {
    tag: TAG,
    aec: {
      n: aec.length,
      noDesignSentence: share(aec, (d) => d.designRead.bearing === 0),
      undetermined: share(aec, (d) => d.designRead.status === UNDETERMINED),
      noOwnStudy: share(aec, (d) => d.designRead.status === 'no_own_study'),
      byClass: tally(aec, (d) => d.designRead.class),
      bySecondary: tally(aec, (d) => d.designRead.secondary),
      multiStudy: aec.filter((d) => (d.designRead.studies || []).length > 1).length,
      withMethodsSection: aec.filter((d) => d.designRead.methodsSection).length,
    },
    peer: {
      n: peer.length,
      noDesignSentence: share(peer, (d) => d.designRead.bearing === 0),
      undetermined: share(peer, (d) => d.designRead.status === UNDETERMINED),
      byClass: tally(peer, (d) => d.designRead.class),
      multiStudy: peer.filter((d) => (d.designRead.studies || []).length > 1).length,
    },
  }
}

const dir = join(ROOT, 'checks', 'reports', 'design-ceilings')
mkdirSync(dir, { recursive: true })
writeFileSync(join(dir, 'partD-design.json'), JSON.stringify(report, null, 1) + '\n')
console.log(JSON.stringify({ chosen, chosenBy: report.chosenBy, withAbstract: report.withAbstract, withMethods: report.withMethods, sweep: primarySweep.map((r) => [r.threshold, r.agreement, r.both, r.coverage]), documents: report.documents ? { aec: report.documents.aec.noDesignSentence, undetermined: report.documents.aec.undetermined, byClass: report.documents.aec.byClass } : null }))
