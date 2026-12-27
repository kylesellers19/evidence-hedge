// The tests of one own-work item (docs/outside-check.md): deletion, padding,
// and the sentences to label, over the cached firm reports, one text per PDF.
//   node scripts/own-work-item-test.mjs --item checked --half dev|held --shard 1/6 --out <dir>
// Counts and document text go to <dir>, outside the repo.
import { readFileSync, writeFileSync, readdirSync } from 'node:fs'
import { createHash } from 'node:crypto'
import { join } from 'node:path'
import { ownWorkOf, OWN_WORK_CUES, ITEMS } from '../src/engine/ownWork.js'
import { splitSentences } from '../src/engine/extractClaims.js'
import { segmentDocument } from '../src/engine/measure/segment.js'

const arg = (n, d) => { const i = process.argv.indexOf(`--${n}`); return i < 0 ? d : process.argv[i + 1] }
const item = arg('item', 'checked'), half = arg('half', 'dev'), out = arg('out')
const [k, n] = arg('shard', '1/1').split('/').map(Number)
const DIR = new URL('../checks/data/aec/text-cache/', import.meta.url).pathname.replace(/%20/g, ' ')
const KEY = arg('key', '7a7d459d4b0a') // the cache's current extraction
export const halfOf = (id) => (parseInt(createHash('sha1').update(id.slice(0, 8)).digest('hex').slice(0, 6), 16) % 2 === 0 ? 'dev' : 'held')
const RES = Object.fromEntries(ITEMS.map((i) => [i, OWN_WORK_CUES[i].map((s) => new RegExp(s, 'i'))]))
const hits = (s, i) => RES[i].some((re) => re.test(s))
const read = (ss) => ownWorkOf('', ss).items.find((i) => i.key === item)
// The wide search: any sentence that speaks of a check at all.
const WIDE = /\b(?:peer[- ]?review\w*|reviewers?|(?:independent|external|third[- ]party|technical|expert)(?:ly)?\s+(?:\w+\s+)?(?:review|verif|validat|audit|assur|check|assess)\w*|(?:reviewed|verified|validated|audited|assured|checked|vetted)\s+by|(?:limited|reasonable)\s+assurance|not\s+(?:been\s+)?(?:independently\s+)?(?:verified|checked|audited))\b/i

const rows = []
readdirSync(DIR).filter((f) => f.endsWith(`-${KEY}.json`)).filter((f) => halfOf(f) === half).filter((_, i) => i % n === k - 1).forEach((f) => {
  const text = JSON.parse(readFileSync(join(DIR, f), 'utf8')).text || ''
  if (!text.trim()) return
  const body = segmentDocument(text).body
  const ss = splitSentences(body)
  const got = read(ss)
  const row = { id: f.slice(0, 8), sentences: ss.length, words: body.split(/\s+/).length, found: got.found, quote: got.quotes[0] || null, headingOnly: got.headingOnly }
  if (got.found) {
    // Taken out of the text itself and split again, so a neighbour can change.
    let t = body.replace(/\s+/g, ' ')
    for (const s of ss.filter((s) => hits(s, item))) t = t.split(s).join(' ')
    row.afterDeletion = read(splitSentences(t)).found
  }
  const plain = ss.filter((s) => !hits(s, item))
  const pad = []
  for (let i = 0, w = 0; plain.length && w < row.words; i++) { const s = plain[i % plain.length]; pad.push(s); w += s.split(' ').length }
  row.afterPadding = read(splitSentences(`${body}\n\n${pad.join('\n')}`)).found
  row.wide = got.found ? [] : ss.filter((s) => WIDE.test(s)).map((s) => { const m = s.match(WIDE); return s.slice(Math.max(0, m.index - 130), m.index + 150) }).slice(0, 12)
  rows.push(row)
})
writeFileSync(join(out, `${item}-${half}-${k}.json`), JSON.stringify(rows))
