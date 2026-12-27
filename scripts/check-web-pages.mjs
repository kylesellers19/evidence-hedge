// ─────────────────────────────────────────────────────────────────────────────
// Does each web page a report was found on still answer? A report's page on The
// List links to it (scripts/report-pages.mjs), and one that is gone is left out.
//
//   node scripts/check-web-pages.mjs [<data-dir>] [--all]   default checks/data/aec
//
// Asks each address once and reads no page's contents. "gone" is a 404 or 410,
// or an address that now lands on the site's front page. A site that refuses
// the request (403, 429, a timeout) has not said the page is gone, so its link
// stays, marked "unknown"; after three refusals in a row the site's other
// pages are not asked. Four sites at a time and one page at a time on each:
// good sites stop answering when asked faster. Writes <data-dir>/web-pages.json; a later run asks only
// about pages with no answer yet, or about every page with --all.
// ─────────────────────────────────────────────────────────────────────────────

import { readFileSync, writeFileSync, readdirSync, existsSync } from 'node:fs'
import { join, resolve } from 'node:path'

const dir = resolve(process.argv.slice(2).find((a) => !a.startsWith('--')) || 'checks/data/aec')
const OUT = join(dir, 'web-pages.json')
const before = !process.argv.includes('--all') && existsSync(OUT) ? JSON.parse(readFileSync(OUT, 'utf8')).pages : {}
const pages = [...new Set(readdirSync(dir).filter((f) => /^manifest-.*\.json$/.test(f))
  .flatMap((f) => JSON.parse(readFileSync(join(dir, f), 'utf8'))).map((m) => m.page).filter((u) => /^https?:\/\//.test(u || '')))]
const isFront = (u) => /^\/([a-z]{2}(-[a-z]{2})?\/?)?$/i.test(new URL(u).pathname) && !new URL(u).search

async function ask(url) {
  try {
    const r = await fetch(url, { redirect: 'follow', signal: AbortSignal.timeout(12000), headers: { 'user-agent': 'Mozilla/5.0 (compatible; link-check)', accept: 'text/html' } })
    await r.body?.cancel()
    const state = r.status === 404 || r.status === 410 || (r.ok && isFront(r.url) && !isFront(url)) ? 'gone' : r.ok ? 'answers' : 'unknown'
    return { state, status: r.status, ...(r.url !== url ? { to: r.url } : {}) }
  } catch (e) { return { state: 'unknown', status: String(e?.cause?.code || e?.name || e) } }
}

const byHost = new Map()
for (const u of pages) { if (before[u] && before[u].state !== 'unknown') continue; const h = new URL(u).host; byHost.set(h, [...(byHost.get(h) || []), u]) }
const out = Object.fromEntries(pages.filter((u) => before[u]).map((u) => [u, before[u]]))
const sites = [...byHost.values()]
const site = async (urls) => {
  let refused = 0
  const next = async () => {
    while (urls.length) {
      const u = urls.shift()
      if (refused >= 3) { out[u] = { state: 'unknown', status: 'not asked' }; continue }
      out[u] = await ask(u)
      await new Promise((r) => setTimeout(r, 250))
      refused = out[u].state === 'unknown' ? refused + 1 : 0
    }
  }
  await next()
}
await Promise.all(Array.from({ length: 4 }, async () => { while (sites.length) await site(sites.shift()) }))
writeFileSync(OUT, JSON.stringify({ checkedOn: new Date().toISOString().slice(0, 10), pages: out }, null, 1))
const n = {}
for (const { state } of Object.values(out)) n[state] = (n[state] || 0) + 1
console.log(`${pages.length} web pages on ${new Set(pages.map((u) => new URL(u).host)).size} sites:`, n)
