// ─────────────────────────────────────────────────────────────────────────────
// The third section reader (claim-unit Part C): the sections where a document
// states its argument in brief (abstract, executive summary, highlights, key
// takeaways or findings, summary) and where it closes it (conclusions, a
// closing summary). Read by salience alone. Tracker A (measure/segment.js,
// IMRaD sections for claim function) and Tracker B (lexicons/attribution.js,
// sections for attribution) are untouched and do not read this.
//
// It reads the layout attribution already built (attribution.js,
// documentLayout): the whitespace-collapsed text, its lines and paragraph
// starts, so its offsets are the ones locateSentences gives every sentence.
// Read-only and rubric-invariant.
// ─────────────────────────────────────────────────────────────────────────────

import { HEADING_MAX_CHARS, SECTION_KINDS } from '../lexicons/attribution.js'

const NUM = String.raw`(?:\d+(?:\.\d+)*\.?\s+)?`
// kind → [group, heading, run-in heading]. PROVISIONAL — not ratified (each
// pattern). Kyle's list (Abstract, Executive Summary, Highlights, Key
// Takeaways, Conclusions, Summary, Closing Summary), plus Key Findings, the AEC
// reports' usual name for the same section, a bare "Takeaway" callout, and the
// singular "Conclusion". The run-in form is matched in the text's own case
// only (Title Case or capitals), after a sentence's end: "… 26502459 Abstract
// Background: …", "… scores. Conclusions: Cognitive …".
export const SALIENCE_SECTIONS = [
  ['abstract', 'summary', 'Abstract|ABSTRACT'],
  ['executive-summary', 'summary', 'Executive Summary|EXECUTIVE SUMMARY'],
  ['highlights', 'summary', '(?:Key )?Highlights|(?:KEY )?HIGHLIGHTS'],
  ['key-takeaways', 'summary', '(?:Key )?Takeaways?|Key Findings|(?:KEY )?TAKEAWAYS?|KEY FINDINGS'],
  ['summary', 'summary', 'Summary|SUMMARY|In Summary'],
  ['conclusions', 'conclusion', 'Conclusions?|CONCLUSIONS?|Concluding Remarks|CONCLUDING REMARKS'],
  ['closing-summary', 'conclusion', 'Closing Summary|CLOSING SUMMARY'],
].map(([kind, group, words]) => ({ kind, group, line: new RegExp(`^${NUM}(?:${words})\\b`, 'i'), runIn: new RegExp(`(^|[.!?:;)\\]”"’]\\s|\\d\\s)(${words}):?\\s+(?=[A-Z“"‘])`, 'g') }))
export const SECTION_WORDS = {
  abstract: 'the abstract', 'executive-summary': 'the executive summary', highlights: 'the highlights',
  'key-takeaways': 'the key takeaways or findings', summary: 'the summary', conclusions: 'the conclusions', 'closing-summary': 'the closing summary',
}

export const SECTIONS = {
  // The furthest a section runs, by kind (characters). PROVISIONAL — not ratified.
  maxChars: { abstract: 2500, 'executive-summary': 6000, highlights: 4000, 'key-takeaways': 4000, summary: 4000, conclusions: 4000, 'closing-summary': 4000 },
  headingMaxWords: 8,  // PROVISIONAL — not ratified (a bare line this short, standing alone, ends a section)
}

// Run-in headings that end a section in text with no line breaks. PROVISIONAL
// — not ratified (each list). End matter ends every section; the IMRaD
// headings end any but an abstract, whose own subheads they are.
const ENDS_ANY = /(?:^|[.!?:;)\]”"’]\s|\d\s)(?:Introduction|INTRODUCTION|Keywords|KEYWORDS|References|REFERENCES|Acknowledge?ments?|ACKNOWLEDGE?MENTS?|Editor[’']s Note|Correction|Erratum|Funding|Competing Interests|Conflicts? of Interest|Appendix|APPENDIX|About the Authors?|Citation|Received):?\s/g
const ENDS_BODY = /(?:^|[.!?:;)\]”"’]\s|\d\s)(?:Methods?|METHODS?|Methodology|METHODOLOGY|Background|BACKGROUND|Discussion|DISCUSSION|Literature Review|LITERATURE REVIEW)\s*:?\s+(?=[A-Z“"‘])/g
function firstMatch(re, norm, from, to) {
  re.lastIndex = from
  const m = re.exec(norm)
  return m && m.index < to ? m.index + (m[0].length - m[0].trimStart().length) : null
}

const PAGE_AFTER = /\s\.*\s*\d{1,3}$/                       // a table-of-contents line: "Executive Summary .... 3"
const TERMINAL = /[.!?;:,]$/

// A heading line that names one of these sections: the whole line, or the
// line's start run into the first sentence ("Executive Summary The industry …").
function lineHeading(text) {
  if (!text || PAGE_AFTER.test(text)) return null
  for (const h of SALIENCE_SECTIONS) {
    const m = text.match(h.line)
    if (!m) continue
    const rest = text.slice(m[0].length)
    if (text.length <= HEADING_MAX_CHARS && /^\s*[:–—-]?\s*$/.test(rest)) return { ...h, at: 0 }
    if (/^\s*[:–—-]?\s+[A-Z0-9“"‘']/.test(rest)) return { ...h, at: m[0].length }
  }
  return null
}

/**
 * The summary and conclusion sections of a body, in layout offsets.
 * @param {{ norm:string, lines:{start:number,text:string}[], paraStarts:number[] }} layout
 * @returns {{ kind:string, group:'summary'|'conclusion', start:number, end:number, how:'line'|'run-in' }[]}
 */
export function readSalienceSections(layout) {
  if (!layout?.lines) return []
  const paraStart = new Set(layout.paraStarts || [])
  const lines = layout.lines
  // A line ends a section when it is any tracker's heading, or a short bare
  // line standing as its own paragraph (a heading the trackers do not name).
  const endsSection = (i) => {
    const l = lines[i]
    if (!l.text || l.text.length > HEADING_MAX_CHARS) return false
    if (lineHeading(l.text) || SECTION_KINDS.some(([, re]) => re.test(l.text))) return true
    const alone = paraStart.has(l.start) && (i + 1 >= lines.length || paraStart.has(lines[i + 1].start))
    return alone && !TERMINAL.test(l.text) && /^[A-Z0-9]/.test(l.text) && l.text.split(/\s+/).length <= SECTIONS.headingMaxWords
  }
  // Headings: on a line of their own or opening one; then run in mid-line.
  const found = []
  lines.forEach((l, i) => { const h = lineHeading(l.text); if (h) found.push({ kind: h.kind, group: h.group, start: l.start + h.at, line: i, how: 'line' }) })
  const lineStarts = new Set(found.map((f) => lines[f.line].start))
  for (const h of SALIENCE_SECTIONS) {
    h.runIn.lastIndex = 0
    let m
    while ((m = h.runIn.exec(layout.norm))) {
      const at = m.index + m[1].length
      if (lineStarts.has(at) || found.some((f) => f.start === at + m[2].length || Math.abs(f.start - at) <= m[2].length)) continue
      found.push({ kind: h.kind, group: h.group, start: at + m[0].length - m[1].length, line: null, how: 'run-in' })
    }
  }
  found.sort((a, b) => a.start - b.start)
  const out = []
  for (const f of found) {
    const open = out[out.length - 1]
    // An abstract's own "Conclusions:" is part of the abstract.
    if (open && open.kind === 'abstract' && f.group === 'conclusion' && f.start < open.end) continue
    let end = Math.min(layout.norm.length, f.start + SECTIONS.maxChars[f.kind])
    const from = f.line != null ? f.line + 1 : lines.findIndex((l) => l.start > f.start)
    for (let j = Math.max(0, from); j >= 0 && j < lines.length && lines[j].start < end; j++) {
      if (lines[j].start > f.start && endsSection(j)) { end = lines[j].start; break }
    }
    for (const re of f.kind === 'abstract' ? [ENDS_ANY] : [ENDS_ANY, ENDS_BODY]) {
      const at = firstMatch(re, layout.norm, f.start + 1, end)
      if (at != null && at > f.start) end = at
    }
    if (open && f.start < open.end) open.end = f.start
    out.push({ kind: f.kind, group: f.group, start: f.start, end, how: f.how })
  }
  return out.filter((s) => s.end > s.start)
}

/** The section an offset sits in, or null. */
export function sectionAt(sections, offset) {
  if (offset == null) return null
  for (const s of sections) if (offset >= s.start && offset < s.end) return s
  return null
}
