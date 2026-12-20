# Claim unit, Parts C, D and F: what the runs found

## Second run: the Part C repair and automated validation

Dec. 19, 2026. Branch `claim-unit`, nothing pushed. Engine a288401, salience config 05ec563a67e1. Gold sets 1 to 4 are cancelled: nobody labeled anything, and every number below comes from signals the documents already contain. Numbers: `checks/reports/claim-unit-repair.json` (written by `scripts/repair-read.mjs`), `claim-unit-identity-series.json`, `claim-unit-press.json` and `claim-unit-headings.json`, with the pair scores in the research repo. No document text is in any of them.

**Peer-reviewed papers score the same as firm grey literature on the argument.** 150 open-access papers from 28 journals in the field were fetched by DOI, read as PDF uploads and kept off The List. Their median share of key claims that hold is 0.25, the same as the 1,831 AEC documents' (means 0.289 and 0.241). The AUC is 0.58 [0.55, 0.62]. P12 is contradicted, and by the brief's rule this outranks everything else in the run. The engine does tell the two apart, just not through the argument. The background's median share not holding is 0.51 for papers against 0.78 for AEC documents (AUC 0.93); the legacy score is 4.7 against 2.0 (AUC 0.92); the flag rate gives an AUC of 0.91. What sinks a paper's argument is where salience looks. A paper's key claims are its abstract and conclusion sentences, and of 1,414 of them only 28.9% hold. An abstract states its findings without citing itself. The rubric lets a document's own evidence support only the sentences the classifier calls own results, so every other abstract sentence reads as an unsourced statement in measured terms. Own results hold 78.7% of the time, interpretations 17.7% and unclassified statements 19.2%. A diagnostic counterfactual, not shipped, credits those claims in documents that report a study, and the AUC moves to 0.83. The binding constraint is the claim-function classifier together with the rule that a document's own evidence reaches only own results. Both are sentence-level rules, out of reach here under hard stop 1, so the fix needs its own change set and baseline. Until then the argument should not be used to rank anyone.

**Salience beats random selection at predicting the authors' own summary.** In 328 documents, each document's abstract or executive summary was cut out and key claims were chosen from what was left. Those key claims appear in the cut summary 5.8 times as often as claims drawn at random from the same document (interval 4.5 to 7.1). Matched on statement count, the lift is 3.3 (2.6 to 4.2). P13 is supported, so Part C works in the sense the brief asked. The finding has three limits:

- **The lift all comes from position.** The top claims by position alone do exactly as well, and claim function and title term add nothing measurable.
- **The rate is low.** 4.6% of key claims appear in the summary, and only 60 of the 328 documents have even one that does.
- **The comparison is with the authors, not with a reader.**

The seven firm announcements found for reports with no summary heading point the same way (2.7 times random), but seven is too few to decide anything.

The rest, briefly. The section reader, widened from the corpus's own headings and given positional fallbacks, now finds a heading in 41% of documents and falls back to position in 58%; 17 documents have neither. The floor of three binds in 52% of documents, down from 83% but not rare. P10 is supported: 77% of key claims are chosen by position. I4 adds 18 points of recall on abstract-to-body pairs (P14 supported). The call is to keep I1 and I3 everywhere and publish the gap (option c). Key-claim count separates report types no better than the share does (P11 not resolved). GRADE's weakest-claim rule is gone: the brief shows how many key claims hold. The invariant held on every sentence.

### What changed

- **The section reader's vocabulary comes from the corpus.** Every heading line was pulled from the 1,860 AEC texts (a line of at most eight words standing alone; the rule is in `claim-unit-headings.json`). That gave 5,620 heading forms that occur in three or more documents, grouped by normalized form, each with its document frequency and where it falls in the text. The forms kept are the ones whose position fits their group: early for the summary group, late for the conclusion group. Ten kinds now:
  - abstract;
  - executive summary, adding summary of (key) findings and headline findings;
  - highlights;
  - key takeaways, adding key findings, key insights, key messages and at a glance;
  - summary and in summary;
  - conclusions, adding discussion and conclusions, and conclusions and recommendations;
  - closing summary;
  - looking ahead, adding looking forward, moving forward, the way forward, what's next and outlook;
  - final or closing thoughts and the bottom line;
  - implications, adding what this means and why it matters.

  An end-matter list (references, notes, sources, the "about" family of 23 forms in 411 document occurrences, contacts, credits, appendices and the like) marks where a document's argument stops.
- **Positional fallbacks** for a group with no heading:
  - The opening window is the first 1,500 characters of the claim set after the title block.
  - The closing window is the last 1,500 characters before the first end-matter heading at or past halfway, and it never overlaps the opening.
  - A fallback scores 2, half a found summary's 4. A heading-found summary alone reaches the threshold of 4, and a heading-found conclusion reaches it with any central function (3 + 2). A fallback position needs a central function (2 + 2).
  - Coverage is recorded per group and per document: heading found, fallback used, or neither.
- **The argument's size depends on the document** through how many claims clear the threshold. The threshold of 4, floor of 3 and cap of 12 are unchanged (decision 22).
- **GRADE dropped** (Kyle). The argument is the share of key claims that hold. The weakest key claim is kept only as a pointer, named on the brief when not every key claim holds. The Method page and the argument box say so.
- **Harness only:**
  - the peer-reviewed partition (`scripts/peer-fetch.mjs`, `checks/peer-set.json`: DOIs, journals and years, no titles);
  - a sort-off switch (`analyze(..., { sortOff: true })`; the app never passes it);
  - the held-out summary run (`scripts/salience-validate.mjs`), the announcements run (`scripts/press-validate.mjs`) and the identity check on repeated text (`scripts/identity-series.mjs`);
  - the reader (`scripts/repair-read.mjs`).

### The invariant held

Both AEC runs, with the sort on and with it off, covered all 1,900 documents. On every one of the 455,806 judged sentences, tier, rung and flag equal 90fa8b3. The peer partition (150 documents, 46,038 judged sentences) is not in that baseline. Its sentences go through the code the AEC runs proved unchanged. All 35 checks and the build pass. Two targets were re-recorded on purpose: `checks/targets/salience.json`, and Fixture C's brief, which now reads "2 of 12 key claims hold". None of the four hard stops was reached. The P12 contradiction does not make later parts unreadable, so it did not trigger hard stop 3.

### 1. Peer-reviewed against grey literature (P12)

The share of key claims that hold, per document:

| | documents | exactly 0 | under 0.25 | 0.25 to 0.5 | 0.5 to 0.75 | 0.75 to 1 | exactly 1 | median | mean |
|---|---|---|---|---|---|---|---|---|---|
| Peer-reviewed | 150 | 19 (12.7%) | 44 (29.3%) | 60 (40.0%) | 21 (14.0%) | 4 (2.7%) | 2 (1.3%) | 0.25 | 0.289 |
| AEC | 1,831 | 712 (38.9%) | 191 (10.4%) | 615 (33.6%) | 256 (14.0%) | 20 (1.1%) | 37 (2.0%) | 0.25 | 0.241 |

| Measure | peer-reviewed | AEC | AUC (peer above) |
|---|---|---|---|
| Share of key claims that hold, median | 0.25 | 0.25 | 0.584 [0.546, 0.624] |
| Background not holding, median | 0.505 | 0.781 | 0.932 (lower) |
| Legacy 0–10 score, median | 4.7 | 2.0 | 0.920 |
| Flag rate | | | 0.908 (lower) |
| Key claims per document, median | 10.5 | 3 | |

The two overlap almost completely: 46.7% of papers sit above the AEC median and 46.0% of AEC documents above the papers'. Papers are less often at zero (12.7% against 38.9%) only because they have more key claims (median 10.5). Their abstracts and conclusions are headed, so more claims clear the threshold.

Why papers' key claims fail:

- **By function, key claims held:** own results 78.7% (of 202); recommendations 25.7%; interpretations 17.7% (of 396); unclassified statements 19.2% (of 574).
- **Why they fail:** of the 1,005 failing key claims, 722 fail on evidence alone, 217 on design alone and 66 on both. 77% of all key claims sit at the bottom rung, unsourced, and 94% of the failing ones do. 786 failures are on evidence at the bottom rung, against an unsourced ceiling of 1; 751 of those are statements in measured terms (tier 2).
- **Aligned abstract-to-body pairs in the papers:** both fail 205, both hold 108, the abstract fails while the body holds 61, the reverse 49. 287 of the 423 pairs are unsourced on both sides. The failure is not peculiar to abstracts: a paper's own body states its interpretations without citing itself too.
- **Counterfactual (diagnostic, not shipped, not a reading of P12).** In documents that report a study, credit the key claims that are interpretations or unclassified, fail on evidence at the bottom rung and pass on design. The AUC moves to 0.832 (peer median 0.818 against AEC 0.333). 94.7% of papers report a study, against 29% of AEC documents.
- **The partition is not a sample of strong studies.** 63 of the 150 papers are narrative reviews, 38 cross-sectional and 23 qualitative case studies. 77 are MDPI papers, and the fetch took the most cited first.

### 2. Salience against the authors' own summaries (P13)

Population: the documents in which the section reader finds an abstract or executive summary by its heading.

- 387 of them ran clean: 328 were read; 59 were not, because their summary holds fewer than two claim-set statements; one was not, because its cut text has no argument.
- Not reached: 1,611 have no such heading. In 25 the engine's body is not a prefix of the text, so the cut cannot be placed. 21 are empty, 3 not English and 3 missing.

For each document, every summary-group section found by heading was cut, heading and all, and the document was run again. A key claim of the cut run appears in the summary when one of its statements links to a summary statement by I1 or I3 (identity's tiers, sort ignored). The second rule is content-word containment: 60% of the shorter statement's content words, at least four.

| | documents | key claims | in the summary | lift over random [95%] | matched on statement count |
|---|---|---|---|---|---|
| All, identity rule (decides P13) | 328 | 1,697 | 78 | **5.76 [4.50, 7.06]** | 3.34 [2.57, 4.22] |
| All, containment | 328 | 1,697 | 194 | 3.22 [2.77, 3.75] | 2.68 [2.28, 3.12] |
| Abstracts | 155 | 907 | 42 | 5.51 [3.96, 7.14] | |
| Executive summaries | 173 | 790 | 36 | 6.07 [4.16, 8.35] | |
| AEC | 204 | 937 | 39 | 5.62 [3.89, 7.62] | |
| Peer-reviewed | 122 | 752 | 39 | 5.95 [4.17, 7.68] | |
| Research reports | 153 | | | 5.41 [3.50, 7.82] | |

White papers (12 documents) and opinion (19) are too few to read; their intervals reach 0.

Against other ways of picking the same number of claims from the same cut document:

| Pick | identity rule: lift | matched | containment: lift | matched |
|---|---|---|---|---|
| Salience's key claims | 5.76 | 3.34 | 3.22 | 2.68 |
| Top k by position alone | 5.76 | 3.44 | 3.39 | 2.75 |
| Top k by claim function alone | 5.09 | 2.85 | 3.01 | 2.35 |
| First k in document order | 2.51 | 2.00 | 1.76 | 1.66 |
| The k most restated | 6.28 | 1.13 | 3.44 | 1.18 |

- **Salience is position.** Its key claims and the top claims by position are the same list in 310 of the 328 documents. Function and title term add nothing measurable to predicting the summary.
- **Restatement has no signal of its own.** Matched on statement count, the most restated claims are close to random (1.13): restatement predicts summary inclusion only because restated claims have more sentences to match. This supports Kyle's decision to use restatement only as a tiebreaker.
- **Filled claims are not worse.** Key claims filled to the floor appear in the summary at 6.3%, against 4.6% for key claims overall.
- **Absolute rates are low.** In 122 of the 328 documents nothing in the body matches the summary by the identity rule, and only 60 have a key claim that does. Authors' summaries mostly say things their bodies say in other words. The containment rule finds three times as many matches and the same ordering.

**Announcements, the third source.**

- **The search.** It covered 15 research reports with no summary heading (14 web searches) and found a firm or wire announcement for 9. Two Business Wire pages refused the fetch and were skipped, so 7 were read: 6 firm pages and 1 wire page.
- **Where they reach.** All seven reports rely on the positional fallback, so this is the only held-out signal that reaches documents with no marked summary.
- **The result.** 6 key claims appear in the announcements against 2.2 expected at random: a lift of 2.67, or 2.83 matched on statement count. By containment the count is 9 against 3.4. 4 of 7 reports have a key claim in their announcement (6 of 7 by containment).
- **Too few to decide anything.** It is consistent with salience working in documents that mark nothing.

### 3. Coverage three ways, and the argument's size

| | heading found | fallback used | neither |
|---|---|---|---|
| Document (either group) | 766 (41.3%) | 1,071 (57.8%) | 17 (0.9%) |
| Summary group | 427 | 1,410 | 17 |
| Conclusion group | 535 | 1,261 | 58 |
| Peer-reviewed (document) | 144 | 6 | 0 |

Before the repair, 35.5% of documents had a heading found. Sections found by kind: conclusions 419, executive summary 228, summary 124, key takeaways or findings 103, looking ahead 91, abstract 59, implications 27, final thoughts 25, highlights 10.

How the 8,617 key claims were chosen:

| Chosen by | key claims |
|---|---|
| A heading-found section | 4,081 (47.4%) |
| A positional fallback | 2,418 (28.1%) |
| Another position only (title block, section lead, opening) | 168 (1.9%) |
| No position (function and title term) | 98 (1.1%) |
| Filled to the floor | 1,852 (21.5%; first run 60.0%) |

Key claims per document: 3: 1,189 · 4: 161 · 5: 81 · 6: 58 · 7: 42 · 8: 25 · 9: 23 · 10: 28 · 11: 16 · 12: 208. The median is 3 and the mean 4.71, against 3.71 before. 64.9% of documents have exactly three, against 86.5% before. The cap of 12 binds in 190 (10.4%). 259 documents have no claim at the threshold (1,143 before).

**The floor binds in 952 documents (52.0%), down from 83.3%, but not rarely.**

- **By coverage:** it binds in 28.1% of documents with a heading and 69.2% of those that fall back.
- **By claim-set size:** 84% under 20 claims, 61% at 20 to 50, 63% at 50 to 100, 52% at 100 to 200, 38% at 200 to 500, 21% at 500 or more.

The argument's size now follows the document: key claims correlate 0.50 with ln(sentences judged). The floor still binds in the short documents and in those that mark nothing. Decision 22 says why it was not loosened after the run.

Claim function among key claims: unclassified 44.4%, recommendation 33.3%, own result 10.6%, interpretation 9.0%, background 2.6%. The first run had recommendations at 46.6%.

### 4. The argument now, against the first run

| Run | median | mean | 0 of N | N of N | exactly three key claims |
|---|---|---|---|---|---|
| Second (a288401) | 0.25 | 0.241 | 38.9% [36.7, 41.1] | 2.0% | 64.9% |
| First (877d9b9) | 0.33 | 0.265 | 40.5% [38.2, 42.7] | 3.0% | 86.5% |

| Run | exactly 0 | under 0.25 | 0.25 to 0.5 | 0.5 to 0.75 | 0.75 to 1 | exactly 1 |
|---|---|---|---|---|---|---|
| Second | 712 | 191 | 615 | 256 | 20 | 37 |
| First | 741 | 86 | 633 | 304 | 12 | 55 |

| Report type | documents | mean share (first run) | 0 of N (first run) | key claims, mean | background median |
|---|---|---|---|---|---|
| Research report | 707 | 0.228 (0.249) | 35.2% (38.6%) | 5.86 | 77.0% |
| Industry or market report | 382 | 0.378 (0.385) | 22.8% (27.0%) | 3.51 | 73.5% |
| White paper | 263 | 0.166 (0.221) | 55.5% (50.6%) | 3.89 | 81.4% |
| Opinion or commentary | 160 | 0.166 (0.189) | 45.0% (50.6%) | 5.16 | 84.0% |
| Other | 113 | 0.175 (0.199) | 55.8% (54.0%) | 3.98 | 82.7% |
| Marketing material | 96 | 0.202 (0.213) | 45.8% (46.9%) | 4.07 | 83.3% |
| News article | 58 | 0.229 (0.300) | 50.0% (37.9%) | 3.81 | 76.5% |
| not on The List | 22 | 0.212 (0.212) | 54.5% (54.5%) | 3.00 | 100.0% |
| Survey report | 19 | 0.376 (0.443) | 21.1% (15.8%) | 5.37 | 78.4% |
| Press release | 10 | 0.092 (0.117) | 60.0% (70.0%) | 5.70 | 82.7% |

The share is still unrelated to size: r = -0.027 [-0.073, 0.017] with ln(sentences judged). P3 is not re-read.

| Document | key claims that hold | background not holding | coverage |
|---|---|---|---|
| Fixture A (CADRE review) | 0 of 4 | 64.0% | heading |
| Allen et al. 2016 (EHP) | 3 of 10 | 14.8% | heading |
| Pew (the page) | 12 of 12 | 23.8% | heading |
| Pew (the report) | 10 of 10 | 30.6% | fallback |
| Fixture C (Gensler) | 2 of 12 | 58.2% | heading |
| Satish et al. 2012 | 3 of 6 | 41.4% | heading |
| JCU timber pilot | 2 of 8 | 34.7% | heading |

Fixture A still ranks below Allen and Pew (P5 is not re-read).

### 5. Key-claim count against the share (P11)

Across the eight report types with 19 or more documents, the Kruskal-Wallis epsilon-squared is 0.098 for key-claim count and 0.089 for the share. The difference is 0.009, with an interval of -0.029 to 0.046, so P11 is not resolved. Both separate types weakly. The count mostly measures length (r = 0.50 with ln(sentences judged)). Marketing against research, by AUC: count 0.37 (research reports have more key claims), share 0.47.

### 6. The sort, by its consequence

The whole AEC corpus was run again with every claim treated as a claim (`sortOff`), and the two runs were compared:

| | sort on | sort off |
|---|---|---|
| Claim set per document, mean | 215.1 | 233.3 |
| Key claims per document, mean | 4.71 | 4.78 |
| Share that holds, median · mean | 0.25 · 0.241 | 0.167 · 0.208 |
| 0 of N | 38.9% | 45.8% |
| Background not holding, median | 0.781 | 0.765 |

- Spearman between the two runs' shares is 0.775. 509 documents (27.8%) change share, by 0.067 on average, and 268 of them by a quarter or more.
- 383 documents (20.9%) move by a tenth of the ranking or more.
- The key set is identical in 66.6% of documents; the mean Jaccard is 0.87.
- The background barely moves (Spearman 0.94). The order of report types does not change (Spearman 1.0).
- By report type, the sort raises the mean share most in marketing (0.128 to 0.202) and opinion (0.099 to 0.166), and least in industry reports (0.382 to 0.378).

What the sort does, then, is keep sentences that cannot be supported (prescriptive and unsupportable statements) from being chosen and failed as key claims. That lifts the share by about 3 points and takes 7 points off 0 of N, mostly in the genres that make the most such statements. Whether it sorts each sentence correctly is not measured.

### 7. Advice with no study: measurement only

No flag changed. The AEC key-claim failures, split three ways:

- **Design ceiling, where the document reports a study:** 966.
- **Advice, where the document reports no study:** 1,693.
- **Everything else:** 3,898.

1,300 of the 1,831 documents report no study. In the peer-reviewed set the split is 275, 7 and 723.

| | documents | median | mean | 0 of N | N of N |
|---|---|---|---|---|---|
| Shipped | 1,831 | 0.25 | 0.241 | 38.9% | 2.0% |
| Leaving out advice with no study | 1,752 (79 have no key claim left) | 0.333 | 0.317 | 36.1% | 9.4% |
| Counting advice with no study as holding | 1,831 | 0.333 | 0.454 | 18.0% | 13.3% |

Advice in a document with no study is a quarter of all key-claim failures. Leaving it out raises the mean share by 7.6 points. Counting it as holding would halve 0 of N. This is the sentence-level rubric question from the first run (gap 16), now sized. It still needs its own change set.

### 8. Identity on the corpus's own repeated text

Two documents are paired when they share five or more claim-set sentences, each stated once in each. For every two shared sentences, each document either joins them in one claim or keeps them apart.

| Group | document pairs | shared sentences | joined in either | joined in both | consistency | sentences grouped alike |
|---|---|---|---|---|---|---|
| Identical texts | 3 | 474 | 7 | 7 | 1.000 | 1.000 |
| Mortenson templates | 430 | 10,138 | 275 | 275 | 1.000 | 1.000 |
| WSP New Mobility Now (two editions) | 1 | 338 | 2 | 2 | 1.000 | 1.000 |
| Gensler Design Forecast | 1 | 13 | 0 | 0 | none to test | 1.000 |
| Other same-firm (templated series) | 1,732 | 106,544 | 1,462 | 1,414 | 0.967 | 0.9993 |
| Two firms (shared boilerplate) | 31 | 509 | 4 | 4 | 1.000 | 1.000 |

The fourth duplicate text is Fixture C, whose twin is an AEC report. The check reads AEC rows only, so that pair is not in it.

The 48 disagreements fall in 23 document pairs and touch 74 sentences. Average linkage decides a join on the whole claim, so the same two sentences can join in one document and not in another when the rest of the claim differs. The Gensler editions rewrite their text and share only 13 sentences, so paraphrased reuse across editions goes untested.

### 9. Abstract-to-body pairs, and the I4 call (P14)

In each document with a heading-found abstract, every abstract statement was paired with its body statement by an aligner none of the tiers uses. The aligner takes the character 3-gram TF-IDF cosine, requires a mutual best match at 0.35 or more and a 0.05 margin over the next best. SPICED scored the pairs in the research repo.

| Aligner cosine | pairs | I1 or I3 | with I4 |
|---|---|---|---|
| All | 523 (137 documents) | 43.6% | 61.9% (+18.4 [14.8, 22.2]) |
| 0.7 to 1 | 146 | 93.8% | 97.3% |
| 0.5 to 0.7 | 194 | 39.2% | 67.5% |
| 0.35 to 0.5 | 183 | 8.2% | 27.9% |
| AEC | 98 | 40.8% | 59.2% |
| Peer-reviewed | 423 | 44.0% | 62.4% |

P14 is supported: I4 adds materially, and what it adds is paraphrase. Two caveats:

- **The pairs come from an aligner, not from labels.** Some are not one claim, so no tier can reach 1, and half the pairs score under IMS 4.0.
- **Recall says nothing about I4's precision** on statements that are not restatements, and no signal in the documents measures that.

39 pairs cross the sort. Identity links only within a sort, so I1 and I3 under that rule recover 41.9%.

**The I4 call: option (c).** I1 and I3 stay in the app and the harness, one score definition everywhere, and the gap is published.

- **Not (a), I4 in the browser.** It would ship a model whose precision nothing here can measure, to move effects that are measured as small:
  - Salience reads restatement only to break ties, and matched on statement count restatement carries no summary signal (lift 1.13).
  - I4's joins across a citation touch 0.26% of unsupported flags.
  - I4 changes each type's claim count by 1% to 4%.
- **Not (b), two score definitions.** It would split the product to fix a gap whose downstream size is that small.
- **The cost of (c).** I1 and I3 find about 70% of what I1, I3 and I4 together find on authors' own restatements (43.6 against 61.9). The shortfall is larger in marketing and opinion (P6). At Part G the Method page should say so in plain words, and The List and a rebuilt Compare should compare documents within report type.
- **What would reverse it:** a person measuring I4's precision at 0.8 or better; salience making restatement a primary signal; or citation linking (Part E, gap 1) raising the cited share until identity's joins move flags materially.

### Predictions, second run

The measures and decision rules were committed in 5645ba6 before anything was built. Each prediction's full reading, with its diagnosis, is in `checks/claim-unit-predictions.json`.

| | Stated | Reading | Measured |
|---|---|---|---|
| P10 | With the reader widened, over half of key claims are chosen by position | **supported** | 77.4% [76.5, 78.2]; positions the document marks itself, 49.3% |
| P11 | Key-claim count separates report types more cleanly than share | **not resolved** | epsilon-squared 0.098 against 0.089; difference [-0.029, 0.046] |
| P12 | Peer-reviewed scores above grey literature, little overlap | **contradicted** | medians 0.25 and 0.25; AUC 0.584 [0.546, 0.624] |
| P13 | Key claims appear in the held-out summary far more often than random | **supported** | lift 5.76 [4.50, 7.06]; matched 3.34 [2.57, 4.22] |
| P14 | I4 adds materially to abstract-to-body pair recovery | **supported** | +18.4 points [14.8, 22.2] |

No constant changed after any run. The size-matched baselines were added to the harness after the first read of P13, as a characterization. P13 is decided on its committed measure, and both readings clear its bar.

### What only a person reading can answer

The automated signals measure agreement and consequence, not correctness. Six questions stay open until someone reads documents:

1. Whether the key claims are what a reader would call a document's argument. P13 measures agreement with the authors' own summary, and 59% of documents mark neither a summary nor a conclusion, so nothing in them can check the choice.
2. Whether a failing key claim really overstates its evidence, and so whether P12's papers are overstated or the rule is wrong. The counterfactual points to the rule, but only a reading can say that an interpretation follows from the paper's own results.
3. Whether the sort sorts each sentence correctly. Only its consequence is measured (section 6).
4. Whether identity's joins state one claim: the precision of I1, I3 and above all I4. Consistency and pair recall cannot see a false join.
5. Whether the claim-function classifier is right. It calls 44% of key claims unclassified, and P12 turns on it.
6. Whether the sections the reader finds, and the windows it falls back to, hold a summary or conclusion.

What would make answering them necessary:

- before the argument ranks firms or reports anywhere a reader sees it (The List, a rebuilt Compare);
- before a sentence-level change acts on P12's diagnosis;
- before any semantic tier ships in the browser;
- when a firm disputes its result;
- when two automated signals disagree on a document.

## First run: Parts C, D and F

Kept as the record the second run is read against. Its salience reader, its GRADE rule and its floor figures are superseded above; its predictions (P2, P3, P5, P8, P9) keep their readings.

Dec. 19, 2026. Engine 877d9b9 (corpus run) and 2f32b19 (the brief). Salience config 0760b79ab619. Numbers: `checks/reports/claim-unit-argument.json`, written by `scripts/argument-read.mjs` from the run's rows (gitignored, no text).

**Most documents do not produce 0 of N, but almost none hold.** 741 of 1,831 AEC documents (40.5%, interval 38.2% to 42.7%) have no key claim that holds. That is many, not most, so P9 is contradicted. Read the other way, by GRADE's rule that an argument is as strong as its weakest key claim, 97.0% of documents fall short. The corporate ladder is not what binds. On a ladder that counts a document's own disclosed method as evidence, the share at zero moves by a tenth of a point (narrow) or 1.6 points (wide). Key claims fail for two other reasons. The first is advice held to a study design the document does not have (2,595 of 5,045 failing key claims). The second is unsourced statements in measured terms. Two more findings matter as much as the headline. The salience reader found a summary or conclusion section in only 36.0% of documents, so the floor of three had to be filled from the ranking in 83.3% of them. And 86.5% of documents have exactly three key claims, which makes the share a coarse, four-valued measure. Until Kyle labels gold set 3, nobody knows whether the claims salience picks are the ones a reader would call the argument.

### What was built

- **Part C, salience** (`src/engine/claims/sections.js`, `salience.js`). A third section reader, read-only and read by salience alone, finds abstracts, executive summaries, highlights, key takeaways or findings, summaries, conclusions and closing summaries. It finds them as heading lines, at a line's start, or run in after a sentence in text with no line breaks; trackers A and B are untouched. Claims are ranked on position and claim function. Restatement only breaks ties. A figure or uncommon term from the title block also counts. Key claims score 4 or more, with a floor of 3 filled from the ranking and a cap of 12, and each gives its reason in words. Salience reads a projection of each statement (its index, text, function and sort) and nothing from the evidence stage. `check:salience` runs every benchmark with the evidence stage stubbed: the ranks come out identical, and the stub moved rungs in 13 of 16 documents.
- **Part D, claim evidence** (`claims/argument.js`). A claim's rung is its best statement's rung, its tier the strongest asserted statement's, and its overreach the largest of its statements'. Each claim is held to its ceiling through the engine's own detectMismatch at the judged posture. Prescriptive claims are judged on design alone (Gate 1). No sentence moves.
- **Part F, two outputs.** The first is the argument: how many key claims hold, and the weakest key claim, named, after GRADE (holds, one step short, two or more). The second is the background: the share of the other claims that do not hold, labeled context. The brief shows both in place of the 0–10 box. The sphere encodes the share that holds, with ParticleMark untouched, and the Method page explains both. The engine still computes the old score, unread by the brief, for The List's write path until Part G; the harness labels it legacy. The Compare page says firm comparison is being rebuilt. `docs/the-list.sql` has a version 4 block (the argument columns, with `score` made a legacy column), written and not run.
- **The counterfactual** (`checks/lib/disclosed-ladder.mjs`, harness only). It credits six disclosure items: a stated sample or instrument, named data with a date, data shown, stated scope, disclosed limits, and funding. Nothing routes to it.

### The invariant held

All 1,900 documents were run. For every one of the 455,806 judged sentences, tier and rung match 90fa8b3 exactly, and so do the flags. Of the 346,439 claims made of a single statement, none disagrees with its sentence's flag. All 35 checks and the build pass. None of the four hard stops was reached.

### 1. The argument's distribution, under both rules and both ladders, against the old score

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

### 2. By report type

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

### 3. Correlation with size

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

### 4. Key claims per document, the floor and the cap

Key claims per document: 3: 1584 · 4: 40 · 5: 24 · 6: 31 · 7: 26 · 8: 16 · 9: 13 · 10: 8 · 11: 6 · 12: 83 (median 3, mean 3.71). The floor of 3 binds in 1,525 documents (83.3%); 1,143 (62.4%) have no claim at the threshold at all, and 60.0% of all key claims are fill. The cap of 12 binds in 71 (3.9%). A summary or conclusion section was found in 659 documents (36.0%): conclusions 412, executive summary 220, summary 128, key takeaways or findings 71, abstract 59, highlights 10; 180 of the sections found were run in.

Claim function, as Kyle asked to have recorded (the classifier is unvalidated). In the claim set: other 70.1% · background 11.6% · recommendation 8.8% · interpretation 3.7% · own-result 3.1% · method 2.5%. Among key claims: recommendation 46.6% · other 25.8% · own-result 15.1% · interpretation 11.4% · background 1.2% · method 0.0%. It names a function for 29.9% of claim-set statements and says "other" for the rest.

How often key claims hold, by function: recommendation 17.9% of 3,160 · other 15.3% of 1,750 · own-result 72.6% of 1,025 · interpretation 16.4% of 772 · background 48.1% of 79 · method 100.0% of 1. Failing key claims: 2,049 on evidence alone ('other' 1,483, interpretation 501), 2,882 on design alone (advice 2,595, own results 244), 114 on both. Filled key claims hold more often than those at the threshold (28.1% against 22.1%).

### 5. Documents with 0 of N

741 of 1,831 (40.5%, [38.2%, 42.7%]). Not most. By number of key claims: 3, 43.3% of 1,584; 6 or more, 18.6% of 183. With three key claims each holding about 26% of the time, independence alone gives (1 - 0.26)^3 = 41%, so P9's outcome is close to arithmetic once the floor binds. For most documents to produce 0 of 3, the per-claim rate would have to fall under 21%. By rubric: corporate 44.7%, firm-research hybrid 31.7%, research 40.3%, general 51.8%.

Two sensitivities, from the key claims already chosen. Neither is a reading of any prediction. Leaving prescriptive key claims out of the count, 45.7% of the 1,423 documents with any other key claim have none that hold. Among the 306 documents with no filled key claim, 29.4% have none that hold, and 1.0% hold by GRADE.

### 6. Fixture A, Allen 2016 and Pew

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

### 7. The 45 documents that had too few claims for a score

22 of the 45 now have an argument (a claim set of three or more). The other 23 have fewer than three claims: 16 with none, 4 with one, 3 with two.

### Predictions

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

### The counterfactual: a document's own disclosed method as evidence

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

## Decision log

One line each: the decision, why, and what would reverse it.

### First run (Parts C, D and F)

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

### Second run (Part C repair and automated validation)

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

## Ratification table, Parts A to F and the repair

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

## Gaps found, sized

Logged, not fixed here.

15. **Salience rarely finds a position.** *Second run: partly closed. A heading is found in 41.3%, a fallback reads 57.8%, the floor binds in 52.0% and fill is 21.5% of key claims (gap 26).* 36.0% of documents have a detected summary or conclusion section; 62.4% have no claim at the threshold; the floor binds in 83.3%; 60.0% of key claims are fill. For about five documents in six, the argument rests at least partly on function, restatement and document order.
16. **Advice dominates the argument and fails on design.** Recommendations are 8.8% of claim-set statements but 46.6% of key claims; 82% of them do not hold, almost all on design (2,595), since a document with no study design cannot support advice. Whether advice in a document that reports no study faces the design ceiling is a rubric question at the sentence level, so it waits for a change set with its own baseline.
17. **The share is coarse.** *Second run: 64.9% of documents have exactly three key claims (was 86.5%); still coarse for most.* 86.5% of documents have exactly three key claims, so the share takes four values, and type comparisons by median are unstable (P8's interval spans 47 points). The GRADE rule's "holds" is almost all three-claim documents (54 of 55).
18. **The weakest-claim rule leans on length.** *Closed: GRADE dropped.* r = 0.09 between the steps short and ln(claims): more key claims, more chances for a weak one.
19. **Claim function mostly says "other".** "Other" is 70.1% of claim-set statements and 25.8% of key claims; the classifier names a function for 29.9%. Measured as Kyle asked; unvalidated.
20. **Text that still speaks of a score**: The List's view label ("Every report and its score"), the branch page's posture line ("never the score"), the footer's fine print and /legal, and the add form. They are for Part G, with the restamp; CLAUDE.md requires the fine print to match the code.
21. **Tables of contents without page numbers** open empty sections (Fixture A's). The size is unknown until gold set 3.
22. **checks/compare-browser.mjs** expects the tool, so it fails against the notice. It is a manual browser check, not part of `npm run check`.
23. **Disclosure items are document-level patterns.** "Limits" fires in 6.9% of documents; the engine has no reliable limitations reader, so the disclosed ladder under-credits disclosed limits.
24. **The title block is the first paragraph of 300 characters or fewer**, often a PDF's cover line. 207 key claims sit there, and 15% of them hold.

Second run:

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

Gaps 1 to 14, logged earlier, stand (`docs/claim-unit/log.md`). Gaps 1, 2 and 10 to 14 are the "evidence detection" change set after Gate 5.

## What to do next

1. **Decide P12's fix before the argument ranks anyone.** The claim-function classifier, and whether a document's own evidence can support an interpretation in a document that reports a study. It is sentence-level, so it needs its own change set and baseline after Gate 5. Re-read P12 on a draw stratified by publisher and design at the same time (gap 34).
2. **Decide advice in a document with no study** (section 7: a quarter of key-claim failures; counting it as holding halves 0 of N). Also sentence-level.
3. **Part G**: the restamp, the version 4 SQL, the text that still speaks of a score (gap 20), The List's write path, and the I4 limit in plain words on the Method page (decision 31). Do not merge `claim-unit` before Part G: the add form would write a score the brief no longer shows.
4. **Widen the announcements search** if salience in documents that mark nothing matters before a reading is possible: it is the only held-out signal there, and seven is too few (gap 28).
5. **The evidence-detection change set after Gate 5** (gaps 1, 2, 10 to 14).
6. **Rebuild firm comparison** only after item 1, within report type.
