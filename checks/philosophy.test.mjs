// ─────────────────────────────────────────────────────────────────────────────
// node checks/philosophy.test.mjs — the essay that opens the Method page and
// stands by itself at /why (src/pages/method/Philosophy.jsx).
//
//   Its numbers
//   1. src/pages/philosophy-figures.json is what scripts/philosophy-figures.mjs
//      derives from the committed counts, and the five counts are the ones the
//      essay was written on. A new run of the report pages moves the last one:
//      read the essay against the new count before changing it here.
//   2. the essay's source types no digit, except in the link's address
//   3. the Method page's worked paragraph still has the survey the essay's
//      second paragraph describes
//   Its wording, so an edit does not drift from the rules it was written to
//   4. none of the words the essay does without
//   5. no long dash, colon or semicolon
//   6. no sentence under nine words
//   7. no list of three; the one list has six items
//   8. no "not X but Y" and no "not only"
//   Its place on the page
//   9. paragraphs only, no heading
//  10. the same paragraphs on the Method page and at /why
// ─────────────────────────────────────────────────────────────────────────────
import { build } from 'esbuild'
import { mkdirSync, readFileSync, rmSync } from 'node:fs'
import { join } from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'
import { figures, serialize, OUT } from '../scripts/philosophy-figures.mjs'

const ROOT = fileURLToPath(new URL('..', import.meta.url))
let ok = true
const log = (name, pass, detail = '') => {
  if (!pass) ok = false
  console.log(`${pass ? 'PASS ✅' : 'FAIL ❌'}  ${name}${detail ? ` — ${detail}` : ''}`)
}
const read = (p) => readFileSync(join(ROOT, p), 'utf8')

// ── 1. the figures ───────────────────────────────────────────────────────────
const EXPECTED = { citationRaised: [139, 187], firmerMoved: [3, 79], methodFell: [302, 324], markedRight: [51, 189], methodStated: [784, 1809] }
const derived = figures()
log('philosophy-figures.json is what the script derives from the committed counts', readFileSync(OUT, 'utf8') === serialize(derived), readFileSync(OUT, 'utf8') === serialize(derived) ? '' : 'run node scripts/philosophy-figures.mjs')
for (const [name, [k, n]] of Object.entries(EXPECTED)) {
  log(`${name} is ${k} of ${n}, the count the essay was written on`, derived[name].k === k && derived[name].n === n, `${derived[name].k} of ${derived[name].n}, ${derived[name].source}`)
}

// ── 2. no typed figure ───────────────────────────────────────────────────────
const LINK = 'https://arxiv.org/abs/2402.10669'
const source = read('src/pages/method/Philosophy.jsx')
log('the essay’s source holds its one outside link once', source.split(LINK).length === 2 && (source.match(/https?:/g) || []).length === 1)
{
  const digits = [...source.replace(LINK, '').matchAll(/.{0,30}\d.{0,10}/g)].map((m) => m[0].trim())
  log('the essay’s source types no digit outside the link’s address', digits.length === 0, digits.join(' · '))
}

// ── 3. the worked paragraph ──────────────────────────────────────────────────
{
  const example = (read('src/pages/MethodPage.jsx').match(/^const EXAMPLE = '([^']+)'/m) || [])[1] || ''
  log('the Method page’s worked paragraph still has a survey in which 61% said they were more productive at home',
    /\bsurvey of\b[^.]*\b61% said they were more productive at home\b/.test(example), example.slice(0, 140))
}

// ── render ───────────────────────────────────────────────────────────────────
const tmp = join(ROOT, 'node_modules', '.cache', `eh-philosophy-${process.pid}`)
mkdirSync(tmp, { recursive: true })
const out = join(tmp, 'render.mjs')
await build({
  stdin: {
    contents: `
      import React from 'react'
      import { renderToStaticMarkup } from 'react-dom/server'
      import { MemoryRouter } from 'react-router-dom'
      import Philosophy from './src/pages/method/Philosophy.jsx'
      import MethodPage from './src/pages/MethodPage.jsx'
      import WhyPage from './src/pages/WhyPage.jsx'
      const wrap = (el) => renderToStaticMarkup(React.createElement(MemoryRouter, null, el))
      export const essay = (standalone) => wrap(React.createElement(Philosophy, { standalone }))
      export const method = () => wrap(React.createElement(MethodPage))
      export const why = () => wrap(React.createElement(WhyPage))
    `,
    resolveDir: ROOT, loader: 'jsx',
  },
  bundle: true, format: 'esm', platform: 'node', outfile: out, jsx: 'automatic',
  loader: { '.css': 'empty', '.json': 'json' }, logLevel: 'error',
  define: { 'import.meta.env.BASE_URL': '"/"' }, packages: 'external',
})
const page = await import(pathToFileURL(out).href)
rmSync(tmp, { recursive: true, force: true })

const textOf = (html) => html.replace(/<[^>]+>/g, '').replace(/&#x27;|&#39;/g, '\'').replace(/&quot;/g, '"').replace(/&amp;/g, '&').replace(/\s+/g, ' ').trim()
const paragraphsOf = (html) => [...html.matchAll(/<p(?:\s[^>]*)?>([\s\S]*?)<\/p>/g)].map((m) => textOf(m[1]))
const markup = page.essay(false)
const paragraphs = paragraphsOf(markup)
const essay = paragraphs.join('\n')
// A sentence ends at a stop, with or without a closing quotation mark, before a space or the paragraph's end.
const sentences = paragraphs.flatMap((p) => p.split(/(?<=[.!?][”’"]?)\s+(?=[“‘"]?[A-Z])/))
const words = (s) => s.split(/\s+/).filter(Boolean)
const near = (m, s) => `“…${s.slice(Math.max(0, m.index - 25), m.index + m[0].length + 25).replace(/\n/g, ' ')}…”`
const none = (name, re, over = essay) => { const hits = [...over.matchAll(re)]; log(name, hits.length === 0, hits.map((m) => near(m, over)).join(' ')) }

log('the essay renders, with its figures', paragraphs.length > 0 && sentences.length > paragraphs.length && !/NaN|undefined|\{|\}/.test(essay), `${paragraphs.length} paragraphs, ${sentences.length} sentences`)

// ── 4–8. the wording ─────────────────────────────────────────────────────────
none('no “I”, “we”, “it” or “this”, in any of their forms', /\b(?:I|my|me|we|our|us|it|it[’']s|its|this)\b/gi)
none('no form of “hold” or “carry”, and no “stands behind”', /\b(?:holds?|holding|held|carry|carries|carried|carrying)\b|\bstands behind\b/gi)
none('none of the nine helper verbs', /\b(?:can|cannot|could|may|might|would|should|must|will)\b/gi)
none('no long dash, colon or semicolon', /[—–:;]|--/g)
{
  const short = sentences.filter((s) => words(s).length < 9)
  log('no sentence under nine words', short.length === 0, short.join(' · '))
}
{
  // "A, B, and C", with clauses or phrases of any length: items are what the
  // commas part. Then the form with no last comma, for items of a word or two.
  const lists = sentences.filter((s) => /,[^,]+,\s+(?:and|or)\s/.test(s)).map((s) => ({ s, items: s.split(/,\s+/).length }))
  const plain = sentences.filter((s) => /\b[\w’-]+(?: [\w’-]+)?, [\w’-]+(?: [\w’-]+)? (?:and|or) [\w’-]+/.test(s) && !lists.some((l) => l.s === s))
  log('no list of three and no sentence of three joined clauses: the one list has six items', lists.length === 1 && lists[0].items === 6 && plain.length === 0,
    [...lists.map((l) => `${l.items} items: “${l.s.slice(0, 70)}…”`), ...plain.map((s) => `“${s}”`)].join(' · '))
}
none('no “not X but Y” and no “not only”', /\bnot only\b|\b(?:not|n[’']t)\b[^.!?]*\bbut\b/gi)

// ── 9. paragraphs only ───────────────────────────────────────────────────────
{
  const tags = [...new Set([...markup.matchAll(/<([a-z][a-z0-9]*)/g)].map((m) => m[1]))]
  const rest = markup.replace(/<p(?:\s[^>]*)?>[\s\S]*?<\/p>/g, '').trim()
  log('the essay renders paragraphs and links only: no heading, and nothing outside a paragraph', tags.every((t) => t === 'p' || t === 'a') && rest === '' && !/role=|class=/.test(markup), tags.join(', '))
}

// ── 10. both places ──────────────────────────────────────────────────────────
{
  const method = page.method()
  const onMethod = paragraphsOf((method.match(/<div id="philosophy">([\s\S]*?)<\/div>/) || [])[1] || '')
  const why = page.why()
  // At /why the essay sits between the byline and the closing line.
  const atWhy = paragraphsOf(why).slice(1, -1)
  const same = (a, b) => a.length === b.length && a.every((x, i) => x === b[i])
  log('the Method page and /why show the same paragraphs', same(onMethod, paragraphs) && same(atWhy, paragraphs), `${onMethod.length} and ${atWhy.length}`)
  const ids = new Set([...method.matchAll(/\sid="([^"]+)"/g)].map((m) => m[1]))
  const jumps = [...markup.matchAll(/href="#([^"]+)"/g)].map((m) => m[1])
  const leads = [...page.essay(true).matchAll(/href="\/method#([^"]+)"/g)].map((m) => m[1])
  log('its section links stay on the Method page there, lead to it from /why, and land on a real section',
    jumps.length === 2 && jumps.join() === leads.join() && jumps.every((id) => ids.has(id)), jumps.join(', '))
}

if (!ok) { console.error('\nPhilosophy checks failed.'); process.exit(1) }
console.log('\nPhilosophy checks passed.')
process.exit(0)
