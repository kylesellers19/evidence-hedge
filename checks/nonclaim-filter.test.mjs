// ─────────────────────────────────────────────────────────────────────────────
// Non-claim filter checks (Step 2). Each rule independently tested via the
// exported predicates, plus the required false-exclusion guards.
// ─────────────────────────────────────────────────────────────────────────────

import { isDropped, demotionPenalty, classifyNonClaim } from '../src/engine/nonClaimFilter.js'
import { isLabel, extractClaims, splitSentences } from '../src/engine/extractClaims.js'

let ok = true
const log = (label, pass, extra = '') => { if (!pass) ok = false; console.log(`${pass ? 'PASS ✅' : 'FAIL ❌'}  ${label}${extra ? ' — ' + extra : ''}`) }

// ── Positive: correctly DROPPED ──────────────────────────────────────────────
log('drop boilerplate', isDropped('Past performance is not indicative of future results.'))
log('drop forward-looking', isDropped('This document contains forward-looking statements'))
log('drop byline', isDropped('By Jane Doe'))
log('drop dateline', isDropped('March 3, 2024'))
log('drop reading-time meta', isDropped('5 min read'))
log('drop nav CTA', isDropped('Contact us'))
log('drop nav item', isDropped('Learn more'))
log('drop contents line (dot leaders)', isDropped('Market overview .................................. 12'))

// ── Headings stand apart; labels are not claims ──────────────────────────────
log('a short open paragraph ends at its break',
  JSON.stringify(splitSentences('Key Findings\n\nCosts rose 4% in the quarter.')) === JSON.stringify(['Key Findings', 'Costs rose 4% in the quarter.']))
log('a lower-case next paragraph still continues it',
  splitSentences('Costs for steel and\n\nconcrete rose 4% in the quarter.').length === 1)
// "U.S." inside a name does not end the sentence; at the end of one it does.
for (const t of ['According to the U.S. Census Bureau, 27.6 million people worked from home in 2021.', 'The U.S. EPA estimates that buildings use 30 percent of energy.',
  'Data from the U.S. Energy Information Administration show a rise.', 'In March 2020, the U.S. Army Corps of Engineers published a document.', 'The U.S. Workplace Survey found a rise.', 'The U.K. Department for Education set the rule.'])
  log(`"U.S." inside a name does not split: ${t.slice(0, 44)}`, splitSentences(t).length === 1, JSON.stringify(splitSentences(t)))
for (const t of ['Demand rose across the U.S. The market is tight.', 'It fell in the U.S. In Germany it rose.', 'Prices rose in the U.S. Congress passed a bill in May.', 'Rents fell in the U.K. We expect more.'])
  log(`GUARD: "U.S." at a sentence's end still splits: ${t.slice(0, 40)}`, splitSentences(t).length === 2, JSON.stringify(splitSentences(t)))
{
  const [c] = extractClaims('According to the U.S. Census Bureau, 27.6 million people worked from home in 2021.', { minClaimLength: 10, sensitivity: 0.3 }, { rubricId: 'corporate' })
  log('a claim attributed to a U.S. agency keeps its source', !!c && c.citations.some((x) => x.type === 'phrase'), JSON.stringify(c))
}
{
  const block = '¹Independent Researcher, Boston, MA, United States,²U.S. General Services Administration, Washington, DC, United States,³School of Architecture, Carnegie Mellon University, Pittsburgh, PA, United States'
  const first = 'Natural light in offices improves sleep and reduces reported stress.'
  const parts = splitSentences(`${block}\n\n${first}`)
  log('an affiliation block ends at its paragraph break', parts[parts.length - 1] === first, JSON.stringify(parts))
  const kept = extractClaims(`${block}\n\n${first}`, { minClaimLength: 10, sensitivity: 0.3 }, { rubricId: 'research' }).map((c) => c.text)
  log('the block is no claim and the sentence after it is', JSON.stringify(kept) === JSON.stringify([first]), JSON.stringify(kept))
  const cut = splitSentences(`Participants were seated in the same office for six full days and worked at their own desks from nine to five\n\n${block}\n\n${first}`)
  log('a block at a page foot is not stuck to the text before it', cut.length > 2 && !/Independent/.test(cut[0]) && cut[cut.length - 1] === first, JSON.stringify(cut))
  log('GUARD: long prose that names a university still runs on across a break',
    splitSentences('2 In a study of offices, schools and homes, researchers at the University of Leeds found that people work better in rooms with\n\nNorth light.').length === 1)
}
log('label: no closing punctuation, no finite verb', isLabel('Safety Management in the Construction Industry 2023'))
log('GUARD: an open headline with a verb is not a label', !isLabel('Market outlook remains positive as demand grows'))
log('GUARD: a closed sentence is never a label', !isLabel('Costs per square foot up 4% in the quarter.'))
log('GUARD: journalism keeps a verbless headline',
  extractClaims('Record Quarter For Apple Services Revenue In 2026', { minClaimLength: 10, sensitivity: 0.3 }, { rubricId: 'journalism' }).length === 1)

// ── Positive: correctly DEMOTED (penalty > 0) ────────────────────────────────
log('demote title-case heading (corporate)', demotionPenalty('Building The Future Of Enterprise Software', 'corporate') > 0)
log('demote figure caption', demotionPenalty('Figure 1: Revenue over time', 'corporate') > 0)

// ── False-exclusion guards (must NOT be excluded) ────────────────────────────
log('GUARD: news headline survives under journalism',
  demotionPenalty('Apple Reports Record Quarterly Revenue', 'journalism') === 0 && !isDropped('Apple Reports Record Quarterly Revenue'),
  JSON.stringify(classifyNonClaim('Apple Reports Record Quarterly Revenue', 'journalism')))
log('GUARD: "Never mix bleach and ammonia" survives the nav rule',
  !isDropped('Never mix bleach and ammonia'),
  JSON.stringify(classifyNonClaim('Never mix bleach and ammonia', 'general')))
log('GUARD: quantified mission pledge untouched',
  !isDropped('Our mission is to cut emissions 50% by 2030.') && demotionPenalty('Our mission is to cut emissions 50% by 2030.', 'corporate') === 0,
  JSON.stringify(classifyNonClaim('Our mission is to cut emissions 50% by 2030.', 'corporate')))

// ── Sanity: real claims from the known-good string are untouched ──────────────
for (const claim of [
  'Our platform is the #1 best-in-class solution and is unmatched in the industry.',
  'Our internal data proves customers always see world-class results.',
  'An independent survey by Gartner found adoption grew year over year.',
]) {
  log('known-good claim untouched: ' + claim.slice(0, 32) + '…',
    !isDropped(claim) && demotionPenalty(claim, 'corporate') === 0)
}

// A short imperative advice line that IS chrome-shaped but guarded by YMYL.
log('GUARD: short YMYL advice not dropped as nav', !isDropped('Avoid alcohol'))

if (!ok) { console.error('\nnon-claim filter checks failed.'); process.exit(1) }
console.log('\nAll non-claim filter checks passed.')
process.exit(0)
