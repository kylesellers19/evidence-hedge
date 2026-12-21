// ─────────────────────────────────────────────────────────────────────────────
// Claim lanes Part A: every gap-score figure the design reader's fix moved,
// old and new. Both sides are written by the same readers (gap-read.mjs,
// consolidation-read.mjs, design-validate.mjs) from the control run and the
// one corpus run; the control's reports reproduce gap-score's recorded ones
// (checks/reports/gap-score/), which stay as they are.
//
//   node scripts/lanes-partA-moves.mjs --old checks/data/claim-lanes/control-reports --new checks/reports/claim-lanes
//
// Writes checks/reports/claim-lanes/partA-moves.json and prints the table.
// Counts only, no text, no document ids.
// ─────────────────────────────────────────────────────────────────────────────
import { readFileSync, writeFileSync, existsSync } from 'node:fs'
import { join } from 'node:path'
import { ROOT } from '../checks/lib/corpus.mjs'

const arg = (name, dflt = null) => { const i = process.argv.indexOf(`--${name}`); return i < 0 ? dflt : process.argv[i + 1] }
const OLD = join(ROOT, arg('old', 'checks/data/claim-lanes/control-reports'))
const NEW = join(ROOT, arg('new', 'checks/reports/claim-lanes'))
const FILES = ['partA-design.json', 'partD-gap.json', 'consolidation.json']
const SKIP = new Set(['tag', 'engine', '_comment'])

function leaves(x, path = '', out = new Map()) {
  if (x !== null && typeof x === 'object') {
    for (const [k, v] of Object.entries(x)) if (!(path === '' && SKIP.has(k))) leaves(v, path ? `${path}.${k}` : k, out)
  } else out.set(path, x)
  return out
}

const moved = {}
let total = 0
for (const f of FILES) {
  if (!existsSync(join(OLD, f)) || !existsSync(join(NEW, f))) { moved[f] = { missing: true }; continue }
  const a = leaves(JSON.parse(readFileSync(join(OLD, f), 'utf8')))
  const b = leaves(JSON.parse(readFileSync(join(NEW, f), 'utf8')))
  const rows = []
  for (const k of new Set([...a.keys(), ...b.keys()])) {
    const x = a.get(k), y = b.get(k)
    if (JSON.stringify(x) !== JSON.stringify(y)) rows.push([k, x ?? null, y ?? null])
  }
  moved[f] = { figures: a.size, moved: rows.length, rows }
  total += rows.length
}
const out = { _comment: 'Claim lanes Part A: every figure of gap-score\'s three corpus reports that moved between the control run and the one corpus run, as [path, old, new]. Counts only.', old: arg('old', 'checks/data/claim-lanes/control-reports'), new: arg('new', 'checks/reports/claim-lanes'), total, files: moved }
writeFileSync(join(ROOT, 'checks/reports/claim-lanes/partA-moves.json'), JSON.stringify(out, null, 1) + '\n')
for (const [f, m] of Object.entries(moved)) {
  console.log(`\n## ${f}: ${m.missing ? 'missing' : `${m.moved} of ${m.figures} figures moved`}`)
  for (const [k, x, y] of m.rows || []) console.log(`| ${k} | ${JSON.stringify(x)} | ${JSON.stringify(y)} |`)
}
