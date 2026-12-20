# Given claims, Phase 1 (A–D, restricted F): completion report

Unattended run, Dec. 20, 2026, on branch `given-claims` (not merged, not pushed). Numbers and ids only: no claim text leaves the gitignored folders. The decisions, each with its alternative, are in `SESSION_LOG.md`; this report lists them in short.

## The headline

**Part A did not reach its recall bar, so every Part B–F output is stamped `RECALL BELOW THRESHOLD (0.76) — NOT INTERPRETABLE`.** No threshold from 0.10 to 0.50 joined 90% of the validation pairs; the best was 0.765 [0.687, 0.828] at 0.48 and 0.50. Parts B, C, D and F ran anyway on the clusters at 0.48, as the brief asks, and every file and section carries the stamp.

Three things a reader should know before opening any Part B–F figure:

1. **Most clusters fail the purity bar.** At 0.48, 15,388 of the 17,954 clusters reaching 3 documents (85.7%) fail predicate agreement at 0.60. Only 1,933 clusters pass both purity and stability. Together they hold 10,808 of the 358,929 ledger claims (3.0%).
2. **Prevalence mostly ranks one firm repeating itself.** All 20 of the most prevalent kept clusters take at least 80% of their documents from one firm, and 11 take all of them from one firm. Of all 1,933 kept clusters, 869 come from a single firm. No kept cluster spans more than 8 firms, and 14 span 5 or more.
3. **Hardly any cluster reaches a rung through a resolved link.** 1,833 of 1,933 kept clusters have none; 100 have some. The median citation rate is 0, so on the map "citation-high" means only that some member reaches a rung.

## Pins

| | |
|---|---|
| Engine | `evidence-detection` at `f7298d9`, baseline tag `given-claims-baseline` |
| Harness for the union fields | `6d90758` (A0's fields added to `claimEvidence` and the ledger writer) |
| Ledger tag | `gc-A0` (union, sentences, argument); announcements `gc-A0-press`; peer papers `gc-A0-peer` |
| Model | SPICED, `copenlu/spiced` revision `c32c33ade11aea83eab9e69f0683840a885f28d7`; content SHA-256 `d8736530df8bb4e164b64705e7dd60749f764e60bbe9f58cb6b0dc1dae13bcec` |
| Embeddings | 372,332 distinct texts; matrix SHA-256 `710cec370e88b863eb1eaf54de4e308f5ed6dfd206d579e11b0fe802b8b9c9e4` |
| Parser (predicate heads) | spaCy 3.8.4, `en_core_web_lg` 3.8.0, content SHA-256 `96d79f9c4819308d18d8f30b7d0da9a1f15c3e4b13b86f6e72b244935933c09c` |
| Linkage | 179,592 merges to 0.50, no inversions; merges SHA-256 `cef64dd8c1f5079fb0ebabfee33495ed40104812872e3c9cc6b19f3143b2de4e` |
| Seed | 20261220 (stability reruns: seeds 20261221–25 and bootstraps 1–5 drawn from it) |

**The relaxation of acceptance standard 1 (Kyle's decision).** The "shipped build" in this phase is a pinned commit that is neither merged nor pushed (`f7298d9`). This was allowed because nothing here is published or written to The List. Clustering also reads canonical claim text, not tiers or rungs.

**A0 invariant: held.** At both harness commits, all 1,900 documents and all 150 peer papers match `ed-P5` exactly (tier, rung and flag on every sentence). All 1,873 argument rows match, and every key claim's union rung equals its argument rung (7,445 of 7,445). So the tag `gc-A0` stands, and no part was cut back to key claims only.

## Ratification table

Every constant here is PROVISIONAL.

| Constant | Value | How chosen | Sweep or evidence |
|---|---|---|---|
| CLUSTER_DISTANCE | **0.48** | Swept from 0.10 to 0.50 in steps of 0.02. No value reached combined recall 0.90, so the rule took the value at maximum recall (0.765, tied at 0.48 and 0.50), the smaller of the two. | Table below; `checks/reports/given-claims/sweep-primary.json` |
| MIN_CLUSTER_SIZE | 3 documents | Stated default (no validation signal) | 17,954 clusters reach it at 0.48 |
| PREDICATE_AGREEMENT_MIN | 0.60 | Stated default; a criterion of the sweep, not swept | The pass rate falls below 0.60 at 0.32 and is 0.143 at 0.48 |
| STABILITY_MIN | 0.70 | Stated default; 5 seeds and 5 bootstrap resamples | 2,279 of 17,954 clusters fall below it; `stability.json` |
| MIN_STRATUM_N | 10 documents a side | Stated default | No cluster meets it |
| DATED_SHARE_MIN | 0.50 | Stated default | Only white papers fall below it (0.2015) and leave the year view |

Parameters this run added (the brief set no value for them). Each is recorded in the scripts.

| Parameter | Value | Why |
|---|---|---|
| Nearest neighbours a text, kNN distance cap | 40 within 0.50 | Linkage is exact over these candidate pairs. At 0.48, 15.4% of texts have all 40 neighbours inside the cut, so a few real merges may be missing there (see the saturation column in the sweep table). |
| Stability pairs per cluster | 300 at most, seeded | Keeps the count bounded on large clusters |
| Rate floor | No rate printed over 11 documents or fewer; counts always printed | Keeps tiny strata from reading as rates |
| Publisher resolution | At least 3 classified rows that agree 80% (host first, then firm) | Resolves 302 of the 428 unknown rows |
| Excerpt cap (EH-Conference-Pilot-0.2) | 12 words a label, 25 words a source document | As The Record applies the policy; labels kept private |

### The CLUSTER_DISTANCE sweep

Recall at each threshold for the two validation sets, abstract-aec (48 pairs) and press (88 pairs). Combined is the two pooled (136 pairs); the near-duplicate set (81,769 pairs) is the pipeline check. The pairwise ceiling is the share of abstract-aec pairs whose own distance is within the threshold. Saturation is the share of texts whose 40th neighbour is within the threshold.

| t | abstract-aec | press | combined [95% CI] | near-dup | clusters ≥3 docs | predicate pass rate | pairwise ceiling, abstract-aec | saturation |
|---|---|---|---|---|---|---|---|---|
| 0.10 | 0.021 | 0.477 | 0.316 [0.244, 0.399] | 0.9998 | 2,937 | 0.963 | 0.021 | 0.0000 |
| 0.12 | 0.062 | 0.511 | 0.353 [0.278, 0.436] | 0.9998 | 3,002 | 0.957 | 0.062 | 0.0000 |
| 0.14 | 0.083 | 0.534 | 0.375 [0.298, 0.459] | 0.9998 | 3,087 | 0.942 | 0.083 | 0.0001 |
| 0.16 | 0.146 | 0.545 | 0.404 [0.326, 0.488] | 0.9998 | 3,177 | 0.925 | 0.146 | 0.0002 |
| 0.18 | 0.146 | 0.591 | 0.434 [0.353, 0.518] | 0.9998 | 3,269 | 0.903 | 0.146 | 0.0003 |
| 0.20 | 0.208 | 0.625 | 0.478 [0.396, 0.561] | 0.9998 | 3,373 | 0.877 | 0.208 | 0.0003 |
| 0.22 | 0.250 | 0.648 | 0.507 [0.424, 0.590] | 0.9998 | 3,512 | 0.841 | 0.250 | 0.0004 |
| 0.24 | 0.333 | 0.659 | 0.544 [0.460, 0.625] | 0.9998 | 3,740 | 0.794 | 0.354 | 0.0005 |
| 0.26 | 0.375 | 0.693 | 0.581 [0.497, 0.660] | 0.9998 | 3,999 | 0.750 | 0.396 | 0.0006 |
| 0.28 | 0.417 | 0.739 | 0.625 [0.541, 0.702] | 0.9998 | 4,365 | 0.687 | 0.417 | 0.0008 |
| 0.30 | 0.417 | 0.784 | 0.654 [0.571, 0.729] | 0.9998 | 4,851 | 0.621 | 0.438 | 0.0014 |
| 0.32 | 0.417 | 0.784 | 0.654 [0.571, 0.729] | 0.9998 | 5,421 | 0.552 | 0.479 | 0.0024 |
| 0.34 | 0.458 | 0.807 | 0.684 [0.602, 0.756] | 0.9998 | 6,214 | 0.482 | 0.521 | 0.0041 |
| 0.36 | 0.500 | 0.830 | 0.713 [0.632, 0.783] | 0.9998 | 7,270 | 0.410 | 0.583 | 0.0071 |
| 0.38 | 0.500 | 0.841 | 0.721 [0.640, 0.789] | 0.9998 | 8,582 | 0.345 | 0.646 | 0.0124 |
| 0.40 | 0.542 | 0.852 | 0.743 [0.663, 0.809] | 0.9998 | 10,079 | 0.290 | 0.708 | 0.0219 |
| 0.42 | 0.583 | 0.852 | 0.757 [0.679, 0.822] | 0.9998 | 11,807 | 0.243 | 0.771 | 0.0377 |
| 0.44 | 0.583 | 0.852 | 0.757 [0.679, 0.822] | 0.9998 | 13,674 | 0.204 | 0.792 | 0.0622 |
| 0.46 | 0.583 | 0.852 | 0.757 [0.679, 0.822] | 0.9998 | 15,757 | 0.171 | 0.792 | 0.0992 |
| **0.48** | 0.604 | 0.852 | **0.765 [0.687, 0.828]** | 0.9998 | 17,954 | 0.143 | 0.833 | 0.1535 |
| 0.50 | 0.604 | 0.852 | 0.765 [0.687, 0.828] | 0.9998 | 20,004 | 0.120 | 0.833 | 0.2251 |

## Recall at 0.48, by validation set

All intervals are 95% Wilson intervals.

| Set | Pairs | Joined | Recall [95% CI] | Role |
|---|---|---|---|---|
| abstract-aec (P14 abstract–body pairs in AEC documents) | 48 | 29 | 0.604 [0.463, 0.730] | threshold test |
| press (7 announcements, aligned to their reports) | 88 | 75 | 0.852 [0.764, 0.912] | threshold test, primary reading |
| press, by announcement (at least half its pairs joined) | 7 | 7 | 1.0 [0.646, 1.0] | threshold test, secondary reading |
| combined (abstract-aec and press, pooled) | 136 | 104 | 0.765 [0.687, 0.828] | the selection rule's figure |
| combined without verbatim pairs (27 press pairs repeat the report's sentence word for word) | 109 | 77 | 0.706 [0.615, 0.784] | diagnostic, secondary |
| near-duplicates (shared sentences across reports) | 81,769 | 81,754 | 0.9998 [0.9997, 0.9999] | pipeline check, apart |
| abstract-peer (peer papers' abstract–body pairs) | 220 | n/a | 0.796 within 0.48, pair by pair | not clustered; a pairwise guide only |

**Where the shortfall comes from.** Even pair by pair, SPICED puts 8 of the 48 abstract-aec pairs beyond 0.50 (median distance 0.338), so no threshold in the grid could join every pair. Of the pairs that sit within 0.48 of each other, clustering joins 29 of 40, because average linkage pulls the two statements into different clusters.

## Predictions against outcomes

These were written before any computation. Results stand as computed (rule 6), under the stamp.

| # | Prediction | Outcome | Numbers |
|---|---|---|---|
| 1 | The prevalence-to-citation correlation is negative | **Missed** under every reading | Spearman ρ, resolved 0.084 [0.038, 0.129] (primary); proximity 0.032 [−0.014, 0.078]. Independent reach: 0.090 and 0.018. Firm-or-vendor documents only: 0.020 [−0.026, 0.066] and 0.048 [0.001, 0.094]. Prevalence counted in firms: 0.033 and 0.079. Bootstrap intervals agree. 1,833 of 1,933 clusters tie at zero resolved reach. |
| 2 | The most prevalent clusters are dominated by firm-or-vendor documents | **Held as stated, weakly** | Top 20 by documents: 0.959 of document incidences are firm-or-vendor, against 0.873 in the whole ledger. Top 20 by firms (secondary): 0.918. All 20 of the document top 20 draw at least 80% of their documents from one firm, so the dominance is single firms' repeated text more than the class as a whole. |
| 3 | Press recall is below abstract-body recall | **Missed** | Press 0.852 [0.764, 0.912] against abstract-aec 0.604 [0.463, 0.730]. Without the 27 verbatim press pairs, press is 0.787: still above. |
| 4 | A majority of surviving clusters fail predicate agreement at 0.60 on the first pass | **Held** | Of the clusters reaching 3 documents: 15,388 of 17,954 fail (0.857; primary). Of those that also pass stability: 13,742 of 15,675 (0.877; secondary). |

## Parts B–F in brief (all stamped NOT INTERPRETABLE)

Full outputs: `checks/reports/given-claims/parts-bcdf.json` (summary), `clusters.json` (each kept cluster: documents, firms, texts, spread, prevalence by stratum, Part C columns, Part F counts, medoid hash), `map-resolved.svg`, `map-proximity.svg`. The private files are in gitignored `checks/data/given-claims/`: `labels.json` (each medoid's own words, capped) and `members.json` (each cluster's claims and texts).

- **B, prevalence.** Kept clusters span 3 to 104 documents (median 3, quartiles 3 and 4); 144 reach 10 documents and 6 reach 50. Documents holding at least one claim in a kept cluster: firm-or-vendor 1,291 of 1,582 (0.816 [0.796, 0.834]); nonprofit research 66 of 73 (0.904 [0.815, 0.953]); trade press 17 of 20 (0.85); unknown 88 of 126 (0.698). The year view covers 1,307 dated documents (white papers excluded at 20.2% dated). Every date is `source_unknown`.
- **C, citation rate.** Resolved-linked and proximity-linked reported separately, never pooled. Member-weighted reach: resolved 0.036, proximity 0.038, own study 0.049, unresolved marker 0.024, keyword only 0.021, speaker 0.002. Clusters with any reach: resolved 100, proximity 182, own study 224.
- **D, the map.** Clusters per region, split at the medians (resolved / proximity):

  | Region | Resolved | Proximity |
  |---|---|---|
  | High prevalence, citation-high | 51 | 76 |
  | High prevalence, citation-low | 669 | 644 |
  | Low prevalence, citation-high | 49 | 106 |
  | Low prevalence, citation-low | 1,164 | 1,107 |

  The high-prevalence, low-citation region is left unnamed. Spearman results are in prediction 1 above.
- **F, firm-or-vendor against nonprofit research.** UNDERPOWERED, as the output itself says. The comparison is 1,582 firm-or-vendor documents against 73 nonprofit (302 unknown rows resolved; 126 still unknown, 7.07% of the comparison set, so not printed beside each result).
  - Primary reading, per cluster with 10 documents a side: **no cluster qualifies, so nothing is compared**.
  - Secondary reading, pooled document-cluster incidences: descriptive only, and the intervals are too narrow because incidences within one document are not independent. Share reaching a rung, firm-or-vendor against nonprofit: resolved 0.034 (276 of 8,090) and 0.015 (9 of 614); proximity 0.037 and 0.064; own study 0.057 and 0.033.

## Acceptance standards

- **1:** relaxed, as recorded under Pins.
- **2, no generative model in the decision path:** SPICED is a bi-encoder and spaCy is a dependency parser; neither generates text.
- **3, no hand-labeling:** none.
- **4, deterministic replay with a recorded seed:** the sweep, stability, Parts B–F and the diagnostics each rerun byte-identical under a different `PYTHONHASHSEED`. The linkage replays to the same merges hash (checked separately; see the session log). The kNN rounds similarities to 6 decimals and breaks ties by index.
- **5, excerpt policy EH-Conference-Pilot-0.2:** labels are capped at 12 words, with 25 words a source document in all, and stay in gitignored files.
- **6, no new scoring:** `analyze.js` does not pass the ladder, so the engine's result is unchanged. `npm run check` passes all 35 checks on the branch. The scoring engine, `linkEvidence.js`, the rubric ceiling tables, the conference module and The List's read and write path are untouched.

## Decisions taken, each with its alternative

Details are in `SESSION_LOG.md`.

- **A0: the union is computed in the harness**, through `claimEvidence`'s optional `ladder`, not in `analyze.js`. Alternative: pass the ladder from analyze, which changes every result object.
- **A0: "independent" takes the narrow reading** (rule 4). Alternative: independent unless the target names the publisher.
- **A0: unresolved markers, speakers and keyword-only rungs get their own columns.** Alternative: count unresolved markers as resolved, which claims more.
- **A: only claims of the `claim` sort are clustered.** Prescriptive claims are exempt from the evidence ceiling. Alternative: cluster both sorts and split at report time.
- **A: a point is a distinct canonical text; counts are over claims.** Alternative: one point per claim, which lets templated repeats dominate the averages.
- **A: exact average linkage over a 40-neighbour candidate graph**, checked against SciPy. Alternatives: scikit-learn's connectivity-constrained linkage (averages only the sampled edges); the full matrix (infeasible).
- **A: combined recall pools abstract-aec and press, with abstract-peer apart.** Alternative: pool all three; SPICED's science training would likely flatter the peer pairs.
- **A: press recall is read over pairs (primary) and over announcements (secondary).**
- **A: predicate agreement is counted over distinct texts, not claims** (stricter). Alternative: count over claims.
- **A: when recall never reaches 0.90, the smaller of the tied maximum-recall thresholds is taken**, as the brief's rule says.
- **A: the peer population was not clustered**; its pairs are reported pair by pair. Alternative: cluster ledger plus peer and read recall there.
- **A: stability is the share of a cluster's member pairs still joined in each rerun.** Alternative: Jaccard of the best-matching cluster.
- **B: the primary publisher class resolves unknowns from host and firm; the engine's own class is the secondary column.** Alternative: engine labels only.
- **B: no rate is printed over 11 documents or fewer.** Alternative: print every rate.
- **D: regions split at the medians**, and the output notes that citation-high means any reach. Alternative: split at fixed values (none given).
- **D: prediction 2 is read on the top 20 clusters by documents, against the ledger's base rate**; the top 20 by firms is the secondary. Alternative: top decile.
- **F: per cluster is the primary reading; pooled incidences are the secondary**, descriptive and never pooled with the primary.

## Gaps logged, not fixed

- **Premise structure (claim-unit gap 5):** no claim knows which other claims it rests on. Parts E, G and H stay out of scope, and the position tree was not used in its place.
- **Part G's severity mechanism:** not built.
- **Date source:** every date is `source_unknown`; none was added.
- **`roles.form` is empty on more than half the rows** (from the Step 0 inventory); this run did not use it.
- **Single-firm clusters:** a cluster drawn from one firm's reports is that firm's template, not a claim taken as given across the field. No rule in the brief separates them, so they are reported, with the firm count beside every cluster.

## What a person still has to read

1. **The misses in the validation sets:** the 19 abstract-aec pairs and 13 press pairs not joined at 0.48. Are these SPICED distances, or pairs the aligner matched wrongly? This decides whether 0.90 was reachable at all with this model.
2. **The labels of the 20 most prevalent kept clusters and of the 100 with any resolved reach** (`checks/data/given-claims/labels.json`). Are the top clusters boilerplate (contact lines, disclaimers, a firm's standard paragraph), and are the cited ones real claims?
3. **A sample of kept clusters against their predicate heads.** Does agreement at 0.60 mean "the same claim"? The head is a weak proxy, and 85.7% of clusters fail it.
4. **The 126 rows whose publisher class is still unknown.**
5. **A decision for Kyle:** should prevalence count documents (the brief's measure, primary here) or firms? 869 of the 1,933 kept clusters come from one firm. Under the firm reading, no kept cluster spans more than 8 firms.
