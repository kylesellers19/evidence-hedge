// ─────────────────────────────────────────────────────────────────────────────
// Verdict-binding check. The headline must bind every number to the population
// it describes. It carries two: the claims with any flag (each counted once)
// and all claims, so "N of M" is always a subset over its whole. The per-flag
// counts and the strong count are labeled in the stats row under it, never in
// the headline. Guards against the earlier bugs: document-wide flag counts
// bound to the strong subpopulation ("2 of them strongly stated; of these, 99
// rest on…"), and overlapping flag counts that could not add up to "flagged".
// ─────────────────────────────────────────────────────────────────────────────

import { buildVerdict } from '../src/engine/analyze.js'

const rubric = { documentNoun: 'report' }
let ok = true
const log = (label, pass, extra = '') => { if (!pass) ok = false; console.log(`${pass ? 'PASS ✅' : 'FAIL ❌'}  ${label}${extra ? ' — ' + extra : ''}`) }
const words = (s) => s.trim().split(/\s+/).length
const numbers = (s) => (s.match(/\d+/g) || []).map(Number)

// Case 0 — every claim is advice with no study: the headline says so and
// counts the advice (the claims that can hold or fail number none).
{
  const one = buildVerdict({ rubric, totalClaims: 0, flaggedClaims: 0, adviceNoStudy: 1 })
  log('c0 one claim, advice with no study', one === 'Its one claim recommends action and cites nothing, with no study behind it.', one)
  const four = buildVerdict({ rubric, totalClaims: 0, flaggedClaims: 0, adviceNoStudy: 4 })
  log('c0 four claims, advice with no study, 15 words or fewer', four === 'Its 4 claims all recommend action and cite nothing, with no study behind them.' && words(four) <= 15, four)
  log('c0 no claims and no advice', buildVerdict({ rubric, totalClaims: 0, flaggedClaims: 0 }) === 'We found no claims in this report to weigh.')
}

// Case 1 — some flagged: "F of N claims say…, S of them seriously". F and N
// are over the whole document; S is "of them", the flagged.
{
  const s = buildVerdict({ rubric, totalClaims: 10, strongClaims: 2, flaggedClaims: 4, seriousClaims: 1 })
  console.log('  case1:', s)
  log('c1 "4 of 10 claims say more than their evidence shows, 1 of them seriously."', s === '4 of 10 claims say more than their evidence shows, 1 of them seriously.')
  log('c1 numbers are the flagged count, the total and the serious among the flagged, nothing else', JSON.stringify(numbers(s)) === '[4,10,1]')
  log('c1 no strong count in the headline', !/strong/.test(s))
  const none = buildVerdict({ rubric, totalClaims: 10, strongClaims: 2, flaggedClaims: 4, seriousClaims: 0 })
  log('c1 none serious', none === '4 of 10 claims say more than their evidence shows, none of them seriously.', none)
  const all = buildVerdict({ rubric, totalClaims: 10, strongClaims: 2, flaggedClaims: 4, seriousClaims: 4 })
  log('c1 every flagged claim serious', all === '4 of 10 claims say more than their evidence shows, all of them seriously.', all)
  const over = buildVerdict({ rubric, totalClaims: 10, strongClaims: 2, flaggedClaims: 4, seriousClaims: 9 })
  log('c1 the serious count never exceeds the flagged', over === all, over)
}

// Case 2 — singular agreement.
{
  const s = buildVerdict({ rubric, totalClaims: 12, strongClaims: 0, flaggedClaims: 1, seriousClaims: 0 })
  console.log('  case2:', s)
  log('c2 singular verb "1 of 12 claims says"', s === '1 of 12 claims says more than its evidence shows, though not seriously.', s)
  const ser = buildVerdict({ rubric, totalClaims: 12, strongClaims: 0, flaggedClaims: 1, seriousClaims: 1 })
  log('c2 the one flagged claim is serious', ser === '1 of 12 claims says more than its evidence shows, seriously.', ser)
  const one = buildVerdict({ rubric, totalClaims: 1, strongClaims: 1, flaggedClaims: 1, seriousClaims: 0 })
  log('c2 one claim, flagged', one === 'Its one claim says more than its evidence shows, though not seriously.', one)
  const oneClean = buildVerdict({ rubric, totalClaims: 1, strongClaims: 0, flaggedClaims: 0 })
  log('c2 one claim, clean', oneClean === 'Its one claim stays within what its evidence shows.', oneClean)
}

// Case 3 — no flags, and every claim flagged.
{
  const s = buildVerdict({ rubric, totalClaims: 5, strongClaims: 3, flaggedClaims: 0 })
  console.log('  case3:', s)
  log('c3 clean document', s === 'All 5 claims stay within what their evidence shows.')
  const all = buildVerdict({ rubric, totalClaims: 7, strongClaims: 0, flaggedClaims: 7, seriousClaims: 2 })
  log('c3 every claim flagged', all === 'All 7 claims say more than their evidence shows, 2 of them seriously.', all)
}

// Case 4 — zero claims.
{
  const s = buildVerdict({ rubric, totalClaims: 0, strongClaims: 0, flaggedClaims: 0 })
  console.log('  case4:', s)
  log('c4 zero-claim sentence names the document', s === 'We found no claims in this report to weigh.')
}

// Every branch: one sentence, 15 words or fewer (Delgam STYLE.md rule 10).
{
  const all = [[10, 4, 1], [10, 4, 0], [10, 4, 4], [12, 1, 0], [12, 1, 1], [1, 1, 0], [1, 1, 1], [1, 0, 0], [5, 0, 0], [7, 7, 7], [0, 0, 0], [1234, 987, 0], [1234, 987, 986], [9999, 9998, 9997]]
    .map(([n, f, s]) => buildVerdict({ rubric, totalClaims: n, strongClaims: 0, flaggedClaims: f, seriousClaims: s }))
  log('every branch is one sentence of 15 words or fewer', all.every((s) => words(s) <= 15 && (s.match(/[.!?]/g) || []).length === 1), all.map(words).join(' '))
}

if (!ok) { console.error('\nverdict-binding checks failed.'); process.exit(1) }
console.log('\nAll verdict-binding checks passed.')
process.exit(0)
