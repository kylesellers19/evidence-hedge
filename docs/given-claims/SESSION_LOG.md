# Given claims, Phase 1 (A–D, restricted F): session log

Unattended run, Dec. 20, 2026. Read this first after a context compaction.

## Pins

- **Engine:** branch `evidence-detection` at `f7298d9` (no engine file differs from `cfcf867`, the build of run `ed-P5`; `f7298d9` adds only the write-up and one harness script). Baseline tag `given-claims-baseline` = `f7298d9`. Branch `given-claims`, worktree `.claude/worktrees/given-claims`.
- **Relaxation of acceptance standard 1 (Kyle's decision, recorded):** the "shipped build" is this pinned, unmerged, unpushed commit. Allowed for this phase because nothing here is published or written to The List, and clustering reads canonical claim text, not tiers, rungs or weights.
- **Model:** SPICED, `copenlu/spiced` at revision `c32c33ade11aea83eab9e69f0683840a885f28d7`, run from the research repo's `envs/spiced` (CPU, one thread, deterministic algorithms). Content hash: recorded in every output once computed.
- **Seed:** 20261220, for every resample and permutation in this phase.
- **Ledger tag:** `gc-A0`, written at harness commit `6d90758` (= `f7298d9` plus A0's added fields; first written at `1fd02bf`, rerun to split the citation count, with the invariant checked both times). Corpus `union-gc-A0`, `sentences-gc-A0`, `argument-gc-A0`; announcements `gc-A0-press`; peer papers `gc-A0-peer`. All in gitignored `checks/data/audit/`.
- **Untouched:** the claim-unit worktree carries another session's uncommitted brief edits (`analyze.js`, `claims/argument.js`, `types.js`, modified 13:39 Dec. 20). This run never reads or writes that worktree; it branches from the clean commit.

## Predictions (written before any Phase 1 computation)

1. The prevalence-to-citation correlation (Spearman, across clusters) is negative.
2. The most prevalent clusters are dominated by firm-or-vendor documents.
3. Recall on the press-announcement pairs is below recall on the abstract-body pairs.
4. A majority of surviving clusters fail predicate agreement at 0.60 on the first pass.

## Standing rules (from the brief)

Halt a part, never the session; sweep a constant where a signal exists, else the stated default; two readings means both, one named primary, never pooled; ambiguity resolves to the reading that claims less; no merge, push, deploy or List write; no scoring constant retuned.

## Where I am

- [x] A0 evidence union for every claim: invariant held (below)
- [x] A clustering: recall below 0.90 (case 3), CLUSTER_DISTANCE 0.48; 1,933 of 17,954 clusters kept
- [x] B prevalence (stamped NOT INTERPRETABLE)
- [x] C citation rate (stamped)
- [x] D map (stamped)
- [x] F restricted comparison (stamped; underpowered; no cluster has 10 documents on each side)
- [x] completion report: `docs/given-claims/COMPLETION_REPORT.md`

## Decisions

(Each with its alternative, appended as taken.)

### A0

- **Invariant: held, nothing discarded.** `--compare ed-P5,gc-A0`: 1,900 of 1,900 documents identical (455,806 sentences: tier, rung and flag). Argument rows (engine field aside): 1,873 of 1,873 identical to `argument-ed-P5`. Peer papers: 150 of 150 identical to `ed-P5-peer`, argument rows 150 of 150. Every key claim's union rung equals its argument row's rung (7,445 of 7,445). The new ledger tag `gc-A0` is used.
- **The union is computed in the harness, not in analyze** (`claimEvidence` gains an optional `ladder`; analyze does not pass it, so the engine's result object is unchanged). Alternative: pass the ladder from analyze, which touches `analyze.js` and adds a field to every result.
- **What produced a rung.** Reconstructed from each statement's links (type of token each link handed grading) against its rung's own match list; a rung reached by the rung's words with no link is `keyword`; a token with no link (an "et al." phrase, a rule citation) is `other` (1,325 of 394,511 claims). Alternative: record the token list inside `analyze.js` (touches the engine).
- **Unresolved markers get their own column**, as do speakers and keyword-only rungs; none is counted as resolved or as proximity. Alternative (claims more): count an unresolved marker as resolved.
- **Independent, the narrow reading** (rule 4): no link from a statement attributed to the document's own prior or current work, no own-site URL, no reference, note, caption or anchor naming the publisher, no first-person source caption, no speaker (claim-unit gap 3), never the own study. Alternative: independent unless the target names the publisher.
- **Rerun at `6d90758`** to add per-class citation counts (resolved, unresolved, own-site): invariant held again (1,900 and 150 documents identical to ed-P5, argument rows identical), the exported claim text byte-identical, and the first 24 union fields unchanged on all 396,204 claims.
- Producers over the 1,813 ledger rows' 394,511 claims: none 339,376; unresolved marker 12,522; proximity 11,889; own result 11,195; keyword 5,404; source caption 4,244; resolved reference 2,533; own-study link 2,282; speaker 1,656; other 1,325; note 511; in-document reference 499, figure 321, restatement 243; URL 286; DOI 181; own-site URL 44.

### A

- **Only claims sorted `claim` are clustered** (358,929 ledger claims, 334,267 distinct texts). Prescriptive claims are exempt from the evidence ceiling (claim-unit Gate 1), so their citation rate means something else; they are out of Phase 1. Alternative: cluster both sorts and split at report time.
- **A point is a distinct canonical text**, not a claim. Identical texts embed identically and would always share a cluster; as separate points, one firm's templated repeats would weigh every average linkage they touch. Members, documents and rates are counted over claims. Alternative: one point per claim.
- **Exact average linkage over a candidate graph.** Mean cosine distance between clusters is computed from member-vector sums, exact over every member pair; candidate pairs are each text's 40 nearest neighbours within 0.50 (brute force, every pair scored). Checked against SciPy's exact average linkage on synthetic data: merge distances agree to 6e-8, clusters identical (ARI 1.0) at every cut, with the full graph and with 40 neighbours. Alternatives: scikit-learn's connectivity-constrained linkage (averages only the sampled edges, which lets clusters chain, and needs about 30 GB here); exact linkage on the full matrix (334,000² distances, infeasible).
- **Population.** Primary: ledger plus the 7 announcements (204 texts; needed in the population to test the press pairs). Peer papers were planned as a second population (ledger plus peer) for the peer validation set only; in the end they were not clustered (see the sweep section).
- **Validation sets** (`scripts/given-claims/validation.py`). A pair inside one claim is joined by identity already: counted apart, never a hit. abstract-aec: 100 P14 pairs in AEC documents, 97 matched to gc-A0 claims, 48 testable (36 inside one claim, 13 not both `claim`). press: P14's aligner run between each announcement and its report: 98 pairs, 88 testable (NBBJ 29, AECOM 27, Currie & Brown 16, Sweco 12, Jacobs 6, Mortenson 4 and 4). abstract-peer: 415 matched, 220 testable. neardup (pipeline check): 810 report pairs, 81,769 shared-sentence claim pairs, 81,740 of them with the same canonical text.
- **Combined recall = abstract-aec and press pooled; abstract-peer is reported apart.** SPICED was trained on science findings, so the peer pairs would likely raise recall on a population that is not the ledger's (rule 4). Alternative: pool all three.
- **Press recall, two readings** (rule 3): primary, over statement pairs (88); secondary, over the 7 announcements (an announcement counts when at least half its pairs co-cluster).
- **Predicate head** by spaCy 3.8.4 `en_core_web_lg` 3.8.0 (a statistical dependency parser, not generative; already installed in the research repo's `envs/unscientify`): the first sentence's ROOT lemma; a copula takes its complement (`be:problem`); a non-verb ROOT is `frag:<lemma>`. Agreement is the modal head's share of a cluster's **distinct texts** (stricter than counting claims, where templated repeats agree with themselves). Alternative: over claims.
- **The selection rule's "pass rate"** read as the share of clusters reaching MIN_CLUSTER_SIZE that pass predicate agreement. If recall reaches 0.90 but no threshold also passes 0.60, the smallest threshold reaching recall is taken (it keeps the most purity) and outputs say so; impure clusters are excluded from B–F either way.
- **Embeddings:** 372,332 distinct texts (ledger 334,267; press 204; peer 37,893), 8 shards, about 39 minutes. Model content SHA-256 `d8736530df8bb4e164b64705e7dd60749f764e60bbe9f58cb6b0dc1dae13bcec` (12 files of copenlu/spiced at c32c33a); embedding matrix SHA-256 `710cec37…`, in `data/givenclaims/emb-meta.json`.
- **Predicate heads:** 372,332 parsed in 866 s; en_core_web_lg content SHA-256 `96d79f9c…`; heads SHA-256 `1bb3d3d8…` (`data/givenclaims/heads-meta.json`).
- **Excerpt cap** for the extractive labels (EH-Conference-Pilot-0.2 as The Record applies it): 12 words a label, 25 words a source document in all; labels live only in gitignored `checks/data/given-claims/`.

### A: the sweep (run Dec. 20)

Candidate graph: 334,444 points, 5,437,263 edges within 0.50; 299,405 points have at least one candidate; 75,297 (22.5%) have all 40 neighbours within 0.50. Linkage: 179,592 merges to 0.50, no inversions, 431 s, merges SHA-256 `cef64dd8…`.

| t | abstract-aec (48) | press (88) | combined (136) [95% CI] | near-dup (81,769) | clusters ≥3 docs | predicate pass rate | largest (texts) | pairwise ceiling, abstract-aec | saturation |
|---|---|---|---|---|---|---|---|---|---|
| 0.10 | 0.021 | 0.477 | 0.316 [0.244, 0.399] | 0.9998 | 2,937 | 0.963 | 26 | 0.021 | 0.0000 |
| 0.12 | 0.062 | 0.511 | 0.353 [0.278, 0.436] | 0.9998 | 3,002 | 0.957 | 29 | 0.062 | 0.0000 |
| 0.14 | 0.083 | 0.534 | 0.375 [0.298, 0.459] | 0.9998 | 3,087 | 0.942 | 39 | 0.083 | 0.0001 |
| 0.16 | 0.146 | 0.545 | 0.404 [0.326, 0.488] | 0.9998 | 3,177 | 0.925 | 44 | 0.146 | 0.0002 |
| 0.18 | 0.146 | 0.591 | 0.434 [0.353, 0.518] | 0.9998 | 3,269 | 0.903 | 47 | 0.146 | 0.0003 |
| 0.20 | 0.208 | 0.625 | 0.478 [0.396, 0.561] | 0.9998 | 3,373 | 0.877 | 54 | 0.208 | 0.0003 |
| 0.22 | 0.250 | 0.648 | 0.507 [0.424, 0.590] | 0.9998 | 3,512 | 0.841 | 62 | 0.250 | 0.0004 |
| 0.24 | 0.333 | 0.659 | 0.544 [0.460, 0.625] | 0.9998 | 3,740 | 0.794 | 72 | 0.354 | 0.0005 |
| 0.26 | 0.375 | 0.693 | 0.581 [0.497, 0.660] | 0.9998 | 3,999 | 0.750 | 82 | 0.396 | 0.0006 |
| 0.28 | 0.417 | 0.739 | 0.625 [0.541, 0.702] | 0.9998 | 4,365 | 0.687 | 83 | 0.417 | 0.0008 |
| 0.30 | 0.417 | 0.784 | 0.654 [0.571, 0.729] | 0.9998 | 4,851 | 0.621 | 87 | 0.438 | 0.0014 |
| 0.32 | 0.417 | 0.784 | 0.654 [0.571, 0.729] | 0.9998 | 5,421 | 0.552 | 94 | 0.479 | 0.0024 |
| 0.34 | 0.458 | 0.807 | 0.684 [0.602, 0.756] | 0.9998 | 6,214 | 0.482 | 94 | 0.521 | 0.0041 |
| 0.36 | 0.500 | 0.830 | 0.713 [0.632, 0.783] | 0.9998 | 7,270 | 0.410 | 94 | 0.583 | 0.0071 |
| 0.38 | 0.500 | 0.841 | 0.721 [0.640, 0.789] | 0.9998 | 8,582 | 0.345 | 94 | 0.646 | 0.0124 |
| 0.40 | 0.542 | 0.852 | 0.743 [0.663, 0.809] | 0.9998 | 10,079 | 0.290 | 98 | 0.708 | 0.0219 |
| 0.42 | 0.583 | 0.852 | 0.757 [0.679, 0.822] | 0.9998 | 11,807 | 0.243 | 106 | 0.771 | 0.0377 |
| 0.44 | 0.583 | 0.852 | 0.757 [0.679, 0.822] | 0.9998 | 13,674 | 0.204 | 168 | 0.792 | 0.0622 |
| 0.46 | 0.583 | 0.852 | 0.757 [0.679, 0.822] | 0.9998 | 15,757 | 0.171 | 185 | 0.792 | 0.0992 |
| 0.48 | 0.604 | 0.852 | 0.765 [0.687, 0.828] | 0.9998 | 17,954 | 0.143 | 210 | 0.833 | 0.1535 |
| 0.50 | 0.604 | 0.852 | 0.765 [0.687, 0.828] | 0.9998 | 20,004 | 0.120 | 283 | 0.833 | 0.2251 |

- **No threshold reaches 0.90 combined recall.** Maximum 0.765 [0.686, 0.828] at 0.48 and 0.50; the rule takes the smallest, **CLUSTER_DISTANCE = 0.48**, and every Part B–F output carries `RECALL BELOW THRESHOLD (0.76) — NOT INTERPRETABLE`. Outputs are produced anyway, as the brief asks.
- **Predicate pass rate at 0.48: 0.143** (2,566 of 17,954 clusters reaching 3 documents). It falls below 0.60 at 0.32, where recall is 0.654.
- **The near-duplicate pipeline check passes** (0.9998 from 0.10 up): 81,740 of its 81,769 pairs share a canonical text, so it tests the pipeline, not the threshold (labelled so).
- **Verbatim copies in the press set** (diagnostic, rule 3): 27 of the 88 press pairs share a canonical text (the announcement repeats the report's sentence). Without them, press recall at 0.48 is 0.787 (61 pairs) and combined 0.706 [0.615, 0.784], also peaking at 0.48. Primary: the brief's combined figure; secondary: without verbatim pairs. Neither reaches 0.90, and the chosen threshold is the same under both.
- **Where the shortfall comes from** (diagnostic): pair by pair, SPICED puts 8 of the 48 abstract-aec pairs (17%) beyond 0.50 (median distance 0.338); at 0.48 the pairwise ceiling is 0.833 and clustering reaches 0.604, so average linkage loses about 23 points by absorbing the two statements into different clusters. Peer papers' pairs, pairwise only: median 0.314, 0.796 within 0.48 (SPICED's training domain does not help much).
- **The peer population was not clustered** (a second 30-minute search and linkage). Its pairs are reported pairwise only, as a separate labelled set. Alternative: cluster ledger plus peer and read recall there.
- **Press, second reading:** all 7 announcements have at least half their pairs joined at 0.48 (7 of 7, Wilson [0.646, 1.0]).

### A: purity and stability (run Dec. 20)

Ten reruns at 0.48: five tie-order seeds (20261221–25) and five document bootstraps; no inversions in any. Of the 17,954 clusters reaching 3 documents: 15,388 fail predicate agreement at 0.60, 2,279 fail stability at 0.70 (1,646 fail both); 16,021 (89.2%) excluded and counted, never merged; **1,933 kept**. Stability quartiles: overall 0.29 / 0.78 / 0.88 / 1.0 / 1.0; over the seeds the median is 1.0, over the bootstraps 0.70 (the resamples, not the tie order, move clusters). Purity median 0.33.

- **Stability measure:** up to 300 member pairs per cluster (seeded), the share still joined in each rerun where both texts are present, averaged over reruns. Alternative: Jaccard of the best-matching cluster (penalises a cluster for growing in a rerun).

### B, C, D, F (run Dec. 20)

All four carry `RECALL BELOW THRESHOLD (0.76) — NOT INTERPRETABLE` in every output file and part.

- **Publisher class, two columns:** primary `class` resolves the engine's 428 unknown rows from source host (295) and collection firm (7) where at least 3 classified rows agree 80%; 126 stay unknown. Secondary `classEngine` keeps the engine's labels. Alternative: engine labels only (claims less about class, but leaves 24% unknown).
- **Year view:** dates from the ledger's `published` field (1,360 dated; every one `source_unknown`). White papers are dated in 20.2% of rows and leave the year view (their share printed); 1,307 documents remain.
- **A rate over eleven documents or fewer is not printed as a rate** (counts are). Added by this run; alternative: print every rate.
- **Part C columns:** reach (share of member claims with any rung through that link class), independent reach, median citations of that class, single-citation-only (exactly one citation of the class and no rung through any other class); resolved and proximity apart; own study, unresolved marker, speaker and keyword-only in their own columns. 100 of 1,933 kept clusters have any resolved reach, 182 any proximity reach, 224 any own-study reach.
- **Part D:** x = share of the 1,813 documents, y = resolved reach (primary) or proximity reach (secondary). Regions split at the medians; the median citation rate is 0, so citation-high means any member reaches. Spearman ρ, resolved 0.084 [0.038, 0.129], proximity 0.032 [−0.014, 0.078] (Fisher–Fieller; bootstrap intervals beside). Secondary readings: within firm-or-vendor documents only; prevalence counted in firms. None negative.
- **Single-firm clusters:** 869 of the 1,933 kept clusters draw every document from one firm; all 20 of the most prevalent draw at least 80% from one firm (11 entirely). Prevalence by document mostly ranks firms' repeated text. Reported, not corrected (no rule asks for it); the firm-frequency reading is the secondary.
- **Part F:** 1,582 firm-or-vendor against 73 nonprofit (126 unknown, 7.07% of the comparison set, under the 10% line). Primary, per cluster with 10 documents a side: 0 of 1,933 clusters qualify, so nothing is compared. Secondary, pooled document-cluster incidences: descriptive only, interval too narrow (incidences within a document are not independent).
- **Replay:** Parts B–F, the sweep, stability and the diagnostics each rerun byte-identical under a different PYTHONHASHSEED (the first Parts run was not: counter key order followed set order; sorted).
- **Linkage replay:** a second full run of the primary linkage gave the same merges SHA-256 (`cef64dd8…`).
