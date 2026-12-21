// ─────────────────────────────────────────────────────────────────────────────
// The corpus audit's entries for The List, as SQL to run once in the Supabase
// SQL editor (after docs/the-list.sql's version 3 block).
//
//   node scripts/list-load.mjs --tag run9
//   node scripts/list-load.mjs --tag run10,run11h,run12new --counts-only
//   node scripts/list-load.mjs --tag prop-base-90fa8b3,run15w-90fa8b3 --restamp 5b40af6,9bde978
//   node scripts/list-load.mjs --tag partg-<sha> --gap --build <deployed sha> --against gs-F1c
//
// One entry per AEC report the site scores as an upload: the firm, its segment
// as an industry, a report type read from the title, the title, the date as the
// firm published it (a month or a year when that is all it gives), the score,
// the engine build, the report's link, its claim counts and how many claims
// each flag marks (the brief's own counts, statsOf), and a SHA-256 of the text
// as the engine read it (the same fingerprint the add form sends, so a reader
// who uploads the same PDF is told it is already listed). Never the text.
// Writes to the gitignored checks/data/list/.
//
// --counts-only sets the three flag counts on audit entries already listed and
// nothing else: no entry is added or removed and no score changes. An entry
// takes counts only from the ledger row that gave its score (same text, build,
// score, claims and flagged), so it takes several ledgers, one per run that
// scored entries now on The List.
//
// --restamp <build>[,<build>] marks audit entries scored by those builds as
// scored by the ledgers' one build, where its run gives the same score and
// every count; nothing else changes. For putting The List on one build without
// moving a score.
//
// --gap (Part G, Dec. 2026; docs/gap-score/SESSION_LOG.md, section G) puts every
// audit entry on the gap: one ledger run, at the build to be deployed, gives
// each AEC report the site reads as an upload its gap (scored, or not measured
// and why), the brief's claim counts and that build; the legacy score is
// emptied. Only the entries already listed change, and only their reading
// (gap, counts, build, score): no entry is added or removed, and no name, date
// or link moves. --add-new also adds the reports the run reads that The List
// does not hold (the legacy score left them off; Kyle's call). It writes
// list-gap-<build>.sql, to run after docs/the-list.sql's version 4 block, and
// writes nothing unless three things hold:
//   - --build names a commit whose engine files (ENGINE_PATHS) are the ledger
//     run's, so an entry names the build a reader gets the same reading from;
//   - every statement the run judged is judged as the --against run judged it
//     (sentence-baseline's rows, compareRows), and every gap is that run's;
//   - the reason a gap was not measured is the one the brief's own wording
//     gives (gapCopy.js gapReasonCode).
// It also writes checks/reports/gap-score/partG-list.json: counts only.
// ─────────────────────────────────────────────────────────────────────────────

import { readFileSync, writeFileSync, mkdirSync, readdirSync } from 'node:fs'
import { join } from 'node:path'
import { createHash } from 'node:crypto'
import { ROOT } from '../checks/lib/corpus.mjs'
import { listDocuments, textOf } from './audit-corpus.mjs'
import { INDUSTRIES, REPORT_TYPES } from '../src/list/fields.js'

const arg = (name, dflt) => { const i = process.argv.indexOf(`--${name}`); return i < 0 ? dflt : process.argv[i + 1] }
const TAGS = arg('tag', 'run9').split(',').filter(Boolean)
const COUNTS_ONLY = process.argv.includes('--counts-only')
const RESTAMP = arg('restamp', null)?.split(',').filter(Boolean) || null
const GAP = process.argv.includes('--gap')
const BUILD = arg('build', null)
const AGAINST = arg('against', null)
const ADD_NEW = process.argv.includes('--add-new')
if (GAP && (COUNTS_ONLY || RESTAMP || TAGS.length > 1)) throw new Error('--gap takes one ledger and no other mode.')
if (GAP && (!BUILD || !AGAINST)) throw new Error('--gap needs --build <deployed sha> and --against <sentence-baseline tag>.')
// What a --gap ledger run read: the engine, its rubrics, the reader's text path
// and the brief's counts. A deployed build with these the same gives every
// entry the reading the run gave it.
const ENGINE_PATHS = ['src/engine', 'src/ingest', 'src/rubrics', 'src/components/results/briefTop.js', 'checks/lib', 'package-lock.json']
if (TAGS.length > 1 && !COUNTS_ONLY && !RESTAMP) throw new Error('Several ledgers only with --counts-only or --restamp.')
if (COUNTS_ONLY && RESTAMP) throw new Error('--counts-only or --restamp, not both.')
const TAG = TAGS[0]
const OUT = join(ROOT, 'checks', 'data', 'list')
const AEC = join(ROOT, 'checks', 'data', 'aec')

// The firm's segment in the collection, as The List's industry.
const INDUSTRY_OF = {
  Architecture: 'Professional services and consulting',
  Design: 'Professional services and consulting',
  Engineering: 'Professional services and consulting',
  Construction: 'Industrials',
  'Construction data': 'Industrials',
  'AEC technology': 'Information technology',
}

// A report type from the title (and the link), first match wins.
const TYPE_RULES = [
  [/\bwhite\s?-?paper\b/i, 'White paper'],
  [/\bsurvey\b/i, 'Survey report'],
  [/\bcost\s+index\b|\bmarket\s+(?:conditions|report|update|outlook|analysis|intelligence|insights?|trends?)\b|\boutlook\b|\bforecast\b|\bescalation\b|\bpulse\b|\blook\s?-?ahead\b|\bconstruction\s+(?:starts|economics|economy|costs?)\b|\bquarterly\b|\bq[1-4]\s?-?20\d\d\b|\blead\s+times?\b|\bsupply\s+chain\b|\beconomic\b/i, 'Industry or market report'],
  [/\bannual\s+report\b|\bimpact\s+report\b|\bsustainability\s+report\b|\besg\s+report\b|\bresponsibility\s+report\b|\byear\s+in\s+review\b/i, 'Annual or impact report'],
  [/\bjournal\b|\bresearch\b|\bstudy\b|\breport\b|\bfindings\b|\banalysis\b/i, 'Research report'],
]
// With no cue in the title, what the engine read the document as.
const TYPE_OF_POSTURE = {
  'research-like': 'Research report', standard: 'Research report', 'thought-leadership': 'Opinion or commentary',
  marketing: 'Marketing material', 'press-release': 'Press release', news: 'News article', opinion: 'Opinion or commentary',
  sponsored: 'Sponsored content',
}
function reportType(title, url, posture) {
  let hay = `${title} `
  try { hay += decodeURIComponent(url || '') } catch { hay += url || '' }
  for (const [re, type] of TYPE_RULES) if (re.test(hay)) return type
  return TYPE_OF_POSTURE[posture] || 'Other'
}

// A manifest title that is a file name reads as words (scripts/method-scale.mjs).
function cleanTitle(t = '') {
  let s = t.replace(/\s*\([^)]*[_-][^)]*\)\s*$/, '')
  if (!/\s/.test(s)) s = s.replace(/[-_]+/g, ' ')
  // Underscores are a file name's spaces; a trailing page count is not the title.
  s = s.replace(/_+/g, ' ').replace(/\s+\d+\s+pages?$/i, '').replace(/\s+/g, ' ').trim()
  return (s.charAt(0).toUpperCase() + s.slice(1)).slice(0, 300)
}

// "2019" → a year; "2023-11" → a month; anything else unknown.
function published(p) {
  const m = /^(\d{4})(?:-(\d{2}))?/.exec(String(p || ''))
  const year = new Date().getUTCFullYear()
  if (!m || Number(m[1]) < 1900 || Number(m[1]) > year) return { on: null, precision: 'unknown' }
  return m[2] ? { on: `${m[1]}-${m[2]}-01`, precision: 'month' } : { on: `${m[1]}-01-01`, precision: 'year' }
}

// The gap as The List stores it (docs/the-list.sql, version 4).
function gapColumns(r) {
  const g = r.gap
  const scored = g.status === 'scored'
  if (scored && (!Number.isFinite(g.worst) || !['claim', 'advice'].includes(g.axis))) throw new Error(`scored gap without its distance: ${r.id}`)
  if (!scored && !g.reason) throw new Error(`gap not measured without a reason: ${r.id}`)
  // Under three claims there is no argument, and the brief counts none (analyze.js: whole is null).
  if (r.whole ? !(r.whole.held <= r.whole.of) : g.reason !== 'few-claims') throw new Error(`claim counts missing: ${r.id}`)
  return {
    gap_status: g.status, gap_reason: scored ? null : g.reason,
    gap_worst: scored ? g.worst : null, gap_axis: scored ? g.axis : null, gap_median: scored ? g.median : null,
    claims_hold: r.whole?.held ?? null, claims_of: r.whole?.of ?? null,
  }
}

const sq = (v) => (v == null ? 'null' : `'${String(v).replace(/'/g, "''")}'`)

// The brief's flag counts for one ledger row. A claim can have two flags, so
// the three add up to flagged once the claims with two are taken off; a row
// where they don't stops the run.
function flagCounts(r) {
  const s = r.rendered?.stats || {}
  const n = ['claims', 'flagged', 'unsupported', 'overconfident', 'overreach', 'twoFlags'].map((k) => s[k])
  if (!n.every((v) => Number.isInteger(v) && v >= 0)) throw new Error(`flag counts missing: ${r.id}`)
  if (s.unsupported + s.overconfident + s.overreach - s.twoFlags !== s.flagged) throw new Error(`flag counts don't add up to flagged: ${r.id}`)
  return { unsupported: s.unsupported, overconfident: s.overconfident, overreach: s.overreach }
}

const segmentOf = new Map()
for (const f of readdirSync(AEC).filter((f) => /^manifest-.*\.json$/.test(f))) {
  const j = JSON.parse(readFileSync(join(AEC, f), 'utf8'))
  for (const x of Array.isArray(j) ? j : j.items || []) segmentOf.set(`aec:${x.file.replace(/\.pdf$/i, '')}`, x.segment)
}

const readLedger = (tag) => readFileSync(join(ROOT, 'checks', 'data', 'audit', `ledger-${tag}.jsonl`), 'utf8').trim().split('\n').map((l) => JSON.parse(l))
const docs = new Map(listDocuments().filter((d) => d.mode === 'upload').map((d) => [d.id, d]))
const rows = []
const skipped = { notAec: 0, unscored: 0, noUrl: 0, duplicateText: 0 }
const duplicateIds = new Set()
for (const tag of TAGS) {
  const seen = new Set()
  for (const r of readLedger(tag)) {
    if (!r.id.startsWith('aec:') || !(r.mode === 'upload' || !r.mode)) { skipped.notAec++; continue }
    if (r.status !== 'ok' || (GAP ? !r.gap : r.score == null)) { skipped.unscored++; continue }
    if (!r.url) { skipped.noUrl++; continue }
    const t = await textOf(docs.get(r.id))
    const hash = createHash('sha256').update(String(t.text), 'utf8').digest('hex')
    if (seen.has(hash)) { skipped.duplicateText++; duplicateIds.add(r.id); continue }
    seen.add(hash)
    const when = published(r.published)
    const title = cleanTitle(r.title)
    const row = {
      company: String(r.firm).slice(0, 120),
      industry: INDUSTRY_OF[segmentOf.get(r.id)] || 'Other',
      report_type: reportType(title, r.url, r.posture),
      report_name: title,
      published_on: when.on,
      published_precision: when.precision,
      score: Math.round(r.score * 10) / 10,
      engine: r.engine,
      doc_hash: hash,
      source_url: r.url,
      origin: 'audit',
      claims: r.rendered?.stats?.claims ?? r.claims,
      flagged: r.rendered?.stats?.flagged ?? null,
      ...flagCounts(r),
    }
    if (GAP) Object.assign(row, gapColumns(r), { score: null, engine: BUILD, id: r.id, ledger: r })
    if (!INDUSTRIES.includes(row.industry) || !REPORT_TYPES.includes(row.report_type)) throw new Error(`vocabulary: ${r.id}`)
    rows.push(row)
  }
}
mkdirSync(OUT, { recursive: true })
const tally = (k) => Object.entries(rows.reduce((m, x) => ({ ...m, [x[k]]: (m[x[k]] || 0) + 1 }), {})).sort((a, b) => b[1] - a[1])

// The counts, keyed on everything that ties them to the run that gave the score.
const KEY = ['doc_hash', 'engine', 'score', 'claims', 'flagged']
const COUNTS = ['unsupported', 'overconfident', 'overreach']
const values = (cols) => rows.map((x) => `  (${cols.map((c) => (typeof x[c] === 'number' ? String(x[c]) : sq(x[c]))).join(', ')})`).join(',\n')
if (COUNTS_ONLY) {
  const cols = [...KEY, ...COUNTS]
  const sql = `-- Flag counts for the corpus audit's entries on The List, from ledgers ${TAGS.join(', ')}.
-- Run after docs/the-list.sql's version 3 block. Sets unsupported, overconfident and overreach on
-- audit entries already listed, each from the run that gave its score (same text, build, score,
-- claims and flagged). Adds nothing, removes nothing and changes no score or build. Safe to run
-- again. If any audit entry is left without its counts, the whole update is undone.

begin;

update public.list_entries as e
   set unsupported = v.unsupported, overconfident = v.overconfident, overreach = v.overreach
  from (values
${values(cols)}
  ) as v(${cols.join(', ')})
 where e.origin = 'audit' and e.doc_hash = v.doc_hash and e.engine = v.engine
   and e.score = v.score and e.claims = v.claims and e.flagged = v.flagged;

do $$
declare
  missing integer;
begin
  select count(*) into missing from public.list_entries
   where origin = 'audit' and (unsupported is null or overconfident is null or overreach is null);
  if missing > 0 then
    raise exception '% audit entries have no flag counts; nothing was changed', missing;
  end if;
end $$;

commit;

select origin, count(*) as entries, count(unsupported) as with_flag_counts
  from public.list_entries group by origin order by origin;
`
  writeFileSync(join(OUT, 'list-counts.sql'), sql)
  console.log(`${rows.length} ledger rows → checks/data/list/list-counts.sql`, JSON.stringify(skipped))
  console.log('engine', JSON.stringify(tally('engine')))
  process.exit(0)
}
if (GAP) await writeGap()
if (RESTAMP) {
  const build = rows[0]?.engine
  if (!build || rows.some((x) => x.engine !== build)) throw new Error('--restamp needs ledgers from one build.')
  if (RESTAMP.includes(build)) throw new Error('--restamp names the build the ledgers are from.')
  const cols = ['doc_hash', 'score', 'claims', 'flagged', ...COUNTS]
  const sql = `-- Marks the corpus audit's entries scored by engine ${RESTAMP.join(' or ')} as scored by ${build}, where
-- the ${build} run (ledger ${TAGS.join(', ')}) gives the same score, claims, flagged and flag counts.
-- Changes only the engine column. Run after list-counts.sql. Optional: it puts these entries on one
-- build, so /list/compare can compare firms across them.

begin;

update public.list_entries as e
   set engine = ${sq(build)}
  from (values
${values(cols)}
  ) as v(${cols.join(', ')})
 where e.origin = 'audit' and e.engine in (${RESTAMP.map(sq).join(', ')}) and e.doc_hash = v.doc_hash
   and e.score = v.score and e.claims = v.claims and e.flagged = v.flagged
   and e.unsupported = v.unsupported and e.overconfident = v.overconfident and e.overreach = v.overreach;

commit;

select engine, count(*) as entries from public.list_entries where origin = 'audit' group by engine order by engine;
`
  const file = `list-restamp-to-${build}.sql`
  writeFileSync(join(OUT, file), sql)
  console.log(`${rows.length} ledger rows → checks/data/list/${file}`, JSON.stringify(skipped))
  process.exit(0)
}

const COLS = ['company', 'industry', 'report_type', 'report_name', 'published_on', 'published_precision', 'score', 'engine', 'doc_hash', 'source_url', 'origin', 'claims', 'flagged', ...COUNTS]
// An entry already listed by the audit takes the new score and counts; a
// reader's own entry for the same report is left as it is.
const UPDATED = ['industry', 'report_type', 'report_name', 'published_on', 'published_precision', 'score', 'engine', 'source_url', 'claims', 'flagged', ...COUNTS]
const statement = (chunk) => `insert into public.list_entries (${COLS.join(', ')}) values\n` +
  chunk.map((x) => `  (${COLS.map((c) => (typeof x[c] === 'number' ? String(x[c]) : sq(x[c]))).join(', ')})`).join(',\n') +
  `\non conflict (doc_hash) do update set ${UPDATED.map((c) => `${c} = excluded.${c}`).join(', ')}\n  where list_entries.origin = 'audit';\n`
// Audit entries for reports that no longer get a score leave The List.
const prune = `delete from public.list_entries where origin = 'audit' and doc_hash not in (\n${rows.map((x) => `  ${sq(x.doc_hash)}`).join(',\n')}\n);\n`
const head = `-- The corpus audit's entries for The List: ${rows.length} reports, engine ${rows[0]?.engine}.\n-- Run after docs/the-list.sql (version 3). Safe to run again: the audit's entries take these\n-- scores, readers' own entries are untouched, and audit entries no longer scored are removed.\n\n`
writeFileSync(join(OUT, 'list-load-all.sql'), head + prune + '\n' + Array.from({ length: Math.ceil(rows.length / 250) }, (_, i) => statement(rows.slice(i * 250, (i + 1) * 250))).join('\n'))
console.log(`${rows.length} entries → checks/data/list/list-load-all.sql`, JSON.stringify(skipped))
console.log('industry', JSON.stringify(tally('industry')))
console.log('report type', JSON.stringify(tally('report_type')))
console.log('date', JSON.stringify(tally('published_precision')))

// ── --gap: Part G ────────────────────────────────────────────────────────────
async function writeGap() {
  const { execSync } = await import('node:child_process')
  const { compareRows } = await import('../checks/lib/sentences.mjs')
  const { gapReasonCode } = await import('../src/engine/gapCopy.js')
  const git = (c) => execSync(`git ${c}`, { cwd: ROOT, stdio: ['ignore', 'pipe', 'ignore'] }).toString().trim()
  const all = readLedger(TAG)
  const engines = [...new Set(all.map((r) => r.engine))]
  if (engines.length !== 1) throw new Error(`--gap needs a ledger from one engine: ${engines.join(', ')}`)
  const ran = engines[0]
  const build = git(`rev-parse --short=7 ${BUILD}`)
  const differ = ENGINE_PATHS.filter((p) => git(`rev-parse ${ran}:${p}`) !== git(`rev-parse ${build}:${p}`))
  if (differ.length) throw new Error(`Build ${build} differs from the run's engine ${ran} in ${differ.join(', ')}: re-run the ledger at ${build}.`)
  for (const x of rows) x.engine = build

  // Statements: each AEC row the List takes against the --against run.
  const readJsonl = (f) => readFileSync(join(ROOT, 'checks', 'data', 'audit', f), 'utf8').trim().split('\n').map((l) => JSON.parse(l))
  const refS = new Map(readJsonl(`sentences-${AGAINST}.jsonl`).map((r) => [r.id, r]))
  const refA = new Map()
  for (const f of readdirSync(join(ROOT, 'checks', 'data', 'audit')).filter((f) => f.startsWith(`argument-${AGAINST}.shard-`))) for (const r of readJsonl(f)) refA.set(r.id, r)
  const statements = { documents: 0, identical: 0, judgmentsMoved: 0, flagsMoved: 0, notInReference: 0, other: {} }
  const gaps = { documents: 0, same: 0, differ: 0, notInReference: 0 }
  const reasons = { same: 0, differ: 0 }
  const AXIS = { c: 'claim', a: 'advice' }
  for (const x of rows) {
    const r = x.ledger
    statements.documents++
    const ref = refS.get(r.id)
    if (!ref) statements.notInReference++
    else {
      const d = compareRows(ref, { status: r.status, textSha: r.textSha, s: r.s })
      if (!d) statements.identical++
      else if (d.kind === 'tier-rung') statements.judgmentsMoved++
      else if (d.kind === 'flag-only') statements.flagsMoved++
      else statements.other[d.kind] = (statements.other[d.kind] || 0) + 1
    }
    gaps.documents++
    const a = refA.get(r.id)?.gap?.primary
    if (!a) gaps.notInReference++
    else {
      const same = (a.st === 1) === (r.gap.status === 'scored') && (a.st !== 1 || (a.worst === r.gap.worst && AXIS[a.axis] === r.gap.axis && a.med === r.gap.median))
      same ? gaps.same++ : gaps.differ++
    }
    if (r.gap.status !== 'scored') (gapReasonCode(r.gap.why) === r.gap.reason ? reasons.same++ : reasons.differ++)
  }
  const clean = statements.identical === statements.documents && gaps.same === gaps.documents && reasons.differ === 0

  // Who is listed: the reports the ledgers the live List was loaded from scored.
  const before = new Set()
  for (const tag of arg('previous', 'prop-base-90fa8b3,run15w-90fa8b3').split(',')) for (const r of readLedger(tag)) if (r.id.startsWith('aec:') && r.status === 'ok' && r.score != null && r.url) before.add(r.id)
  const read = new Set([...rows.map((x) => x.id), ...duplicateIds])
  const fresh = rows.filter((x) => !before.has(x.id))
  const listed = rows.filter((x) => before.has(x.id))
  const now = new Set(rows.map((x) => x.id))
  // Tallies over what The List will show.
  const tallyBy = (f) => (ADD_NEW ? rows : listed).reduce((m, x) => { const k = f(x); m[k] = (m[k] || 0) + 1; return m }, {})
  const report = {
    _comment: 'Part G: The List on the gap. Written by scripts/list-load.mjs --gap; counts only, no document, title or firm. The SQL it gates is in the gitignored checks/data/list/ and is run by hand in Supabase.',
    ledger: TAG, ranAt: engines[0], build, against: AGAINST, enginePaths: ENGINE_PATHS,
    read: rows.length, skipped,
    statements, gaps, reasons, clean,
    membership: {
      listedReports: before.size, listedEntries: listed.length, duplicateText: duplicateIds.size,
      unreadNow: [...before].filter((id) => !read.has(id)).length,
      notListed: fresh.length, notListedGap: fresh.reduce((m, x) => { const k = x.gap_status === 'scored' ? 'scored' : x.gap_reason; m[k] = (m[k] || 0) + 1; return m }, {}),
      added: ADD_NEW ? fresh.length : 0,
    },
    gapStatus: tallyBy((x) => x.gap_status), gapReason: tallyBy((x) => x.gap_reason ?? 'scored'),
    gapWorst: tallyBy((x) => (x.gap_status === 'scored' ? `${x.gap_axis}:${x.gap_worst}` : 'not-measured')),
  }
  writeFileSync(join(ROOT, 'checks', 'reports', 'gap-score', 'partG-list.json'), JSON.stringify(report, null, 2) + '\n')
  console.log(JSON.stringify({ statements, gaps, reasons, membership: report.membership, gapStatus: report.gapStatus }, null, 1))
  if (!clean) { console.log('Not written: the run does not reconcile with', AGAINST, '(checks/reports/gap-score/partG-list.json).'); process.exit(1) }
  if (report.membership.unreadNow) { console.log('Not written: a listed report is not read by this run.'); process.exit(1) }

  // The reading, set on the entries already listed (matched on the text's hash).
  // Casts, since a column of a VALUES chunk can be all nulls.
  const READING = [['claims', 'integer'], ['flagged', 'integer'], ['unsupported', 'integer'], ['overconfident', 'integer'], ['overreach', 'integer'],
    ['gap_status', 'text'], ['gap_reason', 'text'], ['gap_worst', 'numeric'], ['gap_axis', 'text'], ['gap_median', 'numeric'], ['claims_hold', 'integer'], ['claims_of', 'integer']]
  const cell = (x, c) => (typeof x[c] === 'number' ? String(x[c]) : sq(x[c]))
  const vcols = ['doc_hash', ...READING.map(([c]) => c)]
  const update = (chunk) => `update public.list_entries as e
   set engine = ${sq(build)}, score = null,
       ${READING.map(([c, t]) => `${c} = v.${c}::${t}`).join(',\n       ')}
  from (values
${chunk.map((x) => `    (${vcols.map((c) => cell(x, c)).join(', ')})`).join(',\n')}
  ) as v(${vcols.join(', ')})
 where e.origin = 'audit' and e.doc_hash = v.doc_hash;
`
  const COLS = ['company', 'industry', 'report_type', 'report_name', 'published_on', 'published_precision', 'score', 'engine', 'doc_hash', 'source_url', 'origin', ...READING.map(([c]) => c)]
  const insert = (chunk) => `insert into public.list_entries (${COLS.join(', ')}) values\n` +
    chunk.map((x) => `  (${COLS.map((c) => (c === 'engine' ? sq(build) : cell(x, c))).join(', ')})`).join(',\n') +
    `\non conflict (doc_hash) do nothing;\n`
  const chunks = (xs, f) => Array.from({ length: Math.ceil(xs.length / 250) }, (_, i) => f(xs.slice(i * 250, (i + 1) * 250))).join('\n')
  const sql = `-- Part G: The List on the gap. ${listed.length} audit entries${ADD_NEW ? ` and ${fresh.length} reports not yet listed` : ''}, engine ${build}, from ledger ${TAG}.
-- WRITTEN, NOT RUN. Run in the Supabase SQL editor after docs/the-list.sql's version 4 block, and
-- only once build ${build} is the one deployed (the site stamps a reader's entry with the build it runs).
-- Each audit entry already listed takes its gap, the brief's claim counts and build ${build}, and its
-- legacy score is emptied. Names, dates and links are untouched${ADD_NEW ? `; ${fresh.length} reports the run reads that were not listed are added` : ', and no entry is added or removed'}.
-- Readers' own entries are untouched. One transaction: if any audit entry is left without its gap,
-- nothing changes. Safe to run again.
-- Reconciled before writing: every statement judged as in run ${AGAINST}, every gap the same
-- (checks/reports/gap-score/partG-list.json).

begin;

${chunks(listed, update)}${ADD_NEW && fresh.length ? '\n' + chunks(fresh, insert) : ''}
do $$
declare
  stale integer;
begin
  select count(*) into stale from public.list_entries
   where origin = 'audit' and (engine <> ${sq(build)} or gap_status is null or score is not null);
  if stale > 0 then
    raise exception '% audit entries are not on build ${build} with a gap; nothing was changed', stale;
  end if;
end $$;

commit;

select origin, engine, gap_status, count(*) as entries
  from public.list_entries group by origin, engine, gap_status order by origin, engine, gap_status;
`
  const file = `list-gap-${build}.sql`
  writeFileSync(join(OUT, file), sql)
  console.log(`${listed.length} listed${ADD_NEW ? ` + ${fresh.length} added` : ''} → checks/data/list/${file}`, JSON.stringify(skipped))
  process.exit(0)
}
