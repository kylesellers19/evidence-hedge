// ─────────────────────────────────────────────────────────────────────────────
// Design ceilings, Part A: is the severity finding a fact about peer papers or
// an artifact of how evidence is attached? Measurement only: it reads the
// engine's result and changes no linking code. Definitions and the decision
// rule are D2 to D4 in docs/design-ceilings/SESSION_LOG.md, written before
// the first run.
//
//   node scripts/support-links.mjs --tag <tag> [--shard 1/5] [--corpus peer] [--only <id>,<id>]
//   node scripts/support-links.mjs --read <aec-tag>,<peer-tag>
//
// Writes checks/data/audit/support-links-<tag>.shard-k.jsonl (gitignored; no
// text). --read writes checks/reports/design-ceilings/partA-support.json.
// ─────────────────────────────────────────────────────────────────────────────

import { readFileSync, writeFileSync, appendFileSync, readdirSync, existsSync, mkdirSync } from 'node:fs'
import { join } from 'node:path'
import { execSync } from 'node:child_process'
import { ROOT } from '../checks/lib/corpus.mjs'
import { listDocuments, listPeerDocuments, textOf, siteRun } from './audit-corpus.mjs'
import { validateText } from '../src/ingest/validateText.js'
import { parseReferences } from '../src/engine/references.js'
import { SUPERSCRIPT_MARKER, fromSuperscript } from '../src/engine/lexicons/linkage.js'
import { claimEvidenceOf, failingClaims } from '../src/components/results/topLineCandidates.js'
import { sha } from '../checks/lib/sentences.mjs'

const arg = (name, dflt = null) => { const i = process.argv.indexOf(`--${name}`); return i < 0 ? dflt : process.argv[i + 1] }
const OUT = join(ROOT, 'checks', 'data', 'audit')
const REPORTS = join(ROOT, 'checks', 'reports', 'design-ceilings')
const SEED = 20261220

// ── numeral markers, by form (D2) ────────────────────────────────────────────
const BRACKET = /\[(\d{1,3}(?:\s*[,–-]\s*\d{1,3})*)\]/g
const PAREN = /(?<=\p{L}|[%)\]”"’.])\s?\((\d{1,3}(?:\s*[–-]\s*\d{1,3}|(?:\s*,\s*\d{1,3})+)?)\)(?=\s*[.,;:]|\s*$)/gu
// A superscript ingest did not raise: digits glued to a word of three letters
// or more, or to a stop, before a space or the end ("buildings.12 The").
const GLUED = /(?:(?<=\p{Ll}{3})|(?<=[.,;:)\]”"’%]))(\d{1,3}(?:[,–-]\d{1,3})*)(?=\s|$)/gu
const NOT_A_CITE = /\b(?:fig(?:ure)?s?|tables?|eqs?|equations?|sections?|chapters?|steps?|pages?|pp?|no|n|phase|stage|level|scenario|appendix)\.?\s*$/i
const numbers = (inner) => inner.split(',').flatMap((p) => {
  const r = p.match(/(\d+)\s*[–-]\s*(\d+)/)
  if (r) { const out = []; for (let n = Number(r[1]); n <= Number(r[2]) && out.length < 30; n++) out.push(n); return out }
  return /\d/.test(p) ? [Number(p.trim())] : []
}).filter((n) => n >= 1 && n <= 400)

function markersOf(text) {
  const t = String(text || '')
  const out = { unicode: [], bracket: [], paren: [], glued: [] }
  for (const m of t.matchAll(SUPERSCRIPT_MARKER)) out.unicode.push(...numbers(fromSuperscript(m[0])))
  for (const m of t.matchAll(BRACKET)) out.bracket.push(...numbers(m[1]))
  for (const m of t.matchAll(PAREN)) if (!NOT_A_CITE.test(t.slice(Math.max(0, m.index - 16), m.index))) out.paren.push(...numbers(m[1]))
  for (const m of t.matchAll(GLUED)) out.glued.push(...numbers(m[1]))
  return out
}

// ── the reference list as it sits in the text (D2, reading b) ────────────────
const LIST_HEADING = /(?:^|\n)[ \t]*(?:\d{1,2}\.?[ \t]+)?(references?|reference list|bibliography|works cited|literature cited|cited literature|notes|end ?notes|footnotes)[ \t]*:?[ \t]*(?=\n)/gi
function textList(text) {
  let at = -1
  for (const m of text.matchAll(LIST_HEADING)) at = m.index + m[0].length
  if (at < 0) return null
  const region = text.slice(at)
  const lineStart = new Set(), run = new Set()
  for (const m of region.matchAll(/(?:^|\n)[ \t]*\[?(\d{1,3})[\].)]?[ \t]+\S/g)) lineStart.add(Number(m[1]))
  for (const m of region.matchAll(/(?:^|[\s.])\[?(\d{1,3})[\].][ \t]+[A-Z\p{Lu}]/gu)) run.add(Number(m[1]))
  return { lineStart, any: new Set([...lineStart, ...run]) }
}

// ── one document ─────────────────────────────────────────────────────────────
function gate(text, mode) {
  if (!text.trim()) return 'empty'
  const first = mode === 'upload' ? validateText(text, { path: 'file' }) : validateText(text, { path: mode })
  if (!first.ok && !(mode === 'upload' && first.reason === 'empty')) return first.reason
  const branch = validateText(text)
  return branch.ok ? null : branch.reason
}

const PRIMARY = ['own-study', 'marker', 'footnote', 'hyperlink', 'caption', 'speaker', 'proximity']

function measure(doc, text) {
  const { rubric, result: r } = siteRun(text, doc.mode === 'link' ? doc.url : '')
  const bottom = Math.min(...rubric.ladder.map((x) => x.rank))
  const byK = new Map(r.claims.map((c) => [c.k, c]))
  const entries = parseReferences((r.references || []).map((x) => x.text))
  const engineNums = new Set(entries.map((e) => e.number).filter((n) => n != null))
  const tl = textList(text)

  const unitRead = (u) => {
    const ms = u.members.map((m) => byK.get(m.k)).filter(Boolean)
    const bases = new Set()
    let resolved = 0, unresolved = 0
    for (const c of ms) {
      for (const l of c.evidence?.links || []) {
        if (l.target?.kind === 'own-study' || l.basis === 'section-scope') bases.add('own-study')
        else bases.add(l.basis)
        if (l.basis === 'marker') l.target?.kind === 'reference' ? resolved++ : unresolved++
      }
      if (c.inDocument) bases.add('own-study')
    }
    const supported = ms.some((c) => (c.rung?.rank ?? 0) > bottom)
    const linked = ms.some((c) => c.evidence && c.evidence.status !== 'unlinked')
    const mk = { unicode: [], bracket: [], paren: [], glued: [] }
    for (const c of ms) { const x = markersOf(c.text); for (const f in mk) mk[f].push(...x[f]) }
    const forms = Object.keys(mk).filter((f) => mk[f].length)
    const nums = [...new Set(Object.values(mk).flat())]
    const matchEngine = nums.some((n) => engineNums.has(n))
    const matchText = !!tl && nums.some((n) => tl.any.has(n))
    const matchTextStrict = !!tl && nums.some((n) => tl.lineStart.has(n))
    const canon = byK.get(u.canonical) || ms[0]
    return {
      supported, linked, bases: [...bases], primary: PRIMARY.find((b) => bases.has(b)) || null,
      forms, matchEngine, matchText, matchTextStrict, resolved, unresolved,
      fn: canon?.function || null, sort: canon?.sort || null, attr: canon?.attribution?.label || null,
    }
  }

  const ranked = r.salience?.ranked || []
  const unitOf = new Map(r.units.map((u) => [u.id, u]))
  const key = ranked.filter((x) => x.key).map((x) => ({ rank: x.rank, ...unitRead(unitOf.get(x.id)) }))

  // Every claim, as counts only.
  let all = 0, allSupported = 0, allUnsupMarked = 0, allUnsupMatched = 0
  for (const u of r.units) {
    const x = unitRead(u)
    if (x.fn === 'method') continue
    all++
    if (x.supported) allSupported++
    else if (x.forms.length) { allUnsupMarked++; if (x.matchText) allUnsupMatched++ }
  }

  // D4: the serious failing claims, and which leg made each large.
  const ev = claimEvidenceOf(r, rubric)
  const failing = failingClaims(r, rubric, ev)
  const serious = failing.filter((f) => f.level === 'serious').map((f) => {
    const u = unitOf.get(f.id)
    const ms = u.members.map((m) => byK.get(m.k)).filter((c) => c?.severity?.level === 'serious')
    const legs = new Set()
    for (const c of ms) {
      const ex = c.explanation
      const steps = ex && ex.tierAsserted && typeof ex.ceiling === 'number' ? ex.tierAsserted.weight - ex.ceiling : 0
      if (steps >= 2) legs.add(c.rung?.rank > bottom ? 'steps-over-a-rung' : 'steps-over-unsourced')
      if ((c.overreach?.distance || 0) >= 2) legs.add('design-overreach')
      if (c.severity.cause) legs.add('causal-citing-nothing')
    }
    const x = unitRead(u)
    return { key: f.key, legs: [...legs], supported: x.supported, forms: x.forms, matchText: x.matchText }
  })

  // Document-wide marker counts, every claim-set statement.
  const docForms = { unicode: 0, bracket: 0, paren: 0, glued: 0 }
  for (const c of r.claims) { const x = markersOf(c.text); for (const f in docForms) if (x[f].length) docForms[f]++ }

  return {
    rubric: rubric.id, base: rubric.base || rubric.id, eligible: !!r.argument?.eligible,
    refs: { engine: entries.length, numbered: engineNums.size, textList: tl ? tl.any.size : null, textListStrict: tl ? tl.lineStart.size : null },
    docForms, key, all: { claims: all, supported: allSupported, unsupMarked: allUnsupMarked, unsupMatched: allUnsupMatched },
    failing: failing.length, serious,
  }
}

async function run(tag) {
  let engine = 'unknown'
  try { engine = execSync('git rev-parse --short=7 HEAD', { cwd: ROOT, stdio: ['ignore', 'pipe', 'ignore'] }).toString().trim() } catch {}
  try { if (execSync('git status --porcelain src', { cwd: ROOT }).toString().trim()) engine += '-dirty' } catch {}
  const [k, n] = arg('shard', '1/1').split('/').map(Number)
  const only = arg('only') ? new Set(arg('only').split(',')) : null
  const docs = (arg('corpus') === 'peer' ? listPeerDocuments() : listDocuments()).filter((d) => !only || only.has(d.id)).filter((_, i) => i % n === k - 1)
  mkdirSync(OUT, { recursive: true })
  const file = join(OUT, `support-links-${tag}.shard-${k}.jsonl`)
  const done = new Set(existsSync(file) ? readFileSync(file, 'utf8').trim().split('\n').filter(Boolean).map((l) => JSON.parse(l).id) : [])
  let i = 0
  for (const doc of docs) {
    i++
    if (done.has(doc.id)) continue
    let out
    try {
      const got = await textOf(doc)
      if (got.missing) out = { id: doc.id, engine, status: 'missing' }
      else {
        const refused = gate(got.text, doc.mode)
        out = refused ? { id: doc.id, engine, status: refused }
          : { id: doc.id, corpus: doc.corpus, mode: doc.mode, engine, status: 'ok', textSha: sha(got.text).slice(0, 24), ...measure(doc, got.text) }
      }
    } catch (e) { out = { id: doc.id, engine, status: 'error', reason: String(e?.stack || e).slice(0, 400) } }
    appendFileSync(file, JSON.stringify(out) + '\n')
    if (i % 100 === 0 || out.status === 'error') console.log(`[${k}/${n}] ${i}/${docs.length} ${doc.id} ${out.status}`)
  }
  console.log(`[${k}/${n}] done: ${docs.length}`)
}

// ── reading ──────────────────────────────────────────────────────────────────
const r4 = (x) => (x == null || Number.isNaN(x) ? null : Math.round(x * 10000) / 10000)
export function wilson(k, n, z = 1.96) {
  if (!n) return [null, null]
  const p = k / n, d = 1 + z * z / n, c = p + z * z / (2 * n), h = z * Math.sqrt(p * (1 - p) / n + z * z / (4 * n * n))
  return [r4((c - h) / d), r4((c + h) / d)]
}
export function mulberry32(a) { return () => { a |= 0; a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296 } }

function rowsOf(tag) {
  const files = readdirSync(OUT).filter((f) => f.startsWith(`support-links-${tag}.shard-`))
  return files.flatMap((f) => readFileSync(join(OUT, f), 'utf8').trim().split('\n').filter(Boolean).map((l) => JSON.parse(l)))
}

function side(rows) {
  const docs = rows.filter((d) => d.status === 'ok' && d.eligible && d.key.length)
  const keys = docs.flatMap((d) => d.key)
  const n = keys.length
  const unsup = keys.filter((k) => !k.supported)
  const share = (xs, f) => { const k = xs.filter(f).length; return { k, n: xs.length, share: r4(xs.length ? k / xs.length : null), ci: wilson(k, xs.length) } }
  const byBasis = {}
  for (const b of PRIMARY) byBasis[b] = share(keys, (k) => k.bases.includes(b))
  const byPrimary = {}
  for (const b of [...PRIMARY, null]) byPrimary[b ?? 'none'] = keys.filter((k) => k.primary === b).length
  const forms = {}
  for (const f of ['unicode', 'bracket', 'paren', 'glued']) forms[f] = unsup.filter((k) => k.forms.includes(f)).length
  const marked = unsup.filter((k) => k.forms.length)
  const resolved = keys.reduce((m, k) => m + k.resolved, 0), unresolved = keys.reduce((m, k) => m + k.unresolved, 0)
  const docsWithSerious = docs.filter((d) => d.serious.length)
  const legs = {}
  for (const d of docs) for (const s of d.serious) for (const l of s.legs) legs[l] = (legs[l] || 0) + 1
  const seriousAll = docs.flatMap((d) => d.serious)
  return {
    documents: docs.length, keyClaims: n,
    supported: share(keys, (k) => k.supported), linked: share(keys, (k) => k.linked), unsupported: share(keys, (k) => !k.supported),
    byBasis, byPrimary,
    unsupportedKey: {
      count: unsup.length,
      withNumeral: share(unsup, (k) => k.forms.length > 0), byForm: forms,
      numeralWithEngineEntry: share(unsup, (k) => k.forms.length && k.matchEngine),
      numeralWithTextEntry: share(unsup, (k) => k.forms.length && k.matchText),
      numeralWithTextEntryStrict: share(unsup, (k) => k.forms.length && k.matchTextStrict),
      byFunction: unsup.reduce((m, k) => { m[k.fn] = (m[k.fn] || 0) + 1; return m }, {}),
      byAttribution: unsup.reduce((m, k) => { m[k.attr] = (m[k.attr] || 0) + 1; return m }, {}),
    },
    markerLinks: { resolved, unresolved, resolvedShare: r4(resolved + unresolved ? resolved / (resolved + unresolved) : null) },
    referenceLists: {
      engineNumbered: docs.filter((d) => d.refs.numbered > 0).length,
      engineAny: docs.filter((d) => d.refs.engine > 0).length,
      textHeading: docs.filter((d) => d.refs.textList != null).length,
      statementsWithForm: ['unicode', 'bracket', 'paren', 'glued'].reduce((m, f) => { m[f] = docs.filter((d) => d.docForms[f] > 0).length; return m }, {}),
    },
    allClaims: {
      claims: docs.reduce((m, d) => m + d.all.claims, 0), supported: docs.reduce((m, d) => m + d.all.supported, 0),
      unsupMarked: docs.reduce((m, d) => m + d.all.unsupMarked, 0), unsupMatched: docs.reduce((m, d) => m + d.all.unsupMatched, 0),
    },
    severity: {
      documentsWithSerious: share(docs, (d) => d.serious.length > 0),
      seriousClaims: seriousAll.length, legs,
      seriousUnsupported: share(seriousAll, (s) => !s.supported),
      seriousUnsupportedMatchable: share(seriousAll, (s) => !s.supported && s.forms.length && s.matchText),
      // The documents whose every serious claim is unsupported and matchable: the
      // ones a linker able to follow the marker could move off "serious".
      documentsSeriousOnlyByMatchable: docsWithSerious.filter((d) => d.serious.every((s) => !s.supported && s.forms.length && s.matchText)).length,
    },
  }
}

function bootstrapDiff(aDocs, pDocs, reps = 2000) {
  const rnd = mulberry32(SEED)
  const stat = (docs) => { let u = 0, n = 0; for (const d of docs) { n += d.key.length; u += d.key.filter((k) => !k.supported).length } return n ? u / n : 0 }
  const pick = (docs) => Array.from({ length: docs.length }, () => docs[Math.floor(rnd() * docs.length)])
  const diffs = []
  for (let i = 0; i < reps; i++) diffs.push(stat(pick(pDocs)) - stat(pick(aDocs)))
  diffs.sort((x, y) => x - y)
  return { point: r4(stat(pDocs) - stat(aDocs)), ci: [r4(diffs[Math.floor(0.025 * reps)]), r4(diffs[Math.floor(0.975 * reps)])], reps, seed: SEED }
}

function read(tags) {
  const [aTag, pTag] = tags.split(',')
  const aRows = rowsOf(aTag).filter((d) => d.corpus === 'aec'), pRows = rowsOf(pTag)
  const elig = (rows) => rows.filter((d) => d.status === 'ok' && d.eligible && d.key.length)
  const A = side(aRows), P = side(pRows)
  const diff = bootstrapDiff(elig(aRows), elig(pRows))
  // D3
  const excess = diff.point * P.keyClaims
  const matchable = P.unsupportedKey.numeralWithTextEntry.k
  const cond1 = diff.point >= 0.10 && diff.ci[0] > 0
  const cond2 = excess > 0 && matchable >= 0.5 * excess
  const out = {
    run: { aec: aTag, peer: pTag, engine: [...new Set([...aRows, ...pRows].map((d) => d.engine))], status: {
      aec: aRows.reduce((m, d) => { m[d.status] = (m[d.status] || 0) + 1; return m }, {}),
      peer: pRows.reduce((m, d) => { m[d.status] = (m[d.status] || 0) + 1; return m }, {}) } },
    firmReports: A, papers: P,
    difference: { unsupportedShare: diff, excessKeyClaims: r4(excess), papersUnsupportedMatchable: matchable },
    decision: { cond1, cond2, linkerIsTheCause: cond1 && cond2,
      rule: 'D3: papers unsupported more often by >= 10 points with the bootstrap interval above zero, and matchable numeral claims at least half the excess' },
  }
  mkdirSync(REPORTS, { recursive: true })
  writeFileSync(join(REPORTS, 'partA-support.json'), JSON.stringify(out, null, 1) + '\n')
  console.log(JSON.stringify(out.decision), JSON.stringify(out.difference))
}

if (process.argv[1] && process.argv[1].endsWith('support-links.mjs')) {
  if (arg('read')) read(arg('read'))
  else await run(arg('tag') || 'dev')
}
