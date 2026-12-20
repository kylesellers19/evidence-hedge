// I4's gap: what the semantic tier would add to claim identity, per report type.
// Reads P6's measure as committed (checks/claim-unit-predictions.json) before any
// I4 score existed: the research repo's I4 pairs (claimunit.i4) join under the
// shipped join rule, and the merges they add are compared with I1 and I3's.
//
//   node scripts/i4-gap.mjs [--tag claimunit-B]
//
// Inputs (both gitignored, in the research repo's data/claimunit/):
//   claimset-<tag>.shard-*.jsonl   the claim sets the app exported (sentence-baseline --claimset)
//   i4-<tag>.shard-*.jsonl         I4 pairs from IMS 3.75 up, by sentence index
// and checks/data/audit/list-report-types-*.json (The List's report_type by text hash).
// Writes checks/reports/claim-unit-i4.json: numbers only, no text.
//
// Identity is rebuilt from the export (linking reads a sentence's index, text and
// sort; tier only names the claim's tier), and every document's rebuilt claims
// are checked against the claims the engine exported before anything is counted.

import { readFileSync, writeFileSync, readdirSync, existsSync } from 'node:fs'
import { join } from 'node:path'
import { ROOT } from '../checks/lib/corpus.mjs'
import { researchRoot } from '../checks/lib/research.mjs'
import { identifyClaims, IDENTITY } from '../src/engine/claims/identity.js'

const has = (f) => process.argv.includes(`--${f}`)
const arg = (f) => { const i = process.argv.indexOf(`--${f}`); return i > 0 ? process.argv[i + 1] : null }
const TAG = arg('tag') || 'claimunit-B'
const EV_TAG = arg('evidence-tag') || 'claimunit-Bev'   // sentence-baseline --evidence, same engine
const DATA = join(researchRoot(), 'data', 'claimunit')

const P6 = JSON.parse(readFileSync(join(ROOT, 'checks', 'claim-unit-predictions.json'), 'utf8')).predictions.P6
const LINK = P6.fixedBeforeTheRun.imsThreshold            // 4.0, fixed before the run
const MIN_DOCS = P6.fixedBeforeTheRun.minDocumentsPerType // 50
const { resamples: B, seed: SEED } = P6.fixedBeforeTheRun.bootstrap
const SENSITIVITY = [3.75, 4.0, 4.25, 4.5]                // reported, never decides
const TOP = 3                                             // PROVISIONAL — not ratified (Part C's salience floor, for the ranking effect)
const MARKETING = 'Marketing material', OPINION = 'Opinion or commentary', RESEARCH = 'Research report'

function jsonl(prefix) {
  const out = []
  for (const f of readdirSync(DATA).filter((x) => x.startsWith(prefix)).sort()) {
    for (const l of readFileSync(join(DATA, f), 'utf8').split('\n')) if (l.trim()) out.push(JSON.parse(l))
  }
  return out
}

// A seeded generator for the bootstrap (mulberry32).
function rng(seed) {
  let a = seed >>> 0
  return () => { a = (a + 0x6d2b79f5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296 }
}
const pct = (xs, p) => { const s = [...xs].sort((a, b) => a - b); return s[Math.min(s.length - 1, Math.max(0, Math.floor(p * s.length)))] }
const r4 = (x) => (Number.isFinite(x) ? Math.round(x * 10000) / 10000 : x === Infinity ? 'Infinity' : null)

// A ratio of sums over documents, with a percentile interval from document resamples.
function ratioCI(docs, num, den, rand) {
  const point = docs.reduce((s, d) => s + num(d), 0) / docs.reduce((s, d) => s + den(d), 0)
  const boots = []
  for (let b = 0; b < B; b++) {
    let n = 0, m = 0
    for (let i = 0; i < docs.length; i++) { const d = docs[Math.floor(rand() * docs.length)]; n += num(d); m += den(d) }
    boots.push(m ? n / m : n ? Infinity : 0)
  }
  return { p: r4(point), lo: r4(pct(boots, 0.025)), hi: r4(pct(boots, 0.975)) }
}

// Top restated claims: two or more statements, most statements first, then earliest in the document.
function topRestated(units) {
  return units.filter((u) => u.statements >= 2)
    .map((u) => ({ u, first: Math.min(...u.members.map((m) => m.k)) }))
    .sort((a, b) => b.u.statements - a.u.statements || a.first - b.first)
    .slice(0, TOP).map((x) => new Set(x.u.members.map((m) => m.k)))
}

// What a missed merge costs under Part D's union rule (a claim's evidence is its
// statements' evidence together). A part is one claim under I1+I3; an I4 claim
// with several parts is where I4 merges. A part is cited when one of its
// statements has an external citation (linkEvidence: marker, footnote, hyperlink
// or source caption); "linked" counts any evidence link (own-study section scope,
// a speaker, proximity too). An uncited part that I4 joins to a cited one is a
// claim I1+I3 judge without the citation on its other half: a false unsupported
// flag if I4 is right, a wrongly lifted one if I4 is wrong. Descriptive; asked
// for by Kyle after the I4 run, with no decision rule.
function citationJoin(base, withI4, ev, claims) {
  if (!ev) return null
  if (ev.size !== claims.length || claims.some((c) => !ev.has(c.k))) return 'mismatch'
  const partOf = new Map(base.units.flatMap((u, i) => u.members.map((m) => [m.k, i])))
  const part = base.units.map((u) => {
    const e = u.members.map((m) => ev.get(m.k))
    return { cited: e.some((x) => x[0]), linked: e.some((x) => x[1]), unsupported: e.filter((x) => x[2] === 'unsupported-assertion').length, flagged: e.filter((x) => x[2]).length, n: e.length }
  })
  const out = { merges: 0, i1i3ClaimsSplitByI4: 0, mixedMerges: 0, uncitedParts: 0, uncitedPartsUnsupported: 0, uncitedStatementsUnsupported: 0,
    unlinkedParts: 0, unlinkedPartsUnsupported: 0, unlinkedStatementsUnsupported: 0, mixedLinkedMerges: 0,
    unsupportedStatements: [...ev.values()].filter((x) => x[2] === 'unsupported-assertion').length,
    // Already inside I1+I3 claims: parts the union rule will join to a citation without I4.
    i1i3ClaimsMixed: base.units.filter((u, i) => u.members.length > 1 && part[i].cited && u.members.some((m) => !ev.get(m.k)[0])).length,
    i1i3StatementsGainingCitationUnsupported: base.units.reduce((s, u, i) => s + (u.members.length > 1 && part[i].cited ? u.members.filter((m) => !ev.get(m.k)[0] && ev.get(m.k)[2] === 'unsupported-assertion').length : 0), 0),
  }
  // Average linkage with I4's links re-partitions rather than only coarsening:
  // an I1+I3 claim can end up split across I4 claims. A part is therefore the
  // overlap of one I1+I3 claim with one I4 claim. A part is uncited when its
  // whole I1+I3 claim is (what the union rule sees under I1+I3); it gains a
  // citation when a statement of its I4 claim outside its I1+I3 claim is cited.
  const i4Of = new Map(withI4.units.flatMap((u, i) => u.members.map((m) => [m.k, i])))
  out.i1i3ClaimsSplitByI4 = base.units.filter((u) => u.members.length > 1 && new Set(u.members.map((m) => i4Of.get(m.k))).size > 1).length
  for (const u of withI4.units) {
    const byPart = new Map()
    for (const m of u.members) { const i = partOf.get(m.k); if (!byPart.has(i)) byPart.set(i, []); byPart.get(i).push(m.k) }
    if (byPart.size < 2) continue
    out.merges += byPart.size - 1
    const cut = [...byPart].map(([i, ks]) => ({ whole: part[i], ks, cited: ks.some((k) => ev.get(k)[0]), linked: ks.some((k) => ev.get(k)[1]) }))
    let mixed = false, mixedLinked = false
    for (const p of cut) {
      const others = cut.filter((q) => q !== p)
      const unsupported = p.ks.filter((k) => ev.get(k)[2] === 'unsupported-assertion').length
      if (!p.whole.cited && others.some((q) => q.cited)) {
        mixed = true; out.uncitedParts++; out.uncitedStatementsUnsupported += unsupported; if (unsupported) out.uncitedPartsUnsupported++
      }
      if (!p.whole.linked && others.some((q) => q.linked)) {
        mixedLinked = true; out.unlinkedParts++; out.unlinkedStatementsUnsupported += unsupported; if (unsupported) out.unlinkedPartsUnsupported++
      }
    }
    if (mixed) out.mixedMerges += byPart.size - 1
    if (mixedLinked) out.mixedLinkedMerges += byPart.size - 1
  }
  return out
}

function main() {
  const sets = jsonl(`claimset-${TAG}.shard-`)
  const i4 = new Map(jsonl(`i4-${TAG}.shard-`).map((r) => [r.id, r]))
  const typesFile = readdirSync(join(ROOT, 'checks', 'data', 'audit')).filter((f) => f.startsWith('list-report-types-')).sort().pop()
  const types = JSON.parse(readFileSync(join(ROOT, 'checks', 'data', 'audit', typesFile), 'utf8')).types
  const missing = sets.filter((d) => !i4.has(d.id)).map((d) => d.id)
  if (missing.length) { console.log(`I4 has not scored ${missing.length} of ${sets.length} documents yet (first: ${missing[0]})`); if (!has('partial')) process.exit(1) }

  // Per claim-set sentence, by k: [external citation, any evidence link, flag]
  // (sentence-baseline --evidence; gitignored, no text).
  const evidence = new Map()
  const AUDIT = join(ROOT, 'checks', 'data', 'audit')
  for (const f of readdirSync(AUDIT).filter((x) => x.startsWith(`claim-evidence-${EV_TAG}.shard-`))) {
    for (const l of readFileSync(join(AUDIT, f), 'utf8').split('\n')) if (l.trim()) { const r = JSON.parse(l); evidence.set(r.id, new Map(r.e.map(([k, c, ln, fl]) => [k, [c, ln, fl]]))) }
  }
  let evidenceMismatch = 0

  const docs = []
  let mismatched = 0
  const W = { key: 'measured', weight: 2 }
  for (const d of sets) {
    const r = i4.get(d.id)
    if (!r) continue
    const claims = d.s.map(([, k, , sort, text]) => ({ k, text, sort, tier: W }))
    const base = identifyClaims(claims)
    // The rebuilt claims must be the engine's: same partition of the claim set.
    const engine = new Map(d.s.map(([, k, idx]) => [k, idx]))
    const rebuilt = new Map(base.units.flatMap((u, i) => u.members.map((m) => [m.k, i])))
    const pairOf = new Map()
    let same = base.units.length === new Set(d.s.map((x) => x[2])).size
    for (const [k, idx] of engine) { const j = rebuilt.get(k); if (pairOf.has(idx) ? pairOf.get(idx) !== j : false) same = false; pairOf.set(idx, j) }
    if (!same) { mismatched++; continue }
    const direct = new Set(base.links.map((l) => `${Math.min(l.a, l.b)}|${Math.max(l.a, l.b)}`))
    const at = {}
    for (const t of SENSITIVITY) {
      const extra = r.pairs.filter((p) => p[2] >= t).map((p) => [p[0], p[1]])
      at[t] = extra.length ? identifyClaims(claims, [], { extraLinks: extra }) : base
      at[t].pairs = extra.length
      at[t].newPairs = extra.filter(([a, b]) => !direct.has(`${Math.min(a, b)}|${Math.max(a, b)}`)).length
    }
    const withI4 = at[LINK]
    // Ranking: are the top restated claims under I1+I3+I4 among I1+I3's top restated claims?
    const topI4 = topRestated(withI4.units), top13 = topRestated(base.units)
    const held = topI4.filter((s) => top13.some((t) => [...s].some((k) => t.has(k)))).length
    // Citations across the merge: does I4 join a part that has a citation to one that does not?
    const cite = citationJoin(base, withI4, evidence.get(d.id), claims)
    if (cite === 'mismatch') evidenceMismatch++
    docs.push({
      id: d.id, type: types[d.textSha] || null, textSha: d.textSha, n: claims.length,
      c13: base.units.length,
      m13: claims.length - base.units.length,
      i4only: Object.fromEntries(SENSITIVITY.map((t) => [t, base.units.length - at[t].units.length])),
      pairs: Object.fromEntries(SENSITIVITY.map((t) => [t, at[t].pairs])),
      newPairs: Object.fromEntries(SENSITIVITY.map((t) => [t, at[t].newPairs])),
      restated13: base.units.filter((u) => u.statements >= 2).length,
      restatedI4: withI4.units.filter((u) => u.statements >= 2).length,
      topI4: topI4.length, topHeld: held,
      cite: cite && cite !== 'mismatch' ? cite : null,
    })
  }

  // One row per text: the duplicate texts are off the List.
  const seen = new Set()
  const listed = docs.filter((d) => d.type && !seen.has(d.textSha) && seen.add(d.textSha))
  const byType = new Map()
  for (const d of listed) { if (!byType.has(d.type)) byType.set(d.type, []); byType.get(d.type).push(d) }
  const sum = (xs, f) => xs.reduce((s, d) => s + f(d), 0)

  // Sums of citationJoin over documents, with the shares that answer Kyle's question.
  const citeTotals = (xs) => {
    const ys = xs.filter((d) => d.cite)
    const t = {}
    for (const d of ys) for (const [key, v] of Object.entries(d.cite)) t[key] = (t[key] || 0) + v
    return {
      documents: ys.length, ...t,
      mixedShareOfI4Merges: r4(t.mixedMerges / t.merges),
      uncitedUnsupportedShareOfUnsupportedStatements: r4(t.uncitedStatementsUnsupported / t.unsupportedStatements),
      i1i3StatementsGainingCitationShareOfUnsupported: r4(t.i1i3StatementsGainingCitationUnsupported / t.unsupportedStatements),
    }
  }
  const perType = {}
  for (const [type, xs] of [...byType].sort((a, b) => b[1].length - a[1].length)) {
    const rand = rng(SEED)   // the same stream for every type: results do not depend on the order of types
    const entry = {
      documents: xs.length,
      claimSetSentences: sum(xs, (d) => d.n),
      i1i3Merges: sum(xs, (d) => d.m13),
      i4OnlyMerges: sum(xs, (d) => d.i4only[LINK]),
      i4OnlyShareOfClaimSet: r4(sum(xs, (d) => d.i4only[LINK]) / sum(xs, (d) => d.n)),
      ratio: ratioCI(xs, (d) => d.i4only[LINK], (d) => d.m13, rand),
      claimCountChangeFromI4: r4(-sum(xs, (d) => d.i4only[LINK]) / sum(xs, (d) => d.c13)),
      documentsWithI1I3Merges: xs.filter((d) => d.m13 > 0).length,
      documentsWithI4OnlyMerges: xs.filter((d) => d.i4only[LINK] > 0).length,
      restated: { i1i3: sum(xs, (d) => d.restated13), withI4: sum(xs, (d) => d.restatedI4) },
      ranking: {
        topRestatedWithI4: sum(xs, (d) => d.topI4),
        alsoTopUnderI1I3: ratioCI(xs, (d) => d.topHeld, (d) => d.topI4, rng(SEED)),
        documentsWithNoRestatedClaimUnderI1I3ButSomeWithI4: xs.filter((d) => d.restated13 === 0 && d.restatedI4 > 0).length,
      },
      sensitivity: Object.fromEntries(SENSITIVITY.map((t) => [t, {
        i4OnlyMerges: sum(xs, (d) => d.i4only[t]),
        ratio: r4(sum(xs, (d) => d.i4only[t]) / sum(xs, (d) => d.m13)),
      }])),
      // How much restatement each tier sees: I1+I3's share of all the merges found with I4.
      restatementSeen: {
        totalShareOfClaimSet: r4((sum(xs, (d) => d.m13) + sum(xs, (d) => d.i4only[LINK])) / sum(xs, (d) => d.n)),
        i1i3ShareOfTotal: r4(sum(xs, (d) => d.m13) / (sum(xs, (d) => d.m13) + sum(xs, (d) => d.i4only[LINK]))),
      },
      // Robustness, not the committed measure: the ratio of sums weighs long documents most.
      robustness: (() => {
        const big = [...xs].sort((a, b) => b.n - a.n), ten = big.slice(0, 10), rest = big.slice(10)
        const mean = (f) => xs.reduce((s2, d) => s2 + f(d), 0) / xs.length
        return {
          tenLargestHold: { i1i3Merges: r4(sum(ten, (d) => d.m13) / sum(xs, (d) => d.m13)), i4OnlyMerges: r4(sum(ten, (d) => d.i4only[LINK]) / sum(xs, (d) => d.i4only[LINK])) },
          ratioWithoutTenLargest: r4(sum(rest, (d) => d.i4only[LINK]) / sum(rest, (d) => d.m13)),
          meanDocumentShare: { i1i3: r4(mean((d) => d.m13 / d.n)), i4Only: r4(mean((d) => d.i4only[LINK] / d.n)) },
          ratioOfDocumentMeans: r4(mean((d) => d.i4only[LINK] / d.n) / mean((d) => d.m13 / d.n)),
        }
      })(),
      citations: citeTotals(xs),
      eligible: xs.length >= MIN_DOCS,
    }
    perType[type] = entry
  }

  // P6's decision, as committed.
  const R = perType[RESEARCH]?.ratio, M = perType[MARKETING]?.ratio, O = perType[OPINION]?.ratio
  const eligible = [RESEARCH, MARKETING, OPINION].every((t) => perType[t]?.eligible)
  const num = (x) => (x === 'Infinity' ? Infinity : x)
  let result = 'not resolved'
  if (!eligible) result = 'not readable (a type has fewer than 50 documents)'
  else if (num(M.p) <= num(R.p) || num(O.p) <= num(R.p)) result = 'contradicted'
  else if (num(M.lo) > num(R.p) && num(O.lo) > num(R.p)) result = 'supported'

  const corpus = {
    documents: docs.length, rebuiltClaimsDifferFromEngine: mismatched, evidenceDiffersFromClaimSet: evidenceMismatch,
    citations: citeTotals(docs),
    claimSetSentences: sum(docs, (d) => d.n), claimsI1I3: sum(docs, (d) => d.c13),
    i1i3Merges: sum(docs, (d) => d.m13), i4OnlyMerges: sum(docs, (d) => d.i4only[LINK]),
    reductionI1I3: r4(sum(docs, (d) => d.m13) / sum(docs, (d) => d.n)),
    reductionWithI4: r4((sum(docs, (d) => d.m13) + sum(docs, (d) => d.i4only[LINK])) / sum(docs, (d) => d.n)),
    i4Pairs: sum(docs, (d) => d.pairs[LINK]), i4PairsNotAlreadyLinkedByI1OrI3: sum(docs, (d) => d.newPairs[LINK]),
    sensitivity: Object.fromEntries(SENSITIVITY.map((t) => [t, { i4OnlyMerges: sum(docs, (d) => d.i4only[t]), pairs: sum(docs, (d) => d.pairs[t]) }])),
  }
  const report = {
    _comment: 'I4 (SPICED information matching, research repo claimunit.i4) against I1+I3 (the shipped identity), per List report type. P6 as committed in checks/claim-unit-predictions.json before the run. Numbers only. scripts/i4-gap.mjs.',
    tag: TAG, identityVersion: IDENTITY.version, link: LINK, linkDensity: IDENTITY.linkDensity, bootstrap: { resamples: B, seed: SEED },
    model: [...new Set([...i4.values()].map((r) => `${r.model}@${r.revision}`))],
    listTypesFile: typesFile,
    corpus,
    byReportType: perType,
    P6: { research: R, marketing: M, opinion: O, result,
      note: 'I4 merges are counted as I4 makes them; its precision is unmeasured until gold set 2 is labeled. Bootstrap intervals resample documents within a type. The top-restated-claims comparison is sensitive to ties among two-statement claims (broken by position in the document).' },
  }
  if (arg('dump')) writeFileSync(arg('dump'), docs.map((d) => JSON.stringify(d)).join('\n') + '\n')   // per document, numbers and ids only
  const out = join(ROOT, 'checks', 'reports', 'claim-unit-i4.json')
  writeFileSync(out, JSON.stringify(report, null, 1) + '\n')
  console.log(`I4 gap over ${docs.length} documents (${mismatched} rebuilt differently from the engine, excluded) → ${out}`)
  console.log(`corpus: ${corpus.claimSetSentences} claim-set sentences; I1+I3 merges ${corpus.i1i3Merges} (${corpus.reductionI1I3}); I4-only merges ${corpus.i4OnlyMerges}; with I4 ${corpus.reductionWithI4}`)
  for (const [t, e] of Object.entries(perType)) {
    if (!e.eligible) continue
    console.log(`  ${t.padEnd(26)} ${String(e.documents).padStart(4)}  I1+I3 ${String(e.i1i3Merges).padStart(5)}  I4-only ${String(e.i4OnlyMerges).padStart(5)}  ratio ${e.ratio.p} [${e.ratio.lo}, ${e.ratio.hi}]  top-${TOP} held ${e.ranking.alsoTopUnderI1I3.p}`)
  }
  console.log(`P6: ${result}`)
  const ct = corpus.citations
  console.log(`citations: ${ct.documents} documents (${evidenceMismatch} evidence/claim-set mismatches); I4-only merges ${ct.merges}, of them in claims joining cited and uncited parts ${ct.mixedMerges} (${ct.mixedShareOfI4Merges}); uncited parts joined to a citation ${ct.uncitedParts}, with an unsupported flag ${ct.uncitedPartsUnsupported} (${ct.uncitedStatementsUnsupported} statements of ${ct.unsupportedStatements} flagged unsupported, ${ct.uncitedUnsupportedShareOfUnsupportedStatements})`)
  console.log(`  any evidence link: mixed merges ${ct.mixedLinkedMerges}; unlinked parts joined ${ct.unlinkedParts}, with an unsupported flag ${ct.unlinkedPartsUnsupported} (${ct.unlinkedStatementsUnsupported} statements)`)
  console.log(`  I1+I3 claims split across I4 claims: ${ct.i1i3ClaimsSplitByI4}; joins counted by parts ${ct.merges} against a net I4-only reduction of ${corpus.i4OnlyMerges}`)
  console.log(`  already inside I1+I3 claims: ${ct.i1i3ClaimsMixed} claims mix cited and uncited statements; ${ct.i1i3StatementsGainingCitationUnsupported} unsupported statements gain a citation by the union rule`)
}

main()
