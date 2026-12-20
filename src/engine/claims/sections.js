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
// kind → [group, heading words]. PROVISIONAL — not ratified (each pattern).
// Version 1 was Kyle's list (Abstract, Executive Summary, Highlights, Key
// Takeaways, Conclusions, Summary, Closing Summary) with Key Findings and the
// singular forms. Version 2 (the Part C repair, Dec. 19) adds what the corpus
// itself says: every heading line in the 1,860 AEC texts was pulled and grouped
// by normalized form (checks/reports/claim-unit-headings.json), and a form was
// added when it appears in three or more documents, its words name a summary or
// a close, and its median position agrees with its group (a close sits past the
// middle; callouts such as key takeaways are taken wherever they sit, as
// version 1 took them). Sections that only advise (Recommendations, Next Steps,
// Call to Action) are left out: claim function already weights advice, and
// position would count it twice. "Opportunity" is left out: in this corpus it
// heads a case study's challenge-and-solution triad, not a close.
// The run-in form is matched in the text's own case only (Title Case or
// capitals), after a sentence's end: "… 26502459 Abstract Background: …",
// "… scores. Conclusions: Cognitive …".
const KINDS = [
  ['abstract', 'summary', ['Abstract']],
  ['executive-summary', 'summary', ['Executive Summary', 'Summary of (?:Key )?Findings', 'Headline Findings']],
  ['highlights', 'summary', ['(?:Key )?Highlights']],
  ['key-takeaways', 'summary', ['(?:Key )?Takeaways?', 'Key Findings?', 'Key Insights', 'Key Messages', 'At a Glance']],
  ['summary', 'summary', ['Summary', 'In Summary']],
  ['conclusions', 'conclusion', ['Conclusions?', 'Concluding Remarks', 'Discussion and Conclusions?', 'Conclusions? and Recommendations']],
  ['closing-summary', 'conclusion', ['Closing Summary']],
  ['looking-ahead', 'conclusion', ['Looking (?:Ahead|Forward)', 'Moving Forward', 'The Way Forward', "What[’']s Next", '(?:Future )?Outlook']],
  ['final-thoughts', 'conclusion', ['(?:Final|Closing) Thoughts', 'The Bottom Line']],
  ['implications', 'conclusion', ['What This Means', 'Implications', 'Why It Matters']],
]
// Title Case as written, and the same words in capitals.
const caps = (w) => w.replace(/(\\?[a-z]+)/g, (m) => (m.startsWith('\\') ? m : m.toUpperCase()))
export const SALIENCE_SECTIONS = KINDS.map(([kind, group, list]) => {
  const words = [...list, ...list.map(caps)].join('|')
  return { kind, group, line: new RegExp(`^${NUM}(?:${words})\\b`, 'i'), runIn: new RegExp(`(^|[.!?:;)\\]”"’]\\s|\\d\\s)(${words}):?\\s+(?=[A-Z“"‘])`, 'g') }
})
export const SECTION_WORDS = {
  abstract: 'the abstract', 'executive-summary': 'the executive summary', highlights: 'the highlights',
  'key-takeaways': 'the key takeaways or findings', summary: 'the summary', conclusions: 'the conclusions', 'closing-summary': 'the closing summary',
  'looking-ahead': 'the section looking ahead', 'final-thoughts': 'the closing thoughts', implications: 'the section on what the findings mean',
  'opening-fallback': "the document's opening paragraphs", 'closing-fallback': "the document's closing paragraphs",
}

// End matter: where a document's body stops, for the closing fallback. Built
// from the same heading pull: forms in three or more documents that sit past
// the middle and carry no argument (who wrote it, whom to call, sources,
// credits, disclaimers). PROVISIONAL — not ratified.
export const END_MATTER = new RegExp(`^${NUM}(?:References|Bibliography|Works Cited|Endnotes|Notes|Sources|About\\b.*|Authors?|Contributors|Acknowledge?ments?|Biograph(?:y|ies)|Disclaimer|(?:Image |Photo )?Credits|Contacts?|Contact Us|Key Contacts|Appendix|Appendices|Learn More|For (?:inquiries|more information)\\b.*)$`, 'i')

export const SECTIONS = {
  version: 2,
  // The furthest a section runs, by kind (characters). PROVISIONAL — not ratified.
  maxChars: { abstract: 2500, 'executive-summary': 6000, highlights: 4000, 'key-takeaways': 4000, summary: 4000, conclusions: 4000, 'closing-summary': 4000, 'looking-ahead': 4000, 'final-thoughts': 4000, implications: 4000 },
  headingMaxWords: 8,  // PROVISIONAL — not ratified (a bare line this short, standing alone, ends a section)
  // Positional fallbacks, for a document with no heading of a group
  // (Part C repair). PROVISIONAL — not ratified (each value).
  fallback: {
    openingChars: 1500,  // from the first claim after the title block, this far: the opening paragraphs
    closingChars: 1500,  // back from the last claim before the end matter, this far: the closing paragraphs
    endMatterFrom: 0.5,  // end matter counts only from this share of the text on
  },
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
 * @returns {{ kind:string, group:'summary'|'conclusion', start:number, head:number, end:number, how:'line'|'run-in' }[]}  head: where the heading's own words start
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
  lines.forEach((l, i) => { const h = lineHeading(l.text); if (h) found.push({ kind: h.kind, group: h.group, start: l.start + h.at, head: l.start, line: i, how: 'line' }) })
  const lineStarts = new Set(found.map((f) => lines[f.line].start))
  for (const h of SALIENCE_SECTIONS) {
    h.runIn.lastIndex = 0
    let m
    while ((m = h.runIn.exec(layout.norm))) {
      const at = m.index + m[1].length
      if (lineStarts.has(at) || found.some((f) => f.start === at + m[2].length || Math.abs(f.start - at) <= m[2].length)) continue
      found.push({ kind: h.kind, group: h.group, start: at + m[0].length - m[1].length, head: at, line: null, how: 'run-in' })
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
    out.push({ kind: f.kind, group: f.group, start: f.start, head: f.head, end, how: f.how })
  }
  return out.filter((s) => s.end > s.start)
}

/**
 * Positional fallbacks (Part C repair): for a group with no heading, the
 * opening paragraphs (summary) or the closing paragraphs (conclusion),
 * placed by where the claim set's statements sit, so front matter (a contents
 * page) and end matter (references, contacts, credits) are passed over.
 * @param {object} layout  documentLayout
 * @param {{start:number,end:number,group:string}[]} found  readSalienceSections' result
 * @param {number[]} offsets  claim-set statements' offsets, ascending
 * @param {number} titleEnd  where the title block ends
 * @returns {{ kind:string, group:string, start:number, end:number, how:'fallback' }[]}
 */
export function fallbackSections(layout, found, offsets, titleEnd) {
  const out = []
  const norm = layout?.norm || ''
  const has = (g) => found.some((s) => s.group === g)
  const F = SECTIONS.fallback
  const after = offsets.filter((o) => o >= titleEnd)
  if (!after.length) return out
  let openEnd = -1
  if (!has('summary')) {
    const start = after[0]
    openEnd = Math.min(norm.length, start + F.openingChars)
    out.push({ kind: 'opening-fallback', group: 'summary', start, end: openEnd, how: 'fallback' })
  }
  if (!has('conclusion')) {
    const from = Math.floor(F.endMatterFrom * norm.length)
    const endLine = (layout?.lines || []).find((l) => l.start >= from && l.text && l.text.length <= HEADING_MAX_CHARS && END_MATTER.test(l.text))
    const bodyEnd = endLine ? endLine.start : norm.length
    const last = [...after].reverse().find((o) => o < bodyEnd)
    if (last != null) {
      const end = last + 1
      const start = Math.max(openEnd, end - F.closingChars, titleEnd)
      if (end > start) out.push({ kind: 'closing-fallback', group: 'conclusion', start, end, how: 'fallback' })
    }
  }
  return out
}

/** The section an offset sits in, or null. */
export function sectionAt(sections, offset) {
  if (offset == null) return null
  for (const s of sections) if (offset >= s.start && offset < s.end) return s
  return null
}
