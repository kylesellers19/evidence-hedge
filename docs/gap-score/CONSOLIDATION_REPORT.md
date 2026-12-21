# Selection, confound and consolidation: completion report

Branch `gap-score`, from `cbe96ee` (tag `consolidation-baseline`). Nothing is pushed. This is the second change set on the gap score. Its decisions (C1 to C11), predictions and Part G are in `SESSION_LOG.md`, section C.

**Dec. 21 update:** the report files now read run gs-F1 (Fixture A's fix). No headline figure moved, but three of P2b's step shares are lower on today's labels; the section at the end has both. Every figure here is computed from run gs-D's recorded rows by `scripts/consolidation-read.mjs`, with bootstrap seed 20261220. Nothing re-ran the corpus, nothing is modeled, weighted or imputed, and no constant from the first change set moved. The report file, `checks/reports/gap-score/consolidation.json`, holds counts only and no document ids.

Kyle asked for every step to run while he was away (C1). Two stop gates tripped. Each is recorded below, and nothing was adjusted to clear either.

## Gates

| Gate | Result |
|---|---|
| 1. The unscoreable are a particular kind, and more than half the headline figures fall outside their reportable width | **TRIPPED.** They are a particular kind by document type, and 7 of the 13 headline figures are withheld. |
| 2. Length alone comes within NULL_MARGIN of every candidate | Not tripped. It comes within the margin of three of the four: the worst gap, the median and the argument share. |
| 3. The pre-run fix (D23) affects a figure other than the undetermined share | **TRIPPED** on the primary reading. The fix moved 249 documents out of the scored set, and every figure on that set moved with them. On the secondary reading no figure in the report carries the bug. Before-and-after values are below. |
| 4. Cherry-picking Part A conflicts in a file that computes a score | Not tripped. The conflicts were in imports, a check and a target file. |

## Ratification table

| Constant or decision | Provisional value | What it decides | How chosen |
|---|---|---|---|
| BOUND_WIDTH_UNREPORTABLE | 0.20 of the figure's scale | When a figure is withheld rather than caveated | Set before the bounds were computed (C2). There is no validation signal, so nothing was swept. The withheld count at 0.10 (8) and 0.30 (4) is information only. |
| NULL_MARGIN | 0.05 AUC | When a candidate cannot be told from length | About the half-width of the worst-gap AUC's bootstrap interval, set before length was read (C3). The paired bootstrap is the second reading. |
| Headline wording with the median | "the median key claim" | How the median key claim reads on the headline's line | **Chosen** on Kyle's instruction to decide (C12), over `half`, `typical` and `count`; renders below |
| "A particular kind" (Part B's call) | Any category with 30 or more documents more than 15 points from the corpus's unscoreable share, or medians of either length more than a quarter apart | Part B's one-line answer, and so gate 1 | Set before the comparison (C9) |
| Length-match caliper | 0.10 log length (about 10%) | Which firm report a paper is matched to | Stated default (C8) |
| The worst a document could read | Each unread key claim at its asserted level less its best limit apart from its own study (primary); the scale's maximum (secondary) | Part C's bounds | C4, rule 3 |
| Bounds on an AUC | Sharp: firms at worst with papers at best, and the reverse (primary); everyone at worst, everyone at best (secondary) | Part C's AUC bounds | C5 |
| The shares bounded "the same way" | The gap's unscoreable blanked and bounded at share 0 and 1 (primary); each share on its own documents (secondary) | Whether the retired share's lead survives | C6 |
| EXCLUDED_SHARE_PROMINENCE | 0.20 (unchanged; carried from brief-headline) | When the box says what its share leaves out | Carried in Part A and applied to the gap box (C10) |

## Part A: brief-headline retired

- **Carried.** brief-headline's Part C, the box rule, became `46257e4`. Its Part D, the page-furniture measure, became `f3d7570` and `6a2e401`.
  - On gap-score the box rule covers the gap box too. Its "Not counted" line sits under the share it qualifies, so it can't be read as something the gap leaves out.
  - `chrome-leak.mjs` lost its dependency on the superseded top-line candidates (`ffbee70`). On five documents it reproduces run bh-D exactly.
- **Superseded.** gap-score's headline supersedes brief-headline's Part B, the three candidate top lines. They are not carried. brief-headline's Part A is satisfied by the "statements" relabel.
- **Deleted.** The branch and its worktree are gone. The local tag `brief-headline-retired` keeps every commit.
- **Another session.** Its branch `design-ceilings` is built on brief-headline's head and is unaffected.

## Part B: who is missing from the comparison

**In one line: the documents that cannot be scored are a particular kind, not a random sample.** Most are corporate pages, journalism and general web pages. Firm research reports and vendor studies are mostly scored. The unscoreable are somewhat shorter.

788 of 1,854 AEC documents (42.5%) cannot be scored. 765 report work of their own without a readable design: 731 have no design sentence at all and 34 have one too faint to read. The other 23 make fewer than three claims. On the peer side, 23 of 150 papers (15.3%) cannot be scored, all for an undetermined design.

| Document type | Documents | Scored | Unscoreable | Share unscoreable |
|---|---|---|---|---|
| firm research | 586 | 431 | 155 | 26.5% |
| corporate | 565 | 186 | 379 | **67.1%** |
| research | 227 | 153 | 74 | 32.6% |
| general web | 208 | 96 | 112 | 53.8% |
| firm research + vendor study | 75 | 75 | 0 | **0%** |
| journalism | 74 | 20 | 54 | **73.0%** |
| vendor study | 57 | 57 | 0 | **0%** |
| science news | 23 | 18 | 5 | 21.7% |
| all AEC | 1,854 | 1,066 | 788 | 42.5% |

| Publisher class | Documents | Scored | Unscoreable | Share |
|---|---|---|---|---|
| Design | 1,118 | 655 | 463 | 41.4% |
| Construction | 532 | 269 | 263 | 49.4% |
| Architecture | 124 | 89 | 35 | 28.2% |
| Engineering | 41 | 27 | 14 | 34.1% |
| AEC technology | 29 | 21 | 8 | 27.6% |
| Construction data | 10 | 5 | 5 | 50.0% |

| Year | Documents | Share unscoreable |
|---|---|---|
| 2015 and before | 78 | 33.3% |
| 2016–2017 | 76 | 47.4% |
| 2018–2019 | 139 | 35.3% |
| 2020 | 113 | 46.0% |
| 2021 | 113 | 44.2% |
| 2022 | 219 | 53.4% |
| 2023 | 234 | 40.6% |
| 2024 | 160 | 33.1% |
| 2025 | 149 | 35.6% |
| 2026 | 118 | 37.3% |
| no year recorded | 455 | 46.8% |

| Length | Scored: p25 / median / p75 / p90 | Unscoreable: p25 / median / p75 / p90 |
|---|---|---|
| statements | 45 / 127 / 368 / 776 | 56 / 108 / 197 / 419 |
| claims | 37 / 97.5 / 288 / 642 | 44 / 81 / 154 / 341 |

- **Engine build.** Every row was read at `cc9b745-partD`, so the build splits nothing.
- **Format.** Every manifest document is an uploaded PDF, so format splits nothing either.
- **Unreadable documents.** The 24 documents with no readable text never reach a row: 21 extract nothing and 3 are not English. They are 17 Design, 4 Construction and 3 Architecture.

## Part C: bounds on every headline figure

Every headline figure computed on the scored documents is bounded: first with every unscoreable document at its worst, then at its best (C4, C5). A figure whose bounds span more than 0.20 of its scale is **withheld**: its bounds are printed and the figure is not. The width is measured on a gap's 4-step claim scale for gaps, and on the 0 to 1 scale for shares and AUCs.

| | Figure | As reported | Bounds | Width | |
|---|---|---|---|---|---|
| H1 | AEC: share near the maximum gap (P1) | 38.5% | [22.2%, 45.9%] | 0.24 | **withheld** |
| H2 | Peer: share near the maximum | 33.9% | [28.7%, 38.7%] | 0.10 | reportable |
| H3 | AEC: median worst gap | 2 | [0.25, 2] | 0.44 | **withheld** |
| H4 | Peer: median worst gap | 2 | [2, 2] | 0 | reportable |
| H5 | AEC: median of the median key-claim gap | 1 | [0, 1] | 0.25 | **withheld** |
| H6 | Peer: median of the median key-claim gap | 0 | [0, 0.75] | 0.19 | reportable |
| H7 | P2b: steps from descriptions with nothing behind them | 24.1% | [24.1%, 27.0%] | 0.03 | reportable |
| H8 | P2b: steps from causal claims with nothing behind them | 22.2% | [22.2%, 30.6%] | 0.08 | reportable |
| H9 | P2b: steps from causal claims on a one-time survey | 2.7% | [1.6%, 2.7%] | 0.01 | reportable |
| H10 | P4: worst-gap AUC | 0.457 | [0.274, 0.579] | 0.31 | **withheld** |
| H11 | Median key-claim gap AUC | 0.568 | [0.396, 0.692] | 0.30 | **withheld** |
| H12 | Argument share AUC, same documents | 0.687 | [0.360, 0.820] | 0.46 | **withheld** |
| H13 | Retired share AUC, same documents | 0.901 | [0.440, 0.952] | 0.51 | **withheld** |

Seven of the 13 are withheld (8 at a width of 0.10, 4 at 0.30). The second reading withholds a figure whose bounds take in the value its question turns on (0.5 for "most" and for chance). It withholds 7 of the 9 it can judge; it can't judge the four medians.

**How to read the bounds.**
- **The point can sit outside its bounds.** The point counts scored documents only; the bounds count every document. Even at its worst, an unscoreable document often asserts too little to sit near the maximum. It describes a finding or a link, and nothing behind it is still only one or two steps. So the AEC median worst gap stays at 2 even at the worst reading.
- **The scale reading is wider.** It puts every unscoreable document at the scale's maximum, whatever it asserts:
  - AEC near maximum [22.2%, 64.6%];
  - AEC median worst [0.25, 4];
  - worst-gap AUC [0.260, 0.699];
  - median AUC [0.375, 0.769].
- **The literal AUC reading.** It puts everyone at worst, then everyone at best:
  - worst gap 0.491 / 0.356;
  - median 0.609 / 0.477;
  - argument share 0.721 / 0.459;
  - retired share 0.832 / 0.559.

**What survives.**
- **P1, "most AEC documents land at or near the maximum", stays contradicted under the primary reading.** At most 45.9% are near the maximum on any assignment. The figure itself is withheld. Under the scale reading P1 can't be decided.
- **P2b stays contradicted.** Causal claims on a survey are 1.6% to 2.7% of the steps under any assignment, never the largest source.
  - Which cell is largest does change: at the worst reading, causal claims with nothing behind them (30.6%) overtake descriptions with nothing behind them (27.0%).
  - The report's P2b figures were computed over every tally, with unread claims at 0 steps, which is the best reading. On the scored documents alone they are 24.7%, 22.7% and 2.8%.
- **P4 can't be shown on the primary reading.** On the same documents, the worst gap [0.274, 0.579] and the retired share [0.440, 0.952] overlap.
  - On the second reading, each share is read on every document where it exists. The retired share needs no bound there (0.910, and the argument share 0.669). The worst gap's upper bound is below it, so P4 stays contradicted.
  - **Said plainly: under bounding on the same documents, the retired share's lead narrows until it can't be shown. Read on its own documents, it doesn't narrow at all.**

**The second readings, bounded the same way.**
- Every reading's AEC figures and AUC are withheld except one: an unattributed statement resting on nothing. That reading scores nearly every document:
  - AEC near maximum 53.2% [48.8%, 54.4%];
  - AEC median worst 2.5 [2, 2.5];
  - AUC 0.408 [0.391, 0.412]: reportable, and below chance.
- The peer figures are reportable in every reading.

**By document type and publisher class.**
- **Near maximum.** It is reportable for:
  - firm research: 25.8% [18.9%, 34.5%];
  - the two vendor-study types, which have no unscoreable documents: 65.3% and 56.1%;
  - science news;
  - Architecture: 57.3% [41.1%, 58.1%];
  - Engineering: 40.7% [26.8%, 46.3%].

  Every other row is withheld.
- **Median worst gap.** It is reportable only for the vendor-study types (4 and 4) and the mixed type.

## Part D: is it length

Separation, as the probability that a random firm report reads worse than a random peer paper. The same 127 papers and 1,066 firm reports throughout, unless a row says otherwise.

| | AUC | Against length (statements) |
|---|---|---|
| Length alone, statements (shorter reads worse) | 0.700 [0.671, 0.730] | the null |
| Length alone, claims | 0.690 [0.662, 0.720] | |
| Length alone, statements, every document | 0.747 | |
| Worst gap | 0.457 [0.411, 0.505] | −0.243 [−0.299, −0.183]: within NULL_MARGIN (length is ahead) |
| Median key-claim gap | 0.568 [0.519, 0.617] | −0.132 [−0.189, −0.073]: within NULL_MARGIN (length is ahead) |
| Argument share | 0.687 [0.643, 0.732] | −0.013 [−0.069, 0.041]: within NULL_MARGIN; the paired interval takes in 0 |
| Retired share | 0.901 [0.877, 0.923] | +0.201 [0.161, 0.237]: beyond length |

**As the rule says it: the worst gap, the median key-claim gap and the argument share have not been shown to measure anything other than document length. This report does not rank them.** The retired share is the one candidate that length alone does not reach.

**Length-matched** (C8). All 127 papers were matched, and length then separates at chance: 0.498 on statements, 0.499 on claims.

| | Matched on statements | Matched on claims |
|---|---|---|
| Worst gap | 0.500 [0.420, 0.579] | 0.439 [0.365, 0.512] |
| Median key-claim gap | 0.518 [0.452, 0.582] | 0.492 [0.426, 0.556] |
| Argument share | 0.722 [0.663, 0.782] | 0.710 [0.644, 0.776] |
| Retired share | 0.923 [0.892, 0.950] | 0.920 [0.888, 0.949] |

The second matched set gives each candidate its own documents: the shares on all 150 papers. It reads the same: argument share 0.731, retired share 0.919.

So the null rule and the matched runs disagree on the argument share.
- **The rule.** Length alone does as well as the argument share across the corpus.
- **The matched runs.** With length held equal, the argument share still separates at 0.72, while both gap measures fall to chance.

The matched runs are reported beside the rule and decide nothing (rule 5).

**Correlation with length** (Spearman, statements, each read as "worse", so a positive value means longer documents read worse):

| | Within firm reports | Within papers | Pooled |
|---|---|---|---|
| Worst gap | 0.08 [0.03, 0.14] | 0.04 [−0.12, 0.21] | 0.10 |
| Median key-claim gap | −0.10 [−0.16, −0.04] | 0.02 [−0.15, 0.19] | −0.11 |
| Argument share (claims that fail) | −0.03 [−0.07, 0.02] | 0.17 [0.02, 0.31] | −0.06 |
| Retired share (claims that fail) | −0.04 [−0.09, 0.01] | 0.29 [0.12, 0.44] | −0.12 |

Within firm reports, no candidate moves with length. Within papers, longer papers fail more claims on both shares.

**Computed for Part G, deciding nothing: restatement.**
- Firm reports restate slightly less than papers: median 1.21 statements per claim against 1.27.
- Restatement alone separates at 0.617, in the direction that more restatement reads better.
- Matched on restatement:
  - worst gap 0.444;
  - median 0.547;
  - argument share 0.678;
  - retired share 0.914 [0.877, 0.947].

## Part E: the brief

The median key claim now sits on the headline's line, in one sentence. It left the top box and the gap section, so it is not said twice. Rendered in the browser:

| Wording | Fixture C (key gaps 0,0,0,0,0,0,0,1,1,0,2,0) | gba-news-2015, the news article (0.5, 1, 1) |
|---|---|---|
| before | Its furthest claim asserts a cause, two steps past what its one-time survey can show. | Its furthest claim states a finding with nothing behind it, one step past its evidence. |
| **median** (chosen) | …can show; the median key claim stays within its evidence. | …past its evidence; the median key claim goes as far. |
| half | …can show; half its key claims stay within their evidence. | …past its evidence; half its key claims go as far. |
| typical | …can show; a typical key claim stays within its evidence. | …past its evidence; a typical key claim goes as far. |
| count (not the median) | …can show; it is the only one of its 12 key claims to go that far. | …past its evidence; 2 of its 3 key claims go that far. |

- **Chosen: "median"** (C12, on Kyle's instruction to decide).
  - "half" reads as exactly half: on Fixture C, 9 of the 12 key claims stay within their evidence.
  - "typical" is vague.
  - "count" answers exception-or-pattern most directly, but it is not the median, which is what this part asked for.
  - The other three are removed from the code.
- **Checks.** `check:gap` holds the headline with its median against the truth words and the words kept from readers, and that the median appears on the headline's line and nowhere else. The Method page says so, and Fixture C's brief target is re-recorded.
- **Page furniture.** In the news article, the "furthest claim" the headline quotes is a newsletter sign-up line. That is the problem brief-headline's Part D measured (5.8% of key claims sit in or beside page furniture, above CHROME_LEAK_MAX), not something Part E introduced.

## Part F: the method-disclosure figure

**57.3% [55.0, 59.5] of AEC documents (1,062 of 1,854) never state how their work was done in any sentence the reader finds. For peer papers it is 12.0% [7.7, 18.2] (18 of 150).**

- **Validation.** In the 52 peer papers where both passages can be read, the abstract and the methods section agree on the design in 45: 86.5% [74.7, 93.3]. This is agreement between two passages, not accuracy. The cue list was built on these same papers.
- **The 7 papers that disagree:**

| Paper | Abstract reads | Methods section reads |
|---|---|---|
| 10.3390/ijerph111212204 | cohort | single case |
| 10.3390/ijerph16081449 | rct | single case |
| 10.3390/su13168816 | simulation | one-time survey |
| 10.3390/su12093834 | single case | one-time survey |
| 10.1016/j.jclepro.2017.02.006 | review | single case |
| 10.3390/su12062436 | single case | simulation |
| 10.3390/buildings14072115 | review | one-time survey |

- **Under Part C's bounds.** Every one of the 1,854 documents has a value, the gap's unscoreable included. Only the 24 with no readable text lack one, so the bounds are [56.5%, 57.8%], a width of 0.013. That is reportable. Among the gap's unscoreable documents the share is 95.6%; among the scored, 29.0%.

| Document type | No design stated |
|---|---|
| journalism | 70 of 74, 94.6% [86.9, 97.9] |
| general web | 192 of 208, 92.3% [87.9, 95.2] |
| corporate | 516 of 565, 91.3% [88.7, 93.4] |
| research | 88 of 227, 38.8% [32.7, 45.2] |
| firm research | 164 of 586, 28.0% [24.5, 31.8] |
| science news | 3 of 23, 13.0% [4.5, 32.1] |
| firm research + vendor study | 9 of 75, 12.0% [6.4, 21.3] |
| vendor study | 5 of 57, 8.8% [3.8, 18.9] |

| Publisher class | No design stated |
|---|---|
| Construction | 322 of 532, 60.5% [56.3, 64.6] |
| Design | 669 of 1,118, 59.8% [56.9, 62.7] |
| Engineering | 17 of 41, 41.5% [27.8, 56.6] |
| Construction data | 4 of 10, 40.0% [16.8, 68.7] |
| Architecture | 41 of 124, 33.1% [25.4, 41.7] |
| AEC technology | 9 of 29, 31.0% [17.3, 49.2] |

| Year | No design stated |
|---|---|
| 2015 and before | 29 of 78, 37.2% [27.3, 48.3] |
| 2016–2017 | 49 of 76, 64.5% [53.3, 74.3] |
| 2018–2019 | 70 of 139, 50.4% [42.2, 58.5] |
| 2020 | 63 of 113, 55.8% [46.6, 64.6] |
| 2021 | 65 of 113, 57.5% [48.3, 66.2] |
| 2022 | 126 of 219, 57.5% [50.9, 63.9] |
| 2023 | 111 of 234, 47.4% [41.1, 53.8] |
| 2024 | 64 of 160, 40.0% [32.7, 47.7] |
| 2025 | 62 of 149, 41.6% [34.0, 49.6] |
| 2026 | 65 of 118, 55.1% [46.1, 63.8] |
| no year recorded | 358 of 455, 78.7% [74.7, 82.2] |

**Where it would live** (no page designed here):
- **Data.** `checks/reports/gap-score/consolidation.json` (`partF`) and `partA-design.json` (`disagreements`) hold the figures.
- **Method page.** The figure fits as a line in its gap section, beside the list of study designs: "how often firm documents say how their work was done".
- **Brief.** It is already there per document: the design line says when a document "never says how that work was done".
- **The List and Compare firms.** After the claim-unit Part G re-run, it would be a per-entry field ("states its method": yes or no), a filter on The List and a rate on Compare firms.

## Part G

Why the retired all-claims share is not reinstated despite reading 0.901, and what evidence would change that, is in `SESSION_LOG.md`, section C, "Part G". In short:
- Separating the genres is not what the verdict is for.
- The share asks a different question from the gap.
- On the same documents, once bounded, its lead can't be shown.
- **One reason the change set gave does not hold:** the share does not track length or restatement. Matched on either, it still reads 0.91 to 0.92, so no later session should cite those as the reason.

## The pre-run fix (gate 3)

The fix moved 249 AEC documents and 4 papers from "no study of its own" to "undetermined". The values before the fix are reconstructed exactly from the rows: with no study of its own, an own claim's limit is "nothing".

| Figure | Before the fix | After (as reported) |
|---|---|---|
| design_undetermined | 27.8% | 41.3% |
| no_own_study | 710 | 461 |
| Scored, AEC / peer | 1,315 / 131 | 1,066 / 127 |
| P1, AEC near maximum | 40.5% | 38.5% |
| Peer near maximum | 34.4% | 33.9% |
| Median worst gap / median key-claim gap, AEC | 2 / 1 | 2 / 1 |
| Worst-gap AUC | 0.468 | 0.457 |
| Median key-claim gap AUC | 0.593 | 0.568 |
| Argument share AUC, same documents | 0.694 | 0.687 |
| Retired share AUC, same documents | 0.909 | 0.901 |
| P2b shares (approximate) | 25.9%, 24.4%, 2.4% | 24.1%, 22.2%, 2.7% |

No prediction's outcome changes across the fix except P3's.

Not moved by the fix:
- the 57.3% and the peer 12%;
- per-class precision, the confusion matrix, the confidence sweep and the 86.5%;
- the counts of the determined classes;
- method statements;
- the shares on every document (0.910, 0.669).

## Predictions against outcomes

Stated in the log before any figure was computed.

| Prediction | Outcome |
|---|---|
| B: the unscoreable are a particular kind (shorter; more corporate and web pages; fewer firm research reports) | **Held** by document type. They are shorter, but by less than the rule's quarter. |
| C: every AEC-wide headline figure withheld | **Partly.** P2b's step shares are not withheld. |
| C: peer figures inside the width | **Held.** |
| C: more than half withheld, so gate 1 trips | **Held**, 7 of 13. |
| C: the retired share's lead over the worst gap does not survive the bounds | **Held** on the primary reading. On the second it survives. |
| D: length alone between 0.55 and 0.75 | **Held**, 0.700. |
| D: the retired share correlates with length more than the gap measures do | **Contradicted** within firm reports. **Held** within papers. |
| D: length within the margin of the gap measures, not of the retired share; gate 2 does not trip | **Held.** I did not predict the argument share being within it too. |
| F: the figure moves under 2 points | **Held**, 1.3 points. |

## What a person still has to read

- **Gates 1 and 3.** Both tripped. The change set said to stop at either, and Kyle said to run every step. The descriptive results are here; whether they stand is Kyle's call.
- **The argument share.** The length rule says length does as well as it across the corpus. The matched runs say it separates at 0.72 with length held equal. Neither decides a ranking.
- **The undetermined 765.** Whether they never say how their work was done, or say it in words the reader lacks, still takes reading a sample. Everything withheld in Part C turns on them.
- **Page furniture as the furthest claim.** It happens on the news article. brief-headline's Part D measured it at 5.8% of key claims, and the main-claim constants are still unratified.

## Checks

`npm run check` passes (36 scripts) at `85d79ce`, and the commits after it touch only scripts, reports and docs. `check:brieftop` gains the gap box case, and `check:gap` gains the median's line. Fixture C's brief target was re-recorded twice: once for the box rule (`46257e4`) and once for the median (`85d79ce`).

## Run gs-F1 (Dec. 21, 2026)

The design reader now passes over sentences carrying a web address, and a design named as the subject of what such a method can do (`SESSION_LOG.md`, section F, F1). That fixes Fixture A's misread: it reads as a review, "two steps past what its review of other studies can show", where it read "four steps past what its model can show". The report files in `checks/reports/gap-score/` now read gs-F1.
- **No headline figure moved** at three decimals. The unscoreable share is 42.7% (was 42.5%), and design_undetermined is 768 (was 765). Gates 1 and 3 still trip, and 7 of 13 figures are still withheld.
- **H7 to H9 above are on gs-D's labels.** D24 and D25 relabeled ties after gs-D (labels only), so today's values are:
  - H7: 16.0% [16.0%, 22.3%];
  - H8: 14.9% [14.9%, 26.5%];
  - H9: 2.8% [1.6%, 2.8%].
- P2b's outcome and the cell that leads at each reading are unchanged.

## The citation-habit test (F2, Dec. 21, 2026)

This is Part G's computed test, with its rule committed before it ran (`a4421a4`; `SESSION_LOG.md`, F2):
- How often a document's statements cite outside evidence separates papers from firm reports at **0.905**, against the retired share's **0.910**. They are within NULL_MARGIN of each other.
- Matched on that rate (144 pairs), the share still reads **0.742** [0.697, 0.787].
- Matched instead on whether statements carry any source, it reads **0.598**.

The share is more than citation habit, but across the corpus it separates no better than counting citations. By the rule, R1 (lead with the share) is withdrawn. The brief stays as built.
