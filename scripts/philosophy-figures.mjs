// ─────────────────────────────────────────────────────────────────────────────
// The figures in the essay that opens the Method page, and in "How we test it".
//
//   node scripts/philosophy-figures.mjs
//
// Reads the committed counts of the validity battery (checks/reports/validity/)
// and the index of the report pages (public/list-reports/index.json), and
// writes src/pages/philosophy-figures.json: five counts, each with the file and
// field it came from and the engine build that produced it. The pages format
// the counts and type none of them (src/pages/method/figures.js). The battery's
// files are too large to ship with the page, so only these counts are.
//
// `npm run check:philosophy` runs figures() again and fails when the file, or a
// value the essay was written on, has moved.
// ─────────────────────────────────────────────────────────────────────────────
import { readFileSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'

const ROOT = fileURLToPath(new URL('..', import.meta.url))
export const OUT = join(ROOT, 'src', 'pages', 'philosophy-figures.json')

const TRACK_A = 'checks/reports/validity/track-a.json'
const TRACK_B = 'checks/reports/validity/track-b.json'
const REPORTS = 'public/list-reports/index.json'
const BATTERY = 'docs/validity/COMPLETION_REPORT.md'

const text = (path) => readFileSync(join(ROOT, path), 'utf8')
const json = (path) => JSON.parse(text(path))

// The battery's files name no build. Its report does: the commit the session
// started from, with no engine file changed before it ended.
function batteryBuild() {
  const m = text(BATTERY).match(/`validity-battery-baseline` \(at `([0-9a-f]{7})`/)
  if (!m) throw new Error(`${BATTERY} no longer names the build the battery ran on`)
  return m[1]
}

export function figures() {
  const a = json(TRACK_A).table
  const b = json(TRACK_B).B3.agreement
  const reports = json(REPORTS)
  const battery = batteryBuild()
  const rows = Object.values(reports.reports)
  const from = ({ k, n }, source, field, engine) => {
    if (!Number.isInteger(k) || !Number.isInteger(n) || n <= 0 || k < 0 || k > n) throw new Error(`${source}: ${field} is not a count`)
    return { k, n, source, field, engine }
  }
  return {
    _comment: 'Written by scripts/philosophy-figures.mjs from the files named beside each count. Do not edit by hand.',
    citationRaised: from(a['A6:citation-stuffing'].candidates.score.better, TRACK_A, 'table["A6:citation-stuffing"].candidates.score.better', battery),
    firmerMoved: from(a['A1:firmer'].candidates.score.moved, TRACK_A, 'table["A1:firmer"].candidates.score.moved', battery),
    methodFell: from(a['A4:method-removal'].candidates.method.worse, TRACK_A, 'table["A4:method-removal"].candidates.method.worse', battery),
    markedRight: from(b['primary:today'].fullEngine.pastLimitRight, TRACK_B, 'B3.agreement["primary:today"].fullEngine.pastLimitRight', battery),
    methodStated: from({ k: rows.filter((r) => r[2] === 1).length, n: rows.length }, REPORTS, 'reports whose third value is 1, of all reports', reports.engine),
  }
}

export const serialize = (f) => `${JSON.stringify(f, null, 2)}\n`

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const f = figures()
  writeFileSync(OUT, serialize(f))
  for (const [name, v] of Object.entries(f)) if (v.n) console.log(`${name}: ${v.k} of ${v.n} (${v.source}, engine ${v.engine})`)
}
