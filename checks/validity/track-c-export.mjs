// ─────────────────────────────────────────────────────────────────────────────
// Validity battery Track C, the export: every key claim of every firm report
// and peer paper, with the statements that make it up, the step the engine
// reads each at, and the limit and gap the engine gives the claim. The
// research repo labels the same statements with Yu, Li and Wang's published
// model and recomputes the gap with that reading in the lexicon's place
// (validity/c_swap.py). Read-only: nothing in the engine changes.
//
//   node checks/validity/track-c-export.mjs --shard 1/8
//
// Output (text; the research repo's gitignored data/validity/c/).
// ─────────────────────────────────────────────────────────────────────────────
import { writeFileSync, mkdirSync } from 'node:fs'
import { join } from 'node:path'
import { homedir } from 'node:os'
import { listDocuments, listPeerDocuments, textOf, siteRun } from '../../scripts/audit-corpus.mjs'
import { validateText } from '../../src/ingest/validateText.js'
import { assertedOf } from '../../src/engine/gap.js'
import { claimInputs } from '../../src/engine/lanes/resolve.js'
import { sha, words } from './lib.mjs'

const arg = (name, dflt = null) => { const i = process.argv.indexOf(`--${name}`); return i < 0 ? dflt : process.argv[i + 1] }
const OUT = join(process.env.EH_RESEARCH || join(homedir(), 'Program_Devel/evidence-hedge-research'), 'data/validity/c')
mkdirSync(OUT, { recursive: true })
const [k, n] = arg('shard', '1/1').split('/').map(Number)
const docs = [...listDocuments().filter((d) => d.corpus === 'aec'), ...listPeerDocuments()].sort((a, b) => (a.id < b.id ? -1 : 1)).filter((_, i) => i % n === k - 1)
const rows = []
for (const doc of docs) {
  const loaded = await textOf(doc)
  if (loaded.missing || !loaded.text?.trim() || !validateText(loaded.text).ok) continue
  const result = siteRun(loaded.text, '').result
  const g = result.gap
  const inputs = new Map(claimInputs(result).map((x) => [x.id, x]))
  const byK = new Map(result.claims.map((c) => [c.k, c]))
  const unitOf = new Map((result.units || []).map((u) => [u.id, u]))
  rows.push({
    key: sha(doc.id), corpus: doc.corpus, textSha: sha(loaded.text), words: words(loaded.text),
    status: g?.status === 'scored' ? 1 : 0, why: g?.status === 'scored' ? null : (g?.why || '').slice(0, 40), design: result.designRead?.class ?? null,
    worst: g?.status === 'scored' ? g.worst.gap : null,
    keys: (g?.keyGaps || []).map((kg) => {
      const u = unitOf.get(kg.id)
      const members = (inputs.get(kg.id)?.members || u?.members || []).map((m) => byK.get(m.k)).filter(Boolean).filter((c) => c.function !== 'method' && !c.designMethod)
      return {
        id: kg.id, rank: kg.rank, axis: kg.axis, gap: kg.gap, ceiling: kg.ceiling, source: kg.source,
        statements: members.map((c) => { const a = assertedOf(c, u?.sort); return { k: c.k, text: c.text, level: a.level, reading: a.reading, hedged: a.hedged ? 1 : 0, reg: c.register?.register || 'none' } }),
      }
    }),
  })
}
writeFileSync(join(OUT, `keyclaims.shard-${k}-of-${n}.jsonl`), rows.map((r) => JSON.stringify(r)).join('\n') + '\n')
console.log(`shard ${k}/${n}: ${rows.length} documents, ${rows.reduce((a, r) => a + r.keys.length, 0)} key claims`)
