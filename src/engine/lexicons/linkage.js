// ─────────────────────────────────────────────────────────────────────────────
// Evidence-linkage cues (engine/linkEvidence.js, engine/references.js).
// PROVISIONAL — not ratified.
// ─────────────────────────────────────────────────────────────────────────────

// Ingestion does not label caption blocks, so a caption is a span beginning
// "Source:" (a chart note or a standalone line); it covers the claims in its
// own paragraph and up to CAPTION_REACH paragraphs before it, stopping at a
// heading or the previous caption.
export const SOURCE_LINE = /\bSources?:\s*([^\n]{3,200}?)(?=\.\s|\.$|\s+(?:Note|Notes|Chart|Figure|Table)\b|$)/g
export const CAPTION_REACH = 4 // PROVISIONAL — not ratified (paragraphs before a Source line)

// A claim that points at a figure ("see Figure 3", "Exhibit 2").
export const FIGURE_REF = /\b(?:Figure|Fig\.|Exhibit|Chart|Table)\s+(\d+[A-Za-z]?)\b/

// A caption source that names the document's own study: it names the publisher,
// or names a survey / analysis / study / poll without another organization.
export const OWN_SOURCE_NOUN = /\b(?:survey|analysis|study|poll|data|research|panel|interviews?|listening)\b/i

// Endnotes: a heading line, then numbered lines.
export const NOTES_HEADING = /^(?:End\s?notes|Notes|Footnotes)\s*$/i
export const NOTE_LINE = /^(\d{1,3})[.)]?\s+(.{6,})$/
// A footnote anchor: digits glued to the end of a word or closing punctuation.
export const FOOTNOTE_ANCHOR = /(?<=[a-z)\]”"’.,;:%])(\d{1,3})(?=\s|$)/g
// A superscript marker, as PDF ingest keeps it inline: Unicode superscript
// digits glued to a word or closing punctuation ("comfort⁷,¹²", "jobs.¹",
// "studies¹⁴–¹⁶"). A numbered reference list resolves it as a citation marker;
// a Notes list as a footnote; with neither it makes no link. Not after a
// one- or two-letter word, so units ("m²", "cm³") are not markers.
export const SUPERSCRIPT_MARKER = /(?<=\p{L}{3}|[)\]”"’.,;:%])[⁰¹²³⁴⁵⁶⁷⁸⁹]+(?:[,–-][⁰¹²³⁴⁵⁶⁷⁸⁹]+)*/gu
const SUPER_DIGITS = '⁰¹²³⁴⁵⁶⁷⁸⁹'
/** "⁷,¹²" → "7,12" */
export const fromSuperscript = (s) => s.replace(/[⁰¹²³⁴⁵⁶⁷⁸⁹]/g, (d) => String(SUPER_DIGITS.indexOf(d)))

// Reference entries. The year keeps its suffix ("2013a") apart.
export const REF_NUMBER = /^\s*\[?(\d{1,3})[\].)]?\s+/
export const REF_YEAR = /\(((?:19|20)\d{2})([a-z])?\)|\b((?:19|20)\d{2})([a-z])?\b/
// A Vancouver / EHP author: the surname, then initials that are not part of it
// ("Allen JG,", "Hedge A.", "Brian JE Jr.").
export const VANCOUVER_AUTHOR = /^([A-Z][\p{L}'’-]+)\s[A-Z]{1,3}(?:\s(?:Jr|Sr|II|III|IV))?(?=,\s|\.\s)/u
// "(Allen et al. 2016)", "(Allen & Ma, 2016; Satish et al. 2012)", "Satish et al. (2012)":
// each surname with its year, or its years ("Satish et al. 2004, 2008").
export const AUTHOR_YEAR_PAIR = /([A-Z][\p{L}'’-]+)(?:\s+(?:et\s+al\.?|and|&)(?:\s+[A-Z][\p{L}'’-]+)?)?,?\s*\(?((?:19|20)\d{2}[a-z]?(?:,\s*(?:19|20)\d{2}[a-z]?)*)\)?/gu
