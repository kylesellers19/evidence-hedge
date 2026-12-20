# Claim unit, Parts C, D and F: what the run found

Dec. 19, 2026. Branch `claim-unit`, nothing pushed. Engine 877d9b9 (corpus run) and 2f32b19 (the brief). Salience config 0760b79ab619. Numbers: `checks/reports/claim-unit-argument.json`, written by `scripts/argument-read.mjs` from the run's rows (gitignored, no text).

**Most documents do not produce 0 of N, but almost none hold.** 741 of 1,831 AEC documents (40.5%, interval 38.2% to 42.7%) have no key claim that holds. That is many, not most, so P9 is contradicted. Read the other way, by GRADE's rule that an argument is as strong as its weakest key claim, 97.0% of documents fall short. The corporate ladder is not what binds. On a ladder that counts a document's own disclosed method as evidence, the share at zero moves by a tenth of a point (narrow) or 1.6 points (wide). Key claims fail for two other reasons. The first is advice held to a study design the document does not have (2,595 of 5,045 failing key claims). The second is unsourced statements in measured terms. Two more findings matter as much as the headline. The salience reader found a summary or conclusion section in only 36.0% of documents, so the floor of three had to be filled from the ranking in 83.3% of them. And 86.5% of documents have exactly three key claims, which makes the share a coarse, four-valued measure. Until Kyle labels gold set 3, nobody knows whether the claims salience picks are the ones a reader would call the argument.

## What was built

- **Part C, salience** (`src/engine/claims/sections.js`, `salience.js`). A third section reader, read-only and read by salience alone, finds abstracts, executive summaries, highlights, key takeaways or findings, summaries, conclusions and closing summaries. It finds them as heading lines, at a line's start, or run in after a sentence in text with no line breaks; trackers A and B are untouched. Claims are ranked on position and claim function. Restatement only breaks ties. A figure or uncommon term from the title block also counts. Key claims score 4 or more, with a floor of 3 filled from the ranking and a cap of 12, and each gives its reason in words. Salience reads a projection of each statement (its index, text, function and sort) and nothing from the evidence stage. `check:salience` runs every benchmark with the evidence stage stubbed: the ranks come out identical, and the stub moved rungs in 13 of 16 documents.
- **Part D, claim evidence** (`claims/argument.js`). A claim's rung is its best statement's rung, its tier the strongest asserted statement's, and its overreach the largest of its statements'. Each claim is held to its ceiling through the engine's own detectMismatch at the judged posture. Prescriptive claims are judged on design alone (Gate 1). No sentence moves.
- **Part F, two outputs.** The first is the argument: how many key claims hold, and the weakest key claim, named, after GRADE (holds, one step short, two or more). The second is the background: the share of the other claims that do not hold, labeled context. The brief shows both in place of the 0–10 box. The sphere encodes the share that holds, with ParticleMark untouched, and the Method page explains both. The engine still computes the old score, unread by the brief, for The List's write path until Part G; the harness labels it legacy. The Compare page says firm comparison is being rebuilt. `docs/the-list.sql` has a version 4 block (the argument columns, with `score` made a legacy column), written and not run.
- **The counterfactual** (`checks/lib/disclosed-ladder.mjs`, harness only). It credits six disclosure items: a stated sample or instrument, named data with a date, data shown, stated scope, disclosed limits, and funding. Nothing routes to it.

## The invariant held

All 1,900 documents were run. For every one of the 455,806 judged sentences, tier and rung match 90fa8b3 exactly, and so do the flags. Of the 346,439 claims made of a single statement, none disagrees with its sentence's flag. All 35 checks and the build pass. None of the four hard stops was reached.

## 1. The argument's distribution, under both rules and both ladders, against the old score

The share of key claims that hold, per document (1,831 AEC documents with a claim set of three or more):

| Ladder | min | p10 | p25 | median | p75 | p90 | max | mean | 0 of N | N of N | holds | one step short | two or more short |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| Shipped ladder | 0.00 | 0.00 | 0.00 | 0.33 | 0.33 | 0.67 | 1.00 | 0.265 | 40.5% | 3.0% | 3.0% | 71.2% | 25.8% |
| Disclosed method, narrow | 0.00 | 0.00 | 0.00 | 0.33 | 0.33 | 0.67 | 1.00 | 0.267 | 40.4% | 3.1% | 3.1% | 71.3% | 25.7% |
| Disclosed method, wide | 0.00 | 0.00 | 0.00 | 0.33 | 0.33 | 0.67 | 1.00 | 0.277 | 38.8% | 3.3% | 3.3% | 71.1% | 25.6% |

| Ladder | exactly 0 | under 0.25 | 0.25 to 0.5 | 0.5 to 0.75 | 0.75 to 1 | exactly 1 |
|---|---|---|---|---|---|---|
| Shipped | 741 (40.5%) | 86 (4.7%) | 633 (34.6%) | 304 (16.6%) | 12 (0.7%) | 55 (3.0%) |
| Narrow | 739 (40.4%) | 82 (4.5%) | 634 (34.6%) | 306 (16.7%) | 14 (0.8%) | 56 (3.1%) |
| Wide | 711 (38.8%) | 80 (4.4%) | 644 (35.2%) | 319 (17.4%) | 16 (0.9%) | 61 (3.3%) |

| Old measure | min | p10 | p25 | median | p75 | p90 | max | mean | floor | ceiling |
|---|---|---|---|---|---|---|---|---|---|---|
| Legacy 0–10 score (1809 on The List) | 1 | 1 | 1.3 | 2 | 2.9 | 3.8 | 8 | 2.27 | 285 at 1.0 (15.8%) | 0 at 10 |
| Legacy flag rate (1831) | 0.2 | 0.6 | 0.6738 | 0.7661 | 0.8298 | 0.8816 | 1 | 0.748 | | |

Legacy score bands: 1–2: 854 · 2–3: 503 · 3–4: 301 · 4–5: 95 · 5–6: 45 · 6–7: 10 · 7–8: 0 · 8–9: 1 · 9–10: 0.

The shape changed in kind. The old score piled up at its floor (285 documents at 1.0, 15.8%) and never passed 8.0. The share that holds piles up at 0 (40.5%) and at one third (the [0.25, 0.5) bin, almost all of it 1 of 3), and reaches 1 in 3.0% of documents. Under GRADE, 3.0% of documents hold, 71.2% fall one step short and 25.8% two or more; 54 of the 55 that hold have exactly three key claims. The left tail of the share of key claims that do not hold (P2) runs to 0 but is thin: 3.2% of documents fall below 0.20. The share that holds correlates only 0.29 with the legacy score. The background rate correlates 0.92 with the old flag rate: the background is, in effect, the old measure.

## 2. By report type

| Report type | documents | mean share that holds | 0 of N | holds | one step short | two or more short | median share not holding | legacy mean score | legacy median flag rate | background median |
|---|---|---|---|---|---|---|---|---|---|---|
| Research report | 707 | 0.249 | 38.6% | 2.7% | 68.0% | 29.3% | 75.0% | 2.22 | 76.1% | 76.9% |
| Industry or market report | 382 | 0.385 | 27.0% | 5.0% | 62.3% | 32.7% | 66.7% | 2.92 | 68.0% | 73.5% |
| White paper | 263 | 0.221 | 50.6% | 3.8% | 81.0% | 15.2% | 100.0% | 2.04 | 78.2% | 81.2% |
| Opinion or commentary | 160 | 0.189 | 50.6% | 1.2% | 75.0% | 23.8% | 100.0% | 1.74 | 82.9% | 84.0% |
| Other | 113 | 0.199 | 54.0% | 0.9% | 83.2% | 15.9% | 100.0% | 2.20 | 80.1% | 82.7% |
| Marketing material | 96 | 0.213 | 46.9% | 0.0% | 82.3% | 17.7% | 79.2% | 1.83 | 81.6% | 83.2% |
| News article | 58 | 0.300 | 37.9% | 3.4% | 69.0% | 27.6% | 66.7% | 2.22 | 73.3% | 77.3% |
| not on The List | 22 | 0.212 | 54.5% | 4.5% | 86.4% | 9.1% | 100.0% | none (under 10 claims) | 78.9% | 100.0% |
| Survey report | 19 | 0.443 | 15.8% | 5.3% | 63.2% | 31.6% | 66.7% | 2.25 | 76.3% | 77.8% |
| Press release | 10 | 0.117 | 70.0% | 0.0% | 80.0% | 20.0% | 100.0% | 1.64 | 79.2% | 82.6% |

The marketing-against-research gap, the number to beat (5.5 points by the old median flag rate), is 4.2 points by the median share of key claims that do not hold. Its interval runs from -13.3 to 33.3, against the old gap's 5.5 [3.9, 7.6] on the same documents; the means give 3.6 points. P8 is contradicted. The argument does not separate marketing from research better than the flag rate did. By GRADE, research reports fall two or more steps short more often than marketing material (29.3% against 17.7%), because their key claims are more often their own results and interpretations, held to a study design. The background rate separates the two types by 6.3 points.

## 3. Correlation with size

| Pair | r [95% bootstrap interval] |
|---|---|
| Share that holds and ln(sentences judged) | -0.005 [-0.049, +0.041] |
| Share that holds and ln(claims) | -0.005 [-0.050, +0.041] |
| Share that holds and ln(words) | -0.006 [-0.051, +0.042] |
| GRADE holds (0 or 1) and ln(sentences judged) | -0.001 [-0.044, +0.042] |
| GRADE steps short and ln(sentences judged) | +0.091 [+0.045, +0.137] |
| Background rate and ln(sentences judged) | -0.054 [-0.116, +0.006] |
| Legacy score and ln(sentences judged) | -0.177 [-0.226, -0.127] |
| Legacy score and ln(words) | -0.146 [-0.193, -0.098] |
| Key claims and ln(sentences judged) | +0.401 [+0.363, +0.435] |

The old score's -0.177 is -0.177 on these documents too; the share that holds is at zero. P3 is supported. The weakest-claim rule leans slightly against long documents, since more key claims give more chances for a weak one.

## 4. Key claims per document, the floor and the cap

Key claims per document: 3: 1584 · 4: 40 · 5: 24 · 6: 31 · 7: 26 · 8: 16 · 9: 13 · 10: 8 · 11: 6 · 12: 83 (median 3, mean 3.71). The floor of 3 binds in 1,525 documents (83.3%); 1,143 (62.4%) have no claim at the threshold at all, and 60.0% of all key claims are fill. The cap of 12 binds in 71 (3.9%). A summary or conclusion section was found in 659 documents (36.0%): conclusions 412, executive summary 220, summary 128, key takeaways or findings 71, abstract 59, highlights 10; 180 of the sections found were run in.

Claim function, as Kyle asked to have recorded (the classifier is unvalidated). In the claim set: other 70.1% · background 11.6% · recommendation 8.8% · interpretation 3.7% · own-result 3.1% · method 2.5%. Among key claims: recommendation 46.6% · other 25.8% · own-result 15.1% · interpretation 11.4% · background 1.2% · method 0.0%. It names a function for 29.9% of claim-set statements and says "other" for the rest.

How often key claims hold, by function: recommendation 17.9% of 3,160 · other 15.3% of 1,750 · own-result 72.6% of 1,025 · interpretation 16.4% of 772 · background 48.1% of 79 · method 100.0% of 1. Failing key claims: 2,049 on evidence alone ('other' 1,483, interpretation 501), 2,882 on design alone (advice 2,595, own results 244), 114 on both. Filled key claims hold more often than those at the threshold (28.1% against 22.1%).

## 5. Documents with 0 of N

741 of 1,831 (40.5%, [38.2%, 42.7%]). Not most. By number of key claims: 3, 43.3% of 1,584; 6 or more, 18.6% of 183. With three key claims each holding about 26% of the time, independence alone gives (1 - 0.26)^3 = 41%, so P9's outcome is close to arithmetic once the floor binds. For most documents to produce 0 of 3, the per-claim rate would have to fall under 21%. By rubric: corporate 44.7%, firm-research hybrid 31.7%, research 40.3%, general 51.8%.

Two sensitivities, from the key claims already chosen. Neither is a reading of any prediction. Leaving prescriptive key claims out of the count, 45.7% of the 1,423 documents with any other key claim have none that hold. Among the 306 documents with no filled key claim, 29.4% have none that hold, and 1.0% hold by GRADE.

## 6. Fixture A, Allen 2016 and Pew

| Document | key claims that hold | the weakest key claim | background not holding | legacy score | narrow ladder | wide ladder |
|---|---|---|---|---|---|---|
| Fixture A (CADRE neuroarchitecture review) | 0 of 3 | two or more steps short | 64.1% | 2.3 | 0 of 3 | 0 of 3 |
| Allen et al. 2016 (EHP) | 3 of 8 | one step short | 15.6% | 8.3 | 3 of 8 | 3 of 8 |
| Pew (the page) | 12 of 12 | holds | 23.8% | 8.7 | 12 of 12 | 12 of 12 |
| Pew (the report) | 3 of 3 | holds | 29.5% | 7.5 | 3 of 3 | 3 of 3 |
| Fixture C (Gensler) | 1 of 9 | two or more steps short | 58.3% | 3.5 | 1 of 9 | 1 of 9 |
| Satish et al. 2012 | 2 of 5 | one step short | 41.2% | 5.8 | 2 of 5 | 2 of 5 |
| JCU timber pilot | 0 of 6 | two or more steps short | 34.4% | 6.2 | 0 of 6 | 0 of 6 |

Fixture A ranks below both Allen and Pew, as before (old scores 2.3, 8.3 and 8.7), so P5 is supported. Allen's eight key claims come from its abstract and conclusions. The two own results in the abstract hold; the interpretations in its conclusions do not, because the research standard gives an interpretation no in-document evidence. Pew's page puts 12 key claims in its key takeaways, and all of them hold.

## 7. The 45 documents that had too few claims for a score

22 of the 45 now have an argument (a claim set of three or more). The other 23 have fewer than three claims: 16 with none, 4 with one, 3 with two.

## Predictions

The measures and decision rules were committed in ed603b7 before anything was built. Each prediction's full reading, with its diagnosis, is in `checks/claim-unit-predictions.json`.

| | Stated | Reading | Measured |
|---|---|---|---|
| P2 | A left tail grows; the minimum moves well below 0.20 | **not resolved** | minimum 0; 3.2% below 0.20 (the rule asks 5%) |
| P3 | Correlation with log(claim count) moves toward zero | **supported** | r = -0.005 [-0.049, +0.041]; legacy -0.177 |
| P5 | Fixture A ranks below Allen and Pew | **supported** | 0, 0.375, 1.0 |
| P8 | Marketing-versus-research separation widens beyond 5.5 points | **contradicted** | 4.2 points [-13.3, 33.3] |
| P9 | Most documents produce 0 of N | **contradicted** | 40.5% [38.2%, 42.7%] |

**P8, diagnosed.** The cause is coarseness, not a reversal. A share over three key claims takes four values, so medians land on them and the bootstrap interval spans 47 points. The background carries the old separation.

**P9, diagnosed.** The premise that the corporate ladder binds does not hold. Own results, which the corporate discount touches, hold 72.6% of the time, and the disclosed-method ladder barely moves anything. What binds is salience's choice of advice as key (46.6% of key claims), together with the design ceiling on advice in documents that report no study. The second constraint is unsourced statements in measured terms, at the floor of the ladder (weight 2 against an unsourced ceiling of 1). Both are sentence-level rules that this change set does not touch.

No contradiction met hard stop 3: every number above can be read. No constant changed after the corpus run.

## The counterfactual: a document's own disclosed method as evidence

Disclosure across the 1,831 documents: sample 40.2% · dated-data 39.6% · data-shown 42.3% · scope 56.0% · limits 6.9% · funding 52.5%. Items shown: 0: 290 · 1: 341 · 2: 382 · 3: 304 · 4: 287 · 5: 176 · 6: 51. The ladder lifts the document's own evidence to rank 2 in 686 documents and to rank 3 in 514.

On the narrow reach it lifts 19,044 statements and changes 21 arguments; on the wide reach, 50,208 statements and 87 arguments. The distributions under all three ladders are in table 1. By report type:

| Report type | documents | shipped: mean · 0 of N · holds | narrow | wide |
|---|---|---|---|---|
| Research report | 707 | 0.249 · 38.6% · 2.7% | 0.254 · 38.5% · 2.8% | 0.266 · 36.5% · 3.2% |
| Industry or market report | 382 | 0.385 · 27.0% · 5.0% | 0.386 · 26.7% · 5.0% | 0.401 · 24.1% · 5.2% |
| White paper | 263 | 0.221 · 50.6% · 3.8% | 0.221 · 50.6% · 3.8% | 0.226 · 49.8% · 3.8% |
| Opinion or commentary | 160 | 0.189 · 50.6% · 1.2% | 0.189 · 50.6% · 1.2% | 0.194 · 50.0% · 1.2% |
| Other | 113 | 0.199 · 54.0% · 0.9% | 0.199 · 54.0% · 0.9% | 0.203 · 54.0% · 0.9% |
| Marketing material | 96 | 0.213 · 46.9% · 0.0% | 0.213 · 46.9% · 0.0% | 0.213 · 46.9% · 0.0% |
| News article | 58 | 0.300 · 37.9% · 3.5% | 0.300 · 37.9% · 3.5% | 0.311 · 36.2% · 3.5% |
| not on The List | 22 | 0.212 · 54.5% · 4.5% | 0.212 · 54.5% · 4.5% | 0.212 · 54.5% · 4.5% |
| Survey report | 19 | 0.443 · 15.8% · 5.3% | 0.443 · 15.8% · 5.3% | 0.461 · 15.8% · 10.5% |
| Press release | 10 | 0.117 · 70.0% · 0.0% | 0.117 · 70.0% · 0.0% | 0.133 · 70.0% · 0.0% |

The ladder moves almost nothing because the key claims that fail are seldom ones that rest on the document's own evidence. Survey reports gain the most: on the wide reach, the share holding by GRADE goes from 5.3% to 10.5%, which is one document of 19 becoming two.

What the engine cannot compute, so this ladder cannot credit it: whether the sample is adequate or representative, whether the instrument is valid, whether the data shown bears out the sentence pointing to it, whether the stated scope covers the claim's reach, whether the disclosed limits are the real ones, whether the funder is independent, and AACODS's authority, accuracy, objectivity, date and significance beyond disclosure. Its "limits" item fires in only 6.9% of documents: the engine has no reliable limitations reader.

## Decision log (autonomous run, Dec. 19, 2026)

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

## Ratification table, Parts A to F

Every constant here is PROVISIONAL — not ratified. Part G's table takes them over.

| Constant | Value | Where | Measured by |
|---|---|---|---|
| Join rule: link density | 0.5 (average linkage) | `claims/identity.js`, `IDENTITY.linkDensity` | Gold set 2 over-merging, against single linkage (Gate 3) |
| I1: shared words | Jaccard 0.15; 0.25 with an unread referent | `IDENTITY.i1` | Gold set 2, I1 link precision and recall |
| I3: lexical | 5-gram Jaccard 0.5; containment 0.8 (5 words, Jaccard 0.3) | `IDENTITY.i3` | Gold set 2, I3 link precision and recall |
| I3: candidates | words in at most 5% of sentences; 2 shared | `IDENTITY.i3` | Gold set 2 recall |
| I4: link threshold | IMS 4.0 (cosine 0.75) | research repo `claimunit/i4.py`, P6 | Gold set 2, I4 link precision; P6 reverses at 4.5 |
| Gold set 2: firms | at most 1 per type, 2 overall | `scripts/identity-gold.mjs`, `MAX_PER_FIRM` | Approved (Kyle, Dec. 19); a sampling rule, not a threshold |
| Gold set 2: claim-set size | 10 to 300 sentences | `MIN_SET`, `MAX_SET` | A sampling rule |
| Sort: lexicons | consequence 52, possibility 9, admitted absence 7 | `lexicons/unsupportable.js` | Gold set 1 (Gate 2) |
| Salience: restatement | tiebreaker, not primary | Part C | Gold set 3: accuracy with restatement as primary and as tiebreaker |
| Sort: anchors | five patterns (quantity, population, time, method, comparison) | `claims/sort.js`, `ANCHORS` | Gold set 1 (Gate 2) |
| Sort: not a claim | quotation, definition and scope patterns | `claims/sort.js`, `DEFINITION`, `SCOPE` | Gold set 1 |
| Identity: word lists | stopwords, figure qualifiers and their intervals | `lexicons/identity.js` | Gold set 2 |
| Sections: headings | Kyle's seven, plus Key Findings, Takeaway(s), Conclusion; as a line, a line's start, or run in | `claims/sections.js`, `SALIENCE_SECTIONS` | Gold set 3 (section labels) |
| Sections: length | abstract 2,500 characters; executive summary 6,000; the rest 4,000 | `SECTIONS.maxChars` | Gold set 3 |
| Sections: ends | end matter; IMRaD headings outside an abstract; a bare line of 8 words or fewer | `ENDS_ANY`, `ENDS_BODY`, `SECTIONS.headingMaxWords` | Gold set 3 |
| Salience: position | summary 3, title block 3, conclusion 2, section lead 1, opening 1 | `claims/salience.js`, `SALIENCE.position` | Gold set 3 |
| Salience: title term | +2 for 2 uncommon words (in 5% of statements or fewer) or a figure shared with the title block | `SALIENCE.titleTerm`, `titleTermMinShared`, `titleTermMaxShare` | Gold set 3 |
| Salience: function | own result, interpretation, advice +2; background, other 0; method -3 | `SALIENCE.function` | Gold set 3 |
| Salience: threshold | 4 | `SALIENCE.threshold` | Gold set 3 |
| Salience: floor | 3, filled from the ranking | `SALIENCE.floor` | Gold set 3; the Part G gate item |
| Salience: cap | 12 | `SALIENCE.cap` | Gold set 3 (binds in 3.9%) |
| Salience: title block and opening | first paragraph of 300 characters or fewer; opening to 1,500 | `SALIENCE.titleBlockChars`, `openingChars` | Gold set 3 |
| Claim evidence | strongest asserted tier, best rung, largest overreach; disclosed absence passes only on every strongest member | `claims/argument.js`, `claimEvidence` | Gate 1 decisions; gap 2 |
| Argument: GRADE levels | holds, one step short, two or more | `ARGUMENT.levels` | Kyle |
| Argument: weakest key claim | furthest short, then least room, then most salient | `claims/argument.js` | Kyle |
| Brief: templates | the argument box, the background line, the key-claim reasons | `briefTop.js`, `salience.js` | Kyle (copy) |
| Brief: the mark | size, color and coherence linear in the share that holds | `VerdictMark.jsx` | Kyle (visual) |
| Disclosed ladder (harness) | six items; 2 lift to rank 2, 4 to rank 3; narrow and wide reaches | `checks/lib/disclosed-ladder.mjs` | Measurement only; ratified only if ever shipped |
| The List, version 4 | 3 to 12 key claims; version string config/version | `docs/the-list.sql` | Part G |

## Gaps found, sized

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

Gaps 1 to 14, logged earlier, stand (`docs/claim-unit/log.md`). Gaps 1, 2 and 10 to 14 are the "evidence detection" change set after Gate 5.

## What to do next

1. **Gold set 3 (salience) first.** It decides whether filled claims are key (60% of key claims), whether advice belongs in the argument (46.6%), and whether the threshold, weights and section reader stand. Every number above is conditional on it.
2. **Decide advice in a document with no study.** Should a recommendation face the design ceiling when the document reports no study? That rule, not the ladder, decides most failing arguments. It is a sentence-level change, so it needs its own change set and baseline after Gate 5.
3. **Gate 3 decides the I4 option**, as planned. Gold set 2 has to be labeled first.
4. **The evidence-detection change set after Gate 5** (gaps 1, 2, 10 to 14).
5. **Part G**: the restamp, the version 4 SQL, the text that still speaks of a score (gap 20) and The List's write path. Do not merge `claim-unit` before Part G: the add form would write a score the brief no longer shows.
6. **Rebuild firm comparison on the argument**, after Part G. Use GRADE levels or the background rather than the coarse share for comparing types (gap 17).
