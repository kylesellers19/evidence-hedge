// ─────────────────────────────────────────────────────────────────────────────
// Validity battery Track F: what the citations point at. Beside the engine,
// read-only.
//
//   node checks/validity/track-f.mjs --export --shard 1/8
//       every document's reference entries, and every statement linked to one
//       (text; to the research repo's gitignored data/validity/f/)
//   node checks/validity/track-f.mjs --designs
//       the design reader on the cited abstracts the research repo fetched
//   node checks/validity/track-f.mjs --apply --shard 1/8
//       F3: each claim's limit with the cited work's own design in place of the
//       fixed discount, and Track A's citation-marker test (A6) run again
//
// F3 changes nothing in the engine. It gives buildGap a copy of the result in
// which a linked reference entry whose cited work was found has, as its text,
// one fixed phrase naming that work's design; the engine's own rule for a
// reference entry that names a design then applies.
// ─────────────────────────────────────────────────────────────────────────────
import { readFileSync, writeFileSync, mkdirSync, existsSync } from 'node:fs'
import { join } from 'node:path'
import { homedir } from 'node:os'
import { listDocuments, listPeerDocuments, textOf, siteRun } from '../../scripts/audit-corpus.mjs'
import { validateText } from '../../src/ingest/validateText.js'
import { buildGap } from '../../src/engine/gap.js'
import { readDesign } from '../../src/engine/design/read.js'
import { inferredDesign } from '../../src/engine/design/targets.js'
import { INTERVENTIONS, contextOf } from './interventions.mjs'
import { sha, squash, sampleDocuments, run, aggregates } from './lib.mjs'

const arg = (name, dflt = null) => { const i = process.argv.indexOf(`--${name}`); return i < 0 ? dflt : process.argv[i + 1] }
const F = join(process.env.EH_RESEARCH || join(homedir(), 'Program_Devel/evidence-hedge-research'), 'data/validity/f')
mkdirSync(F, { recursive: true })
const [k, n] = arg('shard', '1/1').split('/').map(Number)
const lines = (p) => (existsSync(p) ? readFileSync(p, 'utf8').split('\n').filter(Boolean).map((l) => JSON.parse(l)) : [])
const out = (p, rows) => writeFileSync(p, rows.map((r) => JSON.stringify(r)).join('\n') + (rows.length ? '\n' : ''))

// One key per reference entry, the same wherever the entry appears.
export const refKey = (text) => sha(squash(String(text || '')).toLowerCase().replace(/[^a-z0-9 ]+/g, ''))

// The fixed phrase for each class, checked below to read as that class.
// PROVISIONAL — not ratified.
export const DESIGN_PHRASE = {
  rct: 'A randomized controlled trial.', quasi_experimental: 'A quasi-experimental study.', cohort_longitudinal: 'A longitudinal cohort study.',
  cross_sectional_survey: 'A cross-sectional survey.', case_single_site: 'A single case study.', review_synthesis: 'A systematic review of the literature.',
}
for (const [cls, phrase] of Object.entries(DESIGN_PHRASE)) if (inferredDesign(phrase) !== cls) throw new Error(`the phrase for ${cls} reads as ${inferredDesign(phrase)}`)

async function corpus() {
  const docs = [...listDocuments().filter((d) => d.corpus === 'aec'), ...listPeerDocuments()].sort((a, b) => (a.id < b.id ? -1 : 1)).filter((_, i) => i % n === k - 1)
  const rows = []
  for (const doc of docs) {
    const loaded = await textOf(doc)
    if (loaded.missing || !loaded.text?.trim() || !validateText(loaded.text).ok) continue
    rows.push({ doc, key: sha(doc.id), corpus: doc.corpus, text: loaded.text })
  }
  return rows
}

const unitOfK = (result) => { const m = new Map(); for (const u of result.units || []) for (const mem of u.members) m.set(mem.k, u.id); return m }
const fullEntry = (result, link) => (result.references || []).find((r) => r.index === link.target.index)?.text || (result.references || [])[link.target.index]?.text || link.target.text

if (process.argv.includes('--export')) {
  const refs = []; const pairs = []; const docsOut = []
  for (const { key, corpus: c, text } of await corpus()) {
    const r = siteRun(text, '').result
    const entries = (r.references || []).map((e, i) => ({ i: e.index ?? i, key: refKey(e.text), text: e.text, doi: e.doi || null, via: e.via || null }))
    const keyIds = new Map((r.argument?.keyClaims || []).map((kc) => [kc.id, kc.rank]))
    const gapOf = new Map((r.gap?.claims || []).map((g) => [g.id, g]))
    const uk = unitOfK(r)
    let linked = 0
    for (const cl of r.claims || []) {
      const ls = (cl.evidence?.links || []).filter((l) => l.target?.kind === 'reference')
      if (!ls.length) continue
      linked++
      const g = gapOf.get(uk.get(cl.k))
      for (const l of ls) {
        const full = fullEntry(r, l)
        pairs.push({ doc: key, corpus: c, k: cl.k, unit: uk.get(cl.k) ?? null, keyRank: keyIds.get(uk.get(cl.k)) ?? null, statement: cl.text, register: cl.register?.register || 'none',
          recommendation: cl.recommendation?.strength || 'none', axis: g?.axis ?? null, assertedLevel: g?.assertedLevel ?? null, unitCeiling: g?.ceiling ?? null, unitGap: g?.gap ?? null, unitSource: g?.source ?? null,
          confidence: l.confidence, ref: refKey(full), refIndex: l.target.index, inferred: inferredDesign(l.target.text) })
      }
    }
    for (const e of entries) refs.push({ doc: key, corpus: c, ...e })
    docsOut.push({ doc: key, corpus: c, textSha: sha(text), entries: entries.length, statements: (r.claims || []).length, statementsLinked: linked, keyClaims: keyIds.size, gapSt: r.gap?.status === 'scored' ? 1 : 0 })
  }
  out(join(F, `refs.shard-${k}-of-${n}.jsonl`), refs)
  out(join(F, `pairs.shard-${k}-of-${n}.jsonl`), pairs)
  out(join(F, `docs.shard-${k}-of-${n}.jsonl`), docsOut)
  console.log(`shard ${k}/${n}: ${docsOut.length} documents, ${refs.length} entries, ${pairs.length} statement-and-entry pairs`)
}

if (process.argv.includes('--designs')) {
  // The cited abstracts the research repo fetched: the design reader on each as one passage.
  const rows = lines(join(F, 'resolved.jsonl')).filter((r) => r.abstract).map((r) => {
    const d = readDesign(r.abstract, { scope: 'section' })
    return { ref: r.ref, status: d.status, class: d.status === 'determined' ? d.class : null }
  })
  out(join(F, 'reader-designs.jsonl'), rows)
  console.log('abstracts read', rows.length, 'determined', rows.filter((r) => r.class).length)
}

// The copy F3 hands to buildGap.
function withCitedDesigns(result, designs) {
  let replaced = 0
  const claims = (result.claims || []).map((c) => {
    const ls = c.evidence?.links
    if (!ls?.some((l) => l.target?.kind === 'reference')) return c
    return { ...c, evidence: { ...c.evidence, links: ls.map((l) => {
      if (l.target?.kind !== 'reference') return l
      const cls = designs.get(refKey(fullEntry(result, l)))
      if (!cls || !DESIGN_PHRASE[cls]) return l
      replaced++
      return { ...l, target: { ...l.target, text: DESIGN_PHRASE[cls] } }
    }) } }
  })
  return { result: { ...result, claims }, replaced }
}
const view = (g) => ({ st: g.status === 'scored' ? 1 : 0, worst: g.status === 'scored' ? g.worst.gap : null, keys: (g.keyGaps || []).map((x) => x.gap) })

if (process.argv.includes('--apply')) {
  const designs = new Map(lines(join(F, 'designs.jsonl')).filter((r) => r.class).map((r) => [r.ref, r.class]))
  const rows = []
  for (const { key, corpus: c, text } of await corpus()) {
    const r = siteRun(text, '').result
    const before = buildGap(r)
    const { result: copy, replaced } = withCitedDesigns(r, designs)
    if (!replaced) { rows.push({ doc: key, corpus: c, textSha: sha(text), replaced: 0, before: view(before) }); continue }
    const after = buildGap(copy)
    const b = new Map(before.claims.map((x) => [x.id, x]))
    const moved = after.claims.map((x) => ({ id: x.id, from: b.get(x.id)?.ceiling ?? null, to: x.ceiling, gapFrom: b.get(x.id)?.gap ?? null, gapTo: x.gap, fromSource: b.get(x.id)?.source ?? null, toDesign: x.sourceDesign }))
      .filter((x) => x.from !== x.to || x.gapFrom !== x.gapTo)
    rows.push({ doc: key, corpus: c, textSha: sha(text), replaced, before: view(before), after: view(after), limitsMoved: moved })
  }
  out(join(F, `apply.shard-${k}-of-${n}.jsonl`), rows)
  console.log(`shard ${k}/${n}: ${rows.length} documents, ${rows.filter((r) => r.replaced).length} with a cited design in place`)
}

if (process.argv.includes('--a6')) {
  // Track A's A6 again: the same markers added, read with and without the cited works' designs.
  const designs = new Map(lines(join(F, 'designs.jsonl')).filter((r) => r.class).map((r) => [r.ref, r.class]))
  const gen = INTERVENTIONS.find(([id]) => id === 'A6')[3]
  const rows = []
  for (const { key, corpus: c, text } of (await sampleDocuments()).filter((_, i) => i % n === k - 1)) {
    const base = run(text)
    const g = gen(contextOf(text, base), key)
    if (g.skip) continue
    const after = run(g.text)
    const entriesPointedAt = (g.detail || []).map((s) => (base.references || [])[s.entry]?.text).filter(Boolean)
    const known = entriesPointedAt.map((t) => designs.get(refKey(t)) || null)
    const f = (res) => view(buildGap(withCitedDesigns(res, designs).result))
    rows.push({ doc: key, corpus: c, markers: (g.detail || []).length, pointedAtKnownDesign: known.filter(Boolean).length, knownDesigns: known.filter(Boolean),
      today: { before: view(buildGap(base)), after: view(buildGap(after)) }, withCitedDesigns: { before: f(base), after: f(after) } })
  }
  out(join(F, `a6.shard-${k}-of-${n}.jsonl`), rows)
  console.log(`shard ${k}/${n}: ${rows.length} documents with markers added`)
}

if (process.argv.includes('--f4')) {
  // F4: the strength reader's step for each sentence the research repo lists (citing statements and the cited abstracts' conclusion sentences), read alone.
  const { measureClaim } = await import('../../src/engine/measure/index.js')
  const { assertedOf } = await import('../../src/engine/gap.js')
  const rows = lines(join(F, 'f4-sentences.jsonl')).map(({ id, text }) => {
    const m = measureClaim({ text, citations: [] }, { design: 'none-reported', regulatory: false })
    const advice = m.recommendation?.strength && m.recommendation.strength !== 'none'
    const a = assertedOf({ text, ...m }, 'claim')
    return { id, advice: advice ? 1 : 0, level: a.level, levelH: a.hedged ? Math.max(a.level - 1, 0) : a.level, register: m.register?.register || 'none' }
  })
  out(join(F, 'f4-engine.jsonl'), rows)
  console.log('sentences read', rows.length)
}
