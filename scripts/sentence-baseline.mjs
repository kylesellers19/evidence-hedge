// ─────────────────────────────────────────────────────────────────────────────
// Every judged sentence's tier and rung, per corpus document, at one engine
// build: the baseline the claim-unit change set holds itself to (acceptance
// standard 1: no sentence's tier or rung moves; only aggregation changes).
//
//   node scripts/sentence-baseline.mjs --engine <root> --tag <tag> [--shard 1/4] [--only <id>,<id>] [--claimset <dir>] [--evidence <dir>] [--argument]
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
// --argument (Parts C, D and F) also writes argument-<tag>.shard-k.jsonl beside
// the sentence rows: per document its words, the legacy score and flag rate,
// salience's counts, the argument under both rules, the background, the
// single-statement consistency count, and the disclosed-method ladder
// (checks/lib/disclosed-ladder.mjs, read from the engine root) at both reaches.
// No text: claims are named by rank and sentence index. The disclosed-method
// ladder only with --ladder (closed by Kyle, Dec. 19).
//
// --structure (evidence-detection Part 0) adds each document's claim-structure
// shape (src/engine/claims/structure.js, read from the engine root) to its
// argument row: depth, branching and leaf ratio. Measurement only.
//
// --corpus peer runs the peer-reviewed partition (scripts/peer-fetch.mjs);
// --sort-off runs with every judged sentence in the claim set as a claim
// (analyze's options.sortOff, the sort's consequence test). Neither is the app.
//
// --union (given-claims Phase 1, Part A0) writes union-<tag>.shard-k.jsonl
// beside the sentence rows: per document, every claim's evidence union
// (claims/argument.js, evidenceUnion: best rung, the link type that produced
// it, every link type, citation count, independence, the rank each link class
// reaches alone) with its salience place and canonical sentence. No text.
//
// --corpus press runs the firm announcements in checks/data/press (read as
// scripts/press-validate.mjs reads them: the saved text, no gate, no address).
//
// --compare reads two tags and lists every document whose sentence list, tier
// or rung differs. Flags are reported but are not the invariant.
// ─────────────────────────────────────────────────────────────────────────────

import { readFileSync, writeFileSync, appendFileSync, readdirSync, existsSync, mkdirSync } from 'node:fs'
import { join, resolve } from 'node:path'
import { pathToFileURL } from 'node:url'
import { execSync } from 'node:child_process'
import { ROOT } from '../checks/lib/corpus.mjs'
import { listDocuments, listPeerDocuments, textOf } from './audit-corpus.mjs'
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

// --corpus peer reads the peer-reviewed partition (scripts/peer-fetch.mjs) instead of the audit corpus.
const corpusDocs = () => (arg('corpus') === 'peer' ? listPeerDocuments() : arg('corpus') === 'press' ? listPressDocuments() : listDocuments())
// The firm announcements (scripts/press-validate.mjs): reachable ones only.
function listPressDocuments() {
  const file = join(ROOT, 'checks', 'data', 'press', 'manifest.json')
  if (!existsSync(file)) return []
  return JSON.parse(readFileSync(file, 'utf8')).filter((m) => m.http === '200' && m.words).map((m) => ({ id: `press:${m.report}`, corpus: 'press', mode: 'press', report: m.report, url: m.url, txt: join(ROOT, m.file) }))
}
// --sort-off: every judged sentence in the claim set as a claim (the sort's consequence test).
const engineOptions = {
  ...(process.argv.includes('--sort-off') ? { sortOff: true } : {}),
  // --in-document-step N: the rungs an interpretation sits below the own-result rung (evidence-detection Part 1's second variant).
  ...(arg('in-document-step') != null ? { inDocumentStep: Number(arg('in-document-step')) } : {}),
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
    const result = analyze(text, rubric, cls.posture, { sourceUrl, ...engineOptions })
    // The standard it was held to, for the harness's rows (not the engine's result).
    Object.defineProperty(result, 'rubricId', { value: rubric.id, enumerable: false })
    Object.defineProperty(result, 'rubricLadder', { value: rubric.ladder, enumerable: false })
    return result
  }
}

async function run(tag) {
  const root = resolve(arg('engine', ROOT))
  let engine = process.env.ENGINE_SHA || 'unknown'
  if (!process.env.ENGINE_SHA) try { engine = execSync('git rev-parse --short=7 HEAD', { cwd: root, stdio: ['ignore', 'pipe', 'ignore'] }).toString().trim() } catch {}
  const siteRun = await engineAt(root)
  const [k, n] = arg('shard', '1/1').split('/').map(Number)
  const only = arg('only') ? new Set(arg('only').split(',')) : null
  const mine = corpusDocs().filter((d) => !only || only.has(d.id)).filter((_, i) => i % n === k - 1)
  mkdirSync(OUT, { recursive: true })
  const file = join(OUT, `sentences-${tag}.shard-${k}.jsonl`)
  const done = new Set(existsSync(file) ? readFileSync(file, 'utf8').trim().split('\n').filter(Boolean).map((l) => JSON.parse(l).id) : [])
  const claimset = arg('claimset') ? resolve(arg('claimset')) : null
  if (claimset) mkdirSync(claimset, { recursive: true })
  const evidenceDir = arg('evidence') ? resolve(arg('evidence')) : null
  if (evidenceDir) mkdirSync(evidenceDir, { recursive: true })
  const wantArgument = process.argv.includes('--argument')
  const union = process.argv.includes('--union') ? await import(pathToFileURL(join(root, 'src/engine/claims/argument.js')).href) : null
  const ladder = wantArgument && process.argv.includes('--ladder') ? await import(pathToFileURL(join(root, 'checks/lib/disclosed-ladder.mjs')).href) : null
  const structure = wantArgument && process.argv.includes('--structure') ? await structureAt(root) : null
  let lastResult = null
  let lastText = null
  let i = 0
  for (const doc of mine) {
    i++
    if (done.has(doc.id)) continue
    let out
    try {
      const got = doc.mode === 'press' ? (existsSync(doc.txt) ? { text: readFileSync(doc.txt, 'utf8') } : { missing: true }) : await textOf(doc)
      if (got.missing) out = { id: doc.id, engine, status: 'missing' }
      else {
        const refused = doc.mode === 'press' ? null : gate(got.text, doc.mode)
        if (refused) out = { id: doc.id, engine, status: refused, textSha: sha(got.text).slice(0, 24) }
        else {
          const result = siteRun(got.text, doc.mode === 'link' ? doc.url : '')
          lastResult = result
          lastText = got.text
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
    if (union && out.status === 'ok' && lastResult?.units) {
      appendFileSync(join(OUT, `union-${tag}.shard-${k}.jsonl`), JSON.stringify(unionRow(doc, out, lastResult, union)) + '\n')
    }
    if (wantArgument && out.status === 'ok' && lastResult?.argument) {
      const row = argumentRow(doc, out, lastResult, lastText, ladder)
      if (structure) row.structure = structure(lastResult, lastText)
      appendFileSync(join(OUT, `argument-${tag}.shard-${k}.jsonl`), JSON.stringify(row) + '\n')
    }
    lastResult = null
    lastText = null
    if (i % 100 === 0 || out.status === 'error') console.log(`[${k}/${n}] ${i}/${mine.length} ${doc.id} ${out.status}`)
  }
  console.log(`[${k}/${n}] done: ${mine.length}`)
}

// The claim structure's shape (Part 0), at the engine root: the body as analyze
// segments it, its layout, and the result's claim set and key claims.
async function structureAt(root) {
  const at = (p) => import(pathToFileURL(join(root, p)).href)
  const [{ segmentDocument }, { documentLayout }, { documentStructure }] = await Promise.all([
    at('src/engine/measure/segment.js'), at('src/engine/attribution.js'), at('src/engine/claims/structure.js'),
  ])
  return (r, text) => {
    const { body } = segmentDocument(text)
    const input = { claims: r.claims, units: r.units, salience: r.salience, layout: documentLayout(body) }
    const brief = (x) => ({ depth: x.depth, meanDepth: x.meanDepth, branchingShare: x.branchingShare, leafRatio: x.leafRatio })
    // Diagnostics (added after Part 0's first reading): numbering ignored, and connectives alone.
    return { ...documentStructure(input), variants: { flatHeadings: brief(documentStructure(input, { numbered: false })), connectivesOnly: brief(documentStructure(input, { headings: false })) } }
  }
}

// One document's argument, compactly, with no text (see --argument above).
function argumentRow(doc, out, r, text, ladder) {
  const a = r.argument
  const ranked = new Map(r.salience.ranked.map((u) => [u.id, u]))
  const compact = (arg) => (arg.eligible
    ? { s: arg.share.supported, n: arg.share.keyClaims ?? arg.share.of, ...(arg.share.adviceNoStudy != null ? { a: arg.share.adviceNoStudy } : {}), ...(arg.weakest ? { steps: arg.weakest.steps, weakest: arg.weakest.rank } : arg.grade ? { grade: arg.grade.level, steps: arg.grade.weakestSteps, weakest: arg.grade.weakest.rank } : {}) }
    : { eligible: false })
  const alt = (reach) => { const d = ladder.disclosedArgument(text, r, { reach }); return { ...compact(d.argument), lifted: d.lifted } }
  const narrow = ladder ? ladder.disclosedArgument(text, r, { reach: 'narrow' }) : null
  return {
    id: doc.id, textSha: out.textSha, engine: out.engine, rubric: r.rubricId ?? null, posture: typeof r.posture === 'string' ? r.posture : r.posture?.posture ?? null,
    provenance: r.profile?.provenance?.kind ?? null, gated: (r.signals || []).some((x) => x.gate),
    words: (text.match(/\S+/g) || []).length, judged: r.claims.length, units: r.units.length,
    legacy: { score: r.documentScore?.score ?? null, flagged: r.summary.flaggedClaims, flagRate: r.claims.length ? r.summary.flaggedClaims / r.claims.length : null },
    salience: { config: r.salience.config, ...r.salience.counts, sections: r.salience.sections.map((x) => `${x.kind}:${x.how}`) },
    // The study the document reports (profile design), for the advice-with-no-study split.
    design: r.profile?.design ? { design: r.profile.design.design, inherited: !!r.profile.design.inherited } : null,
    argument: compact(a),
    key: a.eligible ? a.keyClaims.map((c) => {
      const u = ranked.get(c.id)
      return [c.rank, c.score, c.supported ? 1 : 0, c.tierWeight, c.rungRank, c.ceiling, c.overreach, c.exempt ? 1 : 0, c.filled ? 1 : 0, c.statements, u.parts.function, u.parts.positions.join('+'), c.evidenceClear ? 1 : 0, c.designClear ? 1 : 0, c.sort, u.parts.titleTerm ? 1 : 0, ...(c.outcome ? [c.outcome] : [])]
    }) : [],
    background: r.background,
    // From evidence-detection Part 1: the claim set's statements by the tie that gave them an in-document rung.
    ...(r.claims.some((c) => 'inDocumentBasis' in c) ? { inDocument: r.claims.filter((c) => c.claimId && c.inDocumentBasis).reduce((m, c) => ({ ...m, [c.inDocumentBasis]: (m[c.inDocumentBasis] || 0) + 1 }), {}) } : {}),
    consistency: { singletons: a.consistency.singletons, disagree: a.consistency.disagree },
    ...(narrow ? { disclosed: { items: narrow.items, shown: narrow.shown, lift: narrow.lift, narrow: { ...compact(narrow.argument), lifted: narrow.lifted }, wide: alt('wide') } } : {}),
    // Each key claim's canonical sentence index, so two runs' key claims can be compared (the sort-off test).
    keyK: a.eligible ? a.keyClaims.map((c) => c.canonical) : [],
  }
}
// Every claim's evidence union (--union, given-claims Part A0), with no text:
// one row per identity unit, in result.units order (the index the sentence
// rows' claim array points at). Fields: UNION_FIELDS.
function unionRow(doc, out, r, { evidenceUnion, UNION }) {
  const publisher = r.profile?.provenance?.publisher || []
  const unions = evidenceUnion(r.units, r.claims, { ladder: r.rubricLadder, publisher })
  const place = new Map(r.salience.ranked.map((x, i) => [x.id, [i, x.score, x.key ? 1 : 0, x.parts?.function ?? null]]))
  const byK = new Map(r.claims.map((c) => [c.k, c]))
  return {
    id: doc.id, textSha: out.textSha, engine: out.engine, union: UNION.version, rubric: r.rubricId ?? null,
    provenance: r.profile?.provenance?.kind ?? null, publisherNamed: publisher.length > 0,
    u: r.units.map((u, i) => {
      const e = unions.get(u.id)
      const [rank, score, key, fn] = place.get(u.id) || [null, null, 0, null]
      const tierWeight = Math.max(...u.members.map((m) => byK.get(m.k)?.tier?.weight ?? -1))
      return [i, u.sort, u.statements, u.canonical, sha(byK.get(u.canonical)?.text || '').slice(0, 16), e.rungRank, e.producer, e.types.join('|'), e.citations, e.proximity, e.independent ? 1 : 0,
        e.reach.resolved, e.reach.unresolved, e.reach.proximity, e.reach.speaker, e.reach.ownStudy, e.reach.keyword, e.reachIndependent.resolved, e.reachIndependent.proximity,
        rank, score, key, fn, tierWeight, e.cites.resolved, e.cites.unresolved, e.cites.ownSite]
    }),
  }
}
const UNION_FIELDS = ['unit', 'sort', 'statements', 'canonicalK', 'canonicalHash', 'rungRank', 'producer', 'types', 'citations', 'proximity', 'independent',
  'reachResolved', 'reachUnresolved', 'reachProximity', 'reachSpeaker', 'reachOwnStudy', 'reachKeyword', 'reachIndependentResolved', 'reachIndependentProximity',
  'salienceRank', 'salienceScore', 'key', 'function', 'tierWeight', 'citesResolved', 'citesUnresolved', 'citesOwnSite']
export { UNION_FIELDS }

const KEY_FIELDS = ['rank', 'score', 'supported', 'tierWeight', 'rungRank', 'ceiling', 'overreach', 'exempt', 'filled', 'statements', 'function', 'positions', 'evidenceClear', 'designClear', 'sort', 'titleTerm', 'outcome']
export { KEY_FIELDS }

function merge(tag) {
  const rows = readdirSync(OUT).filter((f) => f.startsWith(`sentences-${tag}.shard-`))
    .flatMap((f) => readFileSync(join(OUT, f), 'utf8').trim().split('\n').filter(Boolean).map((l) => JSON.parse(l)))
  const order = new Map(corpusDocs().map((d, i) => [d.id, i]))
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
