// ─────────────────────────────────────────────────────────────────────────────
// A document's judged sentences as a row of hashes, tiers and rungs, and the
// comparison that holds the claim-unit change set to acceptance standard 1:
// the same sentences judged, each at the same tier and rung, as at 90fa8b3.
// Shared by scripts/sentence-baseline.mjs (the corpus) and
// checks/claim-sort.test.mjs (the benchmark documents, in CI).
// ─────────────────────────────────────────────────────────────────────────────

import { createHash } from 'node:crypto'

export const sha = (s) => createHash('sha256').update(s).digest('hex')

/** Per judged sentence: [sha256(text) first 16, tier, rung, flag, overreach distance]. */
export function sentenceRow(result) {
  return result.claims.map((c) => [sha(c.text).slice(0, 16), c.tier.key, c.rung.key, c.flag || null, c.overreach ? c.overreach.distance : 0])
}

// Position by position: the sentence lists must be the same list, and each
// sentence the same tier and rung. Flags are reported, not held.
export function compareRows(a, b) {
  if (a.status !== b.status) return { kind: 'status', detail: `${a.status} → ${b.status}` }
  if (a.status !== 'ok') return null
  if (a.textSha !== b.textSha) return { kind: 'text', detail: `${a.textSha} → ${b.textSha}` }
  if (a.s.length !== b.s.length) return { kind: 'count', detail: `${a.s.length} → ${b.s.length}` }
  const moved = []
  let flags = 0
  for (let i = 0; i < a.s.length; i++) {
    const [h1, t1, r1, f1, o1] = a.s[i]
    const [h2, t2, r2, f2, o2] = b.s[i]
    if (h1 !== h2) return { kind: 'sentence', detail: `#${i} ${h1} → ${h2}` }
    if (t1 !== t2 || r1 !== r2) moved.push(`#${i} ${t1}/${r1} → ${t2}/${r2}`)
    if (f1 !== f2 || o1 !== o2) flags++
  }
  if (moved.length) return { kind: 'tier-rung', detail: moved.slice(0, 5).join('; '), moved: moved.length, flags }
  return flags ? { kind: 'flag-only', flags } : null
}
