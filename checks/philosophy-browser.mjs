// The essay in a real browser (Playwright, headless Chromium), on the Method
// page and at its own address, and its print.
//
//   npm run build && npm run preview
//   node checks/philosophy-browser.mjs <base-url> <out-dir> [<pdf>]
//   e.g. node checks/philosophy-browser.mjs http://localhost:4174 docs/philosophy/screens/abc1234 docs/philosophy/why-evidence-hedge-exists.pdf
//
// At 1440, 768 and 390 px: a full-page screenshot of /why, and of /method from
// its top to the end of its contents list, then "How we test it" and the two
// score sections. Fails on a console error, sideways scroll, a line of the
// essay over 75 characters, a heading of three lines or more at 390, or a
// contents list taller than the screen at 1440. The print is made with the
// site's own address in its links, not the preview's. Writes <out-dir>/checks.json.
import { chromium } from 'playwright'
import { mkdirSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'

const [base = 'http://localhost:4174', outDir = 'docs/philosophy/screens/local', pdf] = process.argv.slice(2)
const SITE = 'https://evidencehedge.org'
const SIZES = [[1440, 900], [768, 1024], [390, 844]]
const LINE_MAX = 75
mkdirSync(outDir, { recursive: true })

const failures = []
const report = { base, lineMax: LINE_MAX, runs: [] }
const browser = await chromium.launch()

// Runs in the page: each line of the essay as drawn, with its length.
function measure() {
  const essay = document.querySelector('#philosophy') || document.querySelector('.eh-why article')
  const lengths = []
  for (const p of essay.querySelectorAll('p')) {
    if (p.className) continue // the byline and the closing line
    const lines = new Map()
    const walk = document.createTreeWalker(p, NodeFilter.SHOW_TEXT)
    for (let node = walk.nextNode(); node; node = walk.nextNode()) {
      for (let i = 0; i < node.length; i++) {
        const r = document.createRange()
        r.setStart(node, i); r.setEnd(node, i + 1)
        const box = r.getBoundingClientRect()
        if (!box.width) continue
        const y = Math.round((box.top + box.bottom) / 2)
        const key = [...lines.keys()].find((k) => Math.abs(k - y) < 6) ?? y
        lines.set(key, (lines.get(key) || '') + node.data[i])
      }
    }
    lengths.push(...[...lines.values()].map((l) => l.trim().length))
  }
  const rows = (el) => { const r = document.createRange(); r.selectNodeContents(el); return new Set([...r.getClientRects()].map((x) => Math.round(x.top))).size }
  const h1 = document.querySelector('h1')
  const toc = document.querySelector('.eh-toc')
  const heads = [...document.querySelectorAll('h1,h2')].map((h) => ({ text: h.textContent, lines: rows(h) }))
  return {
    longest: Math.max(...lengths), average: Math.round(lengths.reduce((s, x) => s + x, 0) / lengths.length), drawn: lengths.length, over75: lengths.filter((x) => x > 75).length,
    headings: { h1: rows(h1), most: heads.reduce((a, b) => (b.lines > a.lines ? b : a)) },
    toc: toc ? Math.round(toc.getBoundingClientRect().height) : null,
    sideways: Math.max(0, document.documentElement.scrollWidth - document.documentElement.clientWidth),
    essayFont: getComputedStyle(essay.querySelector('p:not([class])')).font, essayTop: Math.round(essay.getBoundingClientRect().top + scrollY),
  }
}

// Every page at once: each has its own viewport, and none reads another.
await Promise.all(SIZES.flatMap(([width, height]) => ['/method', '/why'].map(async (path) => {
  const page = await browser.newPage({ viewport: { width, height } })
  const errors = []
  page.on('pageerror', (e) => errors.push(String(e)))
  page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()) })
  await page.goto(base + path, { waitUntil: 'networkidle' })
  await page.evaluate(() => document.fonts.ready)
  const m = await page.evaluate(measure)
  const name = `${path.slice(1)}-${width}`
  const where = `${path} at ${width}`
  if (path === '/why') await page.screenshot({ path: join(outDir, `${name}.png`), fullPage: true })
  else {
    const end = await page.evaluate(() => Math.round(document.querySelector('.eh-toc').getBoundingClientRect().bottom + scrollY) + 24)
    await page.screenshot({ path: join(outDir, `${name}.png`), fullPage: true, clip: { x: 0, y: 0, width, height: end } })
    for (const [id, until] of [['score', 'numbers'], ['scale', 'example'], ['testing', 'compare']]) {
      const [y, y2] = await page.evaluate(([a, b]) => [a, b].map((i) => Math.round(document.getElementById(i).getBoundingClientRect().top + scrollY)), [id, until])
      await page.screenshot({ path: join(outDir, `${name}-${id}.png`), fullPage: true, clip: { x: 0, y: y - 24, width, height: Math.min(y2 - y, 2600) } })
    }
  }
  if (errors.length) failures.push(`${where}: ${errors.join(' | ')}`)
  if (m.sideways) failures.push(`${where}: scrolls sideways by ${m.sideways}px`)
  if (m.longest > LINE_MAX) failures.push(`${where}: a line of ${m.longest} characters`)
  if (width === 390 && m.headings.most.lines > 2) failures.push(`${where}: “${m.headings.most.text}” wraps to ${m.headings.most.lines} lines`)
  if (width === 1440 && m.toc > height) failures.push(`${where}: the contents list is ${m.toc}px tall on a ${height}px screen`)
  report.runs.push({ path, width, height, ...m, errors })
  console.log(`${where}: longest line ${m.longest}, average ${m.average}, ${m.over75} of ${m.drawn} over 75; h1 ${m.headings.h1} lines; most lines ${m.headings.most.lines} (“${m.headings.most.text}”)${m.toc ? `; contents ${m.toc}px` : ''}`)
  await page.close()
})))
report.runs.sort((a, b) => b.width - a.width || a.path.localeCompare(b.path))

if (pdf) {
  // The page is asked for at the site's address and answered by the preview, so
  // a link in the print leads to the site.
  const page = await browser.newPage({ viewport: { width: 1440, height: 900 } })
  await page.route(`${SITE}/**`, async (route) => {
    const r = await fetch(base + new URL(route.request().url()).pathname)
    await route.fulfill({ status: r.status, contentType: r.headers.get('content-type') || undefined, body: Buffer.from(await r.arrayBuffer()) })
  })
  await page.goto(`${SITE}/why`, { waitUntil: 'networkidle' })
  await page.evaluate(() => document.fonts.ready)
  await page.pdf({ path: pdf, preferCSSPageSize: true, printBackground: false, tagged: true })
  report.pdf = pdf
  console.log(`printed ${pdf}`)
}
await browser.close()
report.failures = failures
writeFileSync(join(outDir, 'checks.json'), `${JSON.stringify(report, null, 2)}\n`)
for (const f of failures) console.error(`FAIL ❌  ${f}`)
console.log(failures.length ? `\n${failures.length} problem${failures.length === 1 ? '' : 's'}.` : '\nThe essay reads well at every width.')
process.exit(failures.length ? 1 : 0)
