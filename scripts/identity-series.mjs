// ─────────────────────────────────────────────────────────────────────────────
// Identity checked against the corpus's own repeated text (Part C repair brief,
// section 2): the same sentences in two documents should be grouped into
// claims the same way in both. Inconsistency is an error the engine finds by
// itself; nobody labels anything.
//
//   node scripts/identity-series.mjs [--tag claimunit-C2]
//
// Reads sentences-<tag>.jsonl (sentence hashes and each judged sentence's claim
// index, no text). Two documents are paired when they share at least MIN_SHARED
// claim-set sentences, each stated once in each document. For every two shared
// sentences, each document either groups them into one claim or not; a pair
// joined in one document and apart in the other is a disagreement. Pairs are
// sorted into: identical texts, the near-identical Mortenson templates,
// named multi-edition series (Gensler's Design Forecast, WSP's New Mobility
// Now), other same-firm documents (templated series), and documents of two
// firms (shared boilerplate or quotation).
//
// Writes checks/reports/claim-unit-identity-series.json (no text).
// ─────────────────────────────────────────────────────────────────────────────
import { readFileSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { ROOT } from '../checks/lib/corpus.mjs'
import { listDocuments } from './audit-corpus.mjs'

const arg = (name, dflt = null) => { const i = process.argv.indexOf(`--${name}`); return i < 0 ? dflt : process.argv[i + 1] }
const TAG = arg('tag', 'claimunit-C2')
const MIN_SHARED = 5   // PROVISIONAL — not ratified
const r4 = (x) => (Number.isFinite(x) ? Math.round(x * 10000) / 10000 : null)

const meta = new Map(listDocuments().map((d) => [d.id, d]))
const rows = readFileSync(join(ROOT, 'checks', 'data', 'audit', `sentences-${TAG}.jsonl`), 'utf8').split('\n').filter((l) => l.trim()).map((l) => JSON.parse(l))
  .filter((r) => r.status === 'ok' && Array.isArray(r.claim) && r.id.startsWith('aec:'))
// Per document: claim-set sentence hash → claim index, hashes stated once only.
const docs = rows.map((r) => {
  const counts = new Map()
  r.s.forEach((x, i) => { if (r.claim[i] >= 0) counts.set(x[0], (counts.get(x[0]) || 0) + 1) })
  const unit = new Map()
  r.s.forEach((x, i) => { if (r.claim[i] >= 0 && counts.get(x[0]) === 1) unit.set(x[0], r.claim[i]) })
  return { id: r.id, textSha: r.textSha, unit, firm: meta.get(r.id)?.firm || null }
})
const index = new Map()
docs.forEach((d, di) => { for (const h of d.unit.keys()) { if (!index.has(h)) index.set(h, []); index.get(h).push(di) } })
const shared = new Map()
for (const list of index.values()) {
  if (list.length > 200) continue
  for (let x = 0; x < list.length; x++) for (let y = x + 1; y < list.length; y++) { const k = list[x] * 10000 + list[y]; shared.set(k, (shared.get(k) || 0) + 1) }
}
const SERIES = [['gensler-design-forecast', /design-forecast/i], ['wsp-new-mobility-now', /new-mobility-now/i]]
const kindOf = (a, b) => {
  if (a.textSha === b.textSha) return 'identical texts'
  for (const [name, re] of SERIES) if (re.test(a.id) && re.test(b.id)) return `series: ${name}`
  if (a.firm && a.firm === b.firm && /mortenson/i.test(a.firm)) return 'Mortenson templates'
  if (a.firm && a.firm === b.firm) return 'same firm (templated)'
  return 'two firms'
}
const pairs = []
for (const [k, n] of shared) {
  if (n < MIN_SHARED) continue
  const a = docs[Math.floor(k / 10000)], b = docs[k % 10000]
  const S = [...a.unit.keys()].filter((h) => b.unit.has(h))
  let either = 0, both = 0, onlyA = 0, onlyB = 0
  for (let i = 0; i < S.length; i++) for (let j = i + 1; j < S.length; j++) {
    const ja = a.unit.get(S[i]) === a.unit.get(S[j]), jb = b.unit.get(S[i]) === b.unit.get(S[j])
    if (ja || jb) either++
    if (ja && jb) both++
    if (ja && !jb) onlyA++
    if (jb && !ja) onlyB++
  }
  // Sentences whose claim, restricted to the shared sentences, differs between the two.
  const restrict = (d, h) => S.filter((t) => d.unit.get(t) === d.unit.get(h)).sort().join(',')
  const moved = S.filter((h) => restrict(a, h) !== restrict(b, h)).length
  pairs.push({ kind: kindOf(a, b), shared: S.length, jaccard: S.length / (a.unit.size + b.unit.size - S.length), either, both, disagree: onlyA + onlyB, moved })
}
const groups = {}
for (const p of pairs) {
  const g = (groups[p.kind] ||= { pairs: 0, sharedSentences: 0, pairsOfSharedSentencesJoinedInEither: 0, joinedInBoth: 0, disagreements: 0, sentencesWhoseClaimDiffers: 0, pairsWithAnyDisagreement: 0 })
  g.pairs++
  g.sharedSentences += p.shared
  g.pairsOfSharedSentencesJoinedInEither += p.either
  g.joinedInBoth += p.both
  g.disagreements += p.disagree
  g.sentencesWhoseClaimDiffers += p.moved
  if (p.disagree) g.pairsWithAnyDisagreement++
}
for (const g of Object.values(groups)) {
  g.consistency = r4(g.pairsOfSharedSentencesJoinedInEither ? g.joinedInBoth / g.pairsOfSharedSentencesJoinedInEither : null)
  g.sentenceAgreement = r4(1 - g.sentencesWhoseClaimDiffers / g.sharedSentences)
}
const out = {
  _comment: 'Claim identity on the corpus\'s repeated text: shared claim-set sentences (each stated once in each document) grouped the same way in both documents? consistency = of the pairs of shared sentences joined into one claim in either document, the share joined in both. sentenceAgreement = the share of shared sentences whose claim, restricted to the shared sentences, is the same in both. No text.',
  tag: TAG, minShared: MIN_SHARED, documents: docs.length, pairedDocuments: pairs.length, groups,
  largestPairs: Object.fromEntries(Object.keys(groups).map((k) => [k, pairs.filter((p) => p.kind === k).sort((a, b) => b.shared - a.shared).slice(0, 5).map((p) => ({ shared: p.shared, jaccard: r4(p.jaccard), either: p.either, both: p.both, disagree: p.disagree, moved: p.moved }))])),
}
writeFileSync(join(ROOT, 'checks', 'reports', 'claim-unit-identity-series.json'), JSON.stringify(out, null, 1) + '\n')
console.log(JSON.stringify(groups, null, 1))
