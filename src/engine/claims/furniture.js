// ─────────────────────────────────────────────────────────────────────────────
// Furniture before position (design-ceilings Part B, Dec. 20, 2026).
//
// Key claims are picked largely by where a statement sits (salience.js): the
// title block, the opening, the first claim after a heading, a summary or a
// close. Page furniture the filter removes (title lines, author and
// affiliation blocks, captions, contents lines, navigation, calls to action,
// copyright and boilerplate) used to stay in the text those positions were
// read from, so a title block could be the "first paragraph" and a caption
// could end a section or sit in the opening. brief-headline Part D found 5.8%
// of key claims in or beside furniture against a 2% limit.
//
// Here the filter's furniture spans come out of the text before anything
// computes position: claim identity's member positions and salience's layout
// are read from the body with those spans cut, each replaced by a paragraph
// break. Nothing else moves: extraction, the filter itself, attribution,
// evidence linking (captions and "Source:" lines stay evidence) and every
// judgment read the body as before. A span holding a heading salience reads
// is never cut, so no section is lost.
// ─────────────────────────────────────────────────────────────────────────────

import { documentLayout, locateSentences } from '../attribution.js'
import { readSalienceSections } from './sections.js'

/** The filter's rules that remove furniture (brief-headline Part D's set). */
export const FURNITURE_RULES = new Set([
  'nav-chrome', 'call-to-action', 'boilerplate', 'copyright', 'byline-meta', 'contents-line', 'caption',
  'title-line', 'self-description', 'affiliation', 'contributors', 'correspondence',
])
/** A drop rule is furniture, including the filter's low-likelihood demotions of it. */
export const isFurniture = (rule) => !!rule && FURNITURE_RULES.has(String(rule).replace(/^low-likelihood:/, ''))

// Where each character of documentLayout's collapsed text came from in the
// raw body: whitespace runs collapse to one space, as documentLayout does.
function normToRaw(raw) {
  const map = []
  let i = 0
  while (i < raw.length) {
    if (/\s/.test(raw[i])) {
      let j = i
      while (j < raw.length && /\s/.test(raw[j])) j++
      map.push(i)
      i = j
    } else { map.push(i); i++ }
  }
  map.push(raw.length)
  return map
}

/**
 * @param {string} body  the segmented body every stage reads
 * @param {string[]} sentences  splitSentences(body)
 * @param {{offset:?number}[]} at  locateSentences(body, sentences) by sentence index
 * @param {{k:number, rule:string}[]} dropped  extraction's drops, by sentence index
 * @param {ReturnType<typeof documentLayout>} layout  documentLayout(body)
 * @returns {{ layout: object, at: object[], removed: {k:number, rule:string, offset:number, len:number}[] }}
 *   the layout and positions with furniture cut, by the same sentence index;
 *   a cut sentence has no position
 */
export function furnitureFree(body, sentences, at, dropped, layout) {
  const heads = readSalienceSections(layout).map((s) => s.head).filter((h) => h != null)
  for (const h of layout.headings || []) heads.push(h.start)
  const spans = dropped
    .filter((d) => isFurniture(d.rule) && at[d.k]?.offset != null && sentences[d.k])
    .map((d) => ({ k: d.k, rule: d.rule.replace(/^low-likelihood:/, ''), offset: at[d.k].offset, len: sentences[d.k].length }))
    .filter((s) => !heads.some((h) => h >= s.offset && h < s.offset + s.len))
    .sort((a, b) => a.offset - b.offset)
  if (!spans.length) return { layout, at, removed: [] }

  const map = normToRaw(body || '')
  let clean = ''
  let last = 0
  for (const s of spans) {
    const from = map[s.offset]
    const to = map[Math.min(s.offset + s.len, map.length - 1)]
    if (from == null || to == null || from < last) continue
    clean += body.slice(last, from) + '\n\n'
    last = to
  }
  clean += body.slice(last)

  const cleanLayout = documentLayout(clean)
  const cut = new Set(spans.map((s) => s.k))
  const kept = sentences.map((_, k) => k).filter((k) => !cut.has(k))
  const found = locateSentences(clean, kept.map((k) => sentences[k]), cleanLayout)
  const cleanAt = sentences.map(() => ({ paragraph: null, section: null, offset: null }))
  kept.forEach((k, i) => { cleanAt[k] = found[i] })
  return { layout: cleanLayout, at: cleanAt, removed: spans }
}
