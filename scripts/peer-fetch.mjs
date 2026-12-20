// ─────────────────────────────────────────────────────────────────────────────
// The peer-reviewed comparison set (Part C repair brief, section 1): open-access
// journal articles in built-environment, workplace and construction research,
// chosen by a fixed rule with no reading and no labels, and fetched as PDFs.
//
//   node scripts/peer-fetch.mjs            fetch (resumes; skips what is on disk)
//
// The rule: for each theme below, OpenAlex's open-access journal articles with a
// DOI, in English, 2008 to 2025, whose primary source is one of the journals of
// record listed in JOURNALS (by ISSN), whose title or abstract matches the
// theme, most cited first. Each candidate's open-access PDF locations are tried
// in OpenAlex's order (then Europe PMC's render of its PMC copy); the first
// PER_THEME that return a PDF are kept, and the set stops at MAX. A paper found
// under two themes counts once, under the first.
//
// PDFs go to checks/data/peer/pdf/ (gitignored, like all corpus text); the
// manifest with DOIs, journals and years to checks/data/peer/manifest.json and,
// with no titles or text, to checks/peer-set.json (committed). The set is its
// own corpus partition: scripts/sentence-baseline.mjs --corpus peer. It is
// never merged into The List.
//
// OpenAlex's anonymous budget is shared per IP; the script makes one listing
// request per theme. No email or key is sent.
// ─────────────────────────────────────────────────────────────────────────────

import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { createHash } from 'node:crypto'
import { ROOT } from '../checks/lib/corpus.mjs'

const DIR = join(ROOT, 'checks', 'data', 'peer')
const PDF = join(DIR, 'pdf')
mkdirSync(PDF, { recursive: true })

const PER_THEME = 9
const MAX = 150
const CANDIDATES = 40

// Journals of record in the field, by ISSN (print or electronic).
const JOURNALS = {
  'Building and Environment': '0360-1323', 'Energy and Buildings': '0378-7788', Buildings: '2075-5309',
  'International Journal of Environmental Research and Public Health': '1660-4601', 'Indoor Air': '0905-6947',
  'Journal of Environmental Psychology': '0272-4944', 'Building Research & Information': '0961-3218',
  'HERD: Health Environments Research & Design Journal': '1937-5867', 'Environmental Health Perspectives': '0091-6765',
  'Automation in Construction': '0926-5805', 'Construction Management and Economics': '0144-6193',
  'Journal of Construction Engineering and Management': '0733-9364', 'Engineering, Construction and Architectural Management': '0969-9988',
  'Frontiers in Built Environment': '2297-3362', Sustainability: '2071-1050', 'Applied Ergonomics': '0003-6870',
  Facilities: '0263-2772', 'Journal of Corporate Real Estate': '1463-001X', 'Lighting Research & Technology': '1477-1535',
  'Architectural Science Review': '0003-8628', 'Journal of Building Engineering': '2352-7102',
  'Landscape and Urban Planning': '0169-2046', 'Sustainable Cities and Society': '2210-6707', 'Safety Science': '0925-7535',
  'Developments in the Built Environment': '2666-1659', 'Smart and Sustainable Built Environment': '2046-6099',
  'Journal of Cleaner Production': '0959-6526', 'Indoor and Built Environment': '1420-326X',
}

// Themes, in the order they claim papers: what the AEC corpus writes about.
const THEMES = [
  'indoor environmental quality office', 'biophilic design', 'daylight office', 'open-plan office',
  'thermal comfort office workers', 'indoor air quality cognitive', 'activity-based working',
  'workplace design wellbeing', 'hospital design patient outcomes', 'school building students performance',
  'construction productivity', 'construction safety', 'building information modelling',
  'cross-laminated timber', 'embodied carbon buildings', 'green building occupant satisfaction',
  'walkability health',
]

const UA = 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124 Safari/537.36'
const sha = (b) => createHash('sha256').update(b).digest('hex')
const sleep = (ms) => new Promise((r) => setTimeout(r, ms))

async function list(theme) {
  const filter = [
    `title_and_abstract.search:${theme}`, 'is_oa:true', 'type:article', 'has_doi:true', 'language:en',
    'publication_year:2008-2025', `primary_location.source.issn:${Object.values(JOURNALS).join('|')}`,
  ].join(',')
  const url = `https://api.openalex.org/works?filter=${encodeURIComponent(filter)}&sort=cited_by_count:desc&per-page=${CANDIDATES}&select=id,doi,publication_year,primary_location,best_oa_location,locations,cited_by_count,ids`
  const res = await fetch(url, { headers: { 'User-Agent': 'evidence-hedge-research-fetch' } })
  if (!res.ok) throw new Error(`OpenAlex ${res.status} for ${theme}`)
  return (await res.json()).results
}

async function tryPdf(url) {
  try {
    const ctl = new AbortController()
    const t = setTimeout(() => ctl.abort(), 45000)
    const res = await fetch(url, { headers: { 'User-Agent': UA, Accept: 'application/pdf,*/*' }, redirect: 'follow', signal: ctl.signal })
    clearTimeout(t)
    if (!res.ok) return { error: `HTTP ${res.status}` }
    const buf = Buffer.from(await res.arrayBuffer())
    if (buf.subarray(0, 5).toString() !== '%PDF-') return { error: 'not a PDF' }
    if (buf.length < 30000) return { error: 'too small' }
    return { buf, finalUrl: res.url }
  } catch (e) { return { error: String(e.name === 'AbortError' ? 'timeout' : e.message).slice(0, 80) } }
}

function locationsOf(w) {
  const urls = []
  const add = (u) => { if (u && !urls.includes(u)) urls.push(u) }
  add(w.best_oa_location?.pdf_url)
  for (const l of w.locations || []) add(l.pdf_url)
  const pmc = (w.ids?.pmcid || '').match(/(\d+)$/)
  if (pmc) add(`https://europepmc.org/backend/ptpmcrender.fcgi?accid=PMC${pmc[1]}&blobtype=pdf`)
  return urls
}

const manifestFile = join(DIR, 'manifest.json')
const manifest = existsSync(manifestFile) ? JSON.parse(readFileSync(manifestFile, 'utf8')) : { docs: [], tried: [] }
const have = new Set(manifest.docs.map((d) => d.doi))
const triedDois = new Set(manifest.tried.map((t) => t.doi))

for (const theme of THEMES) {
  if (manifest.docs.length >= MAX) break
  let kept = manifest.docs.filter((d) => d.theme === theme).length
  if (kept >= PER_THEME) continue
  const works = await list(theme)
  await sleep(300)
  for (const w of works) {
    if (kept >= PER_THEME || manifest.docs.length >= MAX) break
    const doi = (w.doi || '').replace(/^https:\/\/doi.org\//, '').toLowerCase()
    if (!doi || have.has(doi) || triedDois.has(doi)) continue
    const journal = w.primary_location?.source?.display_name || null
    let got = null
    const errors = []
    for (const u of locationsOf(w)) {
      const r = await tryPdf(u)
      if (r.buf) { got = { ...r, url: u }; break }
      errors.push(`${new URL(u).hostname}: ${r.error}`)
    }
    if (!got) { manifest.tried.push({ doi, theme, journal, errors }); triedDois.add(doi); continue }
    const file = `${doi.replace(/[^a-z0-9]+/g, '_')}.pdf`
    writeFileSync(join(PDF, file), got.buf)
    manifest.docs.push({
      doi, file, theme, journal, year: w.publication_year, citedBy: w.cited_by_count, openalex: w.id,
      host: new URL(got.url).hostname, pdfSha: sha(got.buf).slice(0, 24), bytes: got.buf.length,
    })
    have.add(doi)
    kept++
    console.log(`${manifest.docs.length} ${theme}: ${doi} (${journal}, ${new URL(got.url).hostname})`)
    writeFileSync(manifestFile, JSON.stringify(manifest, null, 1))
  }
  writeFileSync(manifestFile, JSON.stringify(manifest, null, 1))
  console.log(`theme "${theme}": kept ${kept}`)
}

manifest.rule = { themes: THEMES, journals: JOURNALS, perTheme: PER_THEME, max: MAX, candidates: CANDIDATES, years: '2008-2025', sort: 'cited_by_count desc', fetched: new Date().toISOString().slice(0, 10) }
writeFileSync(manifestFile, JSON.stringify(manifest, null, 1))
writeFileSync(join(ROOT, 'checks', 'peer-set.json'), JSON.stringify({
  note: 'The peer-reviewed comparison set: DOIs, journals and years, no titles or text. PDFs in gitignored checks/data/peer/pdf/. Never on The List. Fetched by scripts/peer-fetch.mjs.',
  rule: manifest.rule,
  docs: manifest.docs.map(({ doi, theme, journal, year, citedBy, host, pdfSha }) => ({ doi, theme, journal, year, citedBy, host, pdfSha })),
  unreachable: manifest.tried.length,
  unreachableByHost: manifest.tried.flatMap((t) => t.errors.map((e) => e.split(':')[0])).reduce((m, h) => ({ ...m, [h]: (m[h] || 0) + 1 }), {}),
}, null, 1) + '\n')
console.log(`kept ${manifest.docs.length}, unreachable ${manifest.tried.length}`)
