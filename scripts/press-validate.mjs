// ─────────────────────────────────────────────────────────────────────────────
// The third held-out source for claim-unit Part C (Part C repair brief,
// section 2): a firm's own announcement of a report on The List's corpus,
// fetched from the open web. The announcement is a separate document, so
// nothing is cut from the report: its key claims are matched against the
// announcement's claim-set statements by the same two rules as
// scripts/salience-validate.mjs (identity's I1 or I3, sort ignored; or 60% of
// the shorter's content words, at least 4), against random draws from the
// report's claim set, plain and matched on statement count.
//
//   node scripts/press-validate.mjs --engine <root>
//
// Reads checks/data/press/manifest.json (gitignored: report id, URL, the
// extracted text's file). Writes checks/reports/claim-unit-press.json: counts
// and hosts only, no text and no titles.
// ─────────────────────────────────────────────────────────────────────────────

import { readFileSync, writeFileSync } from 'node:fs'
import { join, resolve } from 'node:path'
import { pathToFileURL } from 'node:url'
import { ROOT } from '../checks/lib/corpus.mjs'
import { listDocuments, textOf } from './audit-corpus.mjs'

const arg = (name, dflt = null) => { const i = process.argv.indexOf(`--${name}`); return i < 0 ? dflt : process.argv[i + 1] }
const CONTAIN = { share: 0.6, minWords: 4 }                  // PROVISIONAL — not ratified (as in salience-validate.mjs)
const root = resolve(arg('engine', ROOT))
const at = (p) => import(pathToFileURL(join(root, p)).href)
const [{ routeDocument }, { judgmentFor }, { classifyPosture }, { analyze }, { identifyClaims }, { contentStems }] = await Promise.all([
  at('src/rubrics/route.js'), at('src/rubrics/index.js'), at('src/engine/classifyPosture.js'), at('src/engine/analyze.js'),
  at('src/engine/claims/identity.js'), at('src/engine/claims/anchors.js'),
])
const siteRun = (text, sourceUrl = '') => {
  const route = routeDocument(text, { sourceUrl })
  const { rubric } = judgmentFor(route.profile.genre.roles, route.judgment.genres)
  return analyze(text, rubric, classifyPosture(text, rubric).posture, { sourceUrl })
}
const claimSet = (r) => { const byK = new Map(r.claims.map((c) => [c.k, c])); return r.units.flatMap((u, ui) => u.members.map((m) => ({ k: m.k, text: byK.get(m.k).text, unit: ui }))) }
const placeholder = (k, text) => ({ k, text, sort: 'claim', tier: { key: 'x', weight: 0 } })
function linkedTo(summary, body) {
  const OFF = 1e7
  const { links } = identifyClaims([...summary.map((s, j) => placeholder(OFF + j, s.text)), ...body.map((b) => placeholder(b.k, b.text))], [])
  const hit = new Set()
  for (const l of links) if ((l.a >= OFF) !== (l.b >= OFF)) hit.add(l.a >= OFF ? l.b : l.a)
  return hit
}
function containedTo(summary, body) {
  const S = summary.map((s) => new Set(contentStems(s.text)))
  const hit = new Set()
  for (const b of body) {
    const B = new Set(contentStems(b.text))
    for (const s of S) {
      const [x, y] = B.size <= s.size ? [B, s] : [s, B]
      if (x.size < CONTAIN.minWords) continue
      let n = 0
      for (const w of x) if (y.has(w)) n++
      if (n / x.size >= CONTAIN.share) { hit.add(b.k); break }
    }
  }
  return hit
}

const manifest = JSON.parse(readFileSync(join(ROOT, 'checks/data/press/manifest.json'), 'utf8'))
const docs = new Map(listDocuments().map((d) => [d.id, d]))
const rows = []
for (const m of manifest) {
  const host = new URL(m.url).hostname.replace(/^www\./, '')
  const row = { report: m.report, host, http: m.http, words: m.words }
  if (m.http !== '200' || !m.words) { rows.push({ ...row, status: 'not reachable' }); continue }
  const doc = docs.get(m.report)
  const got = await textOf(doc)
  const r = siteRun(got.text, doc.mode === 'link' ? doc.url : '')
  const press = siteRun(readFileSync(join(ROOT, m.file), 'utf8'))
  const held = claimSet(press)
  const cs = claimSet(r)
  const unitIx = new Map(r.units.map((u, i) => [u.id, i]))
  const keyUnits = r.salience.ranked.filter((u) => u.key).map((u) => unitIx.get(u.id))
  const C = r.units.length
  const sizeOf = (ui) => Math.min(3, r.units[ui].statements)
  Object.assign(row, { status: held.length >= 2 ? 'ok' : 'announcement holds fewer than two claim-set statements', claims: C, key: keyUnits.length, announcementStatements: held.length, coverage: r.salience.counts.coverage.document })
  if (held.length >= 2) for (const [rule, hitK] of Object.entries({ identity: linkedTo(held, cs), containment: containedTo(held, cs) })) {
    const hitUnit = new Set(cs.filter((x) => hitK.has(x.k)).map((x) => x.unit))
    const bySize = [1, 2, 3].map((s) => { const us = r.units.map((_, i) => i).filter((i) => sizeOf(i) === s); return us.length ? us.filter((i) => hitUnit.has(i)).length / us.length : 0 })
    row[rule] = {
      claimsHit: hitUnit.size, keyHit: keyUnits.filter((ui) => hitUnit.has(ui)).length,
      expectedRandom: +(keyUnits.length * hitUnit.size / C).toFixed(4),
      expectedSizeMatched: +keyUnits.reduce((s, ui) => s + bySize[sizeOf(ui) - 1], 0).toFixed(4),
    }
  }
  rows.push(row)
  console.log(row.report, row.status, JSON.stringify(row.identity || {}), JSON.stringify(row.containment || {}))
}
const ok = rows.filter((r) => r.status === 'ok')
const pooled = (rule, exp) => { const h = ok.reduce((s, r) => s + r[rule].keyHit, 0); const e = ok.reduce((s, r) => s + r[rule][exp], 0); return { keyHits: h, expected: +e.toFixed(3), lift: e ? +(h / e).toFixed(3) : null } }
const out = {
  note: 'Firm announcements of reports in the AEC corpus, found by web search and fetched once (Dec. 19, 2026). Report key claims matched against the announcement; no text or titles here.',
  searched: { reportsTried: 15, searches: 14, announcementsFound: manifest.length, notFound: 6, rule: 'research reports with no summary heading, from firms that announce their publications; one web search each; an announcement counts when the firm or a wire service names the report' },
  rows,
  pooled: ok.length ? {
    pairs: ok.length,
    identity: { plain: pooled('identity', 'expectedRandom'), sizeMatched: pooled('identity', 'expectedSizeMatched') },
    containment: { plain: pooled('containment', 'expectedRandom'), sizeMatched: pooled('containment', 'expectedSizeMatched') },
    reportsWithAKeyHit: { identity: ok.filter((r) => r.identity.keyHit > 0).length, containment: ok.filter((r) => r.containment.keyHit > 0).length },
  } : null,
}
writeFileSync(join(ROOT, 'checks/reports/claim-unit-press.json'), JSON.stringify(out, null, 1) + '\n')
console.log(JSON.stringify(out.pooled, null, 1))
