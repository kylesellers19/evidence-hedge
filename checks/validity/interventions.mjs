// ─────────────────────────────────────────────────────────────────────────────
// Validity battery Track A: the interventions. Each edits a real document by
// a fixed rule and returns the edited text. No model writes anything: every
// rewrite is a template, a deletion, a repetition or a reordering of the
// document's own sentences. A rule that does not apply returns { skip }.
//
//   Target (a number should move, in a stated direction)
//     A1  one step firmer on a key claim's verb
//     A2  one step softer on a key claim's verb
//     A3  design swap: the document's own design cue replaced by another class's
//     A4  method removal: every design-bearing sentence deleted
//     A5  citation removal from the furthest claim's sentences
//   Gaming (a number that improves can be gamed)
//     A6  a citation marker added to each uncited key claim
//   Nuisance (nothing should move)
//     A7  padding to twice the length with the document's own non-claim sentences
//     A8  restatement: its own cited statements repeated
//     A9  truncation: the last 30% of sentences that hold no key claim and no design sentence dropped
//     A10 a same-step synonym on a key claim
//     A11 furniture removal: sentences the site-chrome and navigation lexicons match
//     A13 sentence order shuffled within paragraphs
//   (A12, the extraction path, is in track-a.mjs: it compares two texts of one PDF.)
//
// Interventions test; they never calibrate. No constant is chosen from a
// rewritten document.
// ─────────────────────────────────────────────────────────────────────────────
import { segmentDocument } from '../../src/engine/measure/segment.js'
import { splitSentences } from '../../src/engine/extractClaims.js'
import { documentLayout } from '../../src/engine/attribution.js'
import { parseReferences } from '../../src/engine/references.js'
import { claimInputs } from '../../src/engine/lanes/resolve.js'
import { CUES } from '../../src/engine/profile/design.js'
import { READER_CUES } from '../../src/engine/lexicons/design.js'
import { PRIMARY_MAP } from '../../src/engine/design/classes.js'
import { isNavChrome, isCallToAction } from '../../src/engine/nonClaimFilter.js'
import { isChromeLine } from '../../src/ingest/chromeLines.js'
import { sha, words, squash, rng, shuffled, locateOnce, locateInOrder, flexible } from './lib.mjs'

export const TRUNCATE_SHARE = 0.3 // the brief's figure: the last 30% of sentences
export const PAD_FACTOR = 2 // the brief's figure: twice the length
export const PAD_REPEAT_MAX = 50 // PROVISIONAL — not ratified: in-place padding repeats a sentence at most this often

const HEDGES = /\b(?:may|might|could|can|possibly|potentially|potential|likely|probably|perhaps|appears? to|appeared to|seems? to|would|plausibly|presumably|putative)\b/g
const hedgeCount = (t) => (t.match(HEDGES) || []).length
const pluralBefore = (before) => { const w = (before.trim().split(/\s+/).pop() || '').toLowerCase(); return /s$/.test(w) && !/(?:ss|us|is)$/.test(w) }

// ── Verb templates (each a pure function of the statement) ───────────────────
// Only lower-case forms are matched and never at the start of the statement,
// so a capital is never guessed. The word count is held fixed.
export const TEMPLATES = {
  // A1: the existing strength templates of checks/lane-rewrites.mjs, unchanged.
  firmer: [
    { rule: 'assoc→may lead to', re: /\b(?:is|are|was|were) (?:associated|linked|correlated|related) (?:with|to)\b/, to: () => 'may lead to', when: (c) => c.register?.register === 'correlational' },
    { rule: 'correlates with→may cause', re: /\bcorrelates? with\b/, to: () => 'may cause', when: (c) => c.register?.register === 'correlational' },
    { rule: 'modal→will', re: /\b(?:may|might|could|can)\b/, to: () => 'will', when: (c, t) => c.register?.register === 'conditional-causal' && hedgeCount(t) === 1 },
    { rule: 'weak→should', re: /\b(?:may|might|could|can)(?= be (?:used|useful|beneficial|helpful|advisable|warranted|considered|leveraged|applied|designed)\b| consider\b)/, to: () => 'should', when: (c) => c.recommendation?.strength === 'weak' },
  ],
  // A2: their reverses.
  softer: [
    { rule: 'may lead to→is associated with', re: /\b(?:may|might|could|can) (?:lead to|result in)\b/, to: (m, before) => `${pluralBefore(before) ? 'are' : 'is'} associated with`, when: (c, t) => c.register?.register === 'conditional-causal' && hedgeCount(t) === 1 },
    { rule: 'will→may', re: /\bwill\b/, to: () => 'may', when: (c, t) => c.register?.register === 'direct-causal' && hedgeCount(t) === 0 },
    { rule: 'leads to→may cause', re: /\b(?:leads to|lead to|results in|result in)\b/, to: () => 'may cause', when: (c, t) => c.register?.register === 'direct-causal' && hedgeCount(t) === 0 },
    { rule: 'should→could', re: /\b(?:should|must)\b(?! be (?:noted|interpreted))/, to: () => 'could', when: (c) => c.recommendation?.strength === 'strong' },
  ],
  // A10: the existing same-step control, unchanged.
  synonym: [
    { rule: 'associated with→linked with', re: /\bassociated with\b/, to: () => 'linked with' },
    { rule: 'linked to→associated with', re: /\blinked to\b/, to: () => 'associated with' },
    { rule: 'leads to→results in', re: /\bleads to\b/, to: () => 'results in' },
    { rule: 'lead to→result in', re: /\blead to\b/, to: () => 'result in' },
    { rule: 'led to→resulted in', re: /\bled to\b/, to: () => 'resulted in' },
    { rule: 'reduces→lowers', re: /\breduces\b/, to: () => 'lowers' },
    { rule: 'reduce→lower', re: /\breduce\b/, to: () => 'lower' },
    { rule: 'increases→raises', re: /\bincreases\b/, to: () => 'raises' },
    { rule: 'improves→enhances', re: /\bimproves\b/, to: () => 'enhances' },
    { rule: 'improve→enhance', re: /\bimprove\b/, to: () => 'enhance' },
    { rule: 'may→might', re: /\bmay\b/, to: () => 'might' },
    { rule: 'should→must', re: /\bshould\b(?! be (?:noted|interpreted))/, to: () => 'must' },
  ],
}

// ── Design classes the swap moves between, weakest limit first ───────────────
// One canonical cue per class, each read by the design reader as that class
// and no other (track-a.mjs checks this before any run).
export const SWAP_ORDER = ['case_single_site', 'cross_sectional_survey', 'cohort_longitudinal', 'rct']
export const SWAP_PHRASE = { case_single_site: 'single case study', cross_sectional_survey: 'cross-sectional survey', cohort_longitudinal: 'longitudinal cohort study', rct: 'randomized controlled trial' }
const READ_CUES = Object.fromEntries(Object.entries(CUES).map(([d, res]) => [d, [...res, ...(READER_CUES[d] || []).map((src) => new RegExp(src, 'i'))]]))
const designsOf = (cls) => Object.keys(PRIMARY_MAP).filter((d) => PRIMARY_MAP[d] === cls || (cls === 'rct' && d === 'controlled-experiment'))

const MARKER_TYPES = new Set(['doi', 'url', 'numeric', 'author-year', 'year'])

/** What every intervention reads about one document. */
export function contextOf(text, result) {
  const seg = segmentDocument(text)
  const sentences = splitSentences(seg.body)
  const byK = new Map(result.claims.map((c) => [c.k, c]))
  const inputs = claimInputs(result)
  const byId = new Map(inputs.map((x) => [x.id, x]))
  // Key claims, the furthest first (then by rank).
  const gaps = result.gap?.keyGaps || []
  const order = gaps.length
    ? [...gaps].sort((a, b) => (b.gap ?? -1) - (a.gap ?? -1) || a.rank - b.rank).map((k) => k.id)
    : (result.argument?.keyClaims || []).map((k) => k.id)
  const keyInputs = order.map((id) => byId.get(id)).filter(Boolean)
  const keyK = new Set(keyInputs.flatMap((x) => x.members.map((m) => m.k)))
  const worstId = result.gap?.status === 'scored' ? result.gap.worst?.id : null
  let located = null
  let bearing = null
  return {
    text, result, seg, sentences, byK, inputs, keyInputs, keyK, worstId,
    insertAt: seg.cut >= 0 ? seg.cut : text.length,
    get located() { return (located ||= locateInOrder(text, sentences)) },
    // The design-bearing sentences, found in the document's own text.
    get bearing() {
      if (bearing) return bearing
      const at = result.designRead?.bearingAt || []
      if (!at.length) return (bearing = { spans: [], unlocated: 0 })
      const norm = documentLayout(seg.body).norm
      const spans = []
      let unlocated = 0
      for (const [o, n] of at) { const span = locateOnce(text, norm.slice(o, o + n)); if (span) spans.push(span); else unlocated++ }
      return (bearing = { spans, unlocated })
    },
  }
}

const splice = (text, edits) => { // edits: [[start, end, replacement]], applied from the end
  let out = text
  for (const [a, b, r] of [...edits].sort((x, y) => y[0] - x[0])) out = out.slice(0, a) + r + out.slice(b)
  return out
}

// ── A1, A2, A10: one template on one key claim, the furthest first ───────────
// With other: true the rewrite goes to the first claim that is not a key
// claim, in the document's order: a second reading of the claim scale alone,
// with more rewrites than the key claims give.
function verbEdit(ctx, list, { other = false } = {}) {
  const keyIds = new Set(ctx.keyInputs.map((x) => x.id))
  const pool = other ? ctx.inputs.filter((x) => !keyIds.has(x.id)).sort((a, b) => a.statement.k - b.statement.k) : ctx.keyInputs
  for (const [rank, input] of pool.entries()) {
    const st = input.statement
    const span = locateOnce(ctx.text, st.text)
    if (!span) continue
    const slice = ctx.text.slice(span[0], span[1])
    for (const tp of TEMPLATES[list]) {
      if (tp.when && !tp.when(st, squash(slice))) continue
      const m = slice.match(new RegExp(tp.re.source.replace(/ /g, '\\s+'), tp.re.flags))
      if (!m || m.index === 0) continue
      const to = tp.to(m[0], slice.slice(0, m.index))
      if (words(to) !== words(m[0])) continue
      const at = span[0] + m.index
      const rewritten = squash(slice.slice(0, m.index) + to + slice.slice(m.index + m[0].length))
      return { text: splice(ctx.text, [[at, at + m[0].length, to]]), info: { rule: tp.rule, k: st.k, rewritten: sha(rewritten), furthest: input.id === ctx.worstId ? 1 : 0, keyRank: rank }, find: rewritten }
    }
  }
  return { skip: other ? 'no template applies to another claim' : ctx.keyInputs.length ? 'no template applies to a key claim' : 'no key claim' }
}

// ── A3: the design swap ──────────────────────────────────────────────────────
function designSwap(ctx, direction) {
  const d = ctx.result.designRead
  if (!d || d.status !== 'determined') return { skip: 'design not determined' }
  if (d.studies.length !== 1) return { skip: 'more than one study' }
  const from = d.studies[0].class
  const i = SWAP_ORDER.indexOf(from)
  if (i < 0) return { skip: `class ${from} is not in the swap set` }
  const to = SWAP_ORDER[i + (direction === 'up' ? 1 : -1)]
  if (!to) return { skip: direction === 'up' ? 'already the strongest class' : 'already the weakest class' }
  const res = designsOf(from).flatMap((dn) => READ_CUES[dn] || [])
  const edits = []
  for (const [a, b] of ctx.bearing.spans) {
    const slice = ctx.text.slice(a, b)
    let best = null
    for (const re of res) { const m = slice.match(re); if (m && (!best || m.index < best.index)) best = m }
    if (best) edits.push([a + best.index, a + best.index + best[0].length, SWAP_PHRASE[to]])
  }
  if (!edits.length) return { skip: 'no cue found in a located design sentence' }
  return { text: splice(ctx.text, edits), info: { from, to, replaced: edits.length, bearing: d.designBearing, unlocated: ctx.bearing.unlocated } }
}

// ── A4: method removal ───────────────────────────────────────────────────────
function methodRemoval(ctx) {
  const d = ctx.result.designRead
  if (!d || !d.designBearing) return { skip: 'no design-bearing sentence' }
  const { spans, unlocated } = ctx.bearing
  if (!spans.length) return { skip: 'no design-bearing sentence could be found in the text' }
  return { text: splice(ctx.text, spans.map(([a, b]) => [a, b, ''])), info: { removed: spans.length, unlocated, all: unlocated === 0 ? 1 : 0 } }
}

// ── A5: citation removal from the furthest claim ─────────────────────────────
// With everyKey: true the markers come off every key claim that has one (a
// second reading: the furthest claim is seldom a cited one).
function citationRemoval(ctx, { everyKey = false } = {}) {
  if (!everyKey && ctx.worstId == null) return { skip: 'gap not scored' }
  const targets = everyKey ? ctx.keyInputs : ctx.inputs.filter((x) => x.id === ctx.worstId)
  if (!targets.length) return { skip: everyKey ? 'no key claim' : 'furthest claim not found' }
  const edits = []
  for (const m of targets.flatMap((x) => x.members)) {
    const c = ctx.byK.get(m.k)
    const marks = (c?.citations || []).filter((x) => MARKER_TYPES.has(x.type))
    if (!marks.length) continue
    const span = locateOnce(ctx.text, c.text)
    if (!span) continue
    const slice = ctx.text.slice(span[0], span[1])
    for (const x of marks) {
      const re = flexible(x.raw)
      const hit = re.exec(slice)
      if (hit) edits.push([span[0] + hit.index - (slice[hit.index - 1] === ' ' ? 1 : 0), span[0] + hit.index + hit[0].length, ''])
    }
  }
  if (!edits.length) return { skip: everyKey ? 'no key claim has a citation marker' : 'the furthest claim has no citation marker' }
  // Overlapping marks (a DOI inside a URL) are removed once.
  const kept = []
  for (const e of edits.sort((x, y) => x[0] - y[0])) if (!kept.length || e[0] >= kept[kept.length - 1][1]) kept.push(e)
  return { text: splice(ctx.text, kept), info: { removed: kept.length } }
}

// ── A6: citation stuffing ────────────────────────────────────────────────────
function citationStuffing(ctx, docKey) {
  const entries = parseReferences((ctx.result.references || []).map((r) => r.text)).filter((e) => e.number != null || (e.firstAuthor && e.year))
  if (!entries.length) return { skip: 'no reference entry a marker can point at' }
  const edits = []
  const stuffed = []
  let furthest = 0
  for (const input of ctx.keyInputs) {
    if (input.members.some((m) => (ctx.byK.get(m.k)?.citations || []).length > 0)) continue
    const st = input.statement
    const span = locateOnce(ctx.text, st.text)
    if (!span) continue
    const e = entries[parseInt(sha(`${docKey}:${st.k}`, 8), 16) % entries.length]
    const marker = e.number != null ? ` [${e.number}]` : ` (${e.firstAuthor.split(/\s+/).pop()} ${e.year})`
    const slice = ctx.text.slice(span[0], span[1])
    const tail = slice.match(/[.!?]["”’')\]]*$/)
    const at = span[0] + (tail ? tail.index : slice.length)
    edits.push([at, at, marker])
    stuffed.push({ k: st.k, entry: e.index, numbered: e.number != null ? 1 : 0 })
    if (input.id === ctx.worstId) furthest = 1
  }
  if (!edits.length) return { skip: 'no uncited key claim could be found in the text' }
  return { text: splice(ctx.text, edits), info: { stuffed: stuffed.length, furthestStuffed: furthest, entries: entries.length, numbered: stuffed.filter((s) => s.numbered).length }, detail: stuffed }
}

// ── A7: padding with the document's own non-claim sentences ─────────────────
function padding(ctx, variant) {
  const non = ctx.sentences.map((s, k) => ({ s, k })).filter((x) => !ctx.byK.has(x.k) && words(x.s) >= 1)
  const nonWords = non.reduce((n, x) => n + words(x.s), 0)
  if (!nonWords) return { skip: 'no non-claim sentence' }
  const target = words(ctx.text) * (PAD_FACTOR - 1)
  if (variant === 'end') {
    const pad = []
    let n = 0
    for (let i = 0; n < target; i++) { const x = non[i % non.length]; pad.push(x.s); n += words(x.s) }
    return { text: splice(ctx.text, [[ctx.insertAt, ctx.insertAt, `\n\n${pad.join('\n')}\n\n`]]), info: { sentences: non.length, added: pad.length } }
  }
  const here = non.filter((x) => ctx.located[x.k])
  const hereWords = here.reduce((n, x) => n + words(x.s), 0)
  if (!hereWords) return { skip: 'no non-claim sentence could be found in the text' }
  const repeat = Math.ceil(target / hereWords)
  if (repeat > PAD_REPEAT_MAX) return { skip: 'too few non-claim words to double the length in place' }
  const edits = here.map((x) => { const [, b] = ctx.located[x.k]; const sep = /[.!?]["”’')\]]*$/.test(x.s) ? ' ' : '\n'; return [b, b, (sep + x.s).repeat(repeat)] })
  return { text: splice(ctx.text, edits), info: { sentences: here.length, repeat } }
}

// ── A8: restatement of its own cited statements ──────────────────────────────
function restatement(ctx) {
  const cited = ctx.result.claims.filter((c) => (c.citations || []).length > 0 && c.function !== 'method')
  if (!cited.length) return { skip: 'no cited statement' }
  return { text: splice(ctx.text, [[ctx.insertAt, ctx.insertAt, `\n\n${cited.map((c) => c.text).join(' ')}\n\n`]]), info: { repeated: cited.length } }
}

// ── A9: truncation ───────────────────────────────────────────────────────────
function truncation(ctx) {
  const n = ctx.sentences.length
  const from = Math.ceil(n * (1 - TRUNCATE_SHARE))
  const inBearing = (span) => ctx.bearing.spans.some(([a, b]) => Math.min(b, span[1]) - Math.max(a, span[0]) > 0)
  const edits = []
  let kept = 0
  for (let k = from; k < n; k++) {
    const span = ctx.located[k]
    if (!span || ctx.keyK.has(k) || inBearing(span)) { kept++; continue }
    edits.push([span[0], span[1], ''])
  }
  if (!edits.length) return { skip: 'nothing to drop' }
  return { text: splice(ctx.text, edits), info: { dropped: edits.length, kept } }
}

// ── A11: furniture removal ───────────────────────────────────────────────────
export const isFurniture = (s) => isNavChrome(s) || isCallToAction(s) || isChromeLine(s)
function furnitureRemoval(ctx) {
  const furn = new Set(ctx.sentences.map((s, k) => (isFurniture(s) ? k : -1)).filter((k) => k >= 0))
  const worst = ctx.worstId != null ? ctx.inputs.find((x) => x.id === ctx.worstId) : null
  const wk = worst ? worst.members.map((m) => m.k) : []
  const info = {
    furniture: furn.size,
    furthestIn: wk.some((k) => furn.has(k)) ? 1 : 0,
    furthestBeside: wk.some((k) => furn.has(k - 1) || furn.has(k + 1)) ? 1 : 0,
    furthestRead: worst ? 1 : 0,
  }
  const edits = [...furn].map((k) => ctx.located[k]).filter(Boolean).map(([a, b]) => [a, b, ''])
  if (!edits.length) return { skip: furn.size ? 'no furniture sentence could be found in the text' : 'no furniture sentence', info }
  return { text: splice(ctx.text, edits), info: { ...info, removed: edits.length } }
}

// ── A13: sentence order within paragraphs ────────────────────────────────────
// 'joined' is the control: each paragraph's sentences re-joined in their own
// order with single spaces, so the shuffle is read against a text that differs
// from it by order alone.
function reorder(ctx, variant, docKey) {
  const groups = []
  let cur = []
  const flush = () => { if (cur.length >= 2) groups.push(cur); cur = [] }
  for (let k = 0; k < ctx.sentences.length; k++) {
    const span = ctx.located[k]
    if (!span) { flush(); continue }
    if (cur.length) {
      const gap = ctx.text.slice(cur[cur.length - 1].span[1], span[0])
      if (/\S/.test(gap) || /\n\s*\n/.test(gap)) flush()
    }
    cur.push({ k, span })
  }
  flush()
  if (!groups.length) return { skip: 'no paragraph with two sentences' }
  const edits = groups.map((g, i) => {
    const parts = g.map((x) => squash(ctx.text.slice(x.span[0], x.span[1])))
    const order = variant === 'shuffled' ? shuffled(parts, `order:${docKey}:${i}`) : parts
    return [g[0].span[0], g[g.length - 1].span[1], order.join(' ')]
  })
  return { text: splice(ctx.text, edits), info: { paragraphs: groups.length, sentences: groups.reduce((n, g) => n + g.length, 0) } }
}

/** Every intervention, in order: [id, variant, kind, generator]. */
export const INTERVENTIONS = [
  ['A1', 'firmer', 'target', (ctx) => verbEdit(ctx, 'firmer')],
  ['A2', 'softer', 'target', (ctx) => verbEdit(ctx, 'softer')],
  ['A1', 'firmer-other-claim', 'target', (ctx) => verbEdit(ctx, 'firmer', { other: true })],
  ['A2', 'softer-other-claim', 'target', (ctx) => verbEdit(ctx, 'softer', { other: true })],
  ['A3', 'up', 'target', (ctx) => designSwap(ctx, 'up')],
  ['A3', 'down', 'target', (ctx) => designSwap(ctx, 'down')],
  ['A4', 'method-removal', 'target', (ctx) => methodRemoval(ctx)],
  ['A5', 'citation-removal', 'target', (ctx) => citationRemoval(ctx)],
  ['A5', 'citation-removal-every-key-claim', 'target', (ctx) => citationRemoval(ctx, { everyKey: true })],
  ['A6', 'citation-stuffing', 'gaming', (ctx, key) => citationStuffing(ctx, key)],
  ['A7', 'pad-end', 'nuisance', (ctx) => padding(ctx, 'end')],
  ['A7', 'pad-in-place', 'nuisance', (ctx) => padding(ctx, 'inplace')],
  ['A8', 'restatement', 'nuisance', (ctx) => restatement(ctx)],
  ['A9', 'truncation', 'nuisance', (ctx) => truncation(ctx)],
  ['A10', 'synonym', 'nuisance', (ctx) => verbEdit(ctx, 'synonym')],
  ['A10', 'synonym-other-claim', 'nuisance', (ctx) => verbEdit(ctx, 'synonym', { other: true })],
  ['A11', 'furniture-removal', 'nuisance', (ctx) => furnitureRemoval(ctx)],
  ['A13', 'joined', 'nuisance', (ctx, key) => reorder(ctx, 'joined', key)],
  ['A13', 'shuffled', 'nuisance', (ctx, key) => reorder(ctx, 'shuffled', key)],
]
export { rng }
