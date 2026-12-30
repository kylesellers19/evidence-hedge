// The tests' counts as the essay and "How we test it" print them. The counts
// are data (philosophy-figures.json, from scripts/philosophy-figures.mjs), so
// neither text types a figure.
import FIGURES from '../philosophy-figures.json'

export { FIGURES }
/** { k: 139, n: 187 } → "74%" */
export const percent = ({ k, n }) => `${Math.round((100 * k) / n)}%`
/** { k: 302, n: 324 } → "93 of every 100" */
export const perHundred = ({ k, n }) => `${Math.round((100 * k) / n)} of every 100`
/** 1809 → "1,809" */
export const count = (n) => n.toLocaleString('en-US')
