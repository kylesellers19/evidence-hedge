// ─────────────────────────────────────────────────────────────────────────────
// The shipped engine on text that is not a corpus report: a press release or a
// news article (the whole document), or bare sentences. For the claim
// propagation engine's Parts B, F and G (research repo, propagation/), which
// compare what a media sentence says with what the report's claim said.
//
//   node scripts/measure-sentences.mjs <in.jsonl> <out.jsonl>
//
// Each input line is one of:
//   { "key": "...", "text": "...", "url": "..." }   a whole document: routed and
//        analyzed as the site analyzes a link (sourceUrl = url), then every body
//        sentence reported with its span, section, attribution (which needs the
//        whole document), its claim fields when it was extracted as a claim,
//        and the measurement layer's reading
//   { "key": "...", "sentences": ["...", ...] }     bare sentences: the
//        measurement layer only (certainty, causal register, recommendation,
//        scope markers); no attribution, which a sentence alone cannot carry
//
// The measurement layer never reads the rubric, so a report claim (judged
// under the corporate standard) and a news sentence (judged under journalism)
// are compared on the same scale. Nothing here changes the analysis.
// ─────────────────────────────────────────────────────────────────────────────

import { readFileSync, writeFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { ROOT } from '../checks/lib/corpus.mjs'
import { siteRun, engineSig } from './audit-corpus.mjs'
import { measureCertainty } from '../src/engine/measure/certainty.js'
import { causalRegister } from '../src/engine/measure/causalRegister.js'
import { recommendationStrength } from '../src/engine/measure/recommendation.js'
import { stripHeadingPrefix } from '../src/engine/extractClaims.js'
import { scopeMarkers } from '../src/engine/claimRecord.js'
import { validateText } from '../src/ingest/validateText.js'
import { sha256, engineContentHash, placeUnits, claimFields, attributionFields, measureFields, publicUnit, codePointIndex } from '../checks/lib/export-fields.mjs'

const ENGINE = process.env.ENGINE_SHA || 'unknown'
const ENGINE_CONTENT = engineContentHash(ROOT)

export function measureSentence(s) {
  const text = stripHeadingPrefix(s)
  const rec = recommendationStrength(text)
  const sc = scopeMarkers(text, rec)
  return {
    ...measureFields(measureCertainty(text), causalRegister(text), rec),
    scope: Object.fromEntries(Object.entries(sc).map(([k, v]) => [k, v.value])),
  }
}

export function measureDocument({ key, text, url = '' }) {
  const gate = validateText(text, { path: 'link' })
  const run = siteRun(text, url)
  const { result, rubric, cls, route } = run
  const docId = sha256(text)
  const { units, sentences, unplaced } = placeUnits(text, null)
  const attr = result.attribution?.sentences || []
  const aligned = attr.length === units.length
  const cp = codePointIndex(text)
  const claimAt = new Map()
  let k = 0
  result.claims.forEach((c, i) => {
    while (k < sentences.length && sentences[k] !== (c.sentence || c.text)) k++
    if (k < sentences.length) { claimAt.set(k, claimFields({ c, record: result.records?.[i], unit: units[k], text, reportId: docId, cp })); k++ }
  })
  return {
    key, text_sha256: docId, url, engine: ENGINE, engine_content_sha256: ENGINE_CONTENT,
    gate: gate.ok ? 'ok' : gate.reason,
    rubric: rubric.id, standard: rubric.base || rubric.id, judged_as: rubric.label, genres: route.judgment.genres,
    roles: Object.fromEntries(Object.entries(route.profile.genre.roles).map(([kk, v]) => [kk, v ? v.kind : null])),
    posture: cls.posture, provenance: result.profile.provenance.kind, sig: engineSig(run),
    claims: result.claims.length, unplaced_units: unplaced, attribution_aligned: aligned,
    units: units.map((u) => ({
      ...publicUnit(u),
      attribution: aligned ? attributionFields(attr[u.unit_index]) : null,
      measure: measureSentence(u.text),
      claim: claimAt.get(u.unit_index) || null,
    })),
  }
}

function main() {
  const [inPath, outPath] = process.argv.slice(2)
  if (!inPath || !outPath) { console.error('usage: measure-sentences.mjs <in.jsonl> <out.jsonl>'); process.exit(2) }
  const rows = readFileSync(inPath, 'utf8').split('\n').filter(Boolean).map((l) => JSON.parse(l))
  const out = rows.map((r) => {
    if (typeof r.text === 'string') return measureDocument(r)
    if (Array.isArray(r.sentences)) return { key: r.key, engine: ENGINE, engine_content_sha256: ENGINE_CONTENT, sentences: r.sentences.map((s) => ({ text: s, ...measureSentence(s) })) }
    return { key: r.key, error: 'a line needs "text" (a document) or "sentences"' }
  })
  writeFileSync(outPath, out.map((o) => JSON.stringify(o)).join('\n') + '\n')
}

if (fileURLToPath(import.meta.url) === process.argv[1]) main()
