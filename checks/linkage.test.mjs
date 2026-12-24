// ─────────────────────────────────────────────────────────────────────────────
// node checks/linkage.test.mjs — change set 4: evidence linkage.
//
//   1. Every claim on the corpus and Fixtures A–C carries evidence: a status, its
//      links (each with a basis, anchor, target and confidence), the bases it
//      tried, and a reason when unlinked or undetermined. Flagged claims carry
//      the same object on their explanation, so an unflagged-by-linkage claim
//      says "unlinked" instead of reading as unsourced.
//   2. Fixture C: "Our pre-World Cup survey data shows that 9 of 10
//      respondents…" links to the report's own survey, by section scope or caption.
//   3. Markers resolve to reference entries where a list exists; a marker with
//      no matching entry is an unresolved-marker link, never dropped.
//   4. Reports link counts per basis against checks/cs4-predictions.json, and the
//      share of links resting on proximity (before: 1.0, every link was
//      same-sentence), into checks/reports/links-<engine commit>.json. A
//      mismatch is reported there and in the completion report; it does not
//      fail this check.
//   5. Superscript markers, as PDF ingest keeps them inline ("workers⁷"):
//      against a numbered reference list they are citation markers and the
//      sentence reads as cited; with no list they make no link and leave the
//      sentence's attribution alone. A numbered entry keeps its number.
//   6. Author-year lists in the EHP form (synthetic): a small-caps heading as
//      PDF text renders it ("Refe R ences") cuts the list, letter-spaced capitals
//      do not; "Surname AB, Surname CD. Year." entries split one by one, a PMC
//      "Journal. Year. volume" inside an entry does not; the first author is
//      the surname; markers resolve, with year suffixes and year lists.
// ─────────────────────────────────────────────────────────────────────────────

import { readFileSync, writeFileSync, mkdirSync } from 'node:fs'
import { join } from 'node:path'
import { ROOT, loadCorpus, loadDocText } from './lib/corpus.mjs'
import { FIXTURES, runFixture } from './lib/fixtures.mjs'
import { engineCommit } from './lib/engine-rows.mjs'
import { routeDocument } from '../src/rubrics/route.js'
import { analyze } from '../src/engine/analyze.js'
import { LINK_BASES } from '../src/engine/linkEvidence.js'
import { getRubric } from '../src/rubrics/index.js'
import { splitSentences } from '../src/engine/extractClaims.js'
import { segmentDocument } from '../src/engine/measure/segment.js'
import { parseReferences, resolveMarker } from '../src/engine/references.js'

let failed = 0
const check = (name, ok, detail = '') => {
  console.log(`${ok ? 'PASS ✅' : 'FAIL ❌'}  ${name}${detail ? ' — ' + detail : ''}`)
  if (!ok) failed++
}

function wellFormed(id, a) {
  const bad = a.claims.filter((c) => {
    const e = c.evidence
    if (!e || !['linked', 'unlinked', 'undetermined'].includes(e.status) || !Array.isArray(e.links) || !Array.isArray(e.tried)) return true
    if (e.status !== 'linked' && !e.reason) return true
    if (e.status === 'unlinked' && e.links.length) return true
    if (e.links.some((l) => !LINK_BASES.includes(l.basis) || !l.target?.kind || !['high', 'low'].includes(l.confidence) || typeof l.anchor !== 'string')) return true
    if (c.explanation && c.explanation.evidence !== e) return true
    if (c.overreach && c.overreach.explanation.evidence !== e) return true
    return false
  })
  check(`every claim carries evidence, explanations carry it [${id}]`, bad.length === 0, bad.length ? `${bad.length} malformed, first: "${bad[0].text.slice(0, 60)}"` : `${a.claims.length} claims`)
}

for (const doc of loadCorpus()) {
  const loaded = await loadDocText(doc)
  if (loaded.status !== 'ok') { console.log(`SKIP ${doc.id} — ${loaded.reason}`); continue }
  const route = routeDocument(loaded.text, { sourceUrl: doc.url || '' })
  wellFormed(doc.id, analyze(loaded.text, route.judgment.rubric, route.posture, { sourceUrl: doc.url || '' }))
}

// 5. Superscript markers (synthetic documents)
{
  const filler = Array.from({ length: 40 }, (_, i) => `Office layouts vary widely across the ${i + 1} sites that were visited during the year.`).join(' ')
  const refs = Array.from({ length: 8 }, (_, i) => `${i + 1}. Author${String.fromCharCode(65 + i)}, J. K. A study of offices number ${i + 1}. Journal of Buildings ${10 + i}, 1–9 (20${10 + i}).`).join(' ')
  const cited = `${filler}\n\nOpen-plan offices reduce sustained focus among knowledge workers⁷. ${filler}\n\nReferences ${refs}`
  const entries = parseReferences(segmentDocument(cited).references)
  check('a numbered reference entry keeps its number ("1. Surname, J. K.")', entries.length === 8 && entries.every((e, i) => e.number === i + 1), JSON.stringify(entries.map((e) => e.number)))
  const a = analyze(cited, getRubric('research'), 'standard')
  const c = a.claims.find((x) => x.text.includes('focus among knowledge workers'))
  const link = c?.evidence.links.find((l) => l.basis === 'marker')
  check('a superscript marker resolves against a numbered reference list', link?.target.kind === 'reference' && entries[link.target.index]?.number === 7, JSON.stringify(link))
  check('…and the sentence reads as citing other work', c?.attribution.label === 'cited-other', c?.attribution.label)

  const noted = `${filler}\n\nMost workers have heard about artificial intelligence in their jobs.¹ The share who use it every day rose sharply this year. ${filler}`
  check('splitSentences keeps the boundary after a superscript marker', splitSentences(noted).some((x) => x.endsWith('in their jobs.¹')))
  const b = analyze(noted, getRubric('research'), 'standard')
  const n = b.claims.find((x) => x.text.includes('in their jobs.¹'))
  check('with no reference or notes list a superscript makes no link', !!n && !n.evidence.links.length && n.attribution.label !== 'cited-other', n ? `${n.evidence.status}, ${n.attribution.label}` : 'claim not found')
}

// 6. Author-year lists in the EHP form (synthetic documents; invented entries)
{
  const filler = Array.from({ length: 40 }, (_, i) => `Office layouts vary widely across the ${i + 1} sites that were visited during the year.`).join(' ')
  const list = [
    'AQC (Air Quality Council). 2015. 2015 Guide to Exposure Values. Springfield, IL:AQC.',
    'Moreau JP, Okafor N, Lind ST, Baker BJ, et al. 2012. Corrosion in homes with imported board. Sci Total Environ 426:113–119.',
    'Moreau JP, Vance P. 2015. Green buildings and health. Curr Environ Health Rep 2(3):250–258.',
    'HVS (Heating and Ventilation Society). 2013a. Standard 62.1-2013. Ventilation for Acceptable Air. Atlanta, GA:HVS.',
    'HVS (Heating and Ventilation Society). 2013b. Handbook of Fundamentals. Atlanta, GA:HVS.',
    'Hale A. 2009. Indoor environmental quality and productivity. Environ Res J 4(1):1–9.',
    'Bryce-Tolland E, Lansing R. 2000. Acute changes in carbon dioxide levels. Psychophysiology 37(4):418–426.',
    'Brennan JE Jr. 1998. Carbon dioxide and the cerebral circulation. Anesthesiology 88(5):1365–1386.',
    'U.S. Environmental Protection Agency (EPA). 1999. Compendium Method TO-11A. Cincinnati, OH:EPA.',
    'State Energy Commission. 2008. 2008 Building Energy Efficiency Standards. Sacramento, CA:State Energy Commission.',
    'Kerrigan S, Satterly U, Fox T. 2009. Decision making in sleep-deprived workers. Sleep Med 10(4):100–109.',
    'Satterly U, Kerrigan S, Dunn M. 2009. Decision making and allergy medication. Allergy 64(2):200–209.',
    'Satterly U, Dunn M. 2004. Simulated performance and rhinitis. Allergy 59(4):415–420.',
    'Satterly U, Dunn M, Hale A. 2008. Simulated performance and sleep apnea. J Clin Sleep Med 4(3):220–228.',
  ]
  const body = `${filler}\n\nVentilation standards were set to save energy (AQC 2015; Moreau et al. 2012). Moreau et al. (2015) reviewed green building outcomes. The handbook values apply (HVS 2013b). Earlier work found similar effects (Satterly et al. 2004, 2008). Sleep loss lowered decision scores (Satterly et al. 2009). ${filler}`
  const doc = `${body}\n\nRefe R ences\n\n${list.slice(0, 7).join(' ')}\n\n${list.slice(7).join(' ')}`
  const seg = segmentDocument(doc)
  check('a small-caps heading as PDF text renders it ("Refe R ences") cuts the reference list', seg.cut === doc.indexOf('Refe R ences'), `cut ${seg.cut}`)
  check('"Surname AB, Surname CD. Year." entries split one by one, "U.S." kept', seg.references.length === list.length && seg.references.every((e, i) => e === list[i]), `${seg.references.length} entries, first mismatch: ${JSON.stringify(seg.references.find((e, i) => e !== list[i]))}`)
  const spaced = `${body}\n\nR E F E R E N C E S\n\n${list.join(' ')}`
  check('letter-spaced capitals ("R E F E R E N C E S", a running header) are not a heading', segmentDocument(spaced).cut === -1)
  const pmc = 'References\n\n.Moreau JP, Okafor N, Lind ST, Baker BJ, et al. Corrosion in homes with imported board.. Sci Total Environ. 2012. 426:113-119. [ Google Scholar ] .Moreau JP, Vance P. Green buildings and health.. Curr Environ Health Rep. 2015. 2(3):250-258. [ Google Scholar ] .Hale A. Indoor environmental quality and productivity.. Environ Res J 4 (1/2). 2009. [ Google Scholar ]'
  const pmcEntries = segmentDocument(`${body}\n\n${pmc}`).references
  check('a PMC "Journal. Year. volume" inside an entry is not an entry head', pmcEntries.length === 3, `${pmcEntries.length} entries`)

  const entries = parseReferences(list)
  const by = (i) => (entries[i] ? `${entries[i].firstAuthor}:${entries[i].year}${entries[i].yearSuffix || ''}` : 'missing')
  check('the first author is the surname, without Vancouver initials', [1, 5, 6, 7].map(by).join(' ') === 'Moreau:2012 Hale:2009 Bryce-Tolland:2000 Brennan:1998', [1, 5, 6, 7].map(by).join(' '))
  check('an entry keeps its year suffix', by(3) === 'HVS:2013a' && by(4) === 'HVS:2013b', `${by(3)} ${by(4)}`)
  const at = (raw) => resolveMarker({ type: 'author-year', raw }, entries).map((r) => (r.entry ? r.entry.index : null))
  check('a suffixed year resolves to its own entry ("HVS 2013b")', at('(HVS 2013b)').join() === '4', at('(HVS 2013b)').join())
  check('a year list after one author is one cite per year ("Satterly et al. 2004, 2008")', at('(Satterly et al. 2004, 2008)').join() === '12,13', at('(Satterly et al. 2004, 2008)').join())
  const led = resolveMarker({ type: 'author-year', raw: '(Satterly et al. 2009)' }, entries)[0]
  check('an entry led by the cited surname outranks one that only names it', led.entry?.index === 11 && !led.ambiguous, JSON.stringify({ index: led.entry?.index, ambiguous: led.ambiguous }))

  const a = analyze(doc, getRubric('research'), 'standard')
  const markers = a.claims.flatMap((c) => c.evidence.links.filter((l) => l.basis === 'marker'))
  check('author-year markers resolve against the EHP-form list', markers.length >= 6 && markers.every((l) => l.target.kind === 'reference'), markers.map((l) => `${l.anchor}→${l.target.index ?? l.target.kind}`).join('; '))
  check('…and no reference entry is read as a claim', !a.claims.some((c) => list.some((e) => e.includes(c.text.slice(0, 40)))), `${a.claims.length} claims`)
}

const PRED = JSON.parse(readFileSync(join(ROOT, 'checks', 'cs4-predictions.json'), 'utf8')).predictions
const inRange = (v, r) => Array.isArray(r) ? v >= r[0] && v <= r[1] : v === r
const commit = engineCommit()
const report = { engine_commit: commit, label_tier: 'predicted', source: 'fixtures A–C', split: 'fixture', fixtures: {} }
const mismatches = []

for (const f of FIXTURES) {
  const run = await runFixture(f)
  if (run.status !== 'ok') { console.log(`SKIP ${f.id} — ${run.reason}`); continue }
  const a = run.analysis
  wellFormed(f.id, a)
  const per = Object.fromEntries(LINK_BASES.map((b) => [b, 0]))
  let links = 0, markers = 0, resolved = 0, unresolved = 0
  const status = { linked: 0, unlinked: 0, undetermined: 0 }
  for (const c of a.claims) {
    status[c.evidence.status]++
    for (const l of c.evidence.links) {
      per[l.basis]++; links++
      if (l.basis === 'marker') { markers++; if (l.target.kind === 'reference') resolved++; else unresolved++ }
    }
  }
  const n = a.claims.length
  const row = {
    claims: n, rows: n, linksPerBasis: per, links,
    markersResolved: markers ? +(resolved / markers).toFixed(3) : null, unresolvedMarkers: unresolved,
    proximityShare: { before: 1, after: links ? +(per.proximity / links).toFixed(3) : null },
    status, unlinkedShare: +(status.unlinked / n).toFixed(3),
    flags: a.summary.flagCounts, score: a.documentScore.score,
  }
  report.fixtures[f.id] = row
  const compare = (name, value, range) => { if (range != null && value != null && !inRange(value, range)) mismatches.push(`${f.id} ${name}: predicted ${JSON.stringify(range)}, actual ${value}`) }
  for (const b of LINK_BASES) compare(`links.${b}`, per[b], PRED.linksPerBasis[f.id]?.[b])
  compare('markersResolved', row.markersResolved, PRED.markersResolved[f.id])
  compare('proximityShare', row.proximityShare.after, PRED.proximityShare.after[f.id])
  compare('unlinkedShare', row.unlinkedShare, PRED.unlinkedShare[f.id])
  for (const [k, v] of Object.entries(a.summary.flagCounts)) compare(`flags.${k}`, v, PRED.flagCounts[f.id]?.[k])
  compare('score', a.documentScore.score, PRED.score[f.id])

  // 3 — markers on a document with a reference list
  if (f.label === 'A') {
    check('fixture A: author-year markers resolve to reference entries', resolved > 0, `${resolved} of ${markers} resolved`)
    check('fixture A: unresolved markers are kept as links', unresolved === markers - resolved, `${unresolved} unresolved-marker links`)
  }
  // 2 — the handoff's check claim
  if (f.label === 'C') {
    const c = a.claims.find((x) => x.text.includes('9 of 10 respondents are open'))
    const own = c?.evidence.links.find((l) => ['section-scope', 'caption'].includes(l.basis) && l.target.kind === 'own-study')
    check("fixture C: 'Our pre-World Cup survey data shows that 9 of 10 respondents…' links to the report's own survey", !!own, own ? `by ${own.basis} → ${own.target.design}` : JSON.stringify(c?.evidence))
  }
}

report.mismatches = mismatches
mkdirSync(join(ROOT, 'checks', 'reports'), { recursive: true })
writeFileSync(join(ROOT, 'checks', 'reports', `links-${commit}.json`), JSON.stringify(report, null, 2) + '\n')
console.log(`\nlink counts vs predictions: ${mismatches.length} mismatch(es)${mismatches.length ? '\n  ' + mismatches.join('\n  ') : ''}`)
console.log(`→ checks/reports/links-${commit}.json`)

if (failed) { console.error(`\n${failed} linkage check(s) failed.`); process.exit(1) }
console.log('\nLinkage checks passed.')
