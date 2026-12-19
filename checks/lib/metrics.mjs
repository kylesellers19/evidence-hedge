// ─────────────────────────────────────────────────────────────────────────────
// Benchmark metrics: confusion matrices, per-class precision and recall,
// binary detection, Spearman rank correlation (average ranks for ties).
// ─────────────────────────────────────────────────────────────────────────────

const r3 = (x) => (Number.isFinite(x) ? +x.toFixed(3) : null)

/** @param {{gold:string, pred:string}[]} pairs */
export function multiclass(pairs, classes) {
  const confusion = Object.fromEntries(classes.map((g) => [g, Object.fromEntries(classes.map((p) => [p, 0]))]))
  for (const { gold, pred } of pairs) confusion[gold][pred]++
  const perClass = {}
  for (const c of classes) {
    const tp = confusion[c][c]
    const fp = classes.reduce((s, g) => s + (g === c ? 0 : confusion[g][c]), 0)
    const fn = classes.reduce((s, p) => s + (p === c ? 0 : confusion[c][p]), 0)
    const precision = tp + fp ? tp / (tp + fp) : 0
    const recall = tp + fn ? tp / (tp + fn) : 0
    const f1 = precision + recall ? (2 * precision * recall) / (precision + recall) : 0
    perClass[c] = { n: tp + fn, precision: r3(precision), recall: r3(recall), f1: r3(f1) }
  }
  const n = pairs.length
  const accuracy = n ? classes.reduce((s, c) => s + confusion[c][c], 0) / n : NaN
  const macroF1 = classes.reduce((s, c) => s + perClass[c].f1, 0) / classes.length
  return { n, accuracy: r3(accuracy), macroF1: r3(macroF1), perClass, confusion }
}

/** @param {{gold:boolean, pred:boolean}[]} pairs */
export function binary(pairs) {
  let tp = 0, fp = 0, fn = 0, tn = 0
  for (const { gold, pred } of pairs) {
    if (gold && pred) tp++
    else if (!gold && pred) fp++
    else if (gold && !pred) fn++
    else tn++
  }
  const precision = tp + fp ? tp / (tp + fp) : 0
  const recall = tp + fn ? tp / (tp + fn) : 0
  const f1 = precision + recall ? (2 * precision * recall) / (precision + recall) : 0
  return { n: pairs.length, precision: r3(precision), recall: r3(recall), f1: r3(f1), tp, fp, fn, tn }
}

function ranks(xs) {
  const order = xs.map((x, i) => [x, i]).sort((a, b) => a[0] - b[0])
  const out = new Array(xs.length)
  for (let i = 0; i < order.length;) {
    let j = i
    while (j + 1 < order.length && order[j + 1][0] === order[i][0]) j++
    const avg = (i + j) / 2 + 1
    for (let k = i; k <= j; k++) out[order[k][1]] = avg
    i = j + 1
  }
  return out
}

/** Spearman's rho: Pearson correlation of average ranks. */
export function spearman(xs, ys) {
  const rx = ranks(xs), ry = ranks(ys)
  const n = xs.length
  const mx = rx.reduce((a, b) => a + b, 0) / n
  const my = ry.reduce((a, b) => a + b, 0) / n
  let sxy = 0, sxx = 0, syy = 0
  for (let i = 0; i < n; i++) {
    sxy += (rx[i] - mx) * (ry[i] - my)
    sxx += (rx[i] - mx) ** 2
    syy += (ry[i] - my) ** 2
  }
  return r3(sxy / Math.sqrt(sxx * syy))
}

/** Seeded PRNG (mulberry32), the same generator scripts/eval-causal-register.mjs uses. */
export function mulberry32(a) {
  return () => {
    a |= 0; a = (a + 0x6d2b79f5) | 0
    let t = Math.imul(a ^ (a >>> 15), 1 | a)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

/**
 * Wilson score interval for a proportion (95% by default). `n` may be an
 * effective sample size (Kish: (Σw)² / Σw²) when the counts are weighted.
 */
export function wilson(successes, n, z = 1.96) {
  if (!(n > 0)) return { p: null, lo: null, hi: null, n: 0 }
  const p = successes / n
  const z2 = z * z
  const centre = (p + z2 / (2 * n)) / (1 + z2 / n)
  const half = (z / (1 + z2 / n)) * Math.sqrt((p * (1 - p)) / n + z2 / (4 * n * n))
  return { p: r3(p), lo: r3(Math.max(0, centre - half)), hi: r3(Math.min(1, centre + half)), n: r3(n) }
}

/**
 * A weighted proportion with its Wilson interval on the Kish effective n.
 * @param {{w:number, hit:boolean}[]} items
 */
export function weightedWilson(items, z = 1.96) {
  const sw = items.reduce((s, x) => s + x.w, 0)
  const sw2 = items.reduce((s, x) => s + x.w * x.w, 0)
  if (!sw) return { p: null, lo: null, hi: null, n: 0, labeled: 0 }
  const p = items.reduce((s, x) => s + (x.hit ? x.w : 0), 0) / sw
  const nEff = (sw * sw) / sw2
  return { ...wilson(p * nEff, nEff, z), labeled: items.length }
}

/**
 * Krippendorff's alpha for nominal labels. `units` is a list of the values
 * each unit received (two or more codings: two coders, or one coder twice).
 * Units with fewer than two values are not pairable and are skipped.
 */
export function krippendorffNominal(units) {
  const pairable = units.filter((u) => u.length >= 2)
  const o = new Map()                         // coincidence counts o[c|k]
  const key = (a, b) => `${a}\u0000${b}`
  for (const u of pairable) {
    const m = u.length
    for (let i = 0; i < m; i++) for (let j = 0; j < m; j++) if (i !== j) o.set(key(u[i], u[j]), (o.get(key(u[i], u[j])) || 0) + 1 / (m - 1))
  }
  const values = [...new Set(pairable.flat())]
  const nc = Object.fromEntries(values.map((c) => [c, values.reduce((s, k) => s + (o.get(key(c, k)) || 0), 0)]))
  const n = values.reduce((s, c) => s + nc[c], 0)
  if (n <= 1) return { alpha: null, units: pairable.length }
  let Do = 0, De = 0
  for (const c of values) for (const k of values) if (c !== k) { Do += o.get(key(c, k)) || 0; De += nc[c] * nc[k] }
  Do /= n; De /= n * (n - 1)
  const agree = pairable.filter((u) => u.every((v) => v === u[0])).length
  return { alpha: De ? r3(1 - Do / De) : 1, units: pairable.length, agreement: r3(agree / pairable.length) }
}
