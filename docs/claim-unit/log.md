# Claim unit: log

What the claim-unit change set found, decided and set aside, gate by gate. Numbers only; no document text.

## Predictions

The predictions and their measures were committed before any run (`checks/claim-unit-predictions.json`, ec82ce2). Kyle may correct a measure before the Part G run, never after.

### P4: contradicted (Part A, Dec. 19, 2026)

> The 3,561-claim document loses most of its claims to not_a_claim and unsupportable.

- **Reading.** `aec:engineering/wsp/wind-turbine-noise-guidance-review-2023`: of its 3,561 judged sentences, 197 (5.5%) sort not_a_claim or unsupportable (3,103 claim, 261 prescriptive, 158 unsupportable, 39 not_a_claim). The strict reading, judged sentences, is the one P4 states. The loose reading, counting the 1,957 sentences dropped before judgment, gives 39%, still not "most". Wrong either way. (`checks/reports/claim-unit-partA.json`)
- **Diagnosis.** The document is a long literature review, not a PDF full of junk. A look at 12 random claim-sorted sentences (a look, not labels) found about three leftovers the old pre-judgment filter passed: a row of chart percentages, two titles of cited works. The rest were real statements, most of them restating other people's findings: claims, but not the document's argument.
- **What it means.** Part A was never going to shrink this document; Part C (salience) is what separates a review's restated findings from its argument, and Part B collapses the restatements. The diagnosis raises the expected value of Parts B and C.
- **Not done.** No constant was adjusted and no rule added to rescue it. Gold set 1 sizes the leftover problem per rule, with intervals.

### P1: contradicted (Part B, Dec. 19, 2026)

> Collapsing restatements reduces claim counts most in marketing material and least in research reports, and the flag-rate gap between those two genres widens beyond its current 5.5 points.

- **Reading.** On the committed measure (median reduction from judged sentences to claims, per List report type, types with 50 or more rows), marketing material ranks 4th of 7 (0.109) and research reports 3rd (0.113); news articles reduce most (0.158), industry or market reports least (0.089). Identity alone (claim-set sentences to claims) puts research reports first (0.025) and marketing 4th (0.007). The first half is false either way, so the conjunction is false; its flag-rate half needs Parts D and F. (`checks/reports/claim-unit-partB.json`)
- **Diagnosis.** Identity collapses 5.6% of the claim set (419,904 sentences to 396,204 claims). Most of the committed measure's reduction is Part A's sort, not identity. Research reports restate their results in the same figures and words (abstract, executive summary, conclusions), which I1 and I3 see; marketing material, if it restates, does so in other words, which only a semantic tier would see.
- **Caveat.** The reading is at an identity configuration Gate 3 has not measured. If I1 and I3 under-merge paraphrase, gold set 2 and I4 will show where; changing a threshold for that reason is ratification, not rescue.
- **What it is a finding about (Kyle, Dec. 19).** The detector, not the corpus. P1 assumed restatement is lexically detectable, and the genres restate differently: research repeats the same figures in the same words, which I1 and I3 see; marketing restates in other words, which only a semantic tier sees. If that holds, I1 and I3 undercount restatement in the genre where it matters most, and the bias runs against the product's purpose. The explanation is a mechanism, not a measurement: I4 measures it (P6).
- Recorded as contradicted (Kyle, Dec. 19). No constant was adjusted.

### P6: committed before the I4 run (Kyle, Dec. 19)

> I4's additional merges are proportionally greater in marketing material and opinion or commentary than in research reports.

The measure and its decision rule are in `checks/claim-unit-predictions.json`, committed before any I4 score existed. Falsified if I4's additional merges are roughly uniform across report types: then the genre-bias hypothesis is wrong and marketing simply restates less than assumed. Either result is useful; nothing is adjusted to reach one.

What it decides (Kyle, not pre-committed): the Gate 1 decision (app and harness run I1 and I3; I4 is a research-repo upper bound) holds only if the gap is small or genre-neutral. If P6 confirms a material genre bias, the options are (a) a semantic tier in the browser (a pinned published model, but heavier and less client-only), (b) two labeled score definitions, corpus and live scan, never compared (against one score definition everywhere), or (c) The List ranks within report type only, and the known bias is published. Two effects are sized: the background rate (identity's 5.6% reduction against Part C's much larger cut) and salience (the missed restatements may be exactly the ones that would rank a claim).

### P1, P2, P3: expectation (Kyle, Dec. 19)

Part A alone should take roughly 9 to 10 points off the corpus flag rate once aggregation reads the sort (Part F): about 3.5 points from unsupportable sentences that were flagged (7.1% of judged sentences, 49.9% of them flagged), plus the evidence-ceiling flags coming off prescriptive sentences (8.1%, 75.1% flagged, keeping only overreach). From about 73% to about 64%. P1, P2 and P3 are predictions about the state after Parts B and C; none should resolve on Part A numbers. If one appears to, something unintended moved.

## Gold set 1: the sentence sort (packet drawn Dec. 19, 2026)

`scripts/sort-gold.mjs`, engine 60b46b7, seed 20261219. 685 sentences for Kyle to label `claim`, `not_a_claim`, `prescriptive` or `unsupportable` (or `unsure`), with a `disclosed_absence` column. The labeling file never shows the engine's sort, its rule or the stratum, and its rows are shuffled. Text stays in the gitignored `checks/data/review/`; the key and the report carry row ids, hashes and numbers only.

- **Corpus-wide, not the 30 documents.** The rare strata occur in no 30 documents (the admitted-absence guard fired 25 times in 455,806 judged sentences). Gold sets 2 to 4 need whole documents and use the 30; set 1 needs sentences.
- **Stratified, with weights.** All 820,862 sentences (455,806 judged, 365,056 dropped before judgment) fall into exactly one of 22 strata, assigned in a fixed order; each row carries the weight N/n. Every precision and recall is reported per stratum and reweighted to corpus rates, with Wilson intervals (on the Kish effective n when weighted).
- **Over-sampled on purpose:** all 25 admitted absences the guard kept as claims; 40 of 361 other sentences with admitted-absence wording; 30 unsupportable sentences carrying a word that admits a limit ("not", "unknown", "limited"), where a disclosed absence would hide; 110 unsupportable and 80 prescriptive in all; 70 judged not_a_claim (quotation, definition, scope); 120 suspected leftovers (30 chart or table rows, 30 reference-like, 30 title-like, 30 from the 24 documents of 1,500 or more judged sentences, the WSP review among them); 150 claim; 90 dropped before judgment across seven rules.
- **The leftover heuristics pick rows; they never decide a sort.** A first "verbless" heuristic caught a quarter of all claim-sorted sentences (the engine's finite-verb probe is a short word list), so it was replaced by reference-like and title-like before the draw that stands.
- **Labeling (Kyle):** blind in one pass is best. If split, never score partway and never re-label after seeing a score. Splitting by stratum would show the stratum, which names the engine's sort, so the file has no stratum column; its rows are shuffled, so any run of rows is a cross-section of every stratum. `--score` refuses a partly labeled file unless given `--partial`.
- **Re-code:** a seeded 137 rows (20%), packeted by `--recode` no sooner than seven days after the labeled file is saved; intra-coder agreement is Krippendorff's alpha (nominal).
- **Gate 2 reads** `checks/reports/sort-gold1-60b46b7.json` (`--score`): precision and recall per class, the confusion matrix (labeled and estimated corpus counts), the leftover share per heuristic, and the disclosed-absence invariant (nothing labeled disclosed absence sorted unsupportable).

## Part B: claim identity (Dec. 19, 2026)

- **I1 anchor** (`claims/anchors.js`): figures with a unit (percent, "six in ten", fractions before "of", money, multiples, quantities with a unit word), each an interval from its written precision, widened by a bound or an approximation ("more than 60%"); years, figure and table numbers, reference markers, dates and list numbers masked. Two sentences link when a figure matches in value and unit, its referent agrees or is unread, and the sentences share enough words (Jaccard 0.15, or 0.25 with an unread referent). The transformation is recorded ("Six in ten ≈ 61%").
- **I3 lexical:** character 5-gram Jaccard 0.5, or the shorter sentence's content words 80% contained in the longer (at least 5 words, word Jaccard 0.3). Candidates: pairs sharing two of the document's less common words, a figure in the same unit, or the identical text.
- **Joining:** average linkage on the links (two groups join when at least half the pairs between them are linked). Changed from single linkage before any gold label, for a structural reason: single linkage chained a long technical review's recurring parameters ("10 minutes", "35 dB") into one claim of 116 statements. Identical sentences are always candidates (a 25-times-repeated sentence of common words proposed no pair otherwise). Approved by Kyle as correcting an obvious failure, not tuning toward a target; the 0.5 threshold goes in the ratification table, and gold set 2's over-merge number is reported under both join rules.
- **Tier spread:** 131 claims of 396,204 have members more than one tier apart, almost certainly because 94.4% of claims are singletons and cannot disagree with themselves. Recorded, not a finding; revisit after I4 and Part C (Kyle).
- **Claim object** (`result.units`): id (`c` + SHA-256 of the identity configuration and the canonical sentence), sort, statements, canonical, members (sentence index, sentence hash, paragraph, offset), direct links with their tiers, anchors, tier (strongest member's), tier spread. `result.identity` carries the configuration hash and version; every sentence carries `claimId`. Recommendations and findings never join.
- **Corpus:** 1,900 documents, no tier, rung or flag moved. 59,760 links (I1 17,023; I3 48,626; both 5,889). Largest claim per document: median 2, 99th percentile 16, maximum 59. 131 claims in 104 documents have members more than one tier apart (listed in `checks/reports/claim-unit-partB.json`).
- **Checks:** `check:identity` (anchor forms and masks; stated identity cases; average linkage against a chain; read-only and deterministic; the benchmark documents; the configuration held to the rules' source, `checks/targets/identity-config.json`).
- **Ready, not run:** `scripts/identity-gold.mjs` (the 30 documents for gold sets 2 to 4, stratified by List report type and 90fa8b3 score tercile, claim sets of 10 to 300 sentences; one labeling CSV per document; Gate 3 scoring by sentence hash, over- and under-merging per tier). The claim-set text for I4 is exported to the research repo's gitignored `data/claimunit/`.

## Gaps: logged, not fixed here

Each has its own change set after Gate 5, where the 90fa8b3 baseline exists and a score movement can be attributed to it.

1. **Tracker B does not recognize "Abstract"** (`lexicons/attribution.js:77`). Claims in abstracts are never linked to the document's own study, so their rungs are too low. Known direction: fixing it lowers flag rates.
2. **`disclosed` is true for any hedged sentence** (`disclosure.js`, `isDisclosedAbsence`: any hedge, or an explicit absence). The disclosed-absence exception has been lifting the unsupported flag on every hedged sentence in the corpus, so hedging is rewarded twice: once through its low tier, once through the exception. Known direction: fixing it pushes flag rates up. The claim sort does not read `disclosed`; its own admitted-absence guard is narrower (`claims/sort.js`, `isAdmittedAbsence`).
3. **Quotations: the sort cannot tell a firm's own staff from an outside speaker.** A loophole, not only a limitation: "our CEO says our approach transforms workplaces" sorts not_a_claim (rule `quotation`) and becomes unjudgeable. The propagation prompt already draws this distinction for media quotes; reuse that logic when it is built.
4. **The old pre-judgment filter's leftovers** (chart rows, titles of cited works). Fixing them changes which sentences are judged, so claim counts and scores, so the Gate 5 baseline would no longer cover the change. Gold set 1 sizes them.
5. **Premise splitting.** The empirical premise under a recommendation is not split out; the overreach check runs on the recommendation sentence itself, which has a 90fa8b3 tier and rung.
6. **Typographic prominence** (a statistic set in large type) needs PDF layout the normalizer discards. Part C records it and does not build it.
7. **I2 (coined term) is deferred** until gold set 2 and I4 measure the merge gap I1 and I3 leave.
8. **Identity's sentence pool includes the old filter's leftovers.** Repeated citation lines and product-listing lines join into claims (the largest claim in the WSP review is 13 copies of one conference citation). Same treatment as gap 4.
9. **A recurring technical parameter is anchor identity misfiring.** The anchor rule should eventually require a claim-bearing figure rather than any figure. A refinement for after gold set 2's labels, not now (Kyle).

## For Part G: logged, not decided

- **The scoring gate.** The 45 judged-but-unscored documents sit under a "fewer than 10 claims" gate the new measure makes obsolete. The replacement should be a minimum number of key claims, naturally Part C's salience floor of 3, with the fraction displayed so the denominator is visible rather than a threshold hidden. Provisional, for the Part G ratification table (Kyle).
- **Duplicates: closed.** The four duplicate texts are off the List, so nothing is double-counted; this closes the question from the report-page Gate 1 (Kyle).

## Before Gate 5

- **Corpus against the List: reconciled (Dec. 19).** Of 1,900 corpus documents, 1,809 are the 1,809 live rows (matched on the text hash; every row has a ledger row). The other 91, named in `checks/reports/claim-unit-corpus-vs-list.json`: 45 judged but unscored (fewer than 10 claims, and the List's score column is not null), 21 with no extractable text, 15 benchmark documents never loaded to the List, 4 duplicate texts whose twin is listed, 3 refused as not English, 3 benchmark files absent from the checkout. Part G decides whether the 45 unscored documents join the List under the new measure.
- **`check:corpus` in the worktree: passes (Dec. 19).** It failed only because `fixtures/cache` was a symlink there (`git check-ignore` refuses a path beyond one); the worktree now holds a copy of the gitignored cache.
