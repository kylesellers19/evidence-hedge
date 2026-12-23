// ─────────────────────────────────────────────────────────────────────────────
// Validity battery Track I: scope. The runner.
//
//   node checks/validity/track-i.mjs --collect            read Track A's sample once (text to the gitignored checks/data/validity/track-i/)
//   node checks/validity/track-i.mjs --run                the rewrite test, the leading-percentage count, the export for the tagger
//   node checks/validity/track-i.mjs --run --research <research checkout>
//                                                         the same, plus the tagger's place for the verb as a second reading,
//                                                         the tagger agreement and the decision rule folded in
//
// The readings were fixed before the run (docs/validity/SESSION_LOG.md, "Track I,
// readings fixed before its run"). Version 1 is the engine's own scope reader,
// called the way the lanes call it (scopeOf with the claim's gap entry and the
// document's design reading); version 2 is checks/validity/scope-v2.mjs. Nothing
// in src/ is changed. The report holds counts only, never a sentence.
//
// THE REWRITE (a fixed template, no model): "In this study, " is put in front and
// the first finite verb is put in the past.
//   Where the verb is: version 2's own reader of the first finite verb (primary;
//     this shares a part with version 2, so a second reading uses the place the
//     part-of-speech tagger gives, once the tagger has run).
//   be, have, do: is→was, are→were, am→was, has→had, have→had, does→did, do→did,
//     with their n't forms and clitics ('s→was, 're→were, 've→had, 'm→was).
//   A verb with no auxiliary: the past form from irregular-past.json, else "-ed"
//     ("-d" after e, "-ied" for consonant + y).
//   A modal, primary reading ("modal dropped"): the modal is taken out and the
//     verb after it (adverbs skipped) is put in the past ("can reduce" → "reduced",
//     "may be" → "was" or "were" by whether the word before the modal looks
//     plural, "may have shown" → "had shown"); with "not", the modal becomes "did"
//     ("cannot reduce" → "did not reduce"; "may not be" → "was not").
//   A modal, second reading ("could and would"): can→could, will→would,
//     may→might, shall→should, must→had to, with their negatives; could, would,
//     might, should and ought have no further past form and are left out.
//     Version 2 reads every modal as present, so under this reading its
//     present-tense mark cannot drop on a modal claim: that is by construction.
//   The first word is put in lower case unless it is "I", has a capital or a digit
//     after its first letter (an acronym), or the next word starts with a capital
//     (a name of two words).
//   Not made, counted and left out: no finite verb found; the first finite verb is
//     already past; no base verb after a modal; the statement already opens with
//     the template's words.
// Pass: the mark drops in at least 90% of rewritten claims.
// ─────────────────────────────────────────────────────────────────────────────
import { readFileSync, writeFileSync, mkdirSync, readdirSync, existsSync } from 'node:fs'
import { join } from 'node:path'
import { ROOT } from '../lib/corpus.mjs'
import { scopeOf } from '../../src/engine/lanes/scope.js'
import { scopeMarkers } from '../../src/engine/claimRecord.js'
import { claimInputs } from '../../src/engine/lanes/resolve.js'
import { recommendationStrength } from '../../src/engine/measure/recommendation.js'
import { sampleDocuments, run, sha, shareOf, SEED, FIRM_SAMPLE, PEER_SAMPLE } from './lib.mjs'
import { scopeOfV2, scopeMarkersV2, firstFiniteVerb, tokensOf, leadingQuantity, subjectQuantifier, pastOf, sLemma, isVerbLemma, AUX_PRESENT, AUX_PAST, MODALS, WORD_LIST } from './scope-v2.mjs'

export const DROP_MIN = 0.9 // PROVISIONAL — not ratified: the share of rewritten claims where a mark must drop
export const OTHER_STATEMENTS = 5000 // PROVISIONAL — not ratified: statements beside the key claims sent to the tagger
export const PREFIX = 'In this study, ' // PROVISIONAL — not ratified: the template's opening words
const AUX_TO_PAST = { is: 'was', are: 'were', am: 'was', has: 'had', have: 'had', does: 'did', do: 'did' } // PROVISIONAL — not ratified
const MODAL_TO_PAST = { can: 'could', will: 'would', may: 'might', shall: 'should', must: 'had to' } // PROVISIONAL — not ratified
const SKIPPED_AFTER_MODAL = new Set('also not never often still then even only just further now thus therefore both either always sometimes'.split(' ')) // PROVISIONAL — not ratified
const PLURAL_BEFORE = new Set('we they you these those people men women children staff data others many most some few several all both'.split(' ')) // PROVISIONAL — not ratified
export const MODAL_READINGS = ['modal dropped', 'could and would']
const VERB_ONLY = 'verb in the past only, no prefix'
const VERB_ONLY_TAGGER = 'verb in the past only, no prefix; verb placed by the tagger'

const arg = (name, dflt = null) => { const i = process.argv.indexOf(`--${name}`); return i < 0 ? dflt : process.argv[i + 1] }
const DATA = join(ROOT, 'checks/data/validity/track-i')
const REPORT = join(ROOT, 'checks/reports/validity/track-i.json')
mkdirSync(DATA, { recursive: true })

const cap = (to, like) => (/^[A-Z]/.test(like) ? to[0].toUpperCase() + to.slice(1) : to)
const looksPlural = (low) => PLURAL_BEFORE.has(low) || (low.length > 3 && low.endsWith('s') && !/(?:ss|us|is)$/.test(low))

/** The kind of finite verb a token is, by its form alone (used with the tagger's place for the verb). */
function verbByForm(tok, tag) {
  const low = tok.low
  const bare = low === 'cannot' ? 'can' : low.endsWith("n't") ? ({ ca: 'can', wo: 'will', sha: 'shall' }[low.slice(0, -3)] || low.slice(0, -3)) : low.replace(/^[a-z]+'(s|re|ve|m|ll)$/, (_, c) => ({ s: 'is', re: 'are', ve: 'have', m: 'am', ll: 'will' }[c]))
  const neg = low === 'cannot' || low.endsWith("n't")
  const clitic = (low.match(/^[a-z]+'(s|re|ve|m|ll)$/) || [])[1] || null
  if (tag === 'VBD' || AUX_PAST.has(bare)) return { tense: 'past' }
  if (AUX_PRESENT.has(bare)) return { tense: 'present', kind: 'auxiliary', base: bare, neg, clitic }
  if (tag === 'MD' || MODALS.has(bare)) return MODALS.has(bare) ? { tense: 'present', kind: 'modal', base: bare, neg, clitic } : { tense: 'none' }
  if (low.includes("'")) return { tense: 'none' }
  if (tag === 'VBZ') return { tense: 'present', kind: 'lexical -s', lemma: sLemma(low) || (/(?:[sxz]|ch|sh)es$/.test(low) ? low.slice(0, -2) : low.endsWith('ies') ? `${low.slice(0, -3)}y` : low.replace(/s$/, '')) }
  if (tag === 'VBP') return { tense: 'present', kind: 'lexical base', lemma: low }
  return { tense: 'none' }
}

/**
 * The template. `verb` is where the first finite verb is and what form it has.
 * @returns {{ text:string } | { fail:string }}
 */
export function rewrite(text, verb, toks, modalReading = MODAL_READINGS[0], { prefix = true, change = true } = {}) {
  if (/^\s*in this study\b/i.test(text)) return { fail: 'opens with the template words' }
  if (verb.tense === 'none' || verb.index < 0) return { fail: 'no finite verb found' }
  if (verb.tense === 'past') return { fail: 'first finite verb already past' }
  const k = toks[verb.index]
  const edits = [] // [start, end, replacement]
  if (verb.kind === 'auxiliary') {
    const past = AUX_TO_PAST[verb.base]
    if (!past) return { fail: 'no past form for the auxiliary' }
    if (verb.clitic) edits.push([k.start, k.end, `${k.t.slice(0, k.t.search(/[’']/))} ${past}`])
    else if (verb.neg) edits.push([k.start, k.end, cap(`${past}n't`, k.t)])
    else edits.push([k.start, k.end, cap(past, k.t)])
  } else if (verb.kind === 'modal' && modalReading === 'could and would') {
    const past = MODAL_TO_PAST[verb.base]
    if (!past) return { fail: 'modal with no further past form' }
    if (verb.clitic) edits.push([k.start, k.end, `${k.t.slice(0, k.t.search(/[’']/))} ${past}`])
    else if (verb.neg) { if (verb.base === 'must') return { fail: 'modal with no further past form' }; edits.push([k.start, k.end, cap(k.low === 'cannot' ? `${past} not` : `${past}n't`, k.t)]) } else edits.push([k.start, k.end, cap(past, k.t)])
  } else if (verb.kind === 'modal') {
    let j = verb.index + 1
    let not = !!verb.neg
    let steps = 0
    while (toks[j] && toks[j].word && steps < 4 && (SKIPPED_AFTER_MODAL.has(toks[j].low) || (toks[j].low.endsWith('ly') && toks[j].low.length > 4) || (verb.base === 'ought' && toks[j].low === 'to'))) { if (toks[j].low === 'not') not = true; j++; steps++ }
    const head = toks[j]
    if (!head || !head.word || head.t !== head.low) return { fail: 'no base verb after the modal' }
    let before = verb.index - 1
    while (before >= 0 && !toks[before].word) before--
    const plural = before >= 0 && looksPlural(toks[before].low)
    const be = head.low === 'be'
    if (!be && head.low !== 'have' && !isVerbLemma(head.low)) return { fail: 'no base verb after the modal' }
    const host = verb.clitic ? k.t.slice(0, k.t.search(/[’']/)) : null
    if (not) {
      // "cannot reduce" → "did not reduce"; "may not be" → "was not"
      const aux = be ? (plural ? 'were' : 'was') : 'did'
      const said = verb.neg // the modal's own token holds the "not"
      edits.push([k.start, k.end, host ? `${host} ${aux}${said ? ' not' : ''}` : cap(`${aux}${said ? ' not' : ''}`, k.t)])
      if (be) edits.push([head.start, text[head.end] === ' ' ? head.end + 1 : head.end, ''])
    } else {
      const past = be ? (plural ? 'were' : 'was') : head.low === 'have' ? 'had' : pastOf(head.low)
      if (host) edits.push([k.start, k.end, host])
      else edits.push([k.start, /\s/.test(text[k.end] || '') ? k.end + 1 : k.end, ''])
      edits.push([head.start, head.end, verb.index === toks.findIndex((x) => x.word && !x.inside) ? cap(past, k.t) : past])
    }
  } else if (verb.kind === 'lexical -s' || verb.kind === 'lexical base') {
    if (!verb.lemma || !/^[a-z]+$/.test(verb.lemma)) return { fail: 'no finite verb found' }
    edits.push([k.start, k.end, cap(pastOf(verb.lemma), k.t)])
  } else return { fail: 'no finite verb found' }
  let out = text
  if (change) for (const [s, e, r] of edits.sort((a, b) => b[0] - a[0])) out = out.slice(0, s) + r + out.slice(e)
  if (!prefix) return { text: out }
  const lead = out.match(/^\s*/)[0].length
  const m = out.slice(lead).match(/^([A-Za-z][A-Za-z’'-]*)(\s+)?([A-Za-z]?)/)
  let body = out.slice(lead)
  if (m) {
    const w = m[1]
    const keep = w === 'I' || /^I[’']/.test(w) || /[A-Z\d]/.test(w.slice(1)) || /[A-Z]/.test(m[3] || '')
    if (!keep) body = w[0].toLowerCase() + body.slice(1)
  }
  return { text: PREFIX + body }
}

// ── collect ─────────────────────────────────────────────────────────────────
async function collect() {
  const [k, n] = arg('shard', '1/1').split('/').map(Number)
  const sample = (await sampleDocuments({ firm: Number(arg('firm', FIRM_SAMPLE)), peer: Number(arg('peer', PEER_SAMPLE)) })).filter((_, i) => i % n === k - 1)
  const rows = []
  for (const { corpus, key, text } of sample) {
    const result = run(text)
    const design = result.designRead || { status: 'design_undetermined', designBearing: 0 }
    const inputs = claimInputs(result)
    const keyIds = new Set((result.argument?.keyClaims || []).map((c) => c.id))
    const lane = new Map((result.lanes?.claims || []).map((c) => [c.id, c.scope]))
    rows.push({
      key, corpus, design: design.status,
      keyClaims: keyIds.size, keyWithoutGapEntry: [...keyIds].filter((id) => !inputs.some((x) => x.id === id)).length,
      claims: inputs.map(({ id, statement, academic }) => ({
        id, k: statement.k, key: keyIds.has(id) ? 1 : 0, text: statement.text, rec: statement.recommendation || null,
        source: academic?.source ?? null, own: academic?.ownUndetermined ?? null,
        lane: lane.has(id) ? [lane.get(id).generic ? 1 : 0, lane.get(id).presentPast ? 1 : 0] : null,
      })),
      statements: (result.claims || []).map((c) => ({ k: c.k, text: c.text, rec: c.recommendation || null })),
    })
  }
  writeFileSync(join(DATA, `base.shard-${k}-of-${n}.jsonl`), rows.map((r) => JSON.stringify(r)).join('\n') + '\n')
  console.log(`shard ${k}/${n}: ${rows.length} documents, ${rows.reduce((a, r) => a + r.claims.filter((c) => c.key).length, 0)} key claims, ${rows.reduce((a, r) => a + r.statements.length, 0)} statements`)
}

// ── run ─────────────────────────────────────────────────────────────────────
const stmt = (c) => ({ text: c.text, recommendation: c.rec || { strength: 'none', cues: [] } })
const marksOf = (text, rec, academic, design) => {
  const st = { text, recommendation: rec }
  const a = scopeOf(st, academic, design)
  const b = scopeOfV2(st, academic, design)
  const m1 = scopeMarkers(text, rec)
  return {
    v1: { generic: a.generic, presentPast: a.presentPast, present: m1.present_tense.value === true },
    v2: { generic: b.generic, presentPast: b.presentPast, present: b.markers.present_tense.value === true },
  }
}
const MARKS = [['generic', 'general truth'], ['presentPast', 'present tense over a past study'], ['present', 'present tense']]
const CORPORA = ['aec', 'peer']

function runAll() {
  const files = readdirSync(DATA).filter((f) => /^base\.shard-\d+-of-\d+\.jsonl$/.test(f)).sort()
  if (!files.length) { console.error('run --collect first'); process.exit(1) }
  const docs = files.flatMap((f) => readFileSync(join(DATA, f), 'utf8').trim().split('\n').map((l) => JSON.parse(l)))
  const research = arg('research')
  const taggerPath = research ? join(research, 'data/validity/i/tagger.jsonl') : null
  const tagger = new Map()
  if (taggerPath && existsSync(taggerPath)) for (const l of readFileSync(taggerPath, 'utf8').trim().split('\n')) { const r = JSON.parse(l); tagger.set(r.id, r) }

  // Version 1's known gap, shown on two made-up sentences (not from any document).
  const gapShown = scopeMarkers('62% of workers reduce their hours.').generic.value === true && scopeMarkersV2('62% of workers reduce their hours.').generic.value === false

  // The wiring: scopeOf called here gives what the lanes recorded.
  let wired = 0, wiredSame = 0
  const keyRows = []
  for (const d of docs) {
    const design = { status: d.design }
    for (const c of d.claims) {
      const academic = { source: c.source, ownUndetermined: c.own }
      const before = marksOf(c.text, stmt(c).recommendation, academic, design)
      if (c.lane) { wired++; if (c.lane[0] === +before.v1.generic && c.lane[1] === +before.v1.presentPast) wiredSame++ }
      if (c.key) keyRows.push({ d, c, academic, design, before, id: sha(`${d.key}:${c.k}`) })
    }
  }

  // The rewrites, made twice.
  const make = () => keyRows.map(({ c, id }) => {
    const toks = tokensOf(c.text)
    const own = firstFiniteVerb(c.text, toks)
    const out = { id, own: {}, parts: {}, tagger: {} }
    for (const reading of MODAL_READINGS) out.own[reading] = rewrite(c.text, own, toks, reading)
    out.parts.prefixOnly = rewrite(c.text, own, toks, MODAL_READINGS[0], { change: false })
    out.parts.verbOnly = rewrite(c.text, own, toks, MODAL_READINGS[0], { prefix: false })
    const t = tagger.get(id)
    if (t) {
      const tok = t.vstart == null ? -1 : toks.findIndex((x) => x.start <= t.vstart && t.vstart < x.end)
      const v = tok < 0 ? { tense: 'none', index: -1 } : { ...verbByForm(toks[tok], t.tag), index: tok }
      for (const reading of MODAL_READINGS) out.tagger[reading] = rewrite(c.text, v, toks, reading)
      out.parts.taggerVerbOnly = rewrite(c.text, v, toks, MODAL_READINGS[0], { prefix: false })
    }
    return out
  })
  const once = make()
  const twice = make()
  const h1 = sha(JSON.stringify(once), 32)
  const h2 = sha(JSON.stringify(twice), 32)

  // One reading of the test: which claims, which rewrite.
  const test = (pick) => {
    const out = { made: 0, notMade: {}, marks: {} }
    const done = []
    const notMadeBy = {}
    keyRows.forEach((row, i) => {
      const r = pick(once[i])
      if (!r) return
      if (r.fail) {
        out.notMade[r.fail] = (out.notMade[r.fail] || 0) + 1
        for (const [m] of MARKS) if (row.before.v1[m]) for (const scope of ['all', row.d.corpus]) { const t = ((notMadeBy[m] ||= {})[scope] ||= {}); t[r.fail] = (t[r.fail] || 0) + 1 }
        return
      }
      const after = marksOf(r.text, recommendationStrength(r.text), row.academic, row.design)
      done.push({ row, after })
    })
    for (const [m, label] of MARKS) {
      const cell = {}
      for (const scope of ['all', ...CORPORA]) {
        const inScope = (x) => scope === 'all' || x.row.d.corpus === scope
        const attempted = keyRows.filter((row, i) => pick(once[i]) && (scope === 'all' || row.d.corpus === scope))
        const v1set = done.filter((x) => inScope(x) && x.row.before.v1[m])
        const both = v1set.filter((x) => x.row.before.v2[m])
        const v2set = done.filter((x) => inScope(x) && x.row.before.v2[m])
        const drop = (xs, v) => { const s = shareOf(xs.filter((x) => !x.after[v][m]).length, xs.length); return { ...s, pass: s.n > 0 && s.share >= DROP_MIN, lowerBoundPass: s.n > 0 && s.interval[0] >= DROP_MIN } }
        cell[scope] = {
          claimsVersion1Marks: attempted.filter((row) => row.before.v1[m]).length,
          rewritten: v1set.length,
          notRewritten: notMadeBy[m]?.[scope] || {},
          version1: drop(v1set, 'v1'),
          version2WhereItAlsoMarkedBefore: drop(both, 'v2'),
          version2NotMarkedBefore: v1set.length - both.length,
          version2NotMarkedAfterOfAllRewritten: shareOf(v1set.filter((x) => !x.after.v2[m]).length, v1set.length),
          version2OwnSet: { claimsVersion2Marks: attempted.filter((row) => row.before.v2[m]).length, ...drop(v2set, 'v2') },
        }
      }
      out.marks[label] = cell
    }
    out.made = done.length
    return out
  }
  const inSet = (row) => row.before.v1.generic || row.before.v1.presentPast || row.before.v1.present || row.before.v2.generic || row.before.v2.presentPast || row.before.v2.present
  const readings = {}
  for (const reading of MODAL_READINGS) readings[`verb placed by version 2's reader; ${reading}`] = test((o) => o.own[reading])
  if (tagger.size) for (const reading of MODAL_READINGS) readings[`verb placed by the tagger; ${reading}`] = test((o) => o.tagger[reading] || null)
  const parts = { 'prefix only, verb unchanged': test((o) => o.parts.prefixOnly), [VERB_ONLY]: test((o) => o.parts.verbOnly) }
  if (tagger.size) parts[VERB_ONLY_TAGGER] = test((o) => o.parts.taggerVerbOnly || null)
  const firstKinds = {}
  for (const row of keyRows.filter(inSet)) { const v = firstFiniteVerb(row.c.text); const kk = v.kind || 'none'; firstKinds[kk] = (firstKinds[kk] || 0) + 1 }

  // The first known gap: version 1's general-truth statements that open with a percentage or a numeral.
  const leading = {}
  for (const group of ['every statement', 'key claims']) {
    leading[group] = {}
    for (const scope of ['all', ...CORPORA]) {
      let n = 0, pct = 0, num = 0, anyQuant = 0, v2Generic = 0
      const kinds = { percent: 0, numeral: 0, fraction: 0, determiner: 0 }
      for (const d of docs) {
        if (scope !== 'all' && d.corpus !== scope) continue
        const items = group === 'key claims' ? d.claims.filter((c) => c.key) : d.statements
        for (const c of items) {
          const rec = stmt(c).recommendation
          if (scopeMarkers(c.text, rec).generic.value !== true) continue
          n++
          const lead = leadingQuantity(c.text)
          if (lead === 'percent') pct++
          if (lead) num++
          const q = subjectQuantifier(c.text)
          if (q) { anyQuant++; kinds[q.kind]++ }
          if (scopeMarkersV2(c.text, rec).generic.value === true) v2Generic++
        }
      }
      leading[group][scope] = {
        version1GeneralTruth: n,
        opensWithPercentage: shareOf(pct, n),
        opensWithPercentageOrNumeral: shareOf(num, n),
        anyVersion2QuantifierBeforeTheVerb: shareOf(anyQuant, n),
        firstVersion2QuantifierBeforeTheVerbByKind: kinds,
        alsoGeneralTruthInVersion2: shareOf(v2Generic, n),
      }
    }
  }

  // The export for the tagger: every key claim's statement, and a seeded sample of other statements.
  const keySeen = new Set(keyRows.map((r) => `${r.d.key}:${r.c.k}`))
  const exportRow = (d, c, key) => {
    const rec = stmt(c).recommendation
    const a = scopeMarkers(c.text, rec)
    const b = scopeMarkersV2(c.text, rec)
    return {
      id: sha(`${d.key}:${c.k}`), doc: d.key, corpus: d.corpus, key, text: c.text,
      v1: { present: +a.present_tense.value, generic: +a.generic.value, quant: a.generic.bound ? 1 : 0, sample: a.generic.sample ? 1 : 0 },
      v2: { present: +b.present_tense.value, tense: b.present_tense.tense, form: b.present_tense.form, at: b.present_tense.at, generic: +b.generic.value, quant: b.generic.bound ? 1 : 0, quantKind: b.generic.boundKind || null },
    }
  }
  const seenKey = new Set()
  const keyExport = []
  for (const r of keyRows) { const t = `${r.d.key}:${r.c.k}`; if (seenKey.has(t)) continue; seenKey.add(t); keyExport.push(exportRow(r.d, r.c, 1)) }
  const others = []
  for (const d of docs) for (const c of d.statements) if (!keySeen.has(`${d.key}:${c.k}`)) others.push({ d, c, order: sha(`${SEED}:track-i:${d.key}:${c.k}`, 24) })
  others.sort((x, y) => (x.order < y.order ? -1 : x.order > y.order ? 1 : 0))
  const otherExport = others.slice(0, OTHER_STATEMENTS).map(({ d, c }) => exportRow(d, c, 0))
  const lines = [...keyExport, ...otherExport].map((r) => JSON.stringify(r)).join('\n') + '\n'
  writeFileSync(join(DATA, 'statements.jsonl'), lines)
  // The rewrites themselves (text) stay in the gitignored folder.
  writeFileSync(join(DATA, 'rewrites.jsonl'), keyRows.map((r, i) => JSON.stringify({ id: r.id, corpus: r.d.corpus, before: r.before, text: r.c.text, ...once[i] })).join('\n') + '\n')

  const count = (xs, f) => Object.fromEntries(['all', ...CORPORA].map((s) => [s, xs.filter((x) => (s === 'all' || x.d.corpus === s) && f(x)).length]))
  const report = {
    track: 'I: scope',
    seed: SEED,
    readingsFixedIn: 'docs/validity/SESSION_LOG.md, "Track I, readings fixed before its run"',
    sample: { documents: count(docs.map((d) => ({ d })), () => true), keyClaims: count(keyRows, () => true), keyClaimsWithoutGapEntry: docs.reduce((a, d) => a + d.keyWithoutGapEntry, 0), statements: Object.fromEntries(['all', ...CORPORA].map((s) => [s, docs.filter((d) => s === 'all' || d.corpus === s).reduce((a, d) => a + d.statements.length, 0)])) },
    version1: { reader: 'src/engine/lanes/scope.js scopeOf (src/engine/claimRecord.js scopeMarkers), unchanged', wiring: { claimsWithLaneRecord: wired, sameAsLaneRecord: wiredSame } },
    version2: { reader: 'checks/validity/scope-v2.mjs', wordList: { source: WORD_LIST.source, license: WORD_LIST.license, sha256: WORD_LIST.source_sha256, counts: WORD_LIST.counts }, writtenBeforeAnyResult: true, revisedAfterResults: false },
    knownGapShownOnAMadeUpSentence: gapShown,
    marksBefore: Object.fromEntries(MARKS.map(([m, label]) => [label, { version1: count(keyRows, (r) => r.before.v1[m]), version2: count(keyRows, (r) => r.before.v2[m]), both: count(keyRows, (r) => r.before.v1[m] && r.before.v2[m]) }])),
    rewriteTest: {
      passAt: DROP_MIN,
      template: { prefix: PREFIX, auxiliaries: AUX_TO_PAST, modalReadings: MODAL_READINGS, couldAndWould: MODAL_TO_PAST, primary: `verb placed by version 2's reader; ${MODAL_READINGS[0]}` },
      generatedTwice: { same: h1 === h2, hash: h1 },
      firstFiniteVerbOfMarkedKeyClaims: firstKinds,
      readings,
      whatMakesTheMarkDrop: parts,
    },
    leadingQuantity: leading,
    export: { file: 'checks/data/validity/track-i/statements.jsonl (gitignored)', keyClaimStatements: keyExport.length, otherStatements: otherExport.length, byCorpus: Object.fromEntries(CORPORA.map((s) => [s, [...keyExport, ...otherExport].filter((r) => r.corpus === s).length])), sha256: sha(lines, 64) },
  }

  // The research side: tagger agreement, the Open Science Framework check, and the decision rule.
  const researchReport = research ? join(research, 'reports/validity/track-i.json') : null
  if (researchReport && existsSync(researchReport)) {
    const r = JSON.parse(readFileSync(researchReport, 'utf8'))
    report.tagger = r.tagger
    report.osf = r.osf
    if (r.tagger?.exportSha256 && r.tagger.exportSha256 !== report.export.sha256) report.tagger.warning = 'the tagger read a different export than this run wrote'
    report.decision = decide(report)
  }
  writeFileSync(REPORT, JSON.stringify(report, null, 1) + '\n')
  const p = readings[`verb placed by version 2's reader; ${MODAL_READINGS[0]}`]
  console.log(`key claims ${keyRows.length}; rewrites made twice the same: ${h1 === h2}; wiring ${wiredSame}/${wired}`)
  for (const [, label] of MARKS) { const c = p.marks[label].all; console.log(`${label}: v1 ${c.version1.k}/${c.version1.n} (${c.version1.share}) v2 ${c.version2WhereItAlsoMarkedBefore.k}/${c.version2WhereItAlsoMarkedBefore.n} (${c.version2WhereItAlsoMarkedBefore.share})`) }
  console.log(`export: ${keyExport.length} key + ${otherExport.length} other statements; report ${REPORT}`)
}

// A version 2 mark is proposed only if it passes the rewrite test and agrees with the tagger better than version 1 does.
// Where a reading can be taken two ways, the one that claims less decides: every reading of the rewrite must pass, and
// kappa must be higher in each corpus under each reading of the tagger's tense.
// Added after the first numbers were seen, and kept beside the rule's own answer (byTheLetterOfTheRule), never in its
// place: the general-truth mark drops in every rewrite through the prefix alone ("in this study" is a sample word in
// both versions), so its pass says nothing about tense or quantifiers. `proposed` therefore also asks that the verb
// change alone, with no prefix, passes wherever the verb is placed.
function decide(report) {
  const t = report.tagger?.agreement
  if (!t) return { computed: false, why: 'no tagger agreement in the research report' }
  const names = Object.keys(report.rewriteTest.readings)
  const primary = report.rewriteTest.template.primary
  const passes = (label, name) => report.rewriteTest.readings[name].marks[label].all.version2WhereItAlsoMarkedBefore.pass === true
  const better = (what, reading, scope) => { const c = t[what]?.[reading]?.[scope]; return !!c && c.version2.kappa != null && c.version1.kappa != null && c.version2.kappa > c.version1.kappa }
  const first = (o, name) => [name, ...Object.keys(o).filter((x) => x !== name)]
  const tenseReadings = first(t.tense, report.tagger.primary.tense)
  const quantReadings = first(t.quantifier, report.tagger.primary.quantifier)
  const tenseEvery = tenseReadings.every((r) => CORPORA.every((s) => better('tense', r, s)))
  const quantEvery = quantReadings.every((r) => CORPORA.every((s) => better('quantifier', r, s)))
  const tensePrimary = better('tense', tenseReadings[0], 'all')
  const quantPrimary = better('quantifier', quantReadings[0], 'all')
  const out = { computed: true, rule: 'proposed only if the mark passes the rewrite test and version 2 agrees with the tagger better than version 1', marks: {} }
  for (const [, label] of MARKS) {
    const needsQuant = label === 'general truth'
    const rewritePrimary = passes(label, primary)
    const rewriteEvery = names.every((n) => passes(label, n))
    const part = (name) => report.rewriteTest.whatMakesTheMarkDrop[name]?.marks[label].all.version2WhereItAlsoMarkedBefore
    const prefixAlone = part('prefix only, verb unchanged')?.share === 1
    const verbAlone = [VERB_ONLY, VERB_ONLY_TAGGER].map((n) => part(n)).filter(Boolean)
    const verbAloneEvery = verbAlone.length === 2 && verbAlone.every((c) => c.pass === true)
    const letter = rewriteEvery && tenseEvery && (!needsQuant || quantEvery)
    out.marks[label] = {
      rewritePassPrimary: rewritePrimary, rewritePassEveryReading: rewriteEvery,
      rewriteReadingsThatFail: names.filter((n) => !passes(label, n)),
      tenseKappaHigherPooledPrimary: tensePrimary, tenseKappaHigherEachCorpusEachReading: tenseEvery,
      ...(needsQuant ? { quantifierKappaHigherPooledPrimary: quantPrimary, quantifierKappaHigherEachCorpusEachReading: quantEvery } : {}),
      proposedUnderThePrimaryReadings: rewritePrimary && tensePrimary && (!needsQuant || quantPrimary),
      byTheLetterOfTheRule: letter,
      passComesFromThePrefixAlone: prefixAlone,
      verbChangeAlonePassesWhereverTheVerbIsPlaced: verbAloneEvery,
      proposed: letter && (!prefixAlone || verbAloneEvery),
    }
  }
  return out
}

if (process.argv.includes('--collect')) await collect()
else if (process.argv.includes('--run')) runAll()
else console.log('node checks/validity/track-i.mjs --collect | --run [--research <research checkout>]')
