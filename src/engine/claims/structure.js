// ─────────────────────────────────────────────────────────────────────────────
// The shape of a document's claim structure (evidence-detection change set,
// Part 0), from position and connectives alone. Measurement only: analyze never
// calls it, the brief never shows it, and nothing but the harness reads it
// (scripts/sentence-baseline.mjs --structure, scripts/detection-read.mjs).
//
// The tree, over the claim set's statements in document order:
//   · the top level: the statements of the key claims (salience.js)
//   · a heading line opens a section; a numbered heading ("2.1 Study area")
//     nests by its number's depth, any other heading sits at the first level.
//     A section's first statement is its lead; the rest sit under the lead; a
//     lead that is not a key claim sits under the enclosing section's lead, or
//     directly under the top level. A statement before any heading sits
//     directly under the top level.
//   · connectives override the section: a statement that opens on a premise
//     marker ("Because …", "For example …") sits under the statement before it;
//     one that opens on a conclusion marker ("Therefore …", "This suggests …")
//     takes the statement before it underneath itself. A premise or conclusion
//     inside a sentence ("… because …", "…, which means …") adds one level
//     beneath that statement.
//
// Three measures (Kyle, Dec. 20):
//   · depth: the most levels between the top level and the deepest statement
//     beneath it (a stack of assertions with nothing under them is 1)
//   · branching: how many statements sit directly under the top level; also as
//     a share of the statements outside the top level
//   · leaf ratio: the share of statements with a citation token, a figure or
//     table reference, or a reference to the document's own data at or beneath
//     them. These markers are read from the text by pattern, as extraction reads
//     citation tokens; nothing from linkEvidence, grading or flags is read.
//
// Rubric-invariant. Reads text, positions, the claim set and the key claims.
// ─────────────────────────────────────────────────────────────────────────────

import { SUPERSCRIPT_MARKER } from '../lexicons/linkage.js'

export const STRUCTURE = {
  version: 1,
  // Every value and pattern PROVISIONAL — not ratified. Set Dec. 20, 2026,
  // before the first run (checks/evidence-detection-predictions.json).
  headingMaxWords: 8,
  headingMaxChars: 80,
  // A heading line seen this often is a running header or footer, not a section.
  runningHeaderMin: 3,
  numberedLevelCap: 4,
}

// Kyle's connective lexicon ("because", "therefore", "this suggests", "which
// means", "driven by", "given that") and their close variants.
const PREMISE_START = /^[“"‘(]?\s*(?:Because\b|Given\s+that\b|This\s+is\s+(?:largely\s+|partly\s+|mainly\s+)?because\b|That\s+is\s+because\b|(?:This|These|It|They)\s+(?:is|are|was|were)\s+(?:largely\s+|partly\s+|mainly\s+)?(?:driven|explained|caused)\s+by\b|For\s+(?:example|instance)\b|Specifically\b|In\s+particular\b)/
const CONCLUSION_START = /^[“"‘(]?\s*(?:Therefore\b|Thus\b|Hence\b|Consequently\b|As\s+a\s+(?:result|consequence)\b|Accordingly\b|This\s+(?:suggests|indicates|implies|means|shows|demonstrates)\b|These\s+(?:results|findings|data|observations|outcomes)\s+(?:suggest|indicate|imply|show|demonstrate)\b|Taken\s+together\b|Which\s+means\b)/
const INTERNAL = /.\b(?:because|given\s+that|driven\s+by|due\s+to|owing\s+to|which\s+means|which\s+suggests|which\s+indicates|thereby|therefore|thus|hence)\b/i

// Leaf markers, read from the text.
const CITATION = [
  /\[\s*\d+(?:\s*[-–—,]\s*\d+)*\s*\]/,                                       // [12], [3–5]
  /\([A-Z][\p{L}.'’-]+(?:\s+(?:et\s+al\.?|and|&)(?:\s+[A-Z][\p{L}.'’-]+)?)?,?\s*(?:19|20)\d{2}[a-z]?/u, // (Smith, 2020
  /[A-Z][\p{L}'’-]+(?:\s+(?:et\s+al\.?|and|&)(?:\s+[A-Z][\p{L}'’-]+)?)?\s+\((?:19|20)\d{2}[a-z]?\)/u,  // Smith (2020)
  /\b(?:doi:\s*)?10\.\d{4,}\/\S+|doi\.org\/\S+/i,
  /https?:\/\/[^\s)]+/i,
  /\b(?:according\s+to|cited\s+in|as\s+reported\s+by|published\s+in|data\s+from)\b/i,
]
const FIGURE = /\b(?:Fig(?:ure)?s?\.?|Tables?|Exhibits?|Charts?|Graphs?|Diagrams?)\s*\d+/i
const OWN_DATA = /\b(?:our|this|the\s+present|the\s+current)\s+(?:survey|study|analysis|data(?:set)?|research|findings|results|sample|experiment|measurements?|interviews?|model|simulation|evaluation)\b|\bwe\s+(?:found|surveyed|measured|observed|recorded|analy[sz]ed|interviewed|tested|collected|monitored)\b|\b(?:respondents|participants|interviewees)\b|\bn\s*=\s*\d/i

export function markerOf(text) {
  const t = String(text || '')
  if (CITATION.some((re) => re.test(t))) return 'citation'
  if (new RegExp(SUPERSCRIPT_MARKER.source, 'u').test(t)) return 'citation'
  if (FIGURE.test(t)) return 'figure'
  if (OWN_DATA.test(t)) return 'own-data'
  return null
}

const NUMBERED = /^(\d+(?:\.\d+){0,5})\.?\s+(?=[A-Z])/
const ROMAN = /^(?:[IVX]{1,5})\.\s+(?=[A-Z])/
const CAPTION = /^(?:Fig(?:ure)?s?\.?|Tables?|Exhibits?|Charts?|Source|Note|Page)\b/i
// A line ending on a function word is a sentence wrapped across lines, not a heading.
const WRAPPED = /\b(?:of|and|the|to|a|an|in|for|with|on|at|by|from|or|that|is|are|was|were|as|its|their|our|this|these|which|who|than|into|across|between)$/i

/** Heading lines of the layout: short, standing alone, not running headers. */
export function headingsOf(layout) {
  const lines = (layout?.lines || []).filter((l) => l.text)
  const seen = new Map()
  for (const l of lines) { const k = l.text.toLowerCase().replace(/\d+/g, '#'); seen.set(k, (seen.get(k) || 0) + 1) }
  const out = []
  for (const l of lines) {
    const t = l.text
    if (t.length > STRUCTURE.headingMaxChars) continue
    const words = t.split(/\s+/)
    if (words.length > STRUCTURE.headingMaxWords) continue
    if (!/\p{L}{3}/u.test(t) || /[.,;!?]$/.test(t) || CAPTION.test(t) || WRAPPED.test(t)) continue
    if (!/^[\p{Lu}\d]/u.test(t)) continue
    if (seen.get(t.toLowerCase().replace(/\d+/g, '#')) >= STRUCTURE.runningHeaderMin) continue
    const num = t.match(NUMBERED)
    // A numbered line that is a list item or a figure ("3 Key steps …" is a heading; "2020 was …" is not)
    if (num && Number(num[1].split('.')[0]) > 30) continue
    const level = num ? Math.min(STRUCTURE.numberedLevelCap, num[1].split('.').filter(Boolean).length) : ROMAN.test(t) ? 1 : 1
    out.push({ start: l.start, end: l.start + t.length, level, numbered: !!num })
  }
  return out
}

/**
 * @param {{ claims: object[], units: object[], salience: { ranked: object[] }, layout: object }} input
 *   claims: judged statements (k, text, claimId); units: identity units (id, members [{k, offset}]);
 *   salience: rankClaims' result (ranked [{id, key}]); layout: attribution's documentLayout of the body
 * @param {{ numbered?: boolean, headings?: boolean }} [variant]  diagnostics only, added after Part 0's
 *   first reading: numbered false reads every heading at the first level; headings false reads none
 *   (connectives alone). The defaults are the measure P18 decides on.
 */
export function documentStructure({ claims, units, salience, layout }, { numbered = true, headings: useHeadings = true } = {}) {
  const keyIds = new Set(salience.ranked.filter((r) => r.key).map((r) => r.id))
  const offsetOf = new Map()
  const unitOf = new Map()
  for (const u of units) for (const m of u.members) { offsetOf.set(m.k, m.offset); unitOf.set(m.k, u.id) }
  const nodes = claims
    .filter((c) => c.claimId && offsetOf.get(c.k) != null)
    .map((c) => ({ k: c.k, offset: offsetOf.get(c.k), top: keyIds.has(unitOf.get(c.k)), text: c.text, parent: null, clause: false, marker: markerOf(c.text) }))
    .sort((a, b) => a.offset - b.offset)
  const headings = useHeadings ? headingsOf(layout).filter((h) => !nodes.some((n) => n.offset >= h.start && n.offset < h.end)).map((h) => (numbered ? h : { ...h, level: 1 })) : []
  const counts = { headings: headings.length, numbered: headings.filter((h) => h.numbered).length, premiseStart: 0, conclusionStart: 0, internal: 0 }

  // Walk in document order; the section stack holds { level, lead }.
  const TOP = -1
  let stack = []
  let h = 0
  let prev = null
  let prevSection = null
  for (let i = 0; i < nodes.length; i++) {
    const n = nodes[i]
    while (h < headings.length && headings[h].start <= n.offset) {
      const hd = headings[h++]
      while (stack.length && stack[stack.length - 1].level >= hd.level) stack.pop()
      stack.push({ level: hd.level, lead: null, id: h })
    }
    const section = stack.length ? stack[stack.length - 1] : null
    const sameSection = prev != null && prevSection === section
    if (INTERNAL.test(n.text)) { n.clause = true; counts.internal++ }
    if (n.top) {
      n.parent = TOP
      if (section && section.lead == null) section.lead = i
    } else if (sameSection && PREMISE_START.test(n.text)) {
      n.parent = prev
      counts.premiseStart++
    } else if (sameSection && CONCLUSION_START.test(n.text) && !nodes[prev].top) {
      // The statement before becomes this one's premise; this one takes its place.
      n.parent = nodes[prev].parent
      nodes[prev].parent = i
      counts.conclusionStart++
    } else if (section) {
      if (section.lead == null) {
        section.lead = i
        const outer = [...stack].reverse().find((s) => s !== section && s.lead != null)
        n.parent = outer ? outer.lead : TOP
      } else n.parent = section.lead
    } else n.parent = TOP
    prev = i
    prevSection = section
  }

  // Levels: the top level is 0; a statement under the top level is 1.
  const level = new Array(nodes.length).fill(null)
  const levelOf = (i) => {
    const path = []
    let j = i
    while (j !== TOP && level[j] == null) { path.push(j); j = nodes[j].parent }
    let base = j === TOP ? 0 : level[j]
    for (let p = path.length - 1; p >= 0; p--) { const x = path[p]; base = nodes[x].top ? 0 : base + 1; level[x] = base }
    return level[i]
  }
  for (let i = 0; i < nodes.length; i++) levelOf(i)
  // A statement whose parent chain ends in the top group but that is itself top stays at 0.
  for (let i = 0; i < nodes.length; i++) if (nodes[i].top) level[i] = 0

  // Groundedness: a marker at or beneath.
  const children = nodes.map(() => [])
  nodes.forEach((n, i) => { if (n.parent !== TOP && n.parent != null) children[n.parent].push(i) })
  const grounded = new Array(nodes.length).fill(null)
  const groundedOf = (i) => {
    const stackG = [[i, false]]
    while (stackG.length) {
      const [j, done] = stackG.pop()
      if (grounded[j] != null) continue
      if (done) { grounded[j] = !!nodes[j].marker || children[j].some((c) => grounded[c]); continue }
      stackG.push([j, true])
      for (const c of children[j]) if (grounded[c] == null) stackG.push([c, false])
    }
    return grounded[i]
  }
  // The top level stands over everything beneath it.
  const anyMarker = nodes.some((n) => n.marker)
  for (let i = 0; i < nodes.length; i++) groundedOf(i)
  for (let i = 0; i < nodes.length; i++) if (nodes[i].top) grounded[i] = !!nodes[i].marker || anyMarker

  const nonTop = nodes.map((n, i) => i).filter((i) => !nodes[i].top)
  const depthOf = (i) => level[i] + (nodes[i].clause ? 1 : 0)
  const depth = nodes.length ? Math.max(...nodes.map((_, i) => depthOf(i))) : 0
  const branching = nonTop.filter((i) => level[i] === 1).length
  return {
    version: STRUCTURE.version,
    statements: nodes.length,
    top: nodes.length - nonTop.length,
    depth,
    meanDepth: nonTop.length ? nonTop.reduce((s, i) => s + depthOf(i), 0) / nonTop.length : 0,
    branching,
    branchingShare: nonTop.length ? branching / nonTop.length : null,
    leafRatio: nodes.length ? grounded.filter(Boolean).length / nodes.length : null,
    markerRate: nodes.length ? nodes.filter((n) => n.marker).length / nodes.length : null,
    markers: nodes.reduce((m, n) => { if (n.marker) m[n.marker] = (m[n.marker] || 0) + 1; return m }, {}),
    levels: level.reduce((m, l) => { m[l] = (m[l] || 0) + 1; return m }, {}),
    counts,
  }
}
