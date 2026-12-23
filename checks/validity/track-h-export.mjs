// ─────────────────────────────────────────────────────────────────────────────
// Validity battery Track H: the sentences a trained model is judged on in firm
// reports and peer papers, from Track A's own interventions. Text goes only to
// the research repo's gitignored data/validity/h/.
//   node checks/validity/track-h-export.mjs
//
// strength-pairs.jsonl   A1, A2, A10: a claim's sentence before and after the
//                        template rewrite, with the engine's reading of each
// design-sets.jsonl      every sample document's method sentences and the class
//                        the design reader gave; for A3, the same after the swap
// role-sentences.jsonl   method sentences (the ones A4 removes) and the same
//                        number of other statements from the same document
// ─────────────────────────────────────────────────────────────────────────────
import { writeFileSync, mkdirSync } from 'node:fs'
import { join } from 'node:path'
import { homedir } from 'node:os'
import { segmentDocument } from '../../src/engine/measure/segment.js'
import { documentLayout } from '../../src/engine/attribution.js'
import { measureClaim } from '../../src/engine/measure/index.js'
import { assertedOf } from '../../src/engine/gap.js'
import { INTERVENTIONS, contextOf } from './interventions.mjs'
import { sampleDocuments, run, squash } from './lib.mjs'

const OUT = join(process.env.EH_RESEARCH || join(homedir(), 'Program_Devel/evidence-hedge-research'), 'data/validity/h')
mkdirSync(OUT, { recursive: true })
function alone(text) {
  const m = measureClaim({ text, citations: [] }, { design: 'none-reported', regulatory: false })
  const a = assertedOf({ text, ...m }, 'claim')
  return { reg: m.register?.register || 'none', level: a.level, levelH: a.hedged ? Math.max(a.level - 1, 0) : a.level, advice: m.recommendation?.strength || 'none' }
}
const bearingSentences = (text, result) => {
  const at = result.designRead?.bearingAt || []
  if (!at.length) return []
  const norm = documentLayout(segmentDocument(text).body).norm
  return at.map(([o, n]) => squash(norm.slice(o, o + n))).filter(Boolean)
}
const gens = Object.fromEntries(INTERVENTIONS.map(([id, variant, , gen]) => [`${id}:${variant}`, gen]))
const pairs = []; const designs = []; const roles = []
for (const { corpus, key, text } of await sampleDocuments()) {
  const base = run(text)
  const ctx = contextOf(text, base)
  for (const name of ['A1:firmer', 'A2:softer', 'A10:synonym', 'A1:firmer-other-claim', 'A2:softer-other-claim', 'A10:synonym-other-claim']) {
    let g
    try { g = gens[name](ctx, key) } catch { continue }
    if (g.skip) continue
    const before = squash(ctx.byK.get(g.info.k)?.text || '')
    if (!before) continue
    pairs.push({ doc: key, corpus, variant: name, rule: g.info.rule, before, after: g.find, engineBefore: alone(before), engineAfter: alone(g.find) })
  }
  const d = base.designRead
  const sents = bearingSentences(text, base)
  if (sents.length) {
    designs.push({ doc: key, corpus, set: 'as written', status: d.status, class: d.status === 'determined' ? d.class : null, studies: d.studies.length, sentences: sents })
    const claimTexts = base.claims.filter((c) => c.function !== 'method' && !c.designMethod).map((c) => squash(c.text)).filter((t) => !sents.includes(t))
    roles.push({ doc: key, corpus, method: sents, other: claimTexts.slice(0, sents.length) })
  }
  for (const name of ['A3:up', 'A3:down']) {
    let g
    try { g = gens[name](ctx, key) } catch { continue }
    if (g.skip) continue
    const after = run(g.text)
    designs.push({ doc: key, corpus, set: name, from: g.info.from, to: g.info.to, readAfter: after.designRead?.status === 'determined' ? after.designRead.class : null, sentences: bearingSentences(g.text, after) })
  }
}
const out = (name, rows) => writeFileSync(join(OUT, name), rows.map((r) => JSON.stringify(r)).join('\n') + '\n')
out('strength-pairs.jsonl', pairs); out('design-sets.jsonl', designs); out('role-sentences.jsonl', roles)
console.log('strength pairs', pairs.length, 'design sets', designs.length, 'role sets', roles.length)
