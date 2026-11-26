// ─────────────────────────────────────────────────────────────────────────────
// What the claim propagation engine reads from the shipped engine (research
// repo, propagation/): every body sentence of a document as a unit, placed in
// the analyzed text by character offsets, and every claim with every field
// the analysis gave it. Read-only on the analysis: nothing here changes a
// claim, a flag or a score.
//
// Offsets are Unicode code points into the text analyze() received, so Python
// can slice the same text with them (JavaScript strings index UTF-16 units).
// splitSentences squeezes whitespace and joins a heading paragraph to the one
// below it, so a sentence is found again by a whitespace-insensitive search,
// in order. A sentence that cannot be found is reported as unplaced with its
// reason, never given a guessed span.
// ─────────────────────────────────────────────────────────────────────────────

import { createHash } from 'node:crypto'
import { readFileSync, readdirSync } from 'node:fs'
import { join, relative } from 'node:path'
import { segmentDocument, sectionOpenedBy } from '../../src/engine/measure/segment.js'
import { splitSentences, stripHeadingPrefix, isLabel } from '../../src/engine/extractClaims.js'
import { pageLocator } from '../../src/engine/pages.js'
import { PLATITUDES } from '../../src/engine/lexicons/platitudes.js'
import { phraseRe } from '../../src/engine/signals/util.js'
import { REGISTER_STRENGTH } from './mapping.mjs'

export const sha256 = (s) => createHash('sha256').update(s).digest('hex')

/**
 * The engine's content identity: SHA-256 over the sorted paths and bytes of
 * src/engine, src/rubrics and src/ingest. Independent of git, so a run from a
 * `git archive` can say exactly which scoring code it ran.
 */
export function engineContentHash(root) {
  const files = []
  const walk = (d) => {
    for (const e of readdirSync(d, { withFileTypes: true })) {
      const p = join(d, e.name)
      if (e.isDirectory()) walk(p)
      else files.push(p)
    }
  }
  for (const d of ['src/engine', 'src/rubrics', 'src/ingest']) walk(join(root, d))
  files.sort()
  const h = createHash('sha256')
  for (const f of files) {
    h.update(relative(root, f)); h.update('\0'); h.update(readFileSync(f)); h.update('\0')
  }
  return h.digest('hex')
}

// UTF-16 index → code point index.
function codePointIndex(text) {
  const low = new Int32Array(text.length + 1)
  for (let i = 0; i < text.length; i++) {
    const c = text.charCodeAt(i)
    low[i + 1] = low[i] + (c >= 0xdc00 && c <= 0xdfff ? 1 : 0)
  }
  return (i) => i - low[i]
}

/**
 * The text with every whitespace run squeezed to one space, and a map from a
 * squeezed index back to the original UTF-16 index.
 */
function squeeze(text) {
  let out = ''
  const back = []
  let inSpace = false
  for (let i = 0; i < text.length; i++) {
    const ch = text[i]
    if (/\s/.test(ch)) {
      if (!inSpace) { out += ' '; back.push(i) }
      inSpace = true
    } else {
      out += ch; back.push(i); inSpace = false
    }
  }
  back.push(text.length)
  return { out, back }
}

/**
 * Every body sentence of `text`, in order, with its span in `text`.
 * @returns {{ sentences: string[], units: object[], unplaced: number }}
 */
export function placeUnits(text, pages) {
  const { body } = segmentDocument(text)
  const sentences = splitSentences(body || '')
  const { out, back } = squeeze(text)
  const cp = codePointIndex(text)
  const locate = pages ? pageLocator(pages) : null
  let cursor = 0
  let section = null
  let unplaced = 0
  const units = sentences.map((s, i) => {
    section = sectionOpenedBy(s) || section
    const stripped = stripHeadingPrefix(s)
    let at = out.indexOf(s, cursor)
    let reason = null
    if (at < 0) { at = -1; reason = 'not found in the text after the previous sentence' }
    let span = null
    if (at >= 0) {
      const start = back[at]
      const end = back[at + s.length - 1] + 1
      span = { start: cp(start), end: cp(end), u16: [start, end] }
      cursor = at + s.length
    } else unplaced++
    const where = locate ? locate(s) : { page: null, reason: 'source has no pages' }
    return {
      unit_index: i,
      text: s,
      heading_prefix: stripped !== s ? s.slice(0, s.length - stripped.length).trim() : null,
      is_label: isLabel(s),
      section,
      start: span ? span.start : null,
      end: span ? span.end : null,
      span_sha256: span ? sha256(text.slice(span.u16[0], span.u16[1])) : null,
      placed: !!span,
      ...(reason ? { unplaced_reason: reason } : {}),
      page: where.page ?? null,
      ...(where.basis ? { page_basis: where.basis } : {}),
      ...(where.reason ? { page_reason: where.reason } : {}),
      _u16: span ? span.u16 : null,
    }
  })
  return { sentences, units, unplaced }
}

const cueOf = (c) => ({ cue: c.cue || c.kind || null, span: c.span ? String(c.span).slice(0, 160) : null })

export function attributionFields(a) {
  if (!a) return null
  return {
    label: a.label ?? null,
    confidence: a.confidence ?? null,
    speaker: a.speaker ?? null,
    reason: a.reason ?? null,
    cues: (a.cues || []).slice(0, 6).map(cueOf),
  }
}

/** The measurement layer's reading of one sentence (rubric-invariant). */
export function measureFields(certainty, register, recommendation) {
  return {
    certainty: { tier: certainty.tier, hedges: certainty.hedges, boosters: certainty.boosters, attitude: certainty.attitude },
    register: register.register,
    causal_strength: REGISTER_STRENGTH[register.register],
    register_cues: (register.cues || []).map((c) => c.root),
    recommendation: { strength: recommendation.strength, cues: recommendation.cues || [] },
  }
}

const scope = (rec) => rec ? Object.fromEntries(['generic', 'present_tense', 'action_guiding'].map((k) => [k, rec[k]?.status === 'resolved' ? rec[k].value : null])) : null

/**
 * Every field the analysis gave one claim, its span (from its body sentence,
 * less any fused heading) and its id.
 */
export function claimFields({ c, record, unit, text, reportId, cp }) {
  let start = null, end = null, spanSha = null
  if (unit && unit.placed) {
    const [u0, u1] = unit._u16
    // c.text is c.sentence less a fused heading; find it inside the sentence's span.
    const { out, back } = squeeze(text.slice(u0, u1))
    const k = out.indexOf(c.text)
    if (k >= 0) {
      const s0 = u0 + back[k]
      const s1 = u0 + back[k + c.text.length - 1] + 1
      start = cp(s0); end = cp(s1); spanSha = sha256(text.slice(s0, s1))
    }
  }
  const placed = start != null
  return {
    claim_id: placed ? `${reportId}:${start}:${spanSha.slice(0, 16)}` : `${reportId}:unplaced:${c.id}:${sha256(c.text).slice(0, 16)}`,
    report_id: reportId,
    claim_index: c.id,
    unit_index: unit ? unit.unit_index : null,
    text: c.text,
    start, end, span_sha256: spanSha, placed,
    page: unit ? unit.page : null,
    section: c.section ?? null,
    heading_prefix: unit ? unit.heading_prefix : null,
    flags: {
      flag: c.flag ?? null,
      causal_overreach: !!c.overreach,
      overreach_distance: c.overreach ? c.overreach.distance : 0,
    },
    tier: c.tier?.key ?? null,
    tier_weight: c.tier?.weight ?? null,
    ...measureFields(c.certainty, c.register, c.recommendation),
    function: c.function ?? null,
    rung: c.rung ? { key: c.rung.key, rank: c.rung.rank } : null,
    cited_rung: c.citedRung ? { key: c.citedRung.key, rank: c.citedRung.rank } : null,
    in_document: !!c.inDocument,
    discounted: !!c.discounted,
    disclosed: !!c.disclosed,
    attribution: attributionFields(c.attribution),
    evidence: c.evidence ? { status: c.evidence.status ?? null, reason: c.evidence.reason ?? null, targets: (c.evidence.links || []).map((l) => l.target?.kind || null) } : null,
    citations: (c.citations || []).map((x) => ({ type: x.type, raw: String(x.raw || '').slice(0, 200) })),
    platitudes: PLATITUDES.filter((p) => phraseRe(p).test(c.text)),
    scope: scope(record),
  }
}

/** Units without their internal UTF-16 span. */
export const publicUnit = ({ _u16, ...u }) => u

export { codePointIndex }
