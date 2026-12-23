// ─────────────────────────────────────────────────────────────────────────────
// Validity battery Track D3: InSciOut's hand-coded statements and press
// releases, read by the engine. Text stays in the research repo's gitignored
// data/validity/insciout/; this writes numbers there (engine.jsonl).
//   node checks/validity/track-d3.mjs
// ─────────────────────────────────────────────────────────────────────────────
import { readFileSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { homedir } from 'node:os'
import { siteRun } from '../../scripts/audit-corpus.mjs'
import { measureClaim } from '../../src/engine/measure/index.js'
import { assertedOf, buildGap } from '../../src/engine/gap.js'
import { squash, claimAt, words } from './lib.mjs'

const D = join(process.env.EH_RESEARCH || join(homedir(), 'Program_Devel/evidence-hedge-research'), 'data/validity/insciout')
const lines = (p) => readFileSync(p, 'utf8').split('\n').filter(Boolean).map((l) => JSON.parse(l))
function alone(text) {
  const m = measureClaim({ text, citations: [] }, { design: 'none-reported', regulatory: false })
  const a = assertedOf({ text, ...m }, 'claim')
  return { reg: m.register?.register || 'none', level: a.level, levelH: a.hedged ? Math.max(a.level - 1, 0) : a.level, hedged: a.hedged ? 1 : 0, advice: m.recommendation?.strength || 'none' }
}
const lettersOnly = (s) => squash(s).toLowerCase().replace(/[^a-z0-9 ]+/g, '').replace(/\s+/g, ' ').trim()
const coded = lines(join(D, 'coded.jsonl'))
const texts = new Map(lines(join(D, 'texts.jsonl')).filter((t) => t.source === 'press_release').map((t) => [t.id, t.text]))
const runs = new Map()
const rows = []
for (const r of coded) {
  const row = { id: r.id, source: r.source, strength: r.strength, design: r.design?.code ?? null, exaggeration: r.exaggeration ?? null, hasText: r.statement ? 1 : 0 }
  if (r.statement) row.alone = alone(r.statement.replace(/\s+/g, ' ').trim())
  if (r.source === 'press_release' && texts.has(r.id)) {
    let hit = runs.get(r.id)
    if (!hit) { const text = texts.get(r.id); const result = siteRun(text, '').result; hit = { result, text }; runs.set(r.id, hit) }
    const d = hit.result.designRead
    row.doc = { words: words(hit.text), status: d?.status ?? null, class: d?.class ?? null, described: d?.described ?? null, inherited: d?.inherited ? 1 : 0, bearing: d?.designBearing ?? 0, gapSt: hit.result.gap?.status === 'scored' ? 1 : 0,
      worst: hit.result.gap?.status === 'scored' ? hit.result.gap.worst.gap : null, worstH: (() => { const g = buildGap(hit.result, { hedgeLowered: true }); return g.status === 'scored' ? g.worst.gap : null })() }
    if (r.statement) {
      const want = lettersOnly(r.statement)
      const c = want.length >= 12 ? hit.result.claims.find((x) => lettersOnly(x.text).includes(want)) : null
      const at = c ? claimAt(hit.result, c.k) : null
      row.ctx = c ? (at ? { level: at.level, ceiling: at.ceiling, gap: at.gap, levelH: at.levelH, gapH: at.gapH, key: at.key, source: at.source, axis: at.axis } : { unread: 1 }) : null
    }
  }
  rows.push(row)
}
writeFileSync(join(D, 'engine.jsonl'), rows.map((r) => JSON.stringify(r)).join('\n') + '\n')
writeFileSync(join(D, 'statements.jsonl'), coded.filter((r) => r.statement).map((r) => JSON.stringify({ id: r.id, source: r.source, text: r.statement.replace(/\s+/g, ' ').trim() })).join('\n') + '\n')
console.log('rows', rows.length, 'press releases read', runs.size)
