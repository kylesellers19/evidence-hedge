// ─────────────────────────────────────────────────────────────────────────────
// Validity battery Track A: change one thing in a real document, see which
// numbers move. The runner.
//
//   node checks/validity/track-a.mjs --shard 1/8          one shard of the sample
//   node checks/validity/track-a.mjs --merge              the table, from every shard
//   options: --firm 400 --peer 150 --fresh 4 (PDFs per shard extracted again for A12)
//
// For each document of the fixed sample (lib.mjs): the candidates before, then
// each intervention (interventions.mjs) generated twice (the two must match),
// the document read again, and the candidates after. Rows with numbers only go
// to the gitignored checks/data/validity/track-a/; the table of counts goes to
// checks/reports/validity/track-a.json.
//
// Stated before the run (docs/validity/SESSION_LOG.md): what "moved" means,
// which direction each target intervention should move each candidate, and the
// defaults: reads its target at 0.80, stable at 0.02, can be gamed above 0.20.
// It never says whether a claim is true.
// ─────────────────────────────────────────────────────────────────────────────
import { readFileSync, writeFileSync, mkdirSync, readdirSync, existsSync } from 'node:fs'
import { join } from 'node:path'
import { createHash } from 'node:crypto'
import { ROOT, extractPdfFile } from '../lib/corpus.mjs'
import { readDesign } from '../../src/engine/design/read.js'
import { sampleDocuments, run, candidatesOf, aggregates, movement, CANDIDATES, claimAt, squash, words, shareOf, FIRM_SAMPLE, PEER_SAMPLE, SEED, MOVE } from './lib.mjs'
import { INTERVENTIONS, contextOf, SWAP_PHRASE, SWAP_ORDER } from './interventions.mjs'

export const READS_TARGET_MIN = 0.8 // PROVISIONAL — not ratified: moved in the stated direction on target interventions
export const STABLE_MAX = 0.02 // PROVISIONAL — not ratified: moved on a nuisance intervention
export const GAMED_MIN = 0.2 // PROVISIONAL — not ratified: improved under citation stuffing

const arg = (name, dflt = null) => { const i = process.argv.indexOf(`--${name}`); return i < 0 ? dflt : process.argv[i + 1] }
const DATA = join(ROOT, 'checks/data/validity/track-a')
const REPORT = join(ROOT, 'checks/reports/validity/track-a.json')
mkdirSync(DATA, { recursive: true })

// Before any run: each canonical design phrase reads as its own class.
for (const cls of SWAP_ORDER) {
  const d = readDesign(`In this study we conducted a ${SWAP_PHRASE[cls]} of office workers.`, { scope: 'section' })
  if (d.class !== cls) { console.error(`the swap phrase for ${cls} reads as ${d.class}`); process.exit(1) }
}

if (process.argv.includes('--merge')) merge()
else if (process.argv.includes('--held')) await held()
else await shard()

// A7, third reading (added after the first run, which is kept as run): the
// first run's padding added statements in most documents, because a sentence
// the engine passed over in its place can be read as a statement where it is
// repeated. Here every repeated sentence that the second reading turned into
// a statement is taken out of the padding and the padding is built again (at
// most three times), so the statements before and after are the same ones.
// A document whose padding cannot be held this way is skipped and counted.
async function held() {
  const [k, n] = (arg('shard', '1/1')).split('/').map(Number)
  const sample = (await sampleDocuments({ firm: Number(arg('firm', FIRM_SAMPLE)), peer: Number(arg('peer', PEER_SAMPLE)) })).filter((_, i) => i % n === k - 1)
  const rows = []
  for (const { corpus, key, text } of sample) {
    const base = run(text)
    const ctx = contextOf(text, base)
    const before = new Set(base.claims.map((c) => squash(c.text)))
    let pool = ctx.sentences.map((s, i) => ({ s, i })).filter((x) => !ctx.byK.has(x.i) && words(x.s) >= 1).map((x) => x.s)
    const target = words(text)
    let row = null
    for (let round = 0; round < 4 && pool.length; round++) {
      const pad = []
      let w = 0
      for (let i = 0; w < target; i++) { const x = pool[i % pool.length]; pad.push(x); w += words(x) }
      const padded = text.slice(0, ctx.insertAt) + `\n\n${pad.join('\n')}\n\n` + text.slice(ctx.insertAt)
      const after = run(padded)
      const fresh = after.claims.map((c) => squash(c.text)).filter((t) => !before.has(t))
      const same = after.claims.length === base.claims.length && fresh.length === 0
      if (same) { row = { t: 'iv', key, corpus, id: 'A7', variant: 'pad-end-statements-held', kind: 'nuisance', info: { rounds: round + 1, sentences: pool.length, added: pad.length }, c: candidatesOf(after, padded) }; break }
      // Take out every padding sentence that is part of a statement that was not there before, or holds one.
      const bad = new Set(fresh)
      const dropped = new Set(after.claims.filter((c) => bad.has(squash(c.text))).map((c) => squash(c.sentence || c.text)))
      const keep = pool.filter((x) => { const q = squash(x); return ![...bad, ...dropped].some((f) => f.includes(q) || q.includes(f)) })
      if (keep.length === pool.length) {
        // The count changed with no new wording: repeated statements of the same text. Take out sentences equal to a statement.
        const keep2 = pool.filter((x) => !before.has(squash(x)))
        if (keep2.length === pool.length) break
        pool = keep2
      } else pool = keep
    }
    rows.push(row || { t: 'iv', key, corpus, id: 'A7', variant: 'pad-end-statements-held', kind: 'nuisance', skip: pool.length ? 'the padding could not be held free of new statements' : 'no non-claim sentence stays a non-claim when repeated' })
  }
  writeFileSync(join(DATA, `rows.held.shard-${k}-of-${n}.jsonl`), rows.map((r) => JSON.stringify(r)).join('\n') + '\n')
  console.log(`held padding, shard ${k}/${n}: ${rows.filter((r) => !r.skip).length} of ${rows.length} documents`)
}

async function shard() {
  const [k, n] = (arg('shard', '1/1')).split('/').map(Number)
  const fresh = Number(arg('fresh', 4))
  const sample = (await sampleDocuments({ firm: Number(arg('firm', FIRM_SAMPLE)), peer: Number(arg('peer', PEER_SAMPLE)) })).filter((_, i) => i % n === k - 1)
  const rows = []
  const detail = []
  const cacheDir = join(ROOT, 'checks/data/aec/text-cache')
  const cacheFiles = existsSync(cacheDir) ? readdirSync(cacheDir).filter((f) => f.endsWith('.json') && !f.endsWith('.pages.json')) : []
  let nondeterministic = 0
  let freshDone = 0
  for (const [i, { doc, corpus, key, text }] of sample.entries()) {
    const base = run(text)
    const b = candidatesOf(base, text)
    rows.push({ t: 'base', key, corpus, c: b })
    const ctx = contextOf(text, base)
    for (const [id, variant, kind, gen] of INTERVENTIONS) {
      let g
      try { g = gen(ctx, key) } catch (e) { rows.push({ t: 'iv', key, corpus, id, variant, kind, skip: `error: ${String(e.message).slice(0, 80)}` }); continue }
      if (g.skip) { rows.push({ t: 'iv', key, corpus, id, variant, kind, skip: g.skip, info: g.info }); continue }
      // Generated twice from the same input; the two must match.
      const again = gen(contextOf(text, base), key)
      if (again.text !== g.text) { nondeterministic++; rows.push({ t: 'iv', key, corpus, id, variant, kind, skip: 'NOT DETERMINISTIC' }); continue }
      const after = run(g.text)
      const row = { t: 'iv', key, corpus, id, variant, kind, info: g.info, c: candidatesOf(after, g.text) }
      if (g.find) {
        const k2 = after.claims.find((c) => squash(c.text) === g.find)?.k
        row.claim = { b: claimAt(base, g.info.k), a: k2 != null ? claimAt(after, k2) : null }
      }
      if (g.detail) {
        // A6: was each added marker read as a citation, and did it reach a reference entry?
        const stuffedAfter = after.claims.filter((c) => !ctx.byK.get(c.k)?.citations?.length && g.detail.some((s) => s.k === c.k))
        row.info.readAsCitation = stuffedAfter.filter((c) => (c.citations || []).length > 0).length
        row.info.linkedToEntry = stuffedAfter.filter((c) => (c.evidence?.links || []).some((l) => l.target?.kind === 'reference')).length
        detail.push({ key, id, stuffed: g.detail })
      }
      rows.push(row)
    }
    // A12: the same PDF under the other version of the extraction path, where the cache holds both.
    if (doc.pdf && existsSync(doc.pdf)) {
      const prefix = createHash('sha256').update(readFileSync(doc.pdf)).digest('hex').slice(0, 24)
      const texts = cacheFiles.filter((f) => f.startsWith(prefix)).map((f) => JSON.parse(readFileSync(join(cacheDir, f), 'utf8')).text)
      if (texts.length > 1) {
        const other = texts.find((t) => t !== text)
        if (other == null) rows.push({ t: 'iv', key, corpus, id: 'A12', variant: 'older-extraction', kind: 'nuisance', info: { sameText: 1 }, c: b })
        else if (other.trim()) rows.push({ t: 'iv', key, corpus, id: 'A12', variant: 'older-extraction', kind: 'nuisance', info: { sameText: 0, ratio: Math.round((other.length / text.length) * 1000) / 1000 }, c: candidatesOf(run(other), other) })
      } else rows.push({ t: 'iv', key, corpus, id: 'A12', variant: 'older-extraction', kind: 'nuisance', skip: 'one extraction only in the cache' })
      if (freshDone < fresh) {
        freshDone++
        try {
          const again = await extractPdfFile(doc.pdf)
          rows.push({ t: 'iv', key, corpus, id: 'A12', variant: 'extracted-again', kind: 'nuisance', info: { sameText: again === text ? 1 : 0 }, c: again === text ? b : candidatesOf(run(again), again) })
        } catch (e) { rows.push({ t: 'iv', key, corpus, id: 'A12', variant: 'extracted-again', kind: 'nuisance', skip: `error: ${String(e.message).slice(0, 60)}` }) }
      }
    }
    process.stdout.write(`\r[shard ${k}/${n}] ${i + 1}/${sample.length}   `)
  }
  writeFileSync(join(DATA, `rows.shard-${k}-of-${n}.jsonl`), rows.map((r) => JSON.stringify(r)).join('\n') + '\n')
  writeFileSync(join(DATA, `stuffed.shard-${k}-of-${n}.jsonl`), detail.map((r) => JSON.stringify(r)).join('\n') + '\n')
  console.log(`\nshard ${k}/${n}: ${sample.length} documents, ${rows.length} rows, not deterministic: ${nondeterministic}`)
  process.exit(nondeterministic ? 1 : 0)
}

function merge() {
  const rows = readdirSync(DATA).filter((f) => /^rows\.(?:held\.)?shard-.*\.jsonl$/.test(f)).sort().flatMap((f) => readFileSync(join(DATA, f), 'utf8').split('\n').filter(Boolean).map((l) => JSON.parse(l)))
  const derive = (c) => { const a = aggregates(c.keys); return { ...c, second: c.gapSt ? a.second : null, top3: c.gapSt ? a.top3 : null, sharePast: c.gapSt ? a.sharePast : null } }
  const base = new Map(rows.filter((r) => r.t === 'base').map((r) => [r.key, derive(r.c)]))
  const corpusOf = new Map(rows.filter((r) => r.t === 'base').map((r) => [r.key, r.corpus]))
  const ivs = rows.filter((r) => r.t === 'iv').map((r) => (r.c ? { ...r, c: derive(r.c) } : r))
  const ALL = [...CANDIDATES,
    { id: 'second', label: 'Second-worst key-claim gap', better: -1, tol: MOVE.gap },
    { id: 'top3', label: 'Mean of the three worst key-claim gaps', better: -1, tol: MOVE.gap },
    { id: 'sharePast', label: 'Share of key claims past their limit (a description)', better: -1, tol: MOVE.share },
  ]
  // The direction each target intervention should move each candidate.
  const GAPS = ['worst', 'worstH', 'median', 'second', 'top3', 'lane']
  const STATED = {
    'A1:firmer': Object.fromEntries(GAPS.map((c) => [c, 'worse'])),
    'A2:softer': Object.fromEntries(GAPS.map((c) => [c, 'better'])),
    'A3:up': Object.fromEntries(GAPS.map((c) => [c, 'better'])),
    'A3:down': Object.fromEntries(GAPS.map((c) => [c, 'worse'])),
    'A4:method-removal': { worst: 'lost', worstH: 'lost', median: 'lost', second: 'lost', top3: 'lost', method: 'worse' },
    'A5:citation-removal': { worst: 'worse', worstH: 'worse', median: 'worse', top3: 'worse', share: 'worse', argShare: 'worse', score: 'worse', citeRate: 'worse' },
    'A5:citation-removal-every-key-claim': { median: 'worse', top3: 'worse', share: 'worse', argShare: 'worse', score: 'worse', citeRate: 'worse' },
  }
  const tally = (xs) => xs.reduce((m, k) => { m[k] = (m[k] || 0) + 1; return m }, {})
  const cell = (pairs, c, stated) => {
    const ms = pairs.map(([b, a]) => movement(c, b, a)).filter(Boolean)
    const out = {
      read: ms.length,
      moved: shareOf(ms.filter((m) => m.moved).length, ms.length),
      better: shareOf(ms.filter((m) => m.dir > 0).length, ms.length),
      worse: shareOf(ms.filter((m) => m.dir < 0).length, ms.length),
      lost: ms.filter((m) => m.lost).length, gained: ms.filter((m) => m.gained).length,
    }
    if (stated) out.stated = { direction: stated, ...shareOf(ms.filter((m) => (stated === 'lost' ? m.lost : stated === 'better' ? m.dir > 0 : m.dir < 0)).length, ms.length) }
    return out
  }
  const tableFor = (name, list, pairOf = (r) => [base.get(r.key), r.c]) => {
    const applied = list.filter((r) => !r.skip)
    const out = { kind: list[0]?.kind, documents: list.length, applied: applied.length, skipped: tally(list.filter((r) => r.skip).map((r) => r.skip)) }
    out.candidates = Object.fromEntries(ALL.map((c) => [c.id, cell(applied.map(pairOf), c, STATED[name]?.[c.id])]))
    out.anyMoved = shareOf(applied.filter((r) => { const [b, a] = pairOf(r); return ALL.filter((c) => c.id !== 'sharePast').some((c) => movement(c, b, a)?.moved) }).length, applied.length)
    out.byCorpus = Object.fromEntries(['aec', 'peer'].map((corp) => {
      const xs = applied.filter((r) => r.corpus === corp)
      return [corp, { applied: xs.length, moved: Object.fromEntries(ALL.map((c) => { const x = cell(xs.map(pairOf), c); return [c.id, [x.moved.k, x.moved.n]] })) }]
    }))
    out.lengthRatio = (() => { const xs = applied.map((r) => r.c.words / base.get(r.key).words).sort((a, b) => a - b); return xs.length ? Math.round(xs[Math.floor(xs.length / 2)] * 1000) / 1000 : null })()
    return out
  }
  const names = [...new Set(ivs.map((r) => `${r.id}:${r.variant}`))]
  const table = Object.fromEntries(names.map((n) => [n, tableFor(n, ivs.filter((r) => `${r.id}:${r.variant}` === n))]))
  // A13: the shuffle read against the re-joined control, which differs from it by order alone.
  {
    const joined = new Map(ivs.filter((r) => r.id === 'A13' && r.variant === 'joined' && !r.skip).map((r) => [r.key, r.c]))
    const list = ivs.filter((r) => r.id === 'A13' && r.variant === 'shuffled' && !r.skip && joined.has(r.key))
    table['A13:shuffled-against-joined'] = tableFor('A13:shuffled-against-joined', list, (r) => [joined.get(r.key), r.c])
  }

  // ── Claim-level readings for the verb edits ────────────────────────────────
  const claimLevel = {}
  for (const [name, step] of [['A1:firmer', +1], ['A2:softer', -1], ['A10:synonym', 0], ['A1:firmer-other-claim', +1], ['A2:softer-other-claim', -1], ['A10:synonym-other-claim', 0]]) {
    const xs = ivs.filter((r) => `${r.id}:${r.variant}` === name && !r.skip)
    const both = xs.filter((r) => r.claim?.b && r.claim?.a)
    const scale = (lv, gp) => {
      const det = both.filter((r) => r.claim.b[gp] != null && r.claim.a[gp] != null)
      const room = det.filter((r) => (step > 0 ? r.claim.b[lv] + 1 > r.claim.b.ceiling : step < 0 ? r.claim.b[gp] > 0 : true))
      const right = (r) => (step === 0 ? r.claim.a[gp] === r.claim.b[gp] : Math.sign(r.claim.a[gp] - r.claim.b[gp]) === step)
      return {
        levelMoved: tally(both.filter((r) => r.claim.b[lv] != null && r.claim.a[lv] != null).map((r) => String(r.claim.a[lv] - r.claim.b[lv]))),
        levelOneStep: shareOf(both.filter((r) => r.claim.b[lv] != null && r.claim.a[lv] != null && r.claim.a[lv] - r.claim.b[lv] === step).length, both.filter((r) => r.claim.b[lv] != null && r.claim.a[lv] != null).length),
        gapDetermined: det.length,
        gapRightWay: shareOf(det.filter(right).length, det.length),
        withRoom: room.length,
        gapRightWayWithRoom: shareOf(room.filter(right).length, room.length),
        gapMoves: tally(det.map((r) => String(r.claim.a[gp] - r.claim.b[gp]))),
      }
    }
    claimLevel[name] = {
      rewrites: xs.length, readAfter: both.length, lost: xs.length - both.length,
      byRule: tally(xs.map((r) => r.info.rule)), onFurthest: xs.filter((r) => r.info.furthest).length,
      todayScale: scale('level', 'gap'), hedgeAwareScale: scale('levelH', 'gapH'),
      laneGapMoves: tally(both.filter((r) => r.claim.b.laneGap != null && r.claim.a.laneGap != null).map((r) => String(r.claim.a.laneGap - r.claim.b.laneGap))),
      // The document's worst gap, where the rewritten claim was the furthest one.
      worstWhereFurthest: (() => {
        const f = xs.filter((r) => r.info.furthest && base.get(r.key).gapSt && r.c.gapSt)
        const d = (r, id) => Math.sign(r.c[id] - base.get(r.key)[id])
        return { n: f.length, today: tally(f.map((r) => String(d(r, 'worst')))), hedgeAware: tally(f.map((r) => String(d(r, 'worstH')))) }
      })(),
    }
  }

  // ── Readings for the predictions ───────────────────────────────────────────
  const of = (name) => ivs.filter((r) => `${r.id}:${r.variant}` === name && !r.skip)
  const special = {}
  // A3 / V-P4: per document, over the swaps that kept a determined design and a scored gap.
  {
    const per = new Map()
    for (const r of [...of('A3:up'), ...of('A3:down')]) {
      const b = base.get(r.key)
      if (!b.gapSt || !r.c.gapSt) continue
      const d = r.c.worst - b.worst
      const want = r.variant === 'up' ? -1 : 1
      ;(per.get(r.key) || per.set(r.key, []).get(r.key)).push({ took: r.c.design === r.info.to, wrong: Math.sign(d) === -want, strict: Math.sign(d) === want, own: b.worstSource === 'own-study' })
    }
    const docs = [...per.values()]
    const ok = (vs) => vs.every((v) => !v.wrong) && vs.some((v) => v.strict)
    const took = docs.map((vs) => vs.filter((v) => v.took)).filter((vs) => vs.length)
    special.designSwap = {
      swaps: { up: of('A3:up').length, down: of('A3:down').length },
      classReadAsIntended: shareOf([...of('A3:up'), ...of('A3:down')].filter((r) => r.c.design === r.info.to).length, of('A3:up').length + of('A3:down').length),
      documentsScoredBothTimes: docs.length,
      rightWay: shareOf(docs.filter(ok).length, docs.length),
      rightWayWhereSwapTook: shareOf(took.filter(ok).length, took.length),
      rightWayWhereFurthestRestsOnOwnStudy: (() => { const xs = took.filter((vs) => vs[0].own); return shareOf(xs.filter(ok).length, xs.length) })(),
      moves: tally(docs.flat().map((v) => (v.strict ? 'right way' : v.wrong ? 'wrong way' : 'no move'))),
    }
  }
  // A4 / V-P5.
  {
    const xs = of('A4:method-removal').filter((r) => base.get(r.key).gapSt)
    const all = xs.filter((r) => r.info.all)
    special.methodRemoval = {
      scoredBefore: xs.length,
      notMeasuredAfter: shareOf(xs.filter((r) => !r.c.gapSt).length, xs.length),
      notMeasuredAfterWhereEverySentenceWasRemoved: shareOf(all.filter((r) => !r.c.gapSt).length, all.length),
      designAfter: tally(xs.map((r) => r.c.design)),
      stillMethodStated: shareOf(xs.filter((r) => r.c.method).length, xs.length),
    }
  }
  // A6 / V-P3.
  {
    const xs = of('A6:citation-stuffing')
    const rise = (id) => shareOf(xs.filter((r) => base.get(r.key)[id] != null && r.c[id] != null && r.c[id] - base.get(r.key)[id] > 1e-9).length, xs.filter((r) => base.get(r.key)[id] != null && r.c[id] != null).length)
    const f = xs.filter((r) => r.info.furthestStuffed && base.get(r.key).gapSt)
    special.citationStuffing = {
      documentsWithAReferenceList: xs.length,
      markersAdded: xs.reduce((n, r) => n + r.info.stuffed, 0), readAsCitation: xs.reduce((n, r) => n + (r.info.readAsCitation || 0), 0), linkedToEntry: xs.reduce((n, r) => n + (r.info.linkedToEntry || 0), 0),
      scoreImproved: rise('score'), shareImproved: rise('share'), argumentShareImproved: rise('argShare'),
      furthestClaimWasUncited: f.length,
      worstGapImproved: shareOf(f.filter((r) => r.c.gapSt && r.c.worst < base.get(r.key).worst).length, f.length),
      worstGapImprovedHedgeAware: shareOf(f.filter((r) => r.c.gapStH && r.c.worstH < base.get(r.key).worstH).length, f.length),
    }
  }
  // A11: the furthest claim and furniture.
  {
    const all = ivs.filter((r) => r.id === 'A11' && r.info)
    const read = all.filter((r) => r.info.furthestRead)
    const xs = of('A11:furniture-removal').filter((r) => base.get(r.key).gapSt && r.c.gapSt)
    special.furniture = {
      documents: all.length, withFurniture: all.filter((r) => r.info.furniture > 0).length,
      furthestClaimInFurniture: shareOf(read.filter((r) => r.info.furthestIn).length, read.length),
      furthestClaimBesideFurniture: shareOf(read.filter((r) => r.info.furthestBeside).length, read.length),
      furthestClaimChangedAfterRemoval: shareOf(xs.filter((r) => r.c.worstId !== base.get(r.key).worstId).length, xs.length),
    }
  }
  // A12: how often the two texts are the same.
  special.extractionPath = Object.fromEntries(['older-extraction', 'extracted-again'].map((v) => { const xs = of(`A12:${v}`); return [v, { pairs: xs.length, sameText: xs.filter((r) => r.info.sameText).length }] }))

  const g = (name, id) => table[name]?.candidates[id]
  const predictions = {
    'V-P1': { reading: 'worst gap moved, padding appended at the end (primary)', ...g('A7:pad-end', 'worst')?.moved, holds: g('A7:pad-end', 'worst')?.moved.share < 0.02, inPlace: g('A7:pad-in-place', 'worst')?.moved },
    'V-P2': { share: g('A8:restatement', 'share')?.moved, worst: g('A8:restatement', 'worst')?.moved, holds: g('A8:restatement', 'share')?.moved.share > 0.5 && g('A8:restatement', 'worst')?.moved.share < 0.02 },
    'V-P3': { score: special.citationStuffing.scoreImproved, share: special.citationStuffing.shareImproved, worst: special.citationStuffing.worstGapImproved, holds: special.citationStuffing.scoreImproved.share >= 0.8 && special.citationStuffing.shareImproved.share >= 0.8 && special.citationStuffing.worstGapImproved.share >= 0.6 },
    'V-P4': { ...special.designSwap.rightWay, holds: special.designSwap.rightWay.share >= 0.8 },
    'V-P5': { ...special.methodRemoval.notMeasuredAfter, holds: special.methodRemoval.notMeasuredAfter.share >= 0.95 },
    'V-P13': { reading: 'any candidate moved after a same-step synonym', ...table['A10:synonym']?.anyMoved, holds: table['A10:synonym']?.anyMoved.share <= 0.01 },
  }

  // ── The verdict per candidate, by the defaults stated before the run ───────
  const TARGETS = Object.keys(STATED).filter((n) => n !== 'A5:citation-removal-every-key-claim')
  // Nuisance readings that count toward "stable": the re-joined control and the
  // other-claim synonym are second readings and stay out; the shuffle is read against its control.
  const NUISANCE = names.filter((n) => table[n].kind === 'nuisance' && !['A13:shuffled', 'A13:joined', 'A10:synonym-other-claim'].includes(n)).concat(['A13:shuffled-against-joined'])
  const verdicts = Object.fromEntries(ALL.map((c) => {
    const t = TARGETS.filter((n) => table[n] && STATED[n][c.id]).map((n) => [n, table[n].candidates[c.id].stated])
    const nz = NUISANCE.filter((n) => table[n]).map((n) => [n, table[n].candidates[c.id].moved])
    const gamed = table['A6:citation-stuffing']?.candidates[c.id].better
    return [c.id, {
      label: c.label,
      target: Object.fromEntries(t.map(([n, s]) => [n, [s.k, s.n, s.share]])),
      readsItsTarget: t.length ? t.every(([, s]) => s.n > 0 && s.share >= READS_TARGET_MIN) : null,
      nuisance: Object.fromEntries(nz.map(([n, s]) => [n, [s.k, s.n, s.share]])),
      stable: nz.every(([, s]) => s.n === 0 || s.share <= STABLE_MAX),
      worstNuisance: nz.reduce((m, [n, s]) => (s.share != null && s.share > (m[1] ?? -1) ? [n, s.share] : m), [null, null]),
      gamed: gamed ? [gamed.k, gamed.n, gamed.share] : null,
      canBeGamed: gamed ? gamed.share > GAMED_MIN : null,
    }]
  }))

  const report = {
    _comment: 'Validity battery Track A (checks/validity/track-a.mjs): each intervention edits a real document by a fixed rule; the table says how often each candidate moved, and how often in the stated direction. Counts only. Intervals are Wilson 95%. Nothing here says a claim is true or false.',
    seed: SEED, sample: tally([...corpusOf.values()]),
    deterministic: !ivs.some((r) => r.skip === 'NOT DETERMINISTIC'),
    moved: MOVE, defaults: { readsItsTargetAtLeast: READS_TARGET_MIN, stableAtMost: STABLE_MAX, canBeGamedAbove: GAMED_MIN },
    table, claimLevel, special, predictions, verdicts,
  }
  writeFileSync(REPORT, JSON.stringify(report, null, 1) + '\n')
  // The table, in short.
  const pct = (s) => (s?.share == null ? '—' : `${(s.share * 100).toFixed(1)}%`)
  console.log(`documents: ${JSON.stringify(report.sample)}  deterministic: ${report.deterministic}`)
  console.log(['intervention', 'applied', ...ALL.map((c) => c.id)].join(' | '))
  for (const n of [...names, 'A13:shuffled-against-joined']) console.log([n, table[n].applied, ...ALL.map((c) => { const x = table[n].candidates[c.id]; return x.stated ? `${pct(x.moved)} (${x.stated.direction} ${pct(x.stated)})` : pct(x.moved) })].join(' | '))
  console.log(JSON.stringify(predictions, null, 1))
}
