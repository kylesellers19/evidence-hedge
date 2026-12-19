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

### P1, P2, P3: expectation (Kyle, Dec. 19)

Part A alone should take roughly 9 to 10 points off the corpus flag rate once aggregation reads the sort (Part F): about 3.5 points from unsupportable sentences that were flagged (7.1% of judged sentences, 49.9% of them flagged), plus the evidence-ceiling flags coming off prescriptive sentences (8.1%, 75.1% flagged, keeping only overreach). From about 73% to about 64%. P1, P2 and P3 are predictions about the state after Parts B and C; none should resolve on Part A numbers. If one appears to, something unintended moved.

## Gold set 1: the sentence sort (packet drawn Dec. 19, 2026)

`scripts/sort-gold.mjs`, engine 60b46b7, seed 20261219. 685 sentences for Kyle to label `claim`, `not_a_claim`, `prescriptive` or `unsupportable` (or `unsure`), with a `disclosed_absence` column. The labeling file never shows the engine's sort, its rule or the stratum, and its rows are shuffled. Text stays in the gitignored `checks/data/review/`; the key and the report carry row ids, hashes and numbers only.

- **Corpus-wide, not the 30 documents.** The rare strata occur in no 30 documents (the admitted-absence guard fired 25 times in 455,806 judged sentences). Gold sets 2 to 4 need whole documents and use the 30; set 1 needs sentences.
- **Stratified, with weights.** All 820,862 sentences (455,806 judged, 365,056 dropped before judgment) fall into exactly one of 22 strata, assigned in a fixed order; each row carries the weight N/n. Every precision and recall is reported per stratum and reweighted to corpus rates, with Wilson intervals (on the Kish effective n when weighted).
- **Over-sampled on purpose:** all 25 admitted absences the guard kept as claims; 40 of 361 other sentences with admitted-absence wording; 30 unsupportable sentences carrying a word that admits a limit ("not", "unknown", "limited"), where a disclosed absence would hide; 110 unsupportable and 80 prescriptive in all; 70 judged not_a_claim (quotation, definition, scope); 120 suspected leftovers (30 chart or table rows, 30 reference-like, 30 title-like, 30 from the 24 documents of 1,500 or more judged sentences, the WSP review among them); 150 claim; 90 dropped before judgment across seven rules.
- **The leftover heuristics pick rows; they never decide a sort.** A first "verbless" heuristic caught a quarter of all claim-sorted sentences (the engine's finite-verb probe is a short word list), so it was replaced by reference-like and title-like before the draw that stands.
- **Re-code:** a seeded 137 rows (20%), packeted by `--recode` no sooner than seven days after the labeled file is saved; intra-coder agreement is Krippendorff's alpha (nominal).
- **Gate 2 reads** `checks/reports/sort-gold1-60b46b7.json` (`--score`): precision and recall per class, the confusion matrix (labeled and estimated corpus counts), the leftover share per heuristic, and the disclosed-absence invariant (nothing labeled disclosed absence sorted unsupportable).

## Gaps: logged, not fixed here

Each has its own change set after Gate 5, where the 90fa8b3 baseline exists and a score movement can be attributed to it.

1. **Tracker B does not recognize "Abstract"** (`lexicons/attribution.js:77`). Claims in abstracts are never linked to the document's own study, so their rungs are too low. Known direction: fixing it lowers flag rates.
2. **`disclosed` is true for any hedged sentence** (`disclosure.js`, `isDisclosedAbsence`: any hedge, or an explicit absence). The disclosed-absence exception has been lifting the unsupported flag on every hedged sentence in the corpus, so hedging is rewarded twice: once through its low tier, once through the exception. Known direction: fixing it pushes flag rates up. The claim sort does not read `disclosed`; its own admitted-absence guard is narrower (`claims/sort.js`, `isAdmittedAbsence`).
3. **Quotations: the sort cannot tell a firm's own staff from an outside speaker.** A loophole, not only a limitation: "our CEO says our approach transforms workplaces" sorts not_a_claim (rule `quotation`) and becomes unjudgeable. The propagation prompt already draws this distinction for media quotes; reuse that logic when it is built.
4. **The old pre-judgment filter's leftovers** (chart rows, titles of cited works). Fixing them changes which sentences are judged, so claim counts and scores, so the Gate 5 baseline would no longer cover the change. Gold set 1 sizes them.
5. **Premise splitting.** The empirical premise under a recommendation is not split out; the overreach check runs on the recommendation sentence itself, which has a 90fa8b3 tier and rung.
6. **Typographic prominence** (a statistic set in large type) needs PDF layout the normalizer discards. Part C records it and does not build it.
7. **I2 (coined term) is deferred** until gold set 2 and I4 measure the merge gap I1 and I3 leave.

## Before Gate 5

- **Corpus against the List: reconciled (Dec. 19).** Of 1,900 corpus documents, 1,809 are the 1,809 live rows (matched on the text hash; every row has a ledger row). The other 91, named in `checks/reports/claim-unit-corpus-vs-list.json`: 45 judged but unscored (fewer than 10 claims, and the List's score column is not null), 21 with no extractable text, 15 benchmark documents never loaded to the List, 4 duplicate texts whose twin is listed, 3 refused as not English, 3 benchmark files absent from the checkout. Part G decides whether the 45 unscored documents join the List under the new measure.
- **`check:corpus` in the worktree: passes (Dec. 19).** It failed only because `fixtures/cache` was a symlink there (`git check-ignore` refuses a path beyond one); the worktree now holds a copy of the gitignored cache.
