# Design ceilings: completion report

> **Retired Dec. 20 (session log D14):** gap-score carries forward. This branch's layout fix, worktree setup, Part C's statements line and this record were moved onto it; Part B's furniture filter and the 0.70 threshold were not. The branch is kept by tag `design-ceilings-retired`.
>
> On gap-score this folder and `checks/reports/design-ceilings/` are the record of runs made on the retired branch: dc-A at 9302438, dc-B at 8a5614d, dc-G at d7015b8, all reachable from the tag. Part A's measure (`scripts/support-links.mjs`) and Part B's filter (`src/engine/claims/furniture.js`) stay at the tag. The measure needs `topLineCandidates.js`, which gap-score removed, so replay Part A from a `git archive design-ceilings-retired`. File and line references below are to the tag.

Branch `design-ceilings` (worktree `.claude/worktrees/design-ceilings`), from the head of `brief-headline` (54925ca, tag `design-ceilings-baseline`). Unattended session, Dec. 20, 2026. Nothing is pushed. Every decision, constant and run, with predictions written before each run, is in `SESSION_LOG.md` beside this file; reports hold counts only, no text (`checks/reports/design-ceilings/`). Seed 20261220 (mulberry32) for every bootstrap.

**In one paragraph.** The severity finding (87% of papers against 44% of firm reports with a "serious" claim) is not the linker. Papers have support attached to their key claims more often than firm reports, not less, and almost every serious claim in a paper is serious because it asserts more than the old design reading allowed. So Parts F and G ran. The brief now leads with the worst gap: how many steps the furthest key claim goes past what its evidence design permits. The headline names that claim and the design that sets its limit, and the copy, the code and a check say it never judges whether a claim is true. On the corpus, the gap can be read for 41% of firm reports, because 58% never say clearly how their own work was done. Where it can be read, it does not tell papers from firm reports (AUC 0.477), while the retired share of claims that hold does (0.910). Three of the prompt's four Part G predictions are contradicted, and no constant was retuned.

## Ratification table

Every value is PROVISIONAL; none is ratified.

| Item | Value | How it was set | What the data say | Ask |
|---|---|---|---|---|
| `DESIGN_CONFIDENCE_MIN` (`src/engine/design/classes.js`) | **0.70** | Stated by the prompt; not chosen by a sweep (D8) | Confidence is s / (s + 0.5 + o), so a design stated in one sentence reads 0.667 and stays undetermined. Papers determined from both abstract and methods: 7, agreeing 1.00 [0.646, 1]. At 0.50 (gap-score's choice): 52 papers, 0.865 [0.747, 0.933]. AEC undetermined at 0.70: 57.6% [55.3, 59.8]. | Keep 0.70 and accept 41% coverage, or lower it (coverage rises, agreement falls to about 0.87) |
| `UNKNOWN_TARGET_DISCOUNT` (`design/targets.js`) | **0.5** | Stated default; nothing computable says what a citation of unknown design is worth (D10) | Worst-gap AUC 0.478 at 0 and 0.479 at 1 (0.477 at 0.5); near-max share 44.4% / 46.3%. It barely matters. | Ratify or set |
| Self-citation rule (`design/targets.js`) | The publisher's own earlier work: own class `self`, never independent, unknown-design ceiling whatever it states | D10 | Giving it nothing changes nothing measurable (162 AEC supports) | Ratify |
| Ceiling table (`design/ceilings.js`) | Nine entries, below | GRADE and OCEBM 2011, cited in the file per entry | See Part E | Each entry |
| Design mapping, repeated surveys | Primary: study over time (change, weak advice); secondary: one-time survey | gap-score's D5: the primary is the mapping that claims less about the document | 115 of 116 AEC "studies over time" are repeated surveys | Which is primary |
| Roll-up rule (`src/engine/gap.js`) | The verdict is the largest key-claim gap, that claim named, with the median beside it | The prompt (D11) | Worst gap AUC 0.477; median key-claim gap 0.638 [0.583, 0.694] | Worst, median, or both shown |
| Banding | **None proposed** | The prompt asked for banding only if G-P1 held strongly; it did not | 44.4% near the maximum; worst gaps spread across 0 to 4 | — |
| `CHROME_LEAK_MAX` (brief-headline) | 0.02, not tuned | — | 5.8% after Part B, unchanged | Not offered for ratification |

The ceiling table, as Part E states it (claim scale: describe 0, associate 1, change 2, cause 3; nothing −1; advice: weak 1, strong 2, nothing 0):

| Design | Permits | Basis (comment in the file) |
|---|---|---|
| `rct` | Cause, bounded to the population and conditions tested; strong advice | GRADE: randomized trials start high (Balshem 2011); OCEBM level 2 |
| `quasi_experimental` with a stated assumption | Cause, bounded, with the assumption surfaced in the output | GRADE 18 (Schünemann 2019); OCEBM level 3 |
| `quasi_experimental` without one | Association only | GRADE: observational evidence starts low |
| `cohort_longitudinal` | Change over time and association; cause only where controls are stated | OCEBM level 3; GRADE 18 on adjustment |
| `cross_sectional_survey` | Association only: no change over time, no cause | OCEBM level 1 for prevalence only; GRADE low |
| `case_single_site` | Description of that case only | OCEBM level 4; GRADE very low for effects |
| `simulation_model` | Claims about the model, conditional on its stated inputs; nothing about the world | OCEBM level 5; GRADE 30 (Brozek 2021) |
| `review_synthesis` | The strongest reviewed design it states, else association | GRADE: a body of evidence starts where its designs start; OCEBM level 1 |
| `no_own_study` | Nothing from itself | No study, no evidence of its own |
| `design_undetermined` | No ceiling: the gap is NOT INTERPRETABLE | — |

## Part A: is the severity finding the linker?

Run dc-A, engine 9302438: 1,834 firm reports and 150 papers with an argument.

| | Firm reports | Papers |
|---|---|---|
| Key claims with no support attached | 86.2% [85.4, 86.9] | 67.6% [64.6, 70.4] |
| Unsupported key claims with a numeral marker / with a matching entry | 94 / 9 of 6,462 | 8 / 2 of 677 |
| Marker links resolved to an entry | 12.8% | 82.4% |
| Documents with a serious claim | 44.3% [42.1, 46.6] | 87.3% [81.1, 91.7] |
| Serious claims serious by design overreach | 3,651 of 5,113 | 802 of 939 |

Paper less firm-report share unsupported: −18.6 points [−23.5, −13.7]. **Branch taken: the linker is not the cause** (D3's two conditions both fail), so reference resolution (claim-unit Part E) was not built and has no precision or recall to report, and Parts F and G ran.

What the finding is: papers' serious claims come from the design-overreach leg, a claim asserting more than the old design reading (`profile/design.js`) allowed. **Re-read on Part D's designs** (after the data, describing only): among documents whose gap can be read, 79.4% of papers [70.6, 86.1] and 58.1% of firm reports [54.6, 61.6] have a key claim two or more steps past its design. For papers that is almost always a causal key claim (78.4% of papers have one). The 43-point difference becomes 21, papers still higher. That is not a defect of the linker: papers assert causes on surveys and single cases. `severity.js` is unchanged and still reads the old design reading; its levels are used for nothing new on this branch.

## Part B: furniture out before position

Furniture spans (twelve rules: navigation, calls to action, boilerplate, copyright, bylines, contents lines, captions, title lines, self-descriptions, affiliations, contributors, correspondence) are cut from the body before identity and salience compute position (`src/engine/claims/furniture.js`). Captions stay evidence for the linker, and spans that hold a heading are kept (D6).

| | Before (bh-D) | After (dc-B) |
|---|---|---|
| Key claims in or beside furniture | 439 of 7,569, **5.80%** [5.16, 6.48] | 441 of 7,574, **5.82%** [5.19, 6.51] |
| Papers | 7.39% [5.77, 9.06] | 7.68% [5.96, 9.50] |

**The rate did not move.** Key sets changed in 3.2% of documents. The leaking key claims are body sentences beside removed title lines (156), captions (61) and author lines; they hold their rank by their own position. This is the floor of position-only selection. Getting lower needs a selection that reads content, which this change set does not build. By document type, from 4.1% (vendor study, firm research plus vendor study) to 8.5% (mixed); no type moved beyond its noise. The narrow count (1.9%, papers 1.1%) was defined after brief-headline's data and is reported only as where the rate comes from, not as the measure.

Found on the way and fixed with identical output (D9): `documentLayout` pinned a full copy of the document to every line, 7 GB on the largest report. It now takes 19 MB, and the output is identical on all 2,033 corpus texts. The gap-score branch still has the old code.

## Part C: statements

"Statements" everywhere, the evidence section included ("What each statement stands on"), with one line at its top: "321 claims across 416 statements" on Fixture C. The design brief (`docs/evidence-section.md`) and `check:evidencesection` are updated. Labels only; no recorded number moved.

## Part D: per-class design precision

Abstract and methods passages of the 150 papers, classified independently (`scripts/design-validate.mjs`; agreement is precision against the other passage, not accuracy: both can share an error, and the cues were built on these papers).

- **At 0.70: 7 papers determined from both, all agreeing, 1.00 [0.646, 1]. Per-class precision is NOT INTERPRETABLE** (n of 1 to 3 per class).
- Each passage's top class at any confidence (a second reading, never pooled): 48 of 59, 0.814 [0.696, 0.893].

| Class | By abstract | By methods |
|---|---|---|
| cross_sectional_survey | 26/28 [0.774, 0.980] | 26/30 [0.703, 0.947] |
| simulation_model | 9/10 [0.596, 0.982] | 9/10 [0.596, 0.982] |
| review_synthesis | 5/8 [0.306, 0.863] | 5/5 [0.566, 1] |
| cohort_longitudinal | 3/4 [0.301, 0.954] | 3/3 [0.438, 1] |
| case_single_site | 3/5 [0.231, 0.882] | 3/8 [0.137, 0.694] |
| quasi_experimental | 2/2 [0.342, 1] | 2/3 [0.208, 0.939] |
| rct | 0/2 [0, 0.658] | — |

Single case is on the other side of 6 of the 11 disagreements. **No design-bearing sentence**: 48 abstracts and 15 methods passages; whole documents, 57.3% of firm reports [55.0, 59.5] and 12.0% of papers [7.7, 18.2]. Method sentences stay out of the claim count and every denominator: claim counts are cc9b745's exactly (0 documents moved).

## Part G: gap distributions

Run dc-G, engine d7015b8. Whether the gap can be read: AEC 764 of 1,854 (41.2%; 1,067 undetermined, 23 with fewer than three claims); papers 102 of 150.

**Worst key-claim gap, AEC (claim scale, max 4):** 0: 109 · 1: 167 · 2: 92 · 3: 78 · 4: 222 (halves and the advice scale in the log). Median 2, IQR 1 to 4; **median key-claim gap beside it: 1.** Papers: worst median 2 (IQR 2 to 3), median key-claim gap 0.

| By document type | Docs | Read | Worst median | Near max |
|---|---|---|---|---|
| Firm research | 586 | 276 | 1 | 27.9% |
| Corporate | 565 | 149 | 2 | 49.7% |
| Research | 227 | 78 | 2 | 51.3% |
| General | 208 | 82 | 2 | 51.2% |
| Firm research plus vendor study | 75 | 75 | 4 | 69.3% |
| Journalism | 74 | 16 | 1.5 | 43.8% |
| Vendor study | 57 | 57 | 4 | 56.1% |
| Science news | 23 | 14 | 2.5 | 42.9% |

| By publisher class | Docs | Read | Worst median | Near max |
|---|---|---|---|---|
| Design | 1,118 | 447 | 2 | 52.3% |
| Construction | 532 | 208 | 1 | 22.6% |
| Architecture | 124 | 68 | 3 | 66.2% |
| Engineering | 41 | 21 | 2 | 33.3% |
| AEC technology | 29 | 16 | 2 | 31.3% |
| Construction data | 10 | 4 | 2 | 25.0% |

Where the steps come from (every scored claim, AEC): a finding with nothing behind it 25.9%, a cause with nothing 24.3%, a cause on a source of unstated design 8.7%, a cause on a single case 8.6%. A cause on a one-time survey is 1.7%. Of the supports that point to another work, 4.8% say or fix that work's design.

## Predictions against outcomes

| Prediction | Outcome |
|---|---|
| A-P1 to A-P4 (the linker is not the cause; few matchable markers; design overreach; markers resolved) | All hold |
| B-P1 rate stays 4% to 8% | Holds (5.8%) |
| B-P2 title-line neighbours the largest driver | Holds (156 of 441) |
| B-P3 under 30% of documents change key set | Holds (3.2%) |
| B-P4 papers move less | **Contradicted** (+0.29 points against +0.02; both inside their intervals) |
| D-P1 under 15 papers determined from both at 0.70, agreement ≥ 0.85 | Holds (7; 1.00) |
| D-P2 top-class agreement 0.75 to 0.85 | Holds (0.814) |
| D-P3 about 12% of papers and 55% to 60% of firm reports with no design sentence | Holds (12.0%, 57.3%) |
| D-P4 undetermined above 45% at 0.70 | Holds (57.6%) |
| **G-P1** most AEC documents at or near the maximum gap | **Contradicted**: 44.4% [40.9, 47.9] of those read, 18.3% of all |
| **G-P2** cross_sectional_survey the most common determinable design; causal claims on it the largest source of gap | **Contradicted** on both halves under the primary mapping (study over time 116, mostly repeated surveys; survey 42). The first half holds under the secondary mapping (156 surveys), never pooled. Causal claims on surveys: 1.7% of steps. |
| **G-P3** design_undetermined above 40% | **Holds**: 57.6% [55.3, 59.8] |
| **G-P4** papers separate from firm reports better on worst gap than on the retired share | **Contradicted**: 0.477 [0.428, 0.528] against 0.910 (share of claims) and 0.669 (share of key claims); paired differences −0.438 [−0.491, −0.385] and −0.221 [−0.287, −0.150] |

## Part H: what ships on the branch

- The headline states the worst gap in words, names the design that sets its limit, and quotes the claim under it. On Fixture C: "Its furthest claim asserts a cause, two steps past what its one-time survey can show."
- A design line under it: what the document's own study is and what it can show, in Part E's terms, linked to the Method page's list for every design.
- The top box leads with the worst gap and the median. The share of claims that hold stays in it as a description, with brief-headline's line on what that count leaves out. A gap section lists every key claim's distance and every claim by distance.
- cc9b745's headline is replaced, since F and G ran. None of the three severity candidates ships. The 0–10 number is still computed only because The List keeps it until the claim-unit Part G re-run.
- **Truth is never in question:** "This measures how far a claim goes past what its evidence could show. It does not say whether the claim is true." It appears on the brief and the Method page, and the code comments say so. `npm run check:gap` holds every gap string over the gold corpus and fixtures against a list of truth words and the words kept from readers.
- `npm run check` (39 scripts, `check:gap` added) and `npm run build` pass. The brief was checked in the browser on the Pew fixture ("Every key claim stays within what its one-time survey can show.") and on Fixture A ("Its furthest claim asserts a cause, four steps past what its model can show.", a misread: see below).

## Gaps logged, not built

1. **Citation-content mismatch.** Whether a cited work says what it is cited for. The engine cannot see cited works; no output implies it can. The copy says "a source it cites" and "a source of unstated design", never what the source shows.
2. **Reading cited works' designs.** 95% of outside supports are of unstated design from the citing document's side. Reading the cited works themselves would need fetching them, which is out of scope. A known cited design is read at its most permissive variant.
3. **Premise structure.** The roll-up treats key claims as independent; it cannot tell a premise from a conclusion (the given-claims change set's Step 0 stopped on this).
4. **Held by F and G.**
   - The verdict is NOT INTERPRETABLE for 59% of firm reports.
   - No AEC document states a controlled comparison, so the identifying-assumption field never shows in AEC (5 papers have one).
   - A claim tied to no study takes the weakest design in the document.
   - Severity levels still come from the old design reading.
   - Position-only selection keeps a 5.8% furniture floor.
   - Run dc-G predates one label rule (D12); no gap moves with it.
5. **Branches.** gap-score (another session) carries the same design modules with DESIGN_CONFIDENCE_MIN 0.50 and a method rule that moves 1,094 statements. It has moved on to a consolidation change set. Merging both will conflict in `analyze.js`, `briefTop.js`, `MethodPage.jsx`, the evidence section and Fixture C's target. One of the two readings of the constant has to be chosen first.

## What a person still has to read

- **Kyle, decisions:**
  - the ratification table above;
  - given G-P4, whether the brief's verdict should be the worst gap, the median, or both;
  - whether 41% coverage at 0.70 is acceptable;
  - which mapping is primary for repeated surveys;
  - the headline and box templates in `src/engine/gapCopy.js` against Delgam's copy rules;
  - which of design-ceilings and gap-score carries forward.
- **Fixture A, a known misread (D13):** CADRE's state-of-the-field review is determined a model (0.857), so its headline reads "four steps past what its model can show". The stored spans show three sentences about the field's methods and a contributor's work, in garbled two-column text, read as its own method. Its review framing matches no review cue. This was not fixed after the run. It is the first thing to read in the design reader, and a sample of determined documents should be checked for the same pattern.
- **A sample of design_undetermined firm reports** (1,067): does a design sit in words the reader's cues miss, or is it really never stated? This decides whether 57.6% is the corpus or the reader.
- **The largest source of gap:** an uncited finding in a document with a study of its own counts as resting on that study, but in a no-study document it is one step past (25.9% of all steps). Read a sample to see whether a reader would call those claims.
- **The 441 furniture-adjacent key claims:** are they claims a reader would call the document's argument?
- **The 7 papers determined from both passages, and the 11 disagreements:** agreement is not accuracy.
