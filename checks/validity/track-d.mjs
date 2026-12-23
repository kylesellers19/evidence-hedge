// ─────────────────────────────────────────────────────────────────────────────
// Validity battery Track D1: the engine over eLife articles whose editors chose
// one strength-of-evidence term. Reads the research repo's gitignored
// data/validity/d1/articles*.jsonl (text) and writes numbers only to
// data/validity/d1/engine.shard-k-of-n.jsonl.
//
//   node checks/validity/track-d.mjs --shard 1/6
// ─────────────────────────────────────────────────────────────────────────────
import { readFileSync, writeFileSync, existsSync } from 'node:fs'
import { join } from 'node:path'
import { homedir } from 'node:os'
import { siteRun } from '../../scripts/audit-corpus.mjs'
import { candidatesOf, aggregates } from './lib.mjs'
import { disclosureOf } from './disclosure.mjs'

const arg = (name, dflt = null) => { const i = process.argv.indexOf(`--${name}`); return i < 0 ? dflt : process.argv[i + 1] }
const DATA = join(process.env.EH_RESEARCH || join(homedir(), 'Program_Devel/evidence-hedge-research'), 'data/validity/d1')
const [k, n] = arg('shard', '1/1').split('/').map(Number)
const rows = []
const seen = new Set()
for (const [file, set] of [['articles.jsonl', 'sample'], ['articles-rare.jsonl', 'rare terms added']]) {
  if (!existsSync(join(DATA, file))) continue
  const lines = readFileSync(join(DATA, file), 'utf8').split('\n').filter(Boolean)
  lines.forEach((line, i) => {
    if (i % n !== k - 1) return
    const a = JSON.parse(line)
    if (seen.has(a.id)) return
    seen.add(a.id)
    const r = siteRun(a.text, '').result
    const c = candidatesOf(r, a.text)
    const d = disclosureOf(a.text)
    rows.push({ id: a.id, set, strength: a.strength, significance: a.significance, subjects: a.subjects, published: a.published,
      c, agg: aggregates(c.keys), aggH: aggregates(c.keysH), designStatus: r.designRead?.status ?? null, state: d.state, has: d.has })
  })
}
writeFileSync(join(DATA, `engine.shard-${k}-of-${n}.jsonl`), rows.map((r) => JSON.stringify(r)).join('\n') + '\n')
console.log(`shard ${k}/${n}: ${rows.length} articles`)
