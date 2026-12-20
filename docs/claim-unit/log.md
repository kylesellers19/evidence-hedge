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

### P6: supported, provisional until Gate 3 (I4 run, Dec. 19, 2026)

I4 (SPICED, copenlu/spiced at c32c33a, CPU, one thread) scored every same-sort pair in each of the 1,873 claim sets (419,904 sentences); 75,973 pairs reach IMS 4.0, 38,141 of them not already linked by I1 or I3. Joined under the shipped rule, they add 10,033 merges. The run's record is in the research repo (`reports/claimunit/i4-run-claimunit-B.json`); the reading is `checks/reports/claim-unit-i4.json`.

| Report type (documents) | I1+I3 merges | I4-only merges | Ratio [95% CI] | I1+I3's share of all restatement found |
|---|---|---|---|---|
| Research report (707) | 18,103 | 7,274 | 0.40 [0.34, 0.47] | 71% |
| Industry or market (382) | 953 | 421 | 0.44 [0.36, 0.55] | 69% |
| White paper (263) | 466 | 461 | 0.99 [0.76, 1.37] | 50% |
| Opinion or commentary (160) | 1,294 | 663 | 0.51 [0.42, 0.64] | 66% |
| Other (113) | 565 | 310 | 0.55 [0.34, 0.97] | 65% |
| Marketing material (96) | 381 | 278 | 0.73 [0.52, 1.11] | 58% |
| News article (58) | 1,144 | 330 | 0.29 [0.22, 0.38] | 78% |

- **Result: supported** on the committed rule: both named genres above research reports, both intervals wholly above its point estimate. Recorded by Kyle with three caveats:
  - **Provisional until Gate 3.** It rests on I4 links whose precision is unmeasured.
  - **Threshold dependency.** It holds at IMS 3.75, 4.0 and 4.25 and reverses at 4.5. The reversal sits where I4 adds only 975 merges corpus-wide: a small-base reversal, not a contradiction. The committed threshold is itself provisional and is in the ratification table below.
  - **Opinion: unresolved for that type.** It passes by 0.02 at the bottom of its interval (0.4229 against 0.4018).
- **Robustness** (not the committed measure): the order holds without each type's ten largest documents (research 0.43, marketing 0.85, opinion 0.52) and on per-document means (0.51, 1.05, 0.62).
- **Size.** The bias is relative, not absolute. I4 adds 2.4% of the claim set's sentences as merges (identity's reduction 5.6% to 8.0%); in marketing 1.9% of its claim set, in research reports 2.6%. Marketing restates less in total even with I4 (4.6% of its claim set against 9.2%), and I1+I3 see a smaller part of what it does restate (58% against 71%). Both halves of the framing hold: a detection bias, and less restatement than assumed.
- **Background rate.** Adding I4 changes each type's claim count by 1.1% (industry) to 3.8% (news): research reports 2.8%, white papers 2.1%, marketing 2.0%, opinion 1.7%. The genres differ by about a point, and the denominator would shrink more for research reports than for marketing. Minor for the background rate, as Kyle expected; its effect on a flag rate waits for Part D's claim-level rule.
- **Salience.** Large, and in every genre. Of each document's three most restated claims with I4, I1+I3's top three hold 53% in marketing, 57% in research reports, 54% in opinion, 63% in industry, 64% in news, and 37% in white papers. Documents with no restated claim under I1+I3 but some with I4: white papers 85 of 263 (32%), marketing 18 of 96 (19%), industry 48 of 382, opinion 20 of 160, research reports 74 of 707 (10%), news 8 of 58. Ties among two-statement claims make the top three fragile, so the held shares overstate the instability somewhat.
- **Half wrong (Kyle).** The detector does miss proportionally more of marketing's restatement, but marketing restates less in total than research reports (4.6% of its claim set against 9.2%), so the premise behind the worry, that marketing inflates its own denominator through repetition, does not hold.
- **Unpredicted, carried forward:** white papers have the highest ratio (0.99): I1+I3 see half their restatement, across 263 documents, a large share of the corpus. News articles have the lowest (0.29).
- **Average linkage re-partitions.** Adding I4's links does not only join I1+I3 claims: 629 of them end up split across I4 claims (10,749 joins counted by parts against a net reduction of 10,033). Gold set 2's I4 comparison runs the same join, so it measures this as it is.
- **Unmeasured:** I4's precision. An IMS of 4.0 is a cosine of 0.75, and topical sentences in one document can reach it without stating one claim; gold set 2 measures it (`identity-gold.mjs --score` reports I4's link precision and how many of Kyle's pairs left apart I4 joins). Until then the I4-only counts are an upper bound.
- **Decision: at Gate 3, with I4's precision in hand (Kyle).** If I4's precision were 60%, 4,000 of the 10,033 merges would be wrong, and the salience churn would be partly I4 corrupting each document's top three. Option (a) ships a model in the browser, with its download weight and a change to what the product is: the class of decision the calibration principles ratify against measurement, not an upper bound.

### The cost of a missed merge (Kyle's question, Dec. 19, 2026)

> Of the I4-only merges, how many join a statement that has a citation to a statement that does not?

A claim split in two, with the evidence on the half the engine did not look at, gets a false unsupported flag under Part D's union rule. Read from the engine's evidence links (`scripts/sentence-baseline.mjs --evidence`, run `claimunit-Bev`, 1,900 documents the same as 90fa8b3; `checks/reports/claim-unit-i4.json`, `corpus.citations`). Cited means an external citation link (marker, footnote, hyperlink or source caption).

- **979 of I4's 10,749 joins (9.1%)** fall in claims that join a part with a citation to a part without. 898 uncited parts gain a citation; 679 of them carry the unsupported flag, on **803 statements: 0.26% of the 307,334 claim-set statements flagged unsupported.**
- Counting any evidence link (own-study section scope, a speaker, proximity too): 1,638 statements, 0.53%.
- By type, the statements at stake: research reports 633 of 196,696 flagged unsupported (0.32%), marketing 20 of 11,711 (0.17%), opinion 44 of 32,605, white papers 10 of 17,640, industry 23 of 28,178, news 26 of 7,368, other 5 of 7,634.
- For scale: inside I1+I3's own claims the union rule already joins 875 unsupported statements to a citation.
- **Why so few:** 4.4% of claim-set statements carry an external citation (18,449 of 419,904), and 809 of 1,873 documents have any. A missed merge rarely meets a citation.
- **Reading.** Near zero: identity recall barely matters for correctness at today's citation linking. Upper bound, symmetric: if I4 is wrong on these joins, they are flags it would wrongly lift. To be re-read after Part E (Stage 4 citation resolution) and the Tracker B fix (gap 1), which raise the cited share.

### P7: contradicted (citation detection, Dec. 19, 2026)

> Documents with a detected reference list show a materially higher citation rate than documents without one. If they do not, citation detection is not working and Part E moves ahead of Part C. (Kyle, after the 4.4% reading)

Committed before the run (5b83d42); read over 1,838 AEC documents with a claim set, one row per text (`scripts/citation-detection.mjs`, `checks/reports/claim-unit-citations.json`). Citation rate: claim-set statements with an external citation link over claim-set statements.

- **Result: contradicted** as committed. With a detected list (98 documents) the mean rate is 7.3%; without (1,740), 3.6%. The ratio passes (2.05) and the difference's interval is above zero ([2.5, 5.1] points), but the difference, 3.7 points, is under the 5-point floor. With 3.55% as the base, 5 points needed 8.55%.
- **Consequence as stated:** Part E ahead of Part C. Kyle's decision.

What the breakdown shows, detection against corpus:

- **Reference lists are rare.** The cut finds 98. In the raw text, 88 documents show 10 or more reference-like lines; the cut misses 31 of them (their markers: 59 resolved, 1,607 unresolved). 647 documents carry a reference-heading word somewhere (6.0% cited against 2.5% without), most with no list behind it.
- **The failure Kyle named is rare.** A list of 20 or more entries and no cited statement: 4 of 77 documents.
- **Research reports.** 317 of 707 have no cited statement; 6 of those 317 show a list, 10 or more reference lines, or a DOI. Most are reports that cite nothing, not reports whose citations go unseen.
- **Rung 0 confirmed.** 87.2% of claim-set statements sit at the unsourced rung; 73.3% carry the unsupported flag.
- **Gaps in detection, each counted in statements now uncited:** a citation token found but not counted, because the sentence's attribution does not route it (a proximity link), 3,134 (0.75% of the claim set); superscript markers with no numbered list or notes to read them against, 4,231 (1.0%); numeric markers in parentheses, which the detector does not read (533 against 1,166 bracketed in documents with lists; 12 documents use them almost only); digits glued to a word, a noisy heuristic for flattened superscripts, 12,408 (3.0%). Closing the first three raises the cited share from 4.4% to about 6.2%; counting the heuristic too, at most 9.1%.
- **Resolution.** Where the cut found a list, 2,110 markers resolve to an entry and 2,695 do not. Unresolved markers still count as citations, so resolution moves rungs, not this rate.
- **Before and after the cut agree.** The cut hands its list to linkEvidence (`analyze.js`), so it removes no resolvable target; 30 documents have DOIs only in the list. A heading word, 10 or more reference lines, DOIs (5 or more: 8.6% against 3.4% with none) and IMRaD headings (7.2% against 3.6%) split the corpus the same way before the cut as after.
- **By type:** industry or market reports 7.9% (2,118 links to "Source:" captions), research reports 3.9%, opinion 2.3%, white papers 1.4%, marketing 1.1%, survey reports 0.04%.
- **Calibration** (benchmark papers, outside P7's population): Fixture A 31.9% cited (a 192-entry list, 118 markers resolved), Allen 2016 13.2%, Satish 2012 10.6% (its list not cut, 52 markers unresolved), the JCU timber pilot 3.9% with a 40-entry numbered list (parenthesized markers).
- **Reading.** The low rate is mostly the corpus: grey literature that cites little in its sentences. Detection has gaps worth about two points, and resolution leaves over half the markers unresolved where a list exists. Neither changes "almost every statement sits at rung 0".

### P1, P2, P3: expectation (Kyle, Dec. 19)

Part A alone should take roughly 9 to 10 points off the corpus flag rate once aggregation reads the sort (Part F): about 3.5 points from unsupportable sentences that were flagged (7.1% of judged sentences, 49.9% of them flagged), plus the evidence-ceiling flags coming off prescriptive sentences (8.1%, 75.1% flagged, keeping only overreach). From about 73% to about 64%. P1, P2 and P3 are predictions about the state after Parts B and C; none should resolve on Part A numbers. If one appears to, something unintended moved.

### P2, P3, P5, P8, P9: read after the Parts C, D and F run (Dec. 19, 2026)

Measures and decision rules were committed in ed603b7 before anything in C, D or F was built. Run `claimunit-CDF` at engine 877d9b9 (salience config 0760b79ab619): 1,900 documents, every sentence's tier and rung identical to 90fa8b3 (455,806 sentences), and no single-statement claim disagreeing with its sentence's flag (346,439). Population: the 1,831 AEC texts whose claim set holds three or more claims. Numbers: `checks/reports/claim-unit-argument.json`; the report: `docs/claim-unit/parts-cdf.md`.

- **P2: not resolved.** Minimum 0 (from 0.20), but 3.2% of documents below 0.20 against the 5% the rule asks for. The mass moved right: 40.5% of documents at 1.0.
- **P3: supported.** r = -0.005 [-0.049, 0.041] against ln(sentences judged); the legacy score on the same documents, -0.177.
- **P5: supported.** Fixture A 0 of 3, Allen 3 of 8, Pew 12 of 12.
- **P8: contradicted.** Median gap 4.2 points [-13.3, 33.3]; the legacy flag rate's gap on the same documents 5.5 [3.9, 7.6]. The share is coarse (86.5% of documents have exactly three key claims), and the background rate, not the argument, carries the old separation (6.3 points; it correlates 0.92 with the old flag rate).
- **P9: contradicted.** 40.5% [38.2, 42.7] of documents have no key claim that holds; by the GRADE rule 97.0% fall short. The corporate ladder is not the binding constraint: the disclosed-method ladder moves the share at zero by 0.1 points (narrow) and 1.6 points (wide). Key claims fail on design, mostly advice held to a study design the document lacks (2,595 of 5,045 failures), and on unsourced statements in measured terms; own results, which the corporate discount touches, hold 72.6% of the time.

None of the contradictions made the parts after it uninterpretable (hard stop 3), so the run went on. No constant was changed after the corpus run.

## Gold set 1: the sentence sort (packet drawn Dec. 19, 2026)

`scripts/sort-gold.mjs`, engine 60b46b7, seed 20261219. 685 sentences for Kyle to label `claim`, `not_a_claim`, `prescriptive` or `unsupportable` (or `unsure`), with a `disclosed_absence` column. The labeling file never shows the engine's sort, its rule or the stratum, and its rows are shuffled. Text stays in the gitignored `checks/data/review/`; the key and the report carry row ids, hashes and numbers only.

- **Corpus-wide, not the 30 documents.** The rare strata occur in no 30 documents (the admitted-absence guard fired 25 times in 455,806 judged sentences). Gold sets 2 to 4 need whole documents and use the 30; set 1 needs sentences.
- **Stratified, with weights.** All 820,862 sentences (455,806 judged, 365,056 dropped before judgment) fall into exactly one of 22 strata, assigned in a fixed order; each row carries the weight N/n. Every precision and recall is reported per stratum and reweighted to corpus rates, with Wilson intervals (on the Kish effective n when weighted).
- **Over-sampled on purpose:** all 25 admitted absences the guard kept as claims; 40 of 361 other sentences with admitted-absence wording; 30 unsupportable sentences carrying a word that admits a limit ("not", "unknown", "limited"), where a disclosed absence would hide; 110 unsupportable and 80 prescriptive in all; 70 judged not_a_claim (quotation, definition, scope); 120 suspected leftovers (30 chart or table rows, 30 reference-like, 30 title-like, 30 from the 24 documents of 1,500 or more judged sentences, the WSP review among them); 150 claim; 90 dropped before judgment across seven rules.
- **The leftover heuristics pick rows; they never decide a sort.** A first "verbless" heuristic caught a quarter of all claim-sorted sentences (the engine's finite-verb probe is a short word list), so it was replaced by reference-like and title-like before the draw that stands.
- **Labeling (Kyle):** blind in one pass is best. If split, never score partway and never re-label after seeing a score. Splitting by stratum would show the stratum, which names the engine's sort, so the file has no stratum column; its rows are shuffled, so any run of rows is a cross-section of every stratum. `--score` refuses a partly labeled file unless given `--partial`.
- **Same text twice:** three sentence texts sit at two positions each in the sample; `--score` reports whether the two labels agree, beside the re-code and not folded into it (Kyle).
- **Re-code:** a seeded 137 rows (20%), packeted by `--recode` no sooner than seven days after the labeled file is saved; intra-coder agreement is Krippendorff's alpha (nominal).
- **Gate 2 reads** `checks/reports/sort-gold1-60b46b7.json` (`--score`): precision and recall per class, the confusion matrix (labeled and estimated corpus counts), the leftover share per heuristic, and the disclosed-absence invariant (nothing labeled disclosed absence sorted unsupportable).

## Part C: changed before it starts (Kyle, Dec. 19, 2026)

**Salience does not lead on restatement count.** Position (executive summary, conclusion, opening paragraph, title block) and claim function are the primary signals; restatement count is a tiebreaker. The reasons hold whatever I4's precision turns out to be:

- Identity merges 5.6% of the claim set without I4 and 8.0% with it; over 90% of claims are singletons, so a signal whose value is 1 for most of the population has almost no range.
- Ties among two-statement claims make the top three fragile: when the top three is decided by tie-breaking, restatement is sorting noise, not ranking.
- Position needs no identity stage and is available now.

It also lowers what rides on the I4 decision, since the salience effect was the strongest argument for option (a). **Measured, not asserted:** against gold set 3, Part C reports salience accuracy with restatement as a primary signal and as a tiebreaker.

## Labeling order (Kyle, Dec. 19, 2026)

Gold set 2 first: it resolves an open design decision (the I4 option, and what Part C leans on), while gold set 1 confirms something already shipped and invariant-checked. The gates still report in order, 2 then 3.

## Part B: claim identity (Dec. 19, 2026)

- **I1 anchor** (`claims/anchors.js`): figures with a unit (percent, "six in ten", fractions before "of", money, multiples, quantities with a unit word), each an interval from its written precision, widened by a bound or an approximation ("more than 60%"); years, figure and table numbers, reference markers, dates and list numbers masked. Two sentences link when a figure matches in value and unit, its referent agrees or is unread, and the sentences share enough words (Jaccard 0.15, or 0.25 with an unread referent). The transformation is recorded ("Six in ten ≈ 61%").
- **I3 lexical:** character 5-gram Jaccard 0.5, or the shorter sentence's content words 80% contained in the longer (at least 5 words, word Jaccard 0.3). Candidates: pairs sharing two of the document's less common words, a figure in the same unit, or the identical text.
- **Joining:** average linkage on the links (two groups join when at least half the pairs between them are linked). Changed from single linkage before any gold label, for a structural reason: single linkage chained a long technical review's recurring parameters ("10 minutes", "35 dB") into one claim of 116 statements. Identical sentences are always candidates (a 25-times-repeated sentence of common words proposed no pair otherwise). Approved by Kyle as correcting an obvious failure, not tuning toward a target; the 0.5 threshold goes in the ratification table, and gold set 2's over-merge number is reported under both join rules.
- **Tier spread:** 131 claims of 396,204 have members more than one tier apart, almost certainly because 94.4% of claims are singletons and cannot disagree with themselves. Recorded, not a finding; revisit after I4 and Part C (Kyle).
- **Claim object** (`result.units`): id (`c` + SHA-256 of the identity configuration and the canonical sentence), sort, statements, canonical, members (sentence index, sentence hash, paragraph, offset), direct links with their tiers, anchors, tier (strongest member's), tier spread. `result.identity` carries the configuration hash and version; every sentence carries `claimId`. Recommendations and findings never join.
- **Corpus:** 1,900 documents, no tier, rung or flag moved. 59,760 links (I1 17,023; I3 48,626; both 5,889). Largest claim per document: median 2, 99th percentile 16, maximum 59. 131 claims in 104 documents have members more than one tier apart (listed in `checks/reports/claim-unit-partB.json`).
- **Checks:** `check:identity` (anchor forms and masks; stated identity cases; average linkage against a chain; read-only and deterministic; the benchmark documents; the configuration held to the rules' source, `checks/targets/identity-config.json`).
- **Gold set 2 (drawn Dec. 19):** 30 documents (`checks/claim-unit-gold-docs.json`), 2,396 claim-set sentences, one labeling CSV per document in `checks/data/review/identity/` (gitignored). Per type: research reports 6, industry or market 5, white papers 4, marketing 4, opinion 3, and 2 each of news, survey, press release and other; each type's places go round the three 90fa8b3 score terciles (cuts 1.6 and 2.6) from a seeded start. Claim sets of 10 to 300 sentences, so a document is labeled whole. At most one document per firm within a type and two per firm overall: the first pick held three of one contractor's quarterly look-aheads and four of one firm's white papers, templated near-copies that would weigh one firm's habits several times (`MAX_PER_FIRM`, provisional). Approved by Kyle. The draw holds 30 documents under the rule: the 29 came from the first pick, before the place allocation was fixed (a band with no eligible document lost its place; duplicate texts were counted in the frame), and no constraint was relaxed to reach 30. That allocation was local to `scripts/identity-gold.mjs`: nothing live computes bands from data. The List's score filter (`src/list/filter.js`) and the brief use the fixed `BAND_THRESHOLDS` in `src/engine/scoreDocument.js`, and Compare selects by none. Gold set 1's frame (`scripts/sort-gold.mjs`, drawn over the whole corpus by design) includes the four duplicate copies, 936 judged sentences (about 0.1% of the frame); none was sampled, and the weights move by less than that. Three sentence texts appear twice in gold set 1's sample, each at a distinct position (two templated look-aheads, one sentence repeated in one document); each copy is its own unit. Labels are matched by sentence hash. `--score` reports over- and under-merging under the shipped join (average linkage), the old single linkage and the shipped join with I4's links, link precision and recall per tier, and how many of Kyle's pairs left apart I4 links.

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
10. **Citation tokens dropped by routing.** A marker or URL in a sentence whose attribution does not route it becomes a proximity link, not a citation (`linkEvidence.js`, `ROUTES`): 3,134 claim-set statements.
11. **Superscripts with nothing to read them against.** Superscript markers count only with a numbered reference list, or as footnote anchors when notes are found: 4,231 statements carry one and no citation.
12. **Parenthesized numeric markers are not detected** (`extractClaims.js`, `CITATION_PATTERNS`: square brackets only): 533 in documents with lists; 12 documents use them almost only.
13. **The reference-list cut misses lists**: 31 documents with 10 or more reference-like lines and no cut; their markers stay unresolved.
14. **Marker resolution**: where a list is cut, 2,695 of 4,805 markers do not resolve to an entry.

## Parts C, D and F: decision log (autonomous run, Dec. 19, 2026)

One line each: the decision, why, and what would reverse it.

1. **Floor filled from the ranking.** Fewer than three claims at the threshold: the next-ranked fill to three, each saying so. Keeps every claim set of three or more readable, as the Part G gate item asks. Reverse: gold set 3 shows filled claims are rarely key (they are 60% of key claims).
2. **Salience is additive, then lexicographic.** Score (position plus function plus title term), then statements, then paragraphs spanned, then document order. Restatement only breaks ties, as Kyle decided. Reverse: gold set 3 accuracy favors another combination.
3. **Position weights**: summary 3, title block 3, conclusion 2, section lead 1, opening 1; title term 2. A key claim needs two kinds of evidence of centrality (threshold 4). Reverse: gold set 3.
4. **Function weights follow severity's central functions.** Own result, interpretation and advice +2; background and other 0; method -3. Reverse: gold set 3, or Kyle deciding advice should not count toward an argument (it is 46.6% of key claims).
5. **The section reader goes beyond Kyle's list** with Key Findings (the AEC reports' name for the section), "Takeaway(s)" and the singular "Conclusion". Reverse: gold set 3's section labels show false positives.
6. **Run-in headings, lengths by kind, and enders** were added after Allen's, Satish's and JCU's abstracts and conclusions went undetected or ran into errata. They are structural fixes, frozen before the corpus run, and no constant moved after it. Reverse: gold set 3.
7. **A claim clears** through detectMismatch on its strongest asserted member's tier (method members left out, as sentences are) and its best member's rung, at the judged posture. A disclosed absence passes only if every strongest member passed it as a sentence. This reproduces every single-statement claim's flag (0 of 346,439 disagree). Reverse: gap 2's fix, or Kyle deciding the claim level should not inherit the disclosed-absence exception.
8. **Prescriptive key claims are judged on design alone** (Gate 1 as written).
9. **GRADE levels**: holds (0 steps short), one step, two or more. The weakest key claim is the furthest short, then the one with least room, then the most salient. Reverse: Kyle's preferred ordinal.
10. **Background**: the claims outside the argument, under the same rule, labeled context.
11. **The engine keeps documentScore**, unread by the brief, because The List's write path reads it and stays untouched until Part G. The harness rows label it `legacy`, and v4 SQL makes `score` a legacy column. Reverse: none before Part G.
12. **The brief switched now, not at Part G.** The argument box replaces the 0–10 box, and the sphere encodes the share that holds. The branch must not merge before Part G, since the add form would write a score the brief no longer shows. Reverse: Kyle preferring the switch with the restamp.
13. **Compare: route and tab kept**, the page reduced to one line. Reverse: Kyle wanting the tab gone too.
14. **v4 SQL**: the argument columns are all or none and consistent with each other (holds exactly when every key claim holds, steps by level); `argument_version` is the salience config and argument version. Written, not run.
15. **Disclosed-method ladder, harness only.** Six disclosure items read with the engine's own patterns; two items lift the document's own evidence to rank 2 undiscounted, four lift it to rank 3; two reaches (narrow: what the engine reads as own evidence; wide: plus any figure with no outside link). Reverse: Kyle naming a mapping closer to AACODS.
16. **Population**: AEC texts deduplicated by text hash, report type from The List's live field, an argument needing a claim set of three; the 22 texts not on The List are their own group. P3 and P8 intervals: 2,000 bootstrap resamples, seed 20261219 (documents for r; within type for the median gap).
17. **`analyze(..., { stubEvidence: true })`** for the invariance check. The app never passes it, and it moved rungs on 13 of 16 benchmarks, so check:salience proves something.
18. **Reader-facing wording** says "hold" for "clear their ceiling", keeping to docs/evidence-section.md's word list; check:salience holds the key-claim reasons to it.

## Parts C, D and F: gaps found, sized

Logged, not fixed here.

15. **Salience rarely finds a position.** 36.0% of documents have a detected summary or conclusion section; 62.4% have no claim at the threshold; the floor binds in 83.3%; 60.0% of key claims are fill. For about five documents in six, the argument rests at least partly on function, restatement and document order.
16. **Advice dominates the argument and fails on design.** Recommendations are 8.8% of claim-set statements but 46.6% of key claims; 82% of them do not hold, almost all on design (2,595), since a document with no study design cannot support advice. Whether advice in a document that reports no study faces the design ceiling is a rubric question at the sentence level, so it waits for a change set with its own baseline.
17. **The share is coarse.** 86.5% of documents have exactly three key claims, so the share takes four values, and type comparisons by median are unstable (P8's interval spans 47 points). The GRADE rule's "holds" is almost all three-claim documents (54 of 55).
18. **The weakest-claim rule leans on length.** r = 0.09 between the steps short and ln(claims): more key claims, more chances for a weak one.
19. **Claim function mostly says "other".** "Other" is 70.1% of claim-set statements and 25.8% of key claims; the classifier names a function for 29.9%. Measured as Kyle asked; unvalidated.
20. **Text that still speaks of a score**: The List's view label ("Every report and its score"), the branch page's posture line ("never the score"), the footer's fine print and /legal, and the add form. They are for Part G, with the restamp; CLAUDE.md requires the fine print to match the code.
21. **Tables of contents without page numbers** open empty sections (Fixture A's). The size is unknown until gold set 3.
22. **checks/compare-browser.mjs** expects the tool, so it fails against the notice. It is a manual browser check, not part of `npm run check`.
23. **Disclosure items are document-level patterns.** "Limits" fires in 6.9% of documents; the engine has no reliable limitations reader, so the disclosed ladder under-credits disclosed limits.
24. **The title block is the first paragraph of 300 characters or fewer**, often a PDF's cover line. 207 key claims sit there, and 15% of them hold.

## Part C repair: decision log (autonomous run, Dec. 19, 2026)

One line each: the decision, why, and what would reverse it. Numbers: `docs/claim-unit/parts-cdf.md`, second run.

19. **The section vocabulary comes from the corpus's own headings.** Forms in three or more documents, kept when their position fits their group (early for the summary group, late for the conclusion group); `claim-unit-headings.json` records each kept form's frequency and position. The brief asked for the list to be built from what is there. Reverse: a reading finds a kept form that heads something else.
20. **Positional fallbacks of 1,500 characters**: the opening after the title block, the closing before the first end-matter heading at or past halfway, never overlapping. The window is the old opening window's length, so a headless document is read where the first run already looked. Reverse: announcements or another held-out source show fallback key claims match no better than random.
21. **Position weights**: a heading-found summary 4 (was 3), a heading-found conclusion 3 (was 2), each fallback 2; title block 3, section lead 1, opening 1 as before. A marked summary alone is enough to be key; a guess about position needs a central function too. Reverse: held-out evidence that headed conclusions or fallbacks deserve more or less.
22. **Threshold 4, floor 3 and cap 12 unchanged, and not loosened after the run although the floor binds in 52%.** The documents where it binds are mostly those that mark nothing (69% of fallback documents) and short ones (84% under 20 claims), exactly where no held-out summary exists to test a looser rule. Lowering the threshold or crediting a fallback like a heading would make "key" mean less where nothing can check it. Reverse: more held-out sources in headless documents, or Kyle choosing a floor that scales with the claim set.
23. **End matter stops the closing fallback**: references, notes, sources, the "about" family, contacts, credits, appendices and similar. Reverse: a reading finds the list cutting off real conclusions.
24. **GRADE dropped (Kyle).** The argument is the share of key claims that hold; the weakest key claim stays as a pointer, named on the brief only when not every key claim holds.
25. **The peer-reviewed partition**: OpenAlex title-and-abstract search over 17 themes, filtered to open-access articles with a DOI, in English, 2008 to 2025, in 28 journals of the field; most cited first; the first 9 per theme with a PDF reachable from the open-access locations or Europe PMC, at most 150. Read as uploads like the AEC PDFs, never on The List; DOIs committed, PDFs gitignored. Most cited first is a deliberate lean toward work the field relies on, not a random sample. Reverse: a draw stratified by publisher and design changes P12.
26. **P13 matching**: identity's own I1 and I3 decide (sort ignored); content-word containment (60% of the shorter's content words, at least 4) is reported beside it. Every summary-group section found by heading is cut, not only the abstract or executive summary, so no restatement leaks back. Reverse: none; the rule was committed with P13.
27. **Size-matched baselines** were added after the first read of P13, to see whether restated claims win only by having more sentences to match. A characterization; P13 is decided on its committed measure.
28. **Announcements**: research reports with no summary heading from firms that announce their publications, one web search each; an announcement counts when the firm or a wire names the report; fetched once, text gitignored; refused pages skipped, not retried. Reverse: none; it is coverage, reported as found.
29. **The P14 aligner**: character 3-gram TF-IDF cosine, mutual best match, 0.35 and a 0.05 margin, fixed with P14. SPICED scored the pairs in the research repo at the I4 run's settings.
30. **Identity on repeated text**: documents paired on five or more shared claim-set sentences, each stated once in each. Reverse: none; a population rule.
31. **The I4 call: option (c).** I1 and I3 everywhere, the recall gap published at Part G, comparison within report type. Reverse: a person measuring I4's precision at 0.8 or better, salience making restatement primary, or citation linking raising the cited share until identity's joins move flags materially.
32. **`analyze(..., { sortOff: true })`** for the sort's consequence. The app never passes it.
33. **P12's counterfactual is a diagnostic.** It is not a reading of P12 and nothing ships from it; the fix it points to is sentence-level.

## Part C repair: gaps found, sized

Logged, not fixed here. Gaps 15, 17 and 18 above are updated in `parts-cdf.md` (15 partly closed, 18 closed with GRADE).

25. **The argument cannot tell peer-reviewed work from grey literature** (P12: AUC 0.58, medians equal). The cause is the claim-function classifier plus the rule that a document's own evidence reaches only own results; a counterfactual that credits interpretations and unclassified statements in documents reporting a study gives 0.83. Sentence-level: its own change set and baseline after Gate 5.
26. **The floor binds in 52.0% of documents**: 28.1% with a heading, 69.2% with a fallback, 84% of claim sets under 20 claims. Not loosened (decision 22).
27. **Salience's lift is all position.** The top claims by position alone match the summary exactly as often (the same list in 310 of 328 documents); function and title term add nothing measurable.
28. **Fallback positions are guesses.** 2,418 key claims (28.1%) rest on one. The only held-out check in documents that mark nothing is seven announcements.
29. **Average linkage is not consistent across documents.** In templated series, 48 joins disagree in 23 document pairs (74 sentences; consistency 96.7%), because a join depends on the rest of the claim.
30. **Paraphrase across editions is untested.** The Gensler Design Forecast editions share 13 sentences; WSP's two editions share 338, all grouped alike.
31. **I1 and I3 find about 70% of the restatements I4 adds to** (43.6% against 61.9% on abstract pairs), less in marketing and opinion (P6). Published as a known limit at Part G (decision 31).
32. **The sort splits a restatement** in 39 of 523 abstract-to-body pairs (7.5%), since identity links only within a sort.
33. **The sort's correctness is unmeasured.** Its consequence is measured: it changes 27.8% of documents' shares and moves 20.9% by a tenth of the ranking.
34. **The peer partition leans** on MDPI (77 of 150), narrative reviews (63) and the most cited. P12 should be re-read on a draw stratified by publisher and design before it is cited outside the project.
35. **25 documents were skipped from P13** because the engine's body is not a prefix of the text, so the cut cannot be placed.
36. **One document needs 7 GB of heap** (a 916,000-character ferry technical analysis); the first run's engine fails on it too. Corpus runs give shard 5 11 GB.
37. **The fetched sets are not reproducible.** The peer PDFs and announcements are as fetched on Dec. 19 and 20; the web changes. The manifests record what was read.

## Ratification table: the claim unit's constants

Every constant here is PROVISIONAL — not ratified. Part G's table takes them over. Gold sets 1 to 4 are cancelled (Kyle, Dec. 19): where a row said a gold set would measure it, it now names the signal that measures it, or says a person reading would have to.

| Constant | Value | Where | Measured by |
|---|---|---|---|
| Join rule: link density | 0.5 (average linkage) | `claims/identity.js`, `IDENTITY.linkDensity` | Consistency on repeated text (96.7% in templated series); over-merging needs a person reading |
| I1: shared words | Jaccard 0.15; 0.25 with an unread referent | `IDENTITY.i1` | Abstract-pair recall (P14); precision needs a person reading |
| I3: lexical | 5-gram Jaccard 0.5; containment 0.8 (5 words, Jaccard 0.3) | `IDENTITY.i3` | Abstract-pair recall (P14); precision needs a person reading |
| I3: candidates | words in at most 5% of sentences; 2 shared | `IDENTITY.i3` | Abstract-pair recall (P14) |
| I4: link threshold | IMS 4.0 (cosine 0.75) | research repo `claimunit/i4.py`, P6 | Abstract-pair recall (P14: +18.4 points); precision needs a person reading; not shipped (decision 31) |
| Gold set 2: firms | at most 1 per type, 2 overall | `scripts/identity-gold.mjs`, `MAX_PER_FIRM` | Approved (Kyle, Dec. 19); a sampling rule, not a threshold |
| Gold set 2: claim-set size | 10 to 300 sentences | `MIN_SET`, `MAX_SET` | A sampling rule |
| Sort: lexicons | consequence 52, possibility 9, admitted absence 7 | `lexicons/unsupportable.js` | Consequence only (the sort-off run); correctness needs a person reading |
| Salience: restatement | tiebreaker, not primary | Part C | Held-out summaries: matched on statement count, restatement carries no signal (1.13) |
| Sort: anchors | five patterns (quantity, population, time, method, comparison) | `claims/sort.js`, `ANCHORS` | Consequence only; correctness needs a person reading |
| Sort: not a claim | quotation, definition and scope patterns | `claims/sort.js`, `DEFINITION`, `SCOPE` | Consequence only; correctness needs a person reading |
| Identity: word lists | stopwords, figure qualifiers and their intervals | `lexicons/identity.js` | Abstract-pair recall; consistency on repeated text |
| Sections: headings | ten kinds from the corpus's own headings (version 2; decision 19); as a line, a line's start, or run in | `claims/sections.js`, `KINDS`, `SECTIONS.version` | Coverage (heading 41.3%); whether a found section is one needs a person reading |
| Sections: end matter | references, notes, sources, the "about" family, contacts, credits, appendices and similar | `claims/sections.js`, `END_MATTER` | A person reading |
| Sections: positional fallback | opening 1,500 characters after the title block; closing 1,500 before end matter at or past half the text | `SECTIONS.fallback` | Held-out summaries (P13) and announcements; whether the window holds a summary needs a person reading |
| Sections: length | abstract 2,500 characters; executive summary 6,000; the rest 4,000 | `SECTIONS.maxChars` | A person reading |
| Sections: ends | end matter; IMRaD headings outside an abstract; a bare line of 8 words or fewer | `ENDS_ANY`, `ENDS_BODY`, `SECTIONS.headingMaxWords` | A person reading |
| Salience: position | summary 4, conclusion 3, title block 3, section lead 1, opening 1, summary fallback 2, conclusion fallback 2 (version 2) | `claims/salience.js`, `SALIENCE.position` | Held-out summaries (P13: position carries the whole lift) |
| Salience: title term | +2 for 2 uncommon words (in 5% of statements or fewer) or a figure shared with the title block | `SALIENCE.titleTerm`, `titleTermMinShared`, `titleTermMaxShare` | Held-out summaries (adds nothing measurable) |
| Salience: function | own result, interpretation, advice +2; background, other 0; method -3 | `SALIENCE.function` | Held-out summaries (function alone 5.09 against position 5.76) |
| Salience: threshold | 4 | `SALIENCE.threshold` | Held-out summaries; binding rate (259 documents have none at it) |
| Salience: floor | 3, filled from the ranking | `SALIENCE.floor` | Binds in 52.0% (decision 22); the Part G gate item |
| Salience: cap | 12 | `SALIENCE.cap` | Binds in 10.4% |
| Salience: title block and opening | first paragraph of 300 characters or fewer; opening to 1,500 | `SALIENCE.titleBlockChars`, `openingChars` | A person reading |
| Claim evidence | strongest asserted tier, best rung, largest overreach; disclosed absence passes only on every strongest member | `claims/argument.js`, `claimEvidence` | Gate 1 decisions; gap 2 |
| Argument: GRADE levels | dropped (Kyle, Dec. 19); the argument is the share of key claims that hold | `ARGUMENT.version` 2 | |
| Argument: weakest key claim | a pointer, named only when not every key claim holds: furthest short, then least room, then most salient | `claims/argument.js` | Kyle |
| Brief: templates | the argument box ("{s} of the {n} key claims are stated within what their evidence supports" and its all and none forms), the background line, the key-claim reasons | `briefTop.js`, `salience.js` | Kyle (copy) |
| Brief: the mark | size, color and coherence linear in the share that holds | `VerdictMark.jsx` | Kyle (visual) |
| Disclosed ladder (harness) | six items; 2 lift to rank 2, 4 to rank 3; narrow and wide reaches | `checks/lib/disclosed-ladder.mjs` | Measurement only; ratified only if ever shipped |
| The List, version 4 | 3 to 12 key claims; version string config/version | `docs/the-list.sql` | Part G |
| Peer-reviewed partition (harness) | 17 themes, 28 journals, open access, DOI, English, 2008–2025, most cited first, 40 candidates and 9 kept per theme, at most 150 | `scripts/peer-fetch.mjs`, `checks/peer-set.json` | A sampling rule (decision 25) |
| Held-out matching (harness) | identity's I1 or I3, sort ignored; containment 60% of the shorter's content words, at least 4 | `scripts/salience-validate.mjs`, `press-validate.mjs`, `CONTAIN` | Fixed with P13 |
| Pair aligner (harness) | character 3-grams, TF-IDF cosine, mutual best, 0.35, margin 0.05 | `scripts/salience-validate.mjs`, `ALIGN` | Fixed with P14 |
| Repeated text (harness) | 5 shared claim-set sentences, each stated once in each document | `scripts/identity-series.mjs`, `MIN_SHARED` | A population rule |

## For Part G: logged, not decided

- **The scoring gate.** The 45 judged-but-unscored documents sit under a "fewer than 10 claims" gate the new measure makes obsolete. The replacement should be a minimum number of key claims, naturally Part C's salience floor of 3, with the fraction displayed so the denominator is visible rather than a threshold hidden. Provisional, for the Part G ratification table (Kyle).
- **Duplicates: closed.** The four duplicate texts are off the List, so nothing is double-counted; this closes the question from the report-page Gate 1 (Kyle).

## Before Gate 5

- **Corpus against the List: reconciled (Dec. 19).** Of 1,900 corpus documents, 1,809 are the 1,809 live rows (matched on the text hash; every row has a ledger row). The other 91, named in `checks/reports/claim-unit-corpus-vs-list.json`: 45 judged but unscored (fewer than 10 claims, and the List's score column is not null), 21 with no extractable text, 15 benchmark documents never loaded to the List, 4 duplicate texts whose twin is listed, 3 refused as not English, 3 benchmark files absent from the checkout. Part G decides whether the 45 unscored documents join the List under the new measure.
- **`check:corpus` in the worktree: passes (Dec. 19).** It failed only because `fixtures/cache` was a symlink there (`git check-ignore` refuses a path beyond one); the worktree now holds a copy of the gitignored cache.
