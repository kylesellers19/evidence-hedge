// ─────────────────────────────────────────────────────────────────────────────
// Gold set 1 (claim-unit Part H): Kyle's sort labels for a stratified sample of
// corpus sentences, and the Gate 2 measurement of the claim sort against them.
//
//   node scripts/sort-gold.mjs --strata --shard 1/4    pass 1: every sentence's stratum
//   node scripts/sort-gold.mjs --draw                  the seeded sample → the labeling CSV
//   node scripts/sort-gold.mjs --score                 Gate 2, once the labeled copy exists
//   node scripts/sort-gold.mjs --recode                the 20% re-code packet, a week later
//
// Why stratified: at natural rates a sample answers nothing. The admitted-
// absence guard fired 25 times in 455,806 judged sentences, so a random sample
// holds none and the Gate 2 disclosed-absence invariant could not be tested.
// Every sentence of the corpus (judged or dropped before judgment) falls in
// exactly one stratum, assigned in the order of STRATA below, so each sampled
// row carries a weight N/n and every number is reported per stratum AND
// reweighted to corpus rates.
//
// Corpus-wide, not the 30 documents of gold sets 2 to 4: the rare strata do not
// occur in any 30 documents. Sets 2 to 4 need whole documents; set 1 needs
// sentences, so it draws from the whole corpus.
//
// The labeling file never shows the engine's sort, its rule or the stratum, and
// rows are shuffled, so strata are not grouped. The key (engine sort, rule,
// stratum, weight) is a separate file. Text lives only in the gitignored
// checks/data/review/: the corpus stays out of the public repo.
//
//   checks/data/review/sort-strata.shard-k.jsonl   pass 1, with text (gitignored)
//   checks/data/review/sort-sample.csv             row_id, document, before, sentence, after,
//                                                  label, disclosed_absence, notes
//   checks/data/review/sort-sample.key.json        engine sort and weights per row
//   checks/data/review/sort-sample.README.md       the labeling instructions
// Kyle labels a copy at checks/data/review/labeled/sort-sample.csv.
//   checks/reports/sort-gold1-<engine>.json        Gate 2 (numbers and row ids only)
// ─────────────────────────────────────────────────────────────────────────────

import { readFileSync, writeFileSync, appendFileSync, readdirSync, existsSync, mkdirSync, statSync } from 'node:fs'
import { join } from 'node:path'
import { createHash } from 'node:crypto'
import { execSync } from 'node:child_process'
import { ROOT } from '../checks/lib/corpus.mjs'
import { listDocuments, textOf } from './audit-corpus.mjs'
import { validateText } from '../src/ingest/validateText.js'
import { REVIEW_DIR, LABELED_DIR, toCsv, parseCsv } from '../checks/lib/review.mjs'
import { weightedWilson, wilson, krippendorffNominal } from '../checks/lib/metrics.mjs'
import { routeDocument } from '../src/rubrics/route.js'
import { judgmentFor } from '../src/rubrics/index.js'
import { classifyPosture } from '../src/engine/classifyPosture.js'
import { analyze } from '../src/engine/analyze.js'
import { splitSentences } from '../src/engine/extractClaims.js'
import { segmentDocument } from '../src/engine/measure/segment.js'
import { isAdmittedAbsence, SORTS } from '../src/engine/claims/sort.js'

const has = (f) => process.argv.includes(`--${f}`)
const arg = (name, dflt = null) => { const i = process.argv.indexOf(`--${name}`); return i < 0 ? dflt : process.argv[i + 1] }
const sha = (s) => createHash('sha256').update(s).digest('hex')

export const GOLD1_SEED = 20261219   // PROVISIONAL — not ratified (date the sample was drawn)
export const RECODE_SHARE = 0.2      // PROVISIONAL — not ratified (Part H: re-code 20%)
export const RECODE_WAIT_DAYS = 7    // PROVISIONAL — not ratified (Part H: at least a week)
export const LONG_DOC = 1500         // PROVISIONAL — not ratified (judged sentences that make a document WSP-like)

// ── Sampling heuristics: they pick rows to label, never decide a sort ───────
// A chart or table row: four or more figures, making up 40% or more of its tokens.
// PROVISIONAL — not ratified.
const isNumericRow = (t) => {
  const tokens = t.split(/\s+/).filter(Boolean)
  const nums = tokens.filter((x) => /^[(<>~≈$£€]?[\d.,]+%?[)]?$/.test(x)).length
  return nums >= 4 && nums / tokens.length >= 0.4
}
// A reference entry or a link the filter passed: a URL, "retrieved", "et al.",
// a bracketed reference number, a DOI. PROVISIONAL — not ratified.
const isReferenceLike = (t) => /https?:\/\/|\bwww\.|\bretrieved\b|\bet al\b|^\s*\[\d{1,3}\]|\bdoi\b|\bISBN\b/i.test(t)
// A title of a cited work, a heading, a label: 15 words or fewer, three in
// four of its content words capitalized. PROVISIONAL — not ratified.
const SMALL = new Set(['a', 'an', 'the', 'of', 'and', 'or', 'in', 'on', 'for', 'to', 'with', 'at', 'by', 'from', 'vs', 'vs.', '&'])
const isTitleLike = (t) => {
  const words = t.split(/\s+/).filter((w) => /[A-Za-z]/.test(w))
  if (!words.length || words.length > 15) return false
  const content = words.filter((w) => !SMALL.has(w.toLowerCase()))
  return content.length > 0 && content.filter((w) => /^[^a-z]*[A-Z0-9]/.test(w)).length / content.length >= 0.75
}
// A word that admits a limit; under unsupportable these are where a disclosed
// absence would hide. PROVISIONAL — not ratified.
const LIMIT_WORD = /\b(?:not|no|never|neither|nor|lacks?|lacking|limited|unknown|unclear|uncertain(?:ty)?|gaps?|insufficient|few|little)\b/i

// ── The strata, in assignment order, with the number to draw from each ──────
// Every size PROVISIONAL — not ratified. Kyle: at least 60 labeled cases each
// for unsupportable and prescriptive; take every admitted absence.
export const STRATA = [
  { id: 'absence:kept', n: Infinity, test: (s) => s.judged && s.rule === 'admitted-absence' },
  { id: 'absence:text', n: 40, test: (s) => s.judged && isAdmittedAbsence(s.t) },
  { id: 'unsupportable:limit-word', n: 30, test: (s) => s.sort === 'unsupportable' && LIMIT_WORD.test(s.t) },
  { id: 'unsupportable:platitude', n: 20, test: (s) => s.sort === 'unsupportable' && s.rule === 'platitude' },
  { id: 'unsupportable:consequence', n: 30, test: (s) => s.sort === 'unsupportable' && s.rule === 'consequence' },
  { id: 'unsupportable:possibility', n: 30, test: (s) => s.sort === 'unsupportable' && s.rule === 'possibility' },
  { id: 'prescriptive', n: 80, test: (s) => s.sort === 'prescriptive' },
  { id: 'not_a_claim:quotation', n: 30, test: (s) => s.judged && s.rule === 'quotation' },
  { id: 'not_a_claim:definition', n: 20, test: (s) => s.judged && s.rule === 'definition' },
  { id: 'not_a_claim:scope', n: 20, test: (s) => s.judged && s.rule === 'scope' },
  { id: 'leftover:numeric', n: 30, test: (s) => s.sort === 'claim' && isNumericRow(s.t) },
  { id: 'leftover:reference-like', n: 30, test: (s) => s.sort === 'claim' && isReferenceLike(s.t) },
  { id: 'leftover:title-like', n: 30, test: (s) => s.sort === 'claim' && isTitleLike(s.t) },
  { id: 'leftover:long-doc', n: 30, test: (s, doc) => s.sort === 'claim' && doc.judged >= LONG_DOC },
  { id: 'claim', n: 150, test: (s) => s.sort === 'claim' },
  { id: 'dropped:short', n: 15, test: (s) => !s.judged && s.rule === 'short' },
  { id: 'dropped:label', n: 15, test: (s) => !s.judged && s.rule === 'label' },
  { id: 'dropped:low-likelihood', n: 15, test: (s) => !s.judged && s.rule.startsWith('low-likelihood') },
  { id: 'dropped:title-line', n: 10, test: (s) => !s.judged && s.rule === 'title-line' },
  { id: 'dropped:data-row', n: 10, test: (s) => !s.judged && s.rule === 'data-row' },
  { id: 'dropped:caption', n: 10, test: (s) => !s.judged && s.rule === 'caption' },
  { id: 'dropped:other', n: 15, test: (s) => !s.judged },
]
const stratumOf = (s, doc) => STRATA.find((h) => h.test(s, doc))?.id || null
// Pass 1 files written before strata moved to the draw carry an h; it is ignored.

const LABELS = [...SORTS]
const COLUMNS = ['row_id', 'document', 'before', 'sentence', 'after', 'label', 'disclosed_absence', 'notes']
const CSV = join(REVIEW_DIR, 'sort-sample.csv')
const KEY = join(REVIEW_DIR, 'sort-sample.key.json')
const LABELED = join(LABELED_DIR, 'sort-sample.csv')
const RECODE = join(REVIEW_DIR, 'sort-sample-recode.csv')
const RECODE_LABELED = join(LABELED_DIR, 'sort-sample-recode.csv')

function engineCommit() {
  if (process.env.ENGINE_SHA) return process.env.ENGINE_SHA
  try {
    const head = execSync('git rev-parse --short=7 HEAD', { cwd: ROOT, stdio: ['ignore', 'pipe', 'ignore'] }).toString().trim()
    const dirty = execSync('git status --porcelain -- src', { cwd: ROOT, stdio: ['ignore', 'pipe', 'ignore'] }).toString().trim()
    return dirty ? `${head}-dirty` : head
  } catch { return 'unknown' }
}

function gate(text, mode) {
  if (!text.trim()) return 'empty'
  const first = mode === 'upload' ? validateText(text, { path: 'file' }) : validateText(text, { path: mode })
  if (!first.ok && !(mode === 'upload' && first.reason === 'empty')) return first.reason
  const branch = validateText(text)
  return branch.ok ? null : branch.reason
}

function siteRun(text, sourceUrl) {
  const route = routeDocument(text, { sourceUrl })
  const { rubric } = judgmentFor(route.profile.genre.roles, route.judgment.genres)
  return analyze(text, rubric, classifyPosture(text, rubric).posture, { sourceUrl })
}

// ── Pass 1: every sentence, its outcome and its stratum ─────────────────────
async function strata() {
  const engine = engineCommit()
  const [k, n] = arg('shard', '1/1').split('/').map(Number)
  const mine = listDocuments().filter((_, i) => i % n === k - 1)
  mkdirSync(REVIEW_DIR, { recursive: true })
  const file = join(REVIEW_DIR, `sort-strata.shard-${k}.jsonl`)
  const done = new Set(existsSync(file) ? readFileSync(file, 'utf8').trim().split('\n').filter(Boolean).map((l) => JSON.parse(l).id) : [])
  let i = 0
  for (const doc of mine) {
    i++
    if (done.has(doc.id)) continue
    let out = { id: doc.id, engine, status: 'error' }
    try {
      const got = await textOf(doc)
      const refused = got.missing ? 'missing' : gate(got.text, doc.mode)
      if (refused) out = { id: doc.id, engine, status: refused }
      else {
        const result = siteRun(got.text, doc.mode === 'link' ? doc.url : '')
        const all = splitSentences(segmentDocument(got.text).body)
        const info = { judged: result.claims.length }
        const s = [
          ...result.claims.map((c) => ({ k: c.k, judged: true, t: c.text, sort: c.sort, rule: c.sortRule })),
          ...result.sorted.map((d) => ({ k: d.k, judged: false, t: all[d.k], sort: 'not_a_claim', rule: d.rule })),
        ].sort((a, b) => a.k - b.k)
        out = {
          id: doc.id, engine, status: 'ok', textSha: sha(got.text).slice(0, 24), judged: info.judged,
          // A sentence's text is kept once: in ctx, unless the judged text differs
          // (a fused heading stripped off).
          s: s.map((x) => { const { t, ...rest } = x; return { ...rest, ...(t !== all[x.k] ? { t } : {}) } }),
          ctx: all,
        }
      }
    } catch (e) { out.reason = String(e?.stack || e).slice(0, 400) }
    appendFileSync(file, JSON.stringify(out) + '\n')
    if (i % 100 === 0 || out.status === 'error') console.log(`[${k}/${n}] ${i}/${mine.length} ${doc.id} ${out.status}`)
  }
  console.log(`[${k}/${n}] done: ${mine.length}`)
}

function readStrata() {
  const files = readdirSync(REVIEW_DIR).filter((f) => f.startsWith('sort-strata.shard-'))
  if (!files.length) throw new Error('no pass-1 files: run --strata first')
  return files.flatMap((f) => readFileSync(join(REVIEW_DIR, f), 'utf8').trim().split('\n').filter(Boolean).map((l) => JSON.parse(l)))
}

// ── Draw: the seeded sample, the labeling CSV and its key ───────────────────
function draw() {
  const docs = readStrata()
  const engines = [...new Set(docs.map((d) => d.engine))]
  if (engines.length !== 1) throw new Error(`pass-1 files come from more than one engine: ${engines}`)
  const pool = Object.fromEntries(STRATA.map((h) => [h.id, []]))
  // Strata are assigned here, from what pass 1 stored, so a change to a
  // sampling heuristic needs a new draw, not a new pass.
  for (const d of docs) if (d.status === 'ok') for (const s0 of d.s) {
    const s = { ...s0, t: s0.t ?? d.ctx[s0.k] }
    const h = stratumOf(s, { judged: d.judged })
    if (h) pool[h].push({ doc: d, s })
  }
  // Within a stratum, order by a hash of seed, document and sentence index:
  // the same pass-1 files always give the same sample.
  const order = (x) => sha(`${GOLD1_SEED}:${x.doc.id}:${x.s.k}`)
  const picked = []
  const strataOut = {}
  for (const h of STRATA) {
    const all = pool[h.id].map((x) => ({ ...x, o: order(x) })).sort((a, b) => (a.o < b.o ? -1 : 1))
    const take = all.slice(0, Math.min(h.n, all.length))
    strataOut[h.id] = { N: all.length, n: take.length, weight: take.length ? +(all.length / take.length).toFixed(4) : null }
    for (const x of take) picked.push({ ...x, h: h.id })
  }
  // Shuffle for labeling, so strata are not grouped.
  picked.sort((a, b) => (sha(`${GOLD1_SEED}:row:${a.o}`) < sha(`${GOLD1_SEED}:row:${b.o}`) ? -1 : 1))
  const rows = picked.map((x, i) => {
    const ctx = x.doc.ctx
    return {
      row_id: `srt-${String(i + 1).padStart(4, '0')}`, document: x.doc.id.replace(/^aec:/, ''),
      before: x.s.k > 0 ? ctx[x.s.k - 1] : '', sentence: x.s.t, after: x.s.k + 1 < ctx.length ? ctx[x.s.k + 1] : '',
      label: '', disclosed_absence: '', notes: '',
    }
  })
  // The re-code subset: a seeded 20%, chosen now, packeted a week after labeling.
  const recode = rows.map((r) => r.row_id).sort((a, b) => (sha(`${GOLD1_SEED}:recode:${a}`) < sha(`${GOLD1_SEED}:recode:${b}`) ? -1 : 1))
    .slice(0, Math.round(rows.length * RECODE_SHARE)).sort()
  const key = {
    engine: engines[0], seed: GOLD1_SEED, drawn: new Date().toISOString().slice(0, 10),
    documents: docs.filter((d) => d.status === 'ok').length,
    sentences: Object.values(pool).reduce((s, p) => s + p.length, 0),
    longDocuments: docs.filter((d) => d.status === 'ok' && d.judged >= LONG_DOC).map((d) => d.id),
    strata: strataOut, recode,
    rows: Object.fromEntries(picked.map((x, i) => [rows[i].row_id, {
      document: x.doc.id, k: x.s.k, hash: sha(x.s.t).slice(0, 16), judged: x.s.judged, sort: x.s.sort, rule: x.s.rule || null, stratum: x.h,
      weight: strataOut[x.h].weight,
    }])),
  }
  writeFileSync(CSV, toCsv(rows, COLUMNS))
  writeFileSync(KEY, JSON.stringify(key, null, 1) + '\n')
  writeFileSync(join(REVIEW_DIR, 'sort-sample.README.md'), README(rows.length))
  console.log(`gold set 1: ${rows.length} rows from ${key.documents} documents (${key.sentences} sentences), engine ${key.engine}, seed ${GOLD1_SEED}`)
  for (const [h, v] of Object.entries(strataOut)) console.log(`  ${h.padEnd(28)} N ${String(v.N).padStart(7)}  n ${String(v.n).padStart(4)}  weight ${v.weight}`)
  console.log(`→ ${CSV}\n→ ${KEY}\nLabel a copy at ${LABELED}`)
}

const README = (n) => `# Gold set 1: the sentence sort

${n} sentences from the AEC corpus and the benchmark documents. Label a copy of \`sort-sample.csv\` at \`labeled/sort-sample.csv\`. The engine's answer is not in the file, and the rows are shuffled.

**label**: one of

- \`claim\`: a reader could ask "how do you know?" and an answer could exist.
- \`not_a_claim\`: nothing to defend. Headings, captions, axis and chart labels, navigation, definitions, scope statements, quotations attributed to someone else, titles of cited works, table rows.
- \`prescriptive\`: a recommendation: what someone should do.
- \`unsupportable\`: proposition-shaped, but no observation could settle it ("We believe design can change lives." "This may have profound implications."). The test: state the observation that would make the sentence false. If none can be stated, it is unsupportable.
- \`unsure\`: counted, left out of the scores.

**disclosed_absence**: \`yes\` when the sentence admits that evidence which could exist is missing ("we did not test for X", "this has not been measured"). Such a sentence is a claim whose evidence is admitted missing, never unsupportable. Leave blank otherwise.

**notes**: anything; read, never scored.

\`document\` names the report; \`before\` and \`after\` are the sentences around it, as the engine split them. A sentence cut badly by the splitter is labeled for what it is.

After about a week, \`node scripts/sort-gold.mjs --recode\` writes a fifth of these rows again, reshuffled, for intra-coder agreement.
`

// ── Re-code: a fifth of the rows again, a week after labeling ───────────────
function recode() {
  if (!existsSync(LABELED)) throw new Error(`no labeled file at ${LABELED}`)
  const days = (Date.now() - statSync(LABELED).mtimeMs) / 86400000
  if (days < RECODE_WAIT_DAYS && !has('force')) throw new Error(`labeled ${days.toFixed(1)} days ago; the re-code waits ${RECODE_WAIT_DAYS} days`)
  const key = JSON.parse(readFileSync(KEY, 'utf8'))
  const rows = parseCsv(readFileSync(CSV, 'utf8')).filter((r) => key.recode.includes(r.row_id))
    .sort((a, b) => (sha(`${GOLD1_SEED}:again:${a.row_id}`) < sha(`${GOLD1_SEED}:again:${b.row_id}`) ? -1 : 1))
  writeFileSync(RECODE, toCsv(rows.map((r) => ({ ...r, label: '', disclosed_absence: '', notes: '' })), COLUMNS))
  console.log(`re-code: ${rows.length} rows → ${RECODE}; label a copy at ${RECODE_LABELED}`)
}

// ── Gate 2: the sort against Kyle's labels ──────────────────────────────────
const norm = (v) => String(v || '').trim().toLowerCase().replace(/[\s-]+/g, '_')
function score() {
  const key = JSON.parse(readFileSync(KEY, 'utf8'))
  const report = { engine: key.engine, seed: key.seed, labelTier: 'gold', coder: 'Kyle', strata: key.strata }
  const out = join(ROOT, 'checks', 'reports', `sort-gold1-${key.engine}.json`)
  if (!existsSync(LABELED)) {
    report.status = 'pending'
    report.reason = `no labeled file at checks/data/review/labeled/sort-sample.csv`
    writeFileSync(out, JSON.stringify(report, null, 1) + '\n')
    console.log('PENDING gold set 1 — not labeled yet')
    return
  }
  const labeled = parseCsv(readFileSync(LABELED, 'utf8'))
  const items = []
  let unsure = 0, blank = 0, bad = 0
  for (const r of labeled) {
    const k = key.rows[r.row_id]
    const gold = norm(r.label)
    if (!k) { bad++; continue }
    if (!gold) { blank++; continue }
    if (gold === 'unsure') { unsure++; continue }
    if (!LABELS.includes(gold)) { bad++; continue }
    items.push({ row: r.row_id, gold, pred: k.sort, w: k.weight, stratum: k.stratum, disclosed: /^y/i.test(r.disclosed_absence || '') })
  }
  // Never score partway (Kyle): a score seen before the labeling ends can lean on the rest.
  if (blank > 0 && !has('partial')) {
    console.log(`NOT SCORED: ${blank} of ${labeled.length} rows have no label yet. Finish labeling, or pass --partial to score what is there.`)
    return
  }
  report.status = blank ? 'partial' : 'ok'
  report.labeled = items.length
  report.unsure = unsure
  report.blank = blank
  report.unreadable = bad

  // Precision of each engine sort: per stratum (unweighted Wilson) and
  // reweighted to corpus rates (Wilson on the Kish effective n).
  report.precision = {}
  for (const c of LABELS) {
    const mine = items.filter((x) => x.pred === c)
    const perStratum = {}
    for (const h of [...new Set(mine.map((x) => x.stratum))]) {
      const xs = mine.filter((x) => x.stratum === h)
      perStratum[h] = wilson(xs.filter((x) => x.gold === c).length, xs.length)
    }
    report.precision[c] = { corpus: weightedWilson(mine.map((x) => ({ w: x.w, hit: x.gold === c }))), perStratum }
  }
  // Recall of each gold class, reweighted: of the sentences Kyle puts in a
  // class, the share the engine puts there too.
  report.recall = Object.fromEntries(LABELS.map((c) => [c, weightedWilson(items.filter((x) => x.gold === c).map((x) => ({ w: x.w, hit: x.pred === c })))]))
  // Confusion: labeled rows, and estimated corpus counts (sum of weights).
  const blankM = () => Object.fromEntries(LABELS.map((g) => [g, Object.fromEntries(LABELS.map((p) => [p, 0]))]))
  const raw = blankM(), est = blankM()
  for (const x of items) { raw[x.gold][x.pred]++; est[x.gold][x.pred] += x.w }
  for (const g of LABELS) for (const p of LABELS) est[g][p] = Math.round(est[g][p])
  report.confusion = { labeled: raw, corpusEstimate: est, rows: 'gold', columns: 'engine' }
  // The leftover strata: how many of the old filter's leftovers Kyle calls not_a_claim.
  report.leftovers = Object.fromEntries(['leftover:numeric', 'leftover:reference-like', 'leftover:title-like', 'leftover:long-doc'].map((h) => {
    const xs = items.filter((x) => x.stratum === h)
    return [h, { ...wilson(xs.filter((x) => x.gold === 'not_a_claim').length, xs.length), N: key.strata[h]?.N }]
  }))
  // The Gate 2 invariant: nothing Kyle labels disclosed absence is sorted unsupportable.
  const disclosed = items.filter((x) => x.disclosed)
  const broken = disclosed.filter((x) => x.pred === 'unsupportable').map((x) => x.row)
  report.disclosedAbsence = { labeledYes: disclosed.length, sortedUnsupportable: broken.length, rows: broken, holds: broken.length === 0 }
  // Intra-coder agreement, once the re-code is labeled.
  if (existsSync(RECODE_LABELED)) {
    const again = Object.fromEntries(parseCsv(readFileSync(RECODE_LABELED, 'utf8')).map((r) => [r.row_id, norm(r.label)]))
    const first = Object.fromEntries(labeled.map((r) => [r.row_id, norm(r.label)]))
    const units = key.recode.filter((id) => LABELS.includes(first[id]) && LABELS.includes(again[id])).map((id) => [first[id], again[id]])
    report.intraCoder = { ...krippendorffNominal(units), recodeDays: +((statSync(RECODE_LABELED).mtimeMs - statSync(LABELED).mtimeMs) / 86400000).toFixed(1) }
  } else report.intraCoder = { status: 'pending', reason: 'no labeled re-code at checks/data/review/labeled/sort-sample-recode.csv' }
  // Same text, labeled twice in one pass: the sample holds three sentence texts
  // at two positions each. A free consistency check, reported beside the
  // re-code (Kyle), never folded into it: the pairs were not chosen at random.
  const byHash = new Map()
  for (const r of labeled) { const k = key.rows[r.row_id]; if (!k) continue; if (!byHash.has(k.hash)) byHash.set(k.hash, []); byHash.get(k.hash).push({ row: r.row_id, label: norm(r.label), disclosed: /^y/i.test(r.disclosed_absence || '') }) }
  const twice = [...byHash.values()].filter((xs) => xs.length > 1)
  report.sameTextTwice = {
    texts: twice.length,
    agreeOnLabel: twice.filter((xs) => xs.every((x) => x.label === xs[0].label)).length,
    agreeOnDisclosedAbsence: twice.filter((xs) => xs.every((x) => x.disclosed === xs[0].disclosed)).length,
    pairs: twice.map((xs) => xs.map((x) => `${x.row}:${x.label || 'blank'}${x.disclosed ? '+absence' : ''}`)),
  }
  writeFileSync(out, JSON.stringify(report, null, 1) + '\n')
  console.log(`gold set 1 scored: ${items.length} labeled rows → ${out}`)
  for (const c of LABELS) {
    const p = report.precision[c].corpus, r = report.recall[c]
    console.log(`  ${c.padEnd(14)} precision ${p.p} [${p.lo}, ${p.hi}] (${p.labeled})   recall ${r.p} [${r.lo}, ${r.hi}] (${r.labeled})`)
  }
  console.log(`  disclosed absence: ${disclosed.length} labeled yes, ${broken.length} sorted unsupportable → ${broken.length ? 'BROKEN' : 'holds'}`)
  console.log(`  same text labeled twice: ${report.sameTextTwice.agreeOnLabel} of ${report.sameTextTwice.texts} agree`)
}

if (has('strata')) await strata()
else if (has('draw')) draw()
else if (has('recode')) recode()
else if (has('score')) score()
else console.log('usage: --strata --shard k/n | --draw | --score | --recode')
