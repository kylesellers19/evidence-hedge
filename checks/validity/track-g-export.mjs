// ─────────────────────────────────────────────────────────────────────────────
// Validity battery Track G, the export: what the research repo needs to test
// linking a claim to an evidence SENTENCE (validity/g_link.py). Read-only:
// nothing in the engine changes.
//
// For each document: every statement the engine keeps, with its place, the
// section the engine's own section reader puts it in (claims/sections.js, as
// salience reads it: result.salience.sections and sectionAt), and its step on
// the hedge-aware scale; every key claim with its statements, its step and its
// design gap in both readings; and every statement the engine marks as a
// restatement of an own-result statement, with the own-result statements that
// meet the same rule (inDocument.js does not keep which one matched, so the
// match is computed again here from the rule's own constants).
//
//   node checks/validity/track-g-export.mjs --set sample --shard 1/2
//   node checks/validity/track-g-export.mjs --set elife --shard 1/2
//
// --set sample: Track A's sample (400 firm reports, 150 peer papers).
// --set elife:  the eLife articles of Track D1 (research repo, data/validity/d1).
// Output (text; the research repo's gitignored data/validity/g/).
// ─────────────────────────────────────────────────────────────────────────────
import { readFileSync, writeFileSync, mkdirSync, existsSync } from 'node:fs'
import { join } from 'node:path'
import { homedir } from 'node:os'
import { sectionAt } from '../../src/engine/claims/sections.js'
import { contentStems } from '../../src/engine/claims/anchors.js'
import { IN_DOCUMENT } from '../../src/engine/inDocument.js'
import { assertedOf, buildGap } from '../../src/engine/gap.js'
import { CLAIM_LEVELS, ADVICE_LEVELS } from '../../src/engine/design/ceilings.js'
import { sampleDocuments, run, sha } from './lib.mjs'

const arg = (name, dflt = null) => { const i = process.argv.indexOf(`--${name}`); return i < 0 ? dflt : process.argv[i + 1] }
const RESEARCH = process.env.EH_RESEARCH || join(homedir(), 'Program_Devel/evidence-hedge-research')
const OUT = join(RESEARCH, 'data/validity/g')
mkdirSync(OUT, { recursive: true })
const SET = arg('set', 'sample')
const [k, n] = arg('shard', '1/1').split('/').map(Number)

// One statement's step, today's and hedge-aware, by the rule buildGap applies
// to each statement of a claim (gap.js, option hedgeLowered).
function stepOf(c, sort) {
  const a = assertedOf(c, sort)
  const floor = a.axis === 'advice' ? ADVICE_LEVELS.weak : CLAIM_LEVELS.describe
  return { axis: a.axis, level: a.level, levelH: a.hedged ? Math.max(a.level - 1, floor) : a.level, hedged: a.hedged ? 1 : 0 }
}

/** One document's row. */
export function rowOf(result) {
  const claims = result.claims || []
  const units = result.units || []
  const sections = result.salience?.sections || []
  const unitOfK = new Map()
  const place = new Map() // statement index k → its offset in the engine's layout
  for (const u of units) for (const m of u.members) { unitOfK.set(m.k, u); if (m.offset != null) place.set(m.k, m.offset) }
  // Sentences the engine set aside are not searched, but their places bound
  // the place of a statement that has none of its own.
  const known = new Map(place)
  for (const d of result.sorted || []) if (d.offset != null && !known.has(d.k)) known.set(d.k, d.offset)
  const knownKs = [...known.keys()].sort((a, b) => a - b)
  const regionOf = (kk) => {
    if (place.has(kk)) return { off: place.get(kk), how: 'own', s: sectionAt(sections, place.get(kk)) }
    // No place of its own (the engine places only the statements it groups
    // into claims): places rise with k, so it lies between the nearest placed
    // sentences before and after it; when they sit in the same section (or
    // both in none) so does it, else its section is not known.
    let before = null
    let after = null
    for (const x of knownKs) { if (x < kk) before = x; else if (x > kk) { after = x; break } }
    if (before == null || after == null) return { off: null, how: 'unknown', s: null }
    const a = sectionAt(sections, known.get(before))
    const b = sectionAt(sections, known.get(after))
    if (a !== b) return { off: null, how: 'unknown', s: null }
    return { off: null, how: 'between', s: a }
  }
  const statements = claims.map((c) => {
    const r = regionOf(c.k)
    const u = unitOfK.get(c.k)
    return {
      k: c.k, t: c.text, off: r.off, how: r.how, fn: c.function, sort: u?.sort || c.sort || null, inClaim: u ? 1 : 0,
      reg: r.s?.kind ?? null, grp: r.s?.group ?? null, regHow: r.s?.how ?? null,
      ...stepOf(c, u?.sort || c.sort), basis: c.inDocumentBasis || null, method: c.function === 'method' || c.designMethod ? 1 : 0,
    }
  })

  // Key claims, with both gap readings.
  const today = new Map((result.gap?.claims || []).map((x) => [x.id, x]))
  const hedge = new Map(buildGap(result, { hedgeLowered: true }).claims.map((x) => [x.id, x]))
  const ranked = new Map((result.salience?.ranked || []).map((x) => [x.id, x]))
  const unitOf = new Map(units.map((u) => [u.id, u]))
  const keys = (result.argument?.keyClaims || []).map((kc) => {
    const u = unitOf.get(kc.id)
    const t = today.get(kc.id)
    const h = hedge.get(kc.id)
    const p = ranked.get(kc.id)?.parts
    return {
      id: kc.id, rank: kc.rank, sort: u?.sort ?? kc.sort ?? null, canonical: u?.canonical ?? null, members: (u?.members || []).map((m) => m.k),
      positions: p?.positions || [], sections: p?.sections || [],
      axis: t?.axis ?? null, level: t?.assertedLevel ?? null, gap: t?.gap ?? null, ceiling: t?.ceiling ?? null,
      levelH: h?.assertedLevel ?? null, gapH: h?.gap ?? null, assertedKH: h?.assertedK ?? null,
    }
  })

  // Restatements: the rule of inDocument.js (tieOf), with its own constants.
  const results = claims.filter((c) => c.function === 'own-result').map((c) => ({ k: c.k, stems: new Set(contentStems(c.text)) })).filter((x) => x.stems.size >= IN_DOCUMENT.restateMin)
  const pairs = []
  for (const c of claims) {
    if (c.inDocumentBasis !== 'restatement') continue
    const mine = new Set(contentStems(c.text))
    const met = []
    for (const o of results) {
      let shared = 0
      for (const w of mine) if (o.stems.has(w)) shared++
      if (shared >= IN_DOCUMENT.restateMin && shared >= IN_DOCUMENT.restateShare * Math.min(mine.size, o.stems.size)) met.push({ k: o.k, shared, share: shared / Math.min(mine.size, o.stems.size) })
    }
    // The one that shares most: most words, then the larger share, then the earlier.
    const best = [...met].sort((a, b) => b.shared - a.shared || b.share - a.share || a.k - b.k)[0]
    pairs.push({ k: c.k, gold: met.map((x) => x.k), best: best ? best.k : null })
  }

  return {
    gapStatus: result.gap?.status ?? null, design: result.designRead?.class ?? null,
    coverage: result.salience?.counts?.coverage ?? null,
    sections: sections.map((s) => ({ kind: s.kind, group: s.group, how: s.how })),
    restateRule: { share: IN_DOCUMENT.restateShare, min: IN_DOCUMENT.restateMin },
    statements, keys, pairs,
  }
}

const rows = []
if (SET === 'sample') {
  const sample = (await sampleDocuments()).filter((_, i) => i % n === k - 1)
  for (const { corpus, key, text } of sample) rows.push({ key, corpus, textSha: sha(text), ...rowOf(run(text)) })
} else if (SET === 'elife') {
  const DATA = join(RESEARCH, 'data/validity/d1')
  const seen = new Set()
  for (const file of ['articles.jsonl', 'articles-rare.jsonl']) {
    if (!existsSync(join(DATA, file))) continue
    readFileSync(join(DATA, file), 'utf8').split('\n').filter(Boolean).forEach((line, i) => {
      if (i % n !== k - 1) return
      const a = JSON.parse(line)
      if (seen.has(a.id)) return
      seen.add(a.id)
      const row = rowOf(run(a.text))
      // Only an article with a restatement needs its statements kept.
      if (!row.pairs.length) { row.nStatements = row.statements.length; row.statements = null; row.keys = null }
      rows.push({ key: sha(String(a.id)), corpus: 'elife', textSha: sha(a.text), ...row })
    })
  }
} else {
  console.error('--set sample | elife')
  process.exit(1)
}
writeFileSync(join(OUT, `docs.${SET}.shard-${k}-of-${n}.jsonl`), rows.map((r) => JSON.stringify(r)).join('\n') + '\n')
console.log(`${SET} shard ${k}/${n}: ${rows.length} documents, ${rows.reduce((a, r) => a + r.pairs.length, 0)} restatements, ${rows.reduce((a, r) => a + (r.keys || []).length, 0)} key claims`)
