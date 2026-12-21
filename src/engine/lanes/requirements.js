// ─────────────────────────────────────────────────────────────────────────────
// The marketing lane's requirement table (claim-lanes Part C): what evidence
// each type of marketing claim needs, from the authority each row cites. The
// claim sets its own requirement; the design behind it does not cap it.
//
// The rows are built from the FTC's substantiation doctrine, not from
// judgment. Its core is the Pfizer factors: a claim needs a "reasonable
// basis", and what counts depends on "the type of claim, the product, the
// consequences of a false claim, the benefits of a truthful claim, the cost of
// developing substantiation for the claim, and the amount of substantiation
// experts in the field believe is reasonable" (FTC Policy Statement Regarding
// Advertising Substantiation, 1984, appended to Thompson Medical Co., 104
// F.T.C. 648, 839 (1984); Pfizer Inc., 81 F.T.C. 23 (1972)).
//
// Each row's `required` is a floor on the claim scale of design/ceilings.js
// (describe 0 · associate 1 · change 2 · cause 3) or the advice scale (weak 1
// · strong 2); a claim needs the higher of its floor and what it asserts.
// `null` means it needs nothing.
//
// Output per marketing claim: what it needs, what the document supplies, and
// the distance between them. It never says whether a claim is true: a claim can be
// true with nothing behind it in the document, and the advertiser may hold
// substantiation the document does not show. check:gap and check:lanes hold
// the copy to that. Every row PROVISIONAL — not ratified.
// ─────────────────────────────────────────────────────────────────────────────

import { CLAIM_LEVELS, ADVICE_LEVELS } from '../design/ceilings.js'
import { ESTABLISHMENT, ESTABLISHMENT_LEVELS, HEALTH_SAFETY, ENVIRONMENTAL, GENERAL_ENVIRONMENTAL, QUANTITY, UNNAMED_COMPARISON, PUFFERY_WORDS, BENEFIT_VERB } from '../lexicons/lanes.js'

const re = (src) => new RegExp(src, 'i')
const ESTABLISHMENT_RE = re(ESTABLISHMENT)
const ESTABLISHMENT_LEVEL_RES = ESTABLISHMENT_LEVELS.map(([src, level, needs]) => [re(src), level, needs])
const HEALTH_RE = re(HEALTH_SAFETY)
const ENV_RE = re(ENVIRONMENTAL)
const GENERAL_ENV_RE = re(GENERAL_ENVIRONMENTAL)
const QUANTITY_RE = re(QUANTITY)
const COMPARISON_RE = re(UNNAMED_COMPARISON)
const PUFFERY_RE = re(PUFFERY_WORDS)
const BENEFIT_RE = re(BENEFIT_VERB)

/**
 * The rows, strictest first: a claim takes the first row it matches, except
 * that puffery applies only when no other row does.
 * PROVISIONAL — not ratified (every row).
 */
export const REQUIREMENTS = [
  {
    id: 'establishment',
    label: 'a claim that names its own support ("studies show", "tests prove")',
    // The strictest row: the claim has asserted a level of support, and it
    // needs whatever it named, at the level it asserts.
    required: { claim: null, advice: null }, // the asserted level, raised by named support (ESTABLISHMENT_LEVELS)
    needs: 'the support it names, at the level it asserts',
    supplies: 'only cited or described work: an unnamed appeal to studies supplies nothing',
    authority: 'FTC Policy Statement Regarding Advertising Substantiation (1984), appended to Thompson Medical Co., 104 F.T.C. 648, 839 (1984): a claim that states or implies a level of support ("tests prove", "doctors recommend", "studies show") requires at least the advertised level of substantiation.',
  },
  {
    id: 'health-safety',
    label: 'a health or safety benefit',
    required: { claim: CLAIM_LEVELS.cause, advice: ADVICE_LEVELS.strong },
    needs: 'randomized, controlled human testing (evidence that one thing causes the other)',
    supplies: 'its own study when its design is stated, or the work it cites',
    authority: 'FTC, Health Products Compliance Guidance (December 2022): health-related claims need competent and reliable scientific evidence, which generally means randomized, controlled human clinical trials; POM Wonderful LLC v. FTC, 777 F.3d 478 (D.C. Cir. 2015) upheld requiring randomized controlled trials for disease claims. Safety benefits: the Pfizer consequence factor, Pfizer Inc., 81 F.T.C. 23 (1972) (the guidance is written for health benefits; for safety the level rests on that factor and is marked for ratification).',
  },
  {
    id: 'environmental',
    label: 'an environmental benefit',
    required: { claim: null, advice: null }, // the asserted level
    needs: 'competent and reliable scientific evidence for the benefit it names',
    supplies: 'its own study when its design is stated, or the work it cites',
    authority: 'FTC Guides for the Use of Environmental Marketing Claims (Green Guides), 16 C.F.R. Part 260 (2012): § 260.2, claims need competent and reliable scientific evidence; § 260.4, an unqualified general environmental benefit claim ("eco-friendly", "green") is very hard to substantiate and should not be made.',
  },
  {
    id: 'comparative',
    label: 'a performance claim against competitors it does not name',
    required: { claim: null, advice: null }, // the asserted level
    needs: 'a comparison that measured both under the same conditions',
    supplies: 'its own study when its design is stated, or the work it cites',
    authority: 'FTC Statement of Policy Regarding Comparative Advertising, 16 C.F.R. § 14.15 (1979): comparative claims are held to the same standard of substantiation as any objective claim; FTC Policy Statement Regarding Advertising Substantiation (1984).',
  },
  {
    id: 'quantified',
    label: 'a benefit with a figure on it',
    required: { claim: null, advice: null }, // the asserted level
    needs: 'a measurement of that figure',
    supplies: 'its own study when its design is stated, or the work it cites',
    authority: 'FTC Policy Statement Regarding Advertising Substantiation (1984), the Pfizer factor of the type and specificity of the claim: a specific, quantified claim needs substantiation of that quantity.',
  },
  {
    id: 'puffery',
    label: 'general praise',
    required: null,
    needs: 'nothing: general praise no reader takes as a measurable claim',
    supplies: 'nothing is needed',
    authority: 'FTC Policy Statement on Deception (1983), appended to Cliffdale Associates, Inc., 103 F.T.C. 110, 174 (1984): the Commission generally does not pursue puffing, exaggerated representations that ordinary consumers do not take seriously; substantiation applies to objective claims.',
  },
  {
    id: 'objective',
    label: 'a claim about the product or service of no listed type',
    required: { claim: null, advice: null }, // the asserted level
    needs: 'a reasonable basis at the level it asserts',
    supplies: 'its own study when its design is stated, or the work it cites',
    authority: 'FTC Policy Statement Regarding Advertising Substantiation (1984); Pfizer Inc., 81 F.T.C. 23 (1972): an objective claim needs a reasonable basis.',
  },
]
export const ROW = Object.fromEntries(REQUIREMENTS.map((r) => [r.id, r]))

/**
 * Which row a marketing-lane claim falls in, from its words and what it asserts.
 * @param {string} text  the statement that sets the claim's asserted level
 * @param {{ axis:'claim'|'advice', reading:string }} asserted  gap.js assertedOf
 * @returns {{ row:string, span:string|null, named?:{ level:string, needs:string }, general?:boolean }}
 */
export function classifyMarketing(text, asserted) {
  const hit = (r) => { const m = text.match(r); return m ? m[0] : null }
  const est = hit(ESTABLISHMENT_RE)
  if (est) {
    const named = ESTABLISHMENT_LEVEL_RES.find(([r]) => r.test(text))
    return { row: 'establishment', span: est, ...(named ? { named: { level: named[1], needs: named[2] } } : {}) }
  }
  // A benefit: a benefit verb, or a causal or change reading of the claim.
  const benefit = BENEFIT_RE.test(text) || asserted.reading === 'cause' || asserted.reading === 'change' || asserted.axis === 'advice'
  const health = hit(HEALTH_RE)
  if (health && benefit) return { row: 'health-safety', span: health }
  const env = hit(ENV_RE)
  if (env && benefit) return { row: 'environmental', span: env, general: GENERAL_ENV_RE.test(text) && !QUANTITY_RE.test(text) }
  const comparison = hit(COMPARISON_RE)
  if (comparison) return { row: 'comparative', span: comparison }
  const quantity = hit(QUANTITY_RE)
  if (quantity && benefit) return { row: 'quantified', span: quantity }
  // Puffery: praise, and nothing a test could settle: no figure, no
  // comparison, no causal or change reading, no advice.
  const praise = hit(PUFFERY_RE)
  if (praise && !quantity && asserted.axis === 'claim' && (asserted.reading === 'describe' || asserted.reading === 'associate')) return { row: 'puffery', span: praise }
  return { row: 'objective', span: null }
}

/**
 * What a marketing claim needs, on its own scale, or null when it needs nothing.
 * @param {{ row:string, named?:{ level:string } }} kind
 * @param {{ axis:'claim'|'advice', level:number }} asserted
 */
export function requiredLevel(kind, asserted) {
  const row = ROW[kind.row]
  if (!row || row.required === null) return null
  const floor = row.required[asserted.axis]
  let level = Math.max(asserted.level, floor ?? -Infinity)
  if (kind.row === 'establishment' && kind.named && asserted.axis === 'claim') level = Math.max(level, CLAIM_LEVELS[kind.named.level])
  return level
}
