# Design ceilings and the gap score: completion report

Branch `gap-score`, from `cc9b745` (tag `gap-score-baseline`). Nothing is pushed. Every decision, with its reason, is in `SESSION_LOG.md` (D1 to D25). Every figure here is computed; none is hand-labeled. Reports hold counts only: `checks/reports/gap-score/partA-design.json` and `partD-gap.json`. Run gs-D froze the engine as `cc9b745-partD`, with bootstrap seed 20261220.

**Withheld figures (consolidation, 2026-12-20).** A figure computed on the scored documents is now printed only when its bounds are narrow enough. The bounds put every unscoreable document at its worst, then at its best, and a figure spanning more than BOUND_WIDTH_UNREPORTABLE (0.20 of its scale) is withheld. Where a figure is withheld, its bounds stand in its place, marked *withheld*. Method and every bound: `CONSOLIDATION_REPORT.md`, Part C.

## What changed

- **Part A.** The engine reads the document's own study design from its method sentences: the abstract, the methods section, and sentences that frame its own study (`src/engine/design/read.js`). There are eight classes, read per study.
  - A quasi-experiment's identifying assumption, a cohort's controls and a review's strongest reviewed design are recorded as fields.
  - A design-bearing statement that asserts nothing past the method is a method statement, out of the claim count and the gap's claims.
- **Part B.** `src/engine/design/ceilings.js` holds the strongest claim each design permits, on a claim scale (finding, link, change, cause) and an advice scale (suggestion, firm advice). Every value is PROVISIONAL, each with its GRADE or OCEBM basis.
- **Part C.** For each link, `src/engine/design/targets.js` records whether the cited work's design is stated, inferable or unknown.
  - An unknown design gets half a step less than a link.
  - The publisher's own earlier work gets no independence credit.
- **Part D.** `src/engine/gap.js` gives each claim what it asserts, what its evidence permits, and the gap in steps.
  - The verdict is the worst key-claim gap, with that claim named and the median beside it.
  - The gap is NOT INTERPRETABLE, with the reason, when the design can't be read, there are fewer than three claims, or the document speaks from experience.
  - It is read-only: 0 of 499,641 statements changed flag, tier or rung.
- **Part E.** The brief shows the gap; the evidence section relabels its counts as statements. The Method page gets a gap section, including what each kind of study can show. `check:gap` holds the copy and the arithmetic.
  - The headline states the worst gap in words, names what sets the limit, and quotes the claim.
  - The top box leads with the worst gap. The share of claims that hold stays in it as a description only.
  - The design line says what the document's study can show.
  - A gap section lists every key claim's distance, the median and the distribution.

The List's write path, its sentence counts and its 0–10 number are untouched (D3). The 0–10 number is computed for The List's add form and read by nothing else.

## Ratification table

Every constant is PROVISIONAL: not ratified.

| Constant | Value | How chosen | Sweep |
|---|---|---|---|
| `DESIGN_CONFIDENCE_MIN` | 0.50 | started at 0.70, as the prompt said; chosen by the sweep under D9's criterion (lowest threshold with abstract–methods agreement ≥ 0.85) | 0.50 to 0.95 below |
| `DESIGN_PSEUDO_COUNT` | 0.5 | stated default (D7) | none: no signal separates it from the threshold |
| Design mapping (`PRIMARY_MAP`, `SECONDARY_MAP`) | classes.js | D5: two readings where two are defensible, the one that claims less primary | both computed |
| Second study rule | ≥ 2 sentences of its own | D11, stated default | none |
| `READER_CUES` | lexicons/design.js | D12, developed on the peer set in one round (in-sample, optimistic) | none |
| Method statement test | design-bearing, names the design, register none, not central, not advice | D22, stated default | none |
| Claim scale | none −1, finding 0, link 1, change 2, cause 3 | D15, from the prompt's table | none |
| Advice scale | none 0, suggestion 1, firm advice 2 | D15 | none |
| Ceiling table (`CEILINGS`) | ceilings.js | the prompt's table, open values per D15, basis GRADE/OCEBM | none: no signal; values from the frameworks |
| `UNKNOWN_TARGET_DISCOUNT` | 0.5 | stated default (D17); P4 is the only signal, and tuning to it would break rule 5 | sensitivity at 0, 0.5 and 1, not chosen from |
| Fixed journal and document types (`FIXED_TYPE`) | targets.js | D20, stated default | none |
| Change-over-time reading | gap.js | D16, stated default | none |
| Simulation model-scope markers (`MODEL_SCOPE`) | gap.js | D15, wide by rule 4 | none |
| Headline and copy templates | gapCopy.js | written to the copy rules; no reader test | none |
| Verdict mark mapping | 1 − worst gap ÷ scale maximum | carried from the share's mapping | none |

The confidence sweep: abstract against methods on the 150 peer papers, among papers determined from both passages.

| Threshold | Agreement | Papers | Coverage |
|---|---|---|---|
| 0.50 (chosen) | 0.865 [0.747, 0.933] | 52 | 34.7% |
| 0.60 | 0.875 [0.753, 0.941] | 48 | 32.0% |
| 0.70 (stated start) | 1.0 [0.646, 1] | 7 | 4.7% |
| 0.85 | 1.0 | 4 | 2.7% |
| 0.90 and above | none | 0 | 0 |

## Per-class precision (Part A, threshold 0.50)

How often the methods passage agrees with the abstract's reading (by abstract), and the abstract with the methods passage's (by methods). Wilson 95% intervals.

| Class | By abstract | By methods |
|---|---|---|
| cross_sectional_survey | 23/23, 1.00 [0.857, 1] | 23/26, 0.885 [0.710, 0.960] |
| simulation_model | 9/10, 0.90 [0.596, 0.982] | 9/10, 0.90 [0.596, 0.982] |
| review_synthesis | 5/7, 0.71 [0.359, 0.918] | 5/5, 1.00 [0.566, 1] |
| case_single_site | 3/5, 0.60 [0.231, 0.882] | 3/6, 0.50 [0.188, 0.812] |
| cohort_longitudinal | 3/4, 0.75 [0.301, 0.954] | 3/3, 1.00 [0.438, 1] |
| quasi_experimental | 2/2, 1.00 [0.342, 1] | 2/2, 1.00 [0.342, 1] |
| rct | 0/1, 0 [0, 0.793] | 0/0 |

Overall: 45/52, 0.865 [0.747, 0.933]; the secondary mapping reads 44/51, 0.863 [0.743, 0.932]. Agreement between two passages of one paper is not accuracy: both can share an error, and the cue list was developed on these papers (D12).

| Abstract ↓ / methods → | rct | quasi | cohort | survey | case | model | review |
|---|---|---|---|---|---|---|---|
| rct | 0 | 0 | 0 | 0 | 1 | 0 | 0 |
| quasi | 0 | 2 | 0 | 0 | 0 | 0 | 0 |
| cohort | 0 | 0 | 3 | 0 | 1 | 0 | 0 |
| survey | 0 | 0 | 0 | 23 | 0 | 0 | 0 |
| case | 0 | 0 | 0 | 1 | 3 | 1 | 0 |
| model | 0 | 0 | 0 | 1 | 0 | 9 | 0 |
| review | 0 | 0 | 0 | 1 | 1 | 0 | 5 |

The commonest failure is a silent abstract: 53 abstracts state no design while their methods passage does.

**The corpus.** 57.3% [55.0, 59.5] of AEC documents (1,062 of 1,854) never state a design in any sentence the reader finds; for peer papers it is 12.0%.

| AEC reading | Documents |
|---|---|
| design_undetermined | 765 (41.3%) |
| no_own_study | 461 |
| case_single_site | 213 |
| cohort_longitudinal | 154 |
| cross_sectional_survey | 98 |
| review_synthesis | 83 |
| simulation_model | 80 |
| rct, quasi_experimental | 0 |

## Gap distributions

The primary reading, worst key-claim gap, AEC documents deduplicated. Coverage: 1,066 of 1,854 AEC documents (57.5%) and 127 of 150 peer papers (84.7%). The rest are not interpretable: 765 AEC and 23 peer with an undetermined design, and 23 AEC with fewer than three claims.

| Worst gap | AEC | Peer |
|---|---|---|
| 0 | 180 | 15 |
| 0.5 | 6 | 2 |
| 1 (claim) | 215 | 10 |
| 1 (advice) | 51 | 3 |
| 1.5 | 18 | 0 |
| 2 (claim) | 163 | 47 |
| 2 of 2 (advice) | 42 | 0 |
| 2.5 | 23 | 7 |
| 3 | 131 | 26 |
| 4 | 237 | 17 |
| median [p25, p75] | *withheld*: bounds [0.25, 2] | 2 [2, 3] |

The median key claim's gap: AEC *withheld* (bounds [0, 1]); peer papers 0 (bounds [0, 0.75]).

**By document type** (the standard each was held to):

| Type | Documents | Scored | Median worst | Near maximum |
|---|---|---|---|---|
| firm research | 586 | 431 | *withheld* [1, 2] | 25.8% |
| corporate | 565 | 186 | *withheld* [0, 2] | *withheld* [14.5%, 50.4%] |
| research | 227 | 153 | *withheld* [1, 2] | *withheld* [28.2%, 49.3%] |
| general | 208 | 96 | *withheld* [0, 2] | *withheld* [22.6%, 51.4%] |
| firm research + vendor study | 75 | 75 | 4 | 65.3% |
| journalism | 74 | 20 | *withheld* [0, 3] | *withheld* [10.8%, 52.7%] |
| vendor study | 57 | 57 | 4 | 56.1% |
| science news | 23 | 18 | *withheld* [1, 2] | 44.4% |
| peer papers, research standard | 142 | 120 | 2 | 31.7% (not bounded by row; the peer figures overall are within the width) |

**By publisher class** (the manifest's segment):

| Class | Documents | Scored | Median worst | Near maximum |
|---|---|---|---|---|
| Design | 1,118 | 655 | *withheld* [1, 2] | *withheld* [26.1%, 48.7%] |
| Construction | 532 | 269 | *withheld* [0, 2] | *withheld* [9.6%, 37.4%] |
| Architecture | 124 | 89 | *withheld* [2, 3] | 57.3% |
| Engineering | 41 | 27 | *withheld* [1, 2] | 40.7% |
| AEC technology | 29 | 21 | *withheld* [1, 2] | *withheld* [17.2%, 37.9%] |
| Construction data | 10 | 5 | *withheld* [0.75, 2.75] | *withheld* [10%, 50%] |

**The second readings** (rule 3: computed, never pooled; the primary decides):

| Reading | AEC near maximum | AEC median | Peer near maximum | AUC |
|---|---|---|---|---|
| primary | *withheld* [22.2%, 45.9%] | *withheld* [0.25, 2] | 33.9% | *withheld* [0.274, 0.579] |
| secondary design mapping | *withheld* [22.3%, 46.0%] | *withheld* [1, 2] | 34.1% | *withheld* [0.280, 0.588] |
| an unattributed statement rests on nothing | 53.2% | 2.5 | 62.2% | 0.408 |
| a hedge takes a step off | *withheld* [20.8%, 44.6%] | *withheld* [0, 2] | 33.1% | *withheld* [0.272, 0.587] |
| uncited claims at the literal maximum | *withheld* [32.4%, 56.1%] | *withheld* [0.25, 3] | 35.4% | *withheld* [0.347, 0.640] |
| "research shows" as nothing | *withheld* [22.3%, 46.0%] | *withheld* [0.5, 2] | 37.0% | *withheld* [0.272, 0.570] |
| discount 0 | *withheld* [22.2%, 46.0%] | *withheld* [0, 2] | 33.9% | *withheld* [0.275, 0.580] |
| discount 1 | *withheld* [24.6%, 49.3%] | *withheld* [0.5, 2] | 39.4% | *withheld* [0.277, 0.580] |

## Predictions against outcomes

Each prediction was read as fixed in the log before run gs-D.

| Prediction | Outcome |
|---|---|
| 1. Most AEC documents land at or near maximum gap | **Contradicted.** The share itself is *withheld* (bounds [22.2%, 45.9%]). Under any assignment at most 45.9% land near the maximum, so "most" fails either way. Under the scale reading (up to 64.6%) P1 cannot be decided. One second reading, an unattributed statement resting on nothing, puts it at 53.2% [48.8%, 54.4%], but the primary decides. Not strong, so no banding is proposed. |
| 2a. cross_sectional_survey is the most common determinable design | **Contradicted.** case_single_site (213), then cohort_longitudinal (154), then cross_sectional_survey (98). On the secondary mapping, which reads repeated surveys as surveys, it is first (246). |
| 2b. Causal claims on it are the largest single source of gap | **Contradicted.** Descriptions with nothing behind them give 24.1% of the steps, and causal claims with nothing behind them 22.2%. Causal claims on a survey give 2.7%. Among key claims, causal claims with nothing behind them lead (26.3%). These shares were computed with unread claims at 0 steps. At the worst reading, causal claims with nothing behind them overtake descriptions (30.6% against 27.0%), and causal claims on a survey stay between 1.6% and 2.7% under any assignment. On today's labels (run gs-F1, after D24 and D25) the first two are 16.0% and 14.9%, with the same outcome: `CONSOLIDATION_REPORT.md`, run gs-F1. |
| 3. design_undetermined above 40% | **Holds, narrowly.** 41.3% [39.0, 43.5]; the interval takes in 40%. Before D23's fix the code read 27.8%. |
| 4. Peer papers separate from firm reports better on worst gap than the retired share did, in either version | **Contradicted with each share on its own documents; not shown on the same documents.** The worst-gap AUC is *withheld* (bounds [0.274, 0.579]). Read on every document where it exists, the all-claims share as shipped reads 0.910 and the argument share 0.669, and the worst gap's upper bound is below both. Bounded the same way on the same documents, the shares' AUCs are *withheld* too ([0.440, 0.952] and [0.360, 0.820]), so P4 cannot be shown there, and the paired differences are withheld with them. |

My own expectations, stated before the run:
- P1 holds: missed.
- P2b contradicted: right, but the cell I named was the wrong one.
- P3 under 40%: missed.
- P4 contradicted: right.

**Why P4 fails, read after the fact; it decides nothing.** The worst gap reads one sentence per document, and peer papers have such a sentence as often as firm reports. Their worst claims are:
- causal wording on the weakest of several studies (30 papers; the prompt's weakest-design rule);
- causal wording on their own one-time survey (24);
- an uncited causal sentence (12).

The retired shares read every claim. The median key claim's AUC is *withheld* (bounds [0.396, 0.692]). No prediction named it, and it is not chosen here. On length-matched papers and firm reports both gap measures separate at chance (CONSOLIDATION_REPORT.md, Part D).

## Gaps logged, not built

- **Whether the cited work says what it is cited for.** The engine never reads a cited work, so a claim cited to a randomized trial gets the trial's limit whether or not the trial found it. Nothing on the brief says otherwise; the Method page says a cited study "is read at the most it could show".
- **Reading cited works' designs.** A citation's design is known only when the citing sentence names it or the reference entry fixes it. Most references fix nothing, so most citations sit at the unknown discount. Reading the cited works would settle many of them; it needs fetching and is out of scope.
- **Premise structure.** A claim's gap is read alone. A conclusion that rests on two premises, one of them past its evidence, is not traced. This was out of scope by the prompt.
- **Claims attached to studies.** Only claims that name a study's own marker attach to it; every other claim in a multi-study document takes the weakest design. That rule sets the worst gap in 30 peer papers.

## What a person still has to read

- **The undetermined 765.** 731 of them report work of their own and contain no design-bearing sentence; 34 state a design too faintly to pass the threshold. Whether they truly never say how the work was done, or say it in words the reader lacks, can only be settled by reading a sample.
- **The case-study reading.** case_single_site is the commonest AEC design, and its per-class precision is the weakest of the classes with more than one paper (3/5 and 3/6). Firm "case studies" of projects are not research case studies, and the class may be catching project write-ups.
- **The change-over-time reading** (D16). It decides whether "costs increased 5%" is a cause or a change. It was written to examples, not tested.
- **The headline and copy.** No reader has seen "Its furthest claim asserts a cause, two steps past what its one-time survey can show". Whether a reader takes "steps" as intended is untested.
- **P4's miss.** If the gap is meant to tell research from firm reports, the worst-gap verdict does not, in any reading. Whether to keep it as the verdict, read the median instead, or keep the retired share beside it is Kyle's decision; nothing here chose it.

## Merging

Branch `brief-headline` is retired (consolidation Part A).
- Its box rule and its page-furniture measure are carried onto gap-score.
- Its candidate top lines are superseded by the gap headline.
- The branch and worktree are deleted; tag `brief-headline-retired` keeps the commits.

## Checks

`npm run check` passes with the new `check:gap` (36 scripts), and `npm run build` passes. Fixture C's brief target was re-recorded in the Part E commit. Fixture A's recorded dek was relabeled ("statements"); its numbers are unchanged.
