// Validity battery Track E1, the detector's second check: Track A's sample with
// the method sentences removed (intervention A4), as sentences for the research
// repo's detector. Text goes only to the research repo's gitignored data folder.
//   node checks/validity/track-e-a4.mjs
import { writeFileSync, mkdirSync } from 'node:fs'
import { join } from 'node:path'
import { homedir } from 'node:os'
import { segmentDocument } from '../../src/engine/measure/segment.js'
import { splitSentences } from '../../src/engine/extractClaims.js'
import { INTERVENTIONS, contextOf } from './interventions.mjs'
import { sampleDocuments, run } from './lib.mjs'

const OUT = join(process.env.EH_RESEARCH || join(homedir(), 'Program_Devel/evidence-hedge-research'), 'data/validity/e')
mkdirSync(OUT, { recursive: true })
const gen = INTERVENTIONS.find(([id]) => id === 'A4')[3]
const rows = []
for (const { key, text } of await sampleDocuments()) {
  const g = gen(contextOf(text, run(text)), key)
  if (g.skip) continue
  rows.push({ key: `a4:${key}`, s: splitSentences(segmentDocument(g.text).body) })
}
writeFileSync(join(OUT, 'sentences.shard-a4.jsonl'), rows.map((r) => JSON.stringify(r)).join('\n') + '\n')
console.log('documents with method sentences removed:', rows.length)
