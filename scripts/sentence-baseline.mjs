// ─────────────────────────────────────────────────────────────────────────────
// Every judged sentence's tier and rung, per corpus document, at one engine
// build: the baseline the claim-unit change set holds itself to (acceptance
// standard 1: no sentence's tier or rung moves; only aggregation changes).
//
//   node scripts/sentence-baseline.mjs --engine <root> --tag <tag> [--shard 1/4] [--only <id>,<id>] [--claimset <dir>] [--evidence <dir>]
//   node scripts/sentence-baseline.mjs --tag <tag> --merge
//   node scripts/sentence-baseline.mjs --compare <tagA>,<tagB>
//
// --engine is the root of the tree whose engine judges (default: this checkout).
// For the 90fa8b3 baseline it is a `git archive 90fa8b3` extracted elsewhere;
// set ENGINE_SHA so the rows name it. The documents, and how each is read, come
// from this checkout's scripts/audit-corpus.mjs (ingestion is unchanged since
// 90fa8b3, so its text cache serves both). Each document runs the site's path
// once (siteRun), with no rubric sweep and no determinism rerun.
//
// Writes checks/data/audit/sentences-<tag>.jsonl (gitignored: no text, but the
// corpus stays out of the public repo): per document its id, status, the text
// hash, and per judged sentence [sha256(text) first 16, tier, rung, flag,
// overreach distance], in document order; from the claim-unit build on, each
// judged sentence's sort and the dropped sentences counted by rule.
//
// --compare reads two tags and lists every document whose sentence list, tier
// or rung differs. Flags are reported but are not the invariant.
// ─────────────────────────────────────────────────────────────────────────────

import { readFileSync, writeFileSync, appendFileSync, readdirSync, existsSync, mkdirSync } from 'node:fs'
import { join, resolve } from 'node:path'
import { pathToFileURL } from 'node:url'
import { execSync } from 'node:child_process'
import { ROOT } from '../checks/lib/corpus.mjs'
import { listDocuments, textOf } from './audit-corpus.mjs'
import { validateText } from '../src/ingest/validateText.js'
import { sha, sentenceRow, compareRows } from '../checks/lib/sentences.mjs'

const arg = (name, dflt = null) => { const i = process.argv.indexOf(`--${name}`); return i < 0 ? dflt : process.argv[i + 1] }
const OUT = join(ROOT, 'checks', 'data', 'audit')

// The site's gates, as scripts/audit-corpus.mjs applies them.
function gate(text, mode) {
  if (!text.trim()) return 'empty'
  const first = mode === 'upload' ? validateText(text, { path: 'file' }) : validateText(text, { path: mode })
  if (!first.ok && !(mode === 'upload' && first.reason === 'empty')) return first.reason
  const branch = validateText(text)
  return branch.ok ? null : branch.reason
}

async function engineAt(root) {
  const at = (p) => import(pathToFileURL(join(root, p)).href)
  const [{ routeDocument }, { judgmentFor }, { classifyPosture }, { analyze }] = await Promise.all([
    at('src/rubrics/route.js'), at('src/rubrics/index.js'), at('src/engine/classifyPosture.js'), at('src/engine/analyze.js'),
  ])
  return (text, sourceUrl) => {
    const route = routeDocument(text, { sourceUrl })
    const { rubric } = judgmentFor(route.profile.genre.roles, route.judgment.genres)
    const cls = classifyPosture(text, rubric)
    return analyze(text, rubric, cls.posture, { sourceUrl })
  }
}

async function run(tag) {
  const root = resolve(arg('engine', ROOT))
  let engine = process.env.ENGINE_SHA || 'unknown'
  if (!process.env.ENGINE_SHA) try { engine = execSync('git rev-parse --short=7 HEAD', { cwd: root, stdio: ['ignore', 'pipe', 'ignore'] }).toString().trim() } catch {}
  const siteRun = await engineAt(root)
  const [k, n] = arg('shard', '1/1').split('/').map(Number)
  const only = arg('only') ? new Set(arg('only').split(',')) : null
  const mine = listDocuments().filter((d) => !only || only.has(d.id)).filter((_, i) => i % n === k - 1)
  mkdirSync(OUT, { recursive: true })
  const file = join(OUT, `sentences-${tag}.shard-${k}.jsonl`)
  const done = new Set(existsSync(file) ? readFileSync(file, 'utf8').trim().split('\n').filter(Boolean).map((l) => JSON.parse(l).id) : [])
  const claimset = arg('claimset') ? resolve(arg('claimset')) : null
  if (claimset) mkdirSync(claimset, { recursive: true })
  const evidenceDir = arg('evidence') ? resolve(arg('evidence')) : null
  if (evidenceDir) mkdirSync(evidenceDir, { recursive: true })
  let lastResult = null
  let i = 0
  for (const doc of mine) {
    i++
    if (done.has(doc.id)) continue
    let out
    try {
      const got = await textOf(doc)
      if (got.missing) out = { id: doc.id, engine, status: 'missing' }
      else {
        const refused = gate(got.text, doc.mode)
        if (refused) out = { id: doc.id, engine, status: refused, textSha: sha(got.text).slice(0, 24) }
        else {
          const result = siteRun(got.text, doc.mode === 'link' ? doc.url : '')
          lastResult = result
          out = {
            id: doc.id, engine, status: 'ok', textSha: sha(got.text).slice(0, 24), claims: result.claims.length,
            s: sentenceRow(result),
            // From the claim-unit build on: each judged sentence's sort, and the
            // dropped sentences counted by rule.
            ...(Array.isArray(result.sorted) ? {
              sorts: result.claims.map((c) => (c.sortRule ? `${c.sort}:${c.sortRule}` : c.sort)),
              dropped: (result.sorted || []).reduce((m, d) => ({ ...m, [d.rule]: (m[d.rule] || 0) + 1 }), {}),
            } : {}),
            // From Part B on: each judged sentence's claim (an index into the
            // document's claims, -1 outside the claim set) and the identity counts.
            ...(Array.isArray(result.units) ? {
              identity: { config: result.identity.config, counts: result.identity.counts },
              claim: (() => { const ix = new Map(result.units.map((u, i) => [u.id, i])); return result.claims.map((c) => (c.claimId ? ix.get(c.claimId) : -1)) })(),
              tierSpread: result.units.filter((u) => u.tierDisagreement).map((u) => [result.units.indexOf(u), u.tierSpread, u.statements]),
            } : {}),
          }
        }
      }
    } catch (e) {
      out = { id: doc.id, engine, status: 'error', reason: String(e?.stack || e).slice(0, 400) }
    }
    appendFileSync(file, JSON.stringify(out) + '\n')
    // --claimset <dir>: the claim set's text, for I4 in the research repo (its data/ is gitignored).
    if (claimset && out.status === 'ok' && lastResult?.units) {
      const ix = new Map(lastResult.units.map((u, i) => [u.id, i]))
      appendFileSync(join(claimset, `claimset-${tag}.shard-${k}.jsonl`), JSON.stringify({
        id: doc.id, textSha: out.textSha, config: lastResult.identity.config,
        s: lastResult.claims.map((c, i) => [i, c.k, c.claimId ? ix.get(c.claimId) : -1, c.sort, c.text]).filter((x) => x[2] >= 0),
      }) + '\n')
    }
    // --evidence <dir>: per claim-set sentence, by sentence index k, whether its
    // evidence has an external citation (marker, footnote, hyperlink or source
    // caption, linkEvidence's "external"), any link at all, and its flag. No text.
    if (evidenceDir && out.status === 'ok' && lastResult?.units) {
      const external = (c) => (c.evidence?.links || []).some((l) => ['marker', 'hyperlink', 'footnote'].includes(l.basis) || (l.basis === 'caption' && l.target?.kind === 'source'))
      appendFileSync(join(evidenceDir, `claim-evidence-${tag}.shard-${k}.jsonl`), JSON.stringify({
        id: doc.id, textSha: out.textSha,
        e: lastResult.claims.filter((c) => c.claimId).map((c) => [c.k, external(c) ? 1 : 0, c.evidence?.status === 'unlinked' ? 0 : 1, c.flag || null]),
      }) + '\n')
    }
    lastResult = null
    if (i % 100 === 0 || out.status === 'error') console.log(`[${k}/${n}] ${i}/${mine.length} ${doc.id} ${out.status}`)
  }
  console.log(`[${k}/${n}] done: ${mine.length}`)
}

function merge(tag) {
  const rows = readdirSync(OUT).filter((f) => f.startsWith(`sentences-${tag}.shard-`))
    .flatMap((f) => readFileSync(join(OUT, f), 'utf8').trim().split('\n').filter(Boolean).map((l) => JSON.parse(l)))
  const order = new Map(listDocuments().map((d, i) => [d.id, i]))
  rows.sort((a, b) => order.get(a.id) - order.get(b.id))
  writeFileSync(join(OUT, `sentences-${tag}.jsonl`), rows.map((r) => JSON.stringify(r)).join('\n') + '\n')
  const st = {}
  for (const r of rows) st[r.status] = (st[r.status] || 0) + 1
  console.log(`${rows.length} rows`, st, `${rows.reduce((a, r) => a + (r.claims || 0), 0)} judged sentences`)
}

function load(tag) {
  return new Map(readFileSync(join(OUT, `sentences-${tag}.jsonl`), 'utf8').trim().split('\n').map((l) => JSON.parse(l)).map((r) => [r.id, r]))
}

function compare(tags) {
  const [ta, tb] = tags.split(',')
  const A = load(ta)
  const B = load(tb)
  const tally = {}
  const bad = []
  let sentences = 0
  for (const [id, a] of A) {
    const b = B.get(id)
    if (!b) { tally.missing = (tally.missing || 0) + 1; bad.push({ id, kind: 'missing' }); continue }
    sentences += a.claims || 0
    const d = compareRows(a, b)
    const kind = d ? d.kind : 'same'
    tally[kind] = (tally[kind] || 0) + 1
    if (d && d.kind !== 'flag-only') bad.push({ id, ...d })
  }
  console.log(JSON.stringify({ a: ta, b: tb, documents: A.size, sentences, tally }, null, 1))
  for (const x of bad.slice(0, 40)) console.log(JSON.stringify(x))
  if (bad.length) process.exitCode = 1
}

if (arg('compare')) compare(arg('compare'))
else if (process.argv.includes('--merge')) merge(arg('tag'))
else await run(arg('tag', 'run'))
