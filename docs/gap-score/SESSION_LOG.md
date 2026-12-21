# Design ceilings and the gap score: session log

Read this first after a compaction. It holds the baseline, every constant and how it was chosen, every decision taken under the standing rules, the predictions as stated before each run, and where the run is.

## Where the run is

- [x] Baseline tag, worktree, log
- [x] Part A: read the method, classify the design
- [x] Part A: validation on the 150 peer papers; the AEC finding (run gs-A)
- [x] Part B: the ceiling table
- [x] Part C: what each citation points at
- [x] Part D: the gap, the corpus run, predictions against outcomes (run gs-D)
- [x] Part E: the brief, the Method page, statements
- [x] Completion report (`COMPLETION_REPORT.md`)

Second change set, "Selection, confound and consolidation" (2026-12-20, section C below):

- [x] Step 0: inventory; tag `consolidation-baseline` on `cbe96ee`
- [x] Part A: cherry-pick brief-headline's Parts C and D; retire the branch
- [x] Part B: who is missing from the comparison
- [x] Part C: bounds on every rate
- [x] Part D: is it length
- [x] Part E: the median beside the worst gap
- [x] Part F: the method-disclosure figure
- [x] Part G: why the retired share stays retired
- [x] Completion report (`CONSOLIDATION_REPORT.md`; `COMPLETION_REPORT.md` marked where a figure is withheld)

Dec. 21, 2026 (section F below):

- [x] F1: Fixture A's misread fixed in the design reader; validation re-run
- [x] Runs gs-H0 (head, unchanged: the control) and gs-F1 (with the fix); the reports re-read on gs-F1
- [x] Recommendations on every open item (R1–R8)
- [x] F2: the citation-habit test (Part G's), rule and predictions stated before computing (a4421a4); run gs-F1c; **R1 withdrawn by the rule**
- [x] F3: Kyle's decision, the gap leads the brief

## Baseline

- Tag `gap-score-baseline` (annotated, local, not pushed) on `cc9b745`, the head of `evidence-detection`.
- Branch `gap-score`, worktree `.claude/worktrees/gap-score`, branched from `cc9b745`.
- `checks/data` and `node_modules` are links to the main checkout, as in the claim-unit worktree. `fixtures/cache` is a copy. All three are gitignored.
- Seed for every bootstrap: 20261220. Every run is from a frozen copy of the engine (`git archive` of the commit plus the working tree's `src/`), recorded by its label.
- Nothing is pushed. The List's write path, the conference module and the live site are not touched.

## Standing rules (from the prompt)

1. Never halt the session, halt a part: an uninterpretable part says `NOT INTERPRETABLE` and why, in its own output.
2. Sweep a threshold where a validation signal exists; otherwise use the stated default. Record the sweep.
3. Two defensible readings: compute both, name the primary, never pool them.
4. Resolve ambiguity toward the reading that claims less.
5. Never retune a constant to match a prediction.

## Decisions

Each is PROVISIONAL. Numbered in the order taken.

**D1. Reader words.** The words never shown to readers still apply (reach, carry, rung, tier, ground, grade, ceiling, posture, outrun and their forms). Code and this log say "ceiling"; reader copy says "the strongest claim its study can support".

**D2. GRADE and OCEBM.** The claim-unit run settled "GRADE dropped" as a scoring framework. This prompt asks that each ceiling state its basis in GRADE or OCEBM. The newer instruction governs, and narrowly: the names appear in code comments as the basis of a ceiling, never as a score or in reader copy.

**D3. The 0–10 number.** "Retired in this engine" and "The List keeps its 0–10 number" are both honored: `documentScore` is still computed for The List's write path (the add form), and nothing in the gap layer or the brief reads it. Rule 4: removing what The List reads would claim more than the scope allows.

**D4. The gap is a read-only layer.** It reads the analysis and the evidence map after every judgment, like the evidence map itself, so no sentence's flag moves and The List's counts stay as they are. The design reading (Part A) runs inside `analyze()` because it needs the body and its layout, and is read-only too.

**D5. Mapping the existing designs onto the eight classes.** The engine's design profile (`src/engine/profile/design.js`) reads twelve designs. Where two mappings are defensible, both are computed (rule 3) and the primary is the one that claims less (rule 4):

| Existing design | Primary class | Secondary class | Why |
|---|---|---|---|
| rct | rct | | |
| controlled-experiment | rct when randomization is stated, else quasi_experimental with the assumption `controlled-exposure` | | The investigators set the exposure and a control condition; the comparison rests on the conditions differing only in it. Both give the same ceiling. |
| quasi-experimental | quasi_experimental | | |
| cohort-longitudinal | cohort_longitudinal | | |
| repeated-cross-sectional | cohort_longitudinal | cross_sectional_survey | Repeated measurement (an annual survey, a cost index) shows change over time in the aggregate. The literal class set has no repeated cross-section. |
| cross-sectional | cross_sectional_survey | | |
| pre-post-uncontrolled | cohort_longitudinal (no controls) | case_single_site | A before-and-after shows temporal order and no cause. Read as one site, it would permit description only. |
| case-qualitative | case_single_site | | |
| modeling | simulation_model | | |
| systematic-review, narrative-review | review_synthesis | | |
| none-reported | no_own_study or design_undetermined (D8) | | |

**D6. Where a design cue counts.** As in the existing profile: in a sentence that frames the document's own study, cites no other work and does not deny the design. Added: a sentence inside the document's own abstract or methods section is framed by where it sits.

**D7. Studies and confidence.** Each design-bearing sentence votes for every class it cues. A class stated in two or more sentences is a study; with none, the top class (one sentence) is the only candidate. A study's confidence is s / (s + k + o): s its sentences, k = 0.5 (`DESIGN_PSEUDO_COUNT`, one half-sentence of doubt), o the design-bearing sentences that vote only for classes that are not studies. One sentence gives 0.67, two 0.80, three 0.86; two against one stray gives 0.57. Below `DESIGN_CONFIDENCE_MIN` a study is not determined.

**D8. No own study versus undetermined.** `no_own_study` when the document has no design-bearing sentence and no sign of work of its own (no own-result statement, no strong own-current attribution, no link to its own study, no in-document tie), or when the profile reads it as reporting someone else's study (a press release or news piece; the profile's `inherited`). `design_undetermined` when it reports work of its own and no study reaches the confidence. The two are separate values everywhere and never collapse.

**D9. The confidence sweep, criterion stated before it runs.** Thresholds 0.50 to 0.95 in steps of 0.05, on the 150 peer papers classified from the abstract and from the methods section separately. Chosen: the lowest threshold at which the two agree on at least 0.85 of the papers determined from both. If none reaches 0.85, the stated start, 0.70, stays.

**D10. An ambiguous verb is no design.** The profile's bare "we modeled / we simulated" cue does not vote in the reader: an experiment that stages conditions says it too (the Allen paper: "We simulated indoor environmental quality conditions"). A modeling study still needs a model named. Rule 4. The profile keeps the cue.

**D11. A second study needs its own sentences.** A second class is a second study only when two or more of its sentences name no study already taken. A design restated inside the first study's own sentences is the same study.

**D12. The reader's vocabulary was developed on the peer set.** The first validation pass found 80 of 124 abstracts with no cue at all: the profile's cues were written for firm reports. One round of ordinary methods vocabulary was added (`READER_CUES`: questionnaires, exposure chambers, within-subjects designs, simulation software, "we review", monitoring periods). The prompt names the 150 papers as the development set, so the agreement below is in-sample, and optimistic. No second round was run.

**D13. Methods passages for the validation.** Besides the engine's methods headings, the validator takes "Experimental set-up", "Research design", "Data collection", "Participants", "Procedure" and similar as the start of a methods passage. This is scaffolding in `scripts/design-validate.mjs`; the engine's layout is unchanged.

**D14. The confidence threshold.** The sweep (criterion D9) chose 0.50, the lowest threshold tried, because every threshold from 0.50 to 0.85 clears 0.85 agreement. The confidence formula puts a design stated once in a passage at 0.67, so the stated start of 0.70 needs a design stated twice: at 0.70 only 7 papers were determined from both passages, against 52 at 0.50.

**D15. Two scales, and the ceiling table (Part B, `src/engine/design/ceilings.js`).** Claims: none −1, describe 0, associate 1, change 2, cause 3. Advice: none 0, weak 1, strong 2. Advice stays on its own scale: a recommendation presumes a cause but does not assert one, and reading it as a causal claim would claim more (rule 4). A gap is the asserted level less the ceiling, never below zero; the largest possible gap is 4 on the claim scale and 2 on the advice scale. The ceilings follow the prompt's table, each with its GRADE or OCEBM basis in a code comment (D2). Where the prompt leaves a value open:
- Advice: strong where the design permits cause (rct, quasi with an assumption, cohort with controls, a simulation about its own model, a review of cause-level designs), weak elsewhere, none with no study.
- Simulation: a statement with a model, scenario or conditional marker ("the model", "under the scenario", "would", "if", "assuming") is about the model; any other is about the world (ceiling: none). Rule 4 sets the marker list wide.
- Review: the ceiling of the strongest design it says it reviewed, at that design's most permissive variant; unstated, association.

**D16. What a statement asserts.** From the engine's causal register and recommendation reader, read again in four steps:
- A statement that is direct- or conditional-causal is a causal claim.
- A change verb with no object is change over time: followed by a figure, a time phrase or the end of a clause ("costs increased 5% in 2024", "occupancy has declined since 2019"), or a forecast ("will grow"). With an object it stays a cause ("the layout reduced absenteeism").
- Correlational is association; anything else is description.
- A hedged causal claim ("may improve") is a cause in the primary reading: the hedge lowers its certainty, not the kind of claim it is. The second reading takes one step off a hedged statement.
- Advice is strong or weak as the recommendation reader says. Advice with no strength cue is weak (rule 4).

**D17. `UNKNOWN_TARGET_DISCOUNT` = 0.5 (Part C).** Stated default; no validation signal exists. Separating papers from firm reports is P4's test, so tuning to it would retune toward a prediction (rule 5). A citation whose target's design is unknown has a ceiling of 0.5 on the claim scale (between describe and associate) and 0.5 on the advice scale. Sensitivity at 0 and at 1 is reported, not chosen from.

**D18. An uncited claim in a document with no study of its own.** "At maximum gap by construction" has two readings:
- Primary (rule 4): the gap is the asserted level less none (cause 4, change 3, associate 2, describe 1, strong advice 2, weak advice 1). Its ceiling is none, which is as far as construction goes.
- Literal, secondary: every such claim at 4 (advice 2), whatever it asserts. It puts a plain description as far from its evidence as a causal claim, which claims more.

**D19. Which statements rest on the document's own study.** These always do:
- own results, readings and advice (functions own-result, interpretation, recommendation);
- statements tied in the document (`inDocument`);
- links to its own study;
- own-current attributions.

A statement that names no source at all (attribution unattributed or undetermined, no link) in a document with a study of its own has two readings: it rests on that study (primary, since it claims less) or on nothing (secondary). In a document with no study of its own the readings agree: nothing.

**D20. What each citation points at (Part C, `src/engine/design/targets.js`).** Per link:
- `design_stated`: the citing sentence names a design and is not about the document's own work.
- `design_inferable`: the reference entry, note or source line names a journal or document type that fixes one (Cochrane, "systematic review", "randomized trial", "cohort study", "workplace survey", "case study", …).
- `design_unknown`: neither.

A known cited design is read at its most permissive variant (an identifying assumption and controls taken as given, a review's strongest reviewed design from its entry), since the cited work cannot be read here (rule 4). Without a link:
- The study a derivative document reports is `design_stated`, as the design profile read it.
- A quoted speaker, or a study named with no link, is unknown unless the sentence names the design.
- "Research shows" with nothing named is unknown in the primary reading and none in the secondary.
- The publisher's own earlier work gets the unknown credit whatever its design: an own-site URL, an own-prior attribution, or a citation that names the publisher.

Whether the cited work says what it is cited for is not built (logged as a gap).

**D21. The claim and the verdict (Part D, `src/engine/gap.js`).**
- A claim is a claim unit. Its asserted level is its strongest statement's, and its ceiling is the most permissive support any of its statements has (rule 4).
- Method statements (D22) and unsupportable sentences are not scored.
- A claim whose only support is an own study of undetermined design has no gap.
- The verdict is the largest gap among the key claims, ties going to the more salient claim, with the median of the key claims' gaps beside it.
- The verdict is NOT INTERPRETABLE, with the reason, when any of these holds:
  - the design is undetermined;
  - there is no argument (fewer than three claims);
  - the document speaks from experience (the posture gate);
  - a key claim has no gap.
- The gap is a layer read after every judgment: no flag, tier, rung or count reads it. The 0–10 number is not read by it or by the brief (D3).

**D22. Method statements (Part A's "out of the claim count and every denominator").** A statement counts as a method statement, as function `method` does, when all of these hold:
- it sits in a design-bearing sentence and names a design in its own words;
- it is not an own result, reading or advice;
- it has no causal or associative wording and is not advice.

It is out of the brief's claim count (`claimCountsOf`) and out of the gap's claims. The argument share and the background, retired as verdicts, keep their denominators as shipped, so P4 compares the gap with the retired share as it was.

**D23. A bug in the own-work test, fixed before run gs-D.** The test read `attribution.strength`, which a claim's attribution does not carry (it carries `confidence`), so a confident own-current attribution never counted as work of its own. The fix moves documents from no_own_study to design_undetermined. Part A's figures are re-read from run gs-D. Run gs-A's figures stand in this log as what the code read before the fix.

**D24. A label, changed after run gs-D.** A claim held to the weakest of several studies was labeled `weakest` in place of a design. It now carries the weakest study's design and a `weakest` flag, so the brief can name the design. No gap changes, and the corpus rows still read `weakest` (`scripts/sentence-baseline.mjs`), so run gs-D's report stands as written.

**D25. Another label, changed after run gs-D.** A model's claim about the world has a limit of none, the same as a claim with nothing behind it. On that tie the brief now names the model ("four steps past what its model can show") rather than "nothing behind it". No gap changes. In run gs-D's report those claims sit in the "nothing behind it" cells. P2's reading does not turn on them: the survey cell never ties with nothing, and 80 documents of models could not move 60,739 steps.

**D26. The brief (Part E).** These are the choices where the prompt left the form open:
- The headline is one sentence that states the worst gap in words and names what sets the limit ("Its furthest claim asserts a cause, two steps past what its one-time survey can show."). The claim is quoted under it rather than inside it. The earlier 15-word limit cannot hold a claim's kind, a distance and a design, so the headline runs to about 20 words.
- `summary.verdict`, the count sentence, stays as a description in the stats row. The severity and verdict-binding checks still bind it.
- The top box leads with the worst gap ("Two steps past"), with the median and the share of claims that hold beside it as a description. The furthest claim is not repeated in the box.
- The verdict mark encodes 1 less the worst gap over its scale's maximum; ParticleMark is unchanged.
- The brief shows the primary reading only. The Method page names the two readings the primary was chosen over and says which the brief shows.
- "What the Method page states" is read both ways (rule 3): the brief's design line states this document's design and what it permits, and the Method page lists every design and what it permits.
- The copy lives in `src/engine/gapCopy.js`, so `check:gap` can hold every string.

**D27. Statements.** The evidence section counts sentences; its counts now say "statements". One line under its dek: "Each statement is one sentence: a claim said three times is one claim in the count above and three statements here." Label only, no number moves. Fixture A's recorded dek (`checks/targets/evidence-section-fixture-a.json`) is relabeled to match.

**D28. The no-truth rule, held.**
- The disclaimer: "This measures how far a claim goes past what its evidence could show. It does not say whether the claim is true." It is on the brief's gap section and the Method page.
- `TRUTH_WORDS` lists the words that would put a claim's truth in question.
- `check:gap` holds every gap string over the gold corpus and the fixtures, and the rendered section and Method page, against `TRUTH_WORDS` and the words kept from readers, with the disclaimer the one exception. It also holds the code comments in gap.js, gapCopy.js and GapSection.jsx.

## Part A: validation (computed; report `checks/reports/gap-score/partA-design.json`)

150 papers; 124 have an abstract the engine finds, 115 a methods passage.

| Threshold | Agreement | Papers determined from both | Coverage |
|---|---|---|---|
| 0.50 (chosen) | 0.865 [0.747, 0.933] | 52 | 0.35 |
| 0.60 | 0.875 | 48 | 0.32 |
| 0.70 (start) | 1.00 | 7 | 0.05 |
| 0.85 | 1.00 | 4 | 0.03 |
| 0.90 and up | none determined | 0 | 0 |

The secondary mapping at 0.50: 44/51, 0.863 [0.743, 0.932]. Not pooled.

Agreement by class at 0.50 (primary). "By abstract" is the share of papers the abstract puts in the class whose methods passage agrees; "by methods" the reverse. Wilson 95% intervals.

| Class | By abstract | By methods |
|---|---|---|
| cross_sectional_survey | 23/23 [0.857, 1] | 23/26 [0.710, 0.960] |
| simulation_model | 9/10 [0.596, 0.982] | 9/10 [0.596, 0.982] |
| review_synthesis | 5/7 [0.359, 0.918] | 5/5 [0.566, 1] |
| case_single_site | 3/5 [0.231, 0.882] | 3/6 [0.188, 0.812] |
| cohort_longitudinal | 3/4 [0.301, 0.954] | 3/3 [0.438, 1] |
| quasi_experimental | 2/2 [0.342, 1] | 2/2 [0.342, 1] |
| rct | 0/1 [0, 0.793] | 0/0 |

Only the survey class has enough papers for its interval to mean much. The commonest failure is not disagreement but silence: 53 abstracts state no design the reader can see while their methods passage does (13 of them a survey, 6 a case, 4 a quasi-experiment, 3 an RCT).

## Run gs-A (the engine after Part A; the design reader's whole-document readings)

Predictions, stated before the run:
- **P2, first half:** among AEC documents with a determined design, `cross_sectional_survey` is the commonest class. Read on the primary mapping.
- **P3:** `design_undetermined` is above 40% of AEC documents (deduplicated by text). Read on the primary mapping at the chosen threshold.
- No sentence's flag, tier or rung moves (the reader is read-only).

A first attempt lost shard 5: the engine's layout builder ran out of memory (10 GB) when the reader built a second layout of a 916,000-character report. The reader now takes the layout the analysis already built. Rerun: 1,900 AEC rows and 150 peer rows, the same 455,806 and 46,038 judged sentences as run ed-lead.

Outcomes. AEC deduplicated by text: 1,854 documents.

| Reading | AEC | Peer |
|---|---|---|
| No design-bearing sentence at all | **1,062 (57.3%) [55.0, 59.5]** | 18 (12.0%) [7.7, 18.2] |
| design_undetermined | 516 (27.8%) [25.8, 29.9] | 19 (12.7%) |
| no_own_study | 710 (38.3%) [36.1, 40.5] | 8 |
| determined | 628 (33.9%) | 123 (82.0%) |
| more than one study | 68 | 47 |
| has a methods heading | 220 | |

Determined classes, primary mapping (secondary in brackets): case_single_site 213 [217], cohort_longitudinal 154 [3], cross_sectional_survey 98 [246], review_synthesis 83 [83], simulation_model 80 [80], rct 0, quasi_experimental 0. Peer, primary: cross_sectional_survey 51, case_single_site 22, review_synthesis 18, simulation_model 14, rct 6, quasi_experimental 6, cohort_longitudinal 6.

Inside the AEC classes: 5 cohort studies say what they controlled for; 2 reviews name the strongest design they reviewed (one cohort, one cross-sectional); no AEC quasi-experiment names an identifying assumption, because there is no AEC quasi-experiment.

Of the 516 undetermined, 482 report work of their own (an own result, a strong own-current attribution) and contain no design-bearing sentence at all. Of the 710 with no own study, 145 report someone else's study (press releases, news, vendor pages) and 565 show no sign of work of their own.

- **P2, first half: contradicted on the primary mapping.** The commonest determined class is case_single_site (213), then cohort_longitudinal (154); cross_sectional_survey is third (98). On the secondary mapping, which reads repeated cross-sections (annual surveys, cost indexes) as surveys, it is first (246). The primary decides; both are reported.
- **P3: contradicted.** 27.8% [25.8, 29.9] of AEC documents are design_undetermined, not above 40%. The 57.3% with no design-bearing sentence split between undetermined (482) and no own study (565 plus the derivative documents), and D8 decides that split.
- **No sentence moved:** 0 of 453,603 AEC and 0 of 46,038 peer statements changed; the argument, background and old-score AUCs read the same as at ed-lead.

**The finding about the corpus.** 57.3% of AEC documents never say how their work was done, in any sentence the reader can find. Among the peer papers it is 12%.

## Constants

| Constant | Value | How chosen | Sweep |
|---|---|---|---|
| `DESIGN_CONFIDENCE_MIN` | 0.50 | started at 0.70 (the prompt); the sweep under D9's criterion chose 0.50 (D14) | 0.50–0.95, Part A table |
| `DESIGN_PSEUDO_COUNT` | 0.5 | D7, stated default; no signal to set it apart from the threshold | none |
| Ceiling table (`CEILINGS`) | ceilings.js | the prompt's table; open values D15 | none (no signal; values from GRADE/OCEBM) |
| `UNKNOWN_TARGET_DISCOUNT` | 0.5 | D17, stated default | sensitivity 0, 0.5, 1 reported, not chosen from |
| Change-over-time reading (`CHANGE_THEN`, `INTRANSITIVE_ONLY`, `FUTURE_CHANGE`, `TIME_FRAME`) | gap.js | D16, stated default | none |
| Simulation model-scope markers (`MODEL_SCOPE`) | gap.js | D15, wide by rule 4 | none |
| Fixed journal and document types (`FIXED_TYPE`) | targets.js | D20, stated default | none |

## Predictions (stated before any run, from the prompt)

1. Most AEC documents land at or near maximum gap under the weakest-link rule.
2. `cross_sectional_survey` is the most common determinable design in the corpus, and causal claims on top of it are the largest single source of gap.
3. The share of documents at `design_undetermined` is above 40%.
4. Peer papers separate from firm reports better on worst-gap than the retired share did on either of its versions.

How each will be read is fixed in Part D's entry before the corpus run.

### How each is read (fixed before run gs-D)

- **P1.** Among AEC documents (deduplicated by text) with an interpretable gap, primary reading: the share whose worst gap is within one step of its scale's maximum (3 or 4 of 4 on the claim scale; 2 of 2 on the advice scale, since within one step of 2 would take in every gap above zero). Holds above 50%, holds strongly above 75%. Also given over all AEC documents, an uninterpretable document counted as not near the maximum.
- **P2, second half.** Over every scored claim in AEC documents, primary reading, cells keyed by what the claim asserts and the design that sets its ceiling (own or cited; `unknown` for an unknown or self citation, `none` for nothing). Holds if the cell (cause, cross_sectional_survey) has the largest total gap in steps. The count of claims with a gap above zero is given beside it.
- **P3.** Re-read from run gs-D after D23, beside run gs-A's reading.
- **P4.** AUC of the worst gap, peer papers (150) against AEC documents (deduplicated), among documents interpretable on the gap: the probability that a random firm report reads worse than a random peer paper, ties counted half (worse: a larger gap; for the retired shares, a smaller share). Compared with:
  - the all-claims share as shipped (run ed-lead's claim counts, 0.910);
  - the argument share (0.669), on the same documents (paired bootstrap, 2,000 draws, seed 20261220) and on each measure's full population.

  Holds if the worst gap's AUC is above both on the same documents with the paired interval of each difference above zero. Coverage, the share of each population with an interpretable gap, is given beside it.
- No sentence's flag, tier or rung moves. The claim counts move only by D22's method statements, and the count of claims they remove is given.

## Run gs-D (the engine after Parts A to D, with D23's fix)

Engine frozen as `cc9b745-partD` (the baseline plus this working tree's `src/`). My expectations, stated before the run, beside the prompt's predictions:
- P1: holds. The no_own_study documents put every uncited causal claim at 4, and they are about two in five of the corpus.
- P2, second half: contradicted. The largest cell will be causal claims with nothing behind them (cause, none), in documents with no study of their own, not claims on a survey.
- P3: the undetermined share rises from 27.8% after D23, and stays under 40%.
- P4: contradicted. The worst gap is coarse (a handful of values) and many peer papers have one uncited causal sentence among their key claims, so its AUC lands below the all-claims share's 0.910.
- No sentence moves. The claim counts drop by a small number of method statements (D22).

### Outcomes (report `checks/reports/gap-score/partD-gap.json`, `scripts/gap-read.mjs`)

**The run.** 1,900 AEC rows (1,854 after deduplicating by text) and 150 peer rows; the judged sentences are the same 455,806 and 46,038 as run ed-lead.
- Sentence moves: 0 of 453,603 AEC and 0 of 46,038 peer statements changed flag, tier or rung.
- The argument, background and 0–10 AUCs did not change (paired change 0).

**Part A, re-read after D23.**

| Reading | AEC |
|---|---|
| No design-bearing sentence | 1,062 (57.3%), unchanged |
| design_undetermined | **765 (41.3%) [39.0, 43.5]** (gs-A: 516) |
| no_own_study | 461 (24.9%) (gs-A: 710) |
| determined classes | unchanged |

**Claim counts (D22).** The method statements leave the brief's claim count:
- 1,094 AEC and 321 peer method statements;
- AEC claims fall from 365,684 to 364,693 (−991, in 467 documents), peer from 36,849 to 36,564 (−285);
- the all-claims share's AUC goes from 0.9097 to 0.9094;
- Fixture C's brief target does not move.

**Coverage.** An interpretable gap for 1,066 of 1,854 AEC documents (57.5%) and 127 of 150 peer papers (84.7%). Not interpretable: AEC 765 with an undetermined design and 23 with fewer than three claims; peer 23 with an undetermined design.

**The worst gap, primary reading** (claim scale out of 4, advice out of 2):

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
| median [p25, p75] | 2 [1, 3] | 2 [2, 3] |

The median key claim's gap is 1 for AEC documents and 0 for peer papers.

**P1: contradicted.** 410 of 1,066 interpretable AEC documents (38.5% [35.6, 41.4]) have a worst gap within one step of the maximum; over all AEC documents it is 22.1%. Two second readings put it above half: the unattributed statement resting on nothing (53.2%) and the literal maximum for uncited claims (56.3%). The primary decides (rule 3). P1 does not hold strongly, so there is no banding proposal; the full distribution is above.

**P2, second half: contradicted.** Over 364,693 scored AEC claims, the steps of gap come from:

| What it asserts, and what sets its ceiling | Claims | Steps | Share of steps |
|---|---|---|---|
| describe, nothing behind it | 132,811 | 60,739 | 24.1% |
| cause, nothing behind it | 33,472 | 55,952 | 22.2% |
| cause, own case study | 9,414 | 28,239 | 11.2% |
| cause, a citation of unknown design | 7,611 | 17,994 | 7.1% |
| associate, nothing behind it | 17,382 | 14,692 | 5.8% |
| strong advice, nothing behind it | 15,037 | 12,530 | 5.0% |
| cause, the weakest of several studies | 3,574 | 10,398 | 4.1% |
| **cause, cross-sectional survey** | 3,410 | 6,818 | **2.7%** |

Among key claims alone, causal claims with nothing behind them lead (26.3%), then descriptions with nothing behind them (23.0%). Causal claims on a survey are 3.2%. The first half of P2 was already contradicted in Part A: case_single_site is the commonest determined design.

**P3: holds, narrowly.** 41.3% [39.0, 43.5]: above 40% on the point estimate, and the interval takes in 40%. Run gs-A read 27.8% before D23's fix.

**P4: contradicted.**

| Measure | AUC | Documents (peer, AEC) |
|---|---|---|
| worst gap | **0.457 [0.413, 0.504]** | 127, 1,066 |
| median key claim's gap (diagnostic) | 0.568 [0.517, 0.620] | 127, 1,066 |
| all-claims share, as shipped | 0.910 [0.889, 0.929] | 150, 1,831 |
| argument share, as shipped | 0.669 [0.626, 0.712] | 150, 1,826 |

On the same documents, the worst gap is 0.444 below the all-claims share (0.901 there) [−0.492, −0.395] and 0.230 below the argument share (0.687) [−0.295, −0.169]. The worst gap does not separate peer papers from firm reports at all: its interval takes in 0.5.

| Second reading | AUC |
|---|---|
| secondary design mapping | 0.468 |
| unattributed resting on nothing | 0.408 |
| hedges a step lower | 0.454 |
| literal maximum | 0.586 |
| "research shows" as nothing | 0.450 |
| discount 0 | 0.458 |
| discount 1 | 0.457 |

No reading reaches either retired share.

Why, read after the fact, deciding nothing. The peer papers' worst claims are:
- causal wording on the weakest of several studies (30: a claim tied to no one study takes the weakest, as the prompt's rule says);
- causal wording on their own cross-sectional survey (24);
- an uncited causal sentence (12);
- causal wording on a review (11) or a case study (9).

The worst gap reads one sentence per document, and peer papers have such a sentence as often as firm reports do. The retired shares read every claim.

**My expectations against the outcomes.**

| Prediction | Expected | Outcome |
|---|---|---|
| P1 | holds | missed |
| P2, second half | contradicted, with (cause, nothing) the largest cell | contradicted, but the largest cell is (describe, nothing) by steps, (cause, nothing) among key claims |
| P3 | under 40% | missed |
| P4 | contradicted | right |

**By document type (the standard each was held to), AEC, primary.**

| Type | Documents | Scored | Median worst | Near maximum |
|---|---|---|---|---|
| firm research | 586 | 431 | 1 | 25.8% |
| corporate | 565 | 186 | 2 | 44.1% |
| research | 227 | 153 | 2 | 41.8% |
| general | 208 | 96 | 2 | 49.0% |
| firm research + vendor study | 75 | 75 | 4 | 65.3% |
| journalism | 74 | 20 | 2 | 35.0% |
| vendor study | 57 | 57 | 4 | 56.1% |
| science news | 23 | 18 | 2.25 | 44.4% |

Peer papers held to the research standard: 142, 120 scored, median 2, near maximum 31.7%.

**By publisher class (the manifest's segment), AEC, primary.**

| Class | Documents | Scored | Median worst | Near maximum |
|---|---|---|---|---|
| Design | 1,118 | 655 | 2 | 44.4% |
| Construction | 532 | 269 | 1 | 19.0% |
| Architecture | 124 | 89 | 3 | 57.3% |
| Engineering | 41 | 27 | 2 | 40.7% |
| AEC technology | 29 | 21 | 2 | 23.8% |
| Construction data | 10 | 5 | 2 | 20.0% |


# C. Selection, confound and consolidation

The second change set, pasted 2026-12-20 after `cbe96ee`. Kyle is away. Step 0 asked to report and wait. Kyle's next message: "don't stop at step 0 go through all steps -- i'm not going to be at my computer". So every part runs.

Where a stop gate trips, the gate is recorded here and in the report under **GATE TRIPPED**, nothing is adjusted to clear it, and the descriptive parts go on. That is decision C1. Every part is description on recorded rows; nothing re-runs the corpus (held, per the change set). No constant from the first change set moves.

## Step 0: inventory

**Branches.**
- `gap-score` is at `cbe96ee` (Part E) on `337f48b` (Parts A to D) on `cc9b745`.
- `brief-headline` is at `54925ca`, five commits on `cc9b745`, in worktree `.claude/worktrees/brief-headline`.
- The two share the merge base `cc9b745`; neither has been merged or rebased.
- A third branch, `design-ceilings`, points at the same commit as `brief-headline` (`54925ca`). Its worktree was created at 16:26 by another session, and it has no commits or changes of its own.
- A Vite server from another session, on port 5196, is serving the `brief-headline` worktree. It is not this session's, and it is not stopped.

**brief-headline's parts against gap-score.**

| Part | Commit | On gap-score |
|---|---|---|
| A: the Method page says the evidence section's totals run higher | `213882e` | Satisfied otherwise. gap-score relabeled the evidence section's counts as "statements", with a line on how they relate to claims (D27). The branch had proposed "sentences" and left the section alone. The Method page sentence is not carried. |
| B: three candidate top lines (`topLineCandidates.js`, `check:topline`) | `c92dc5a` | Superseded. gap-score's headline states the worst gap (D26). The branch's "distance" candidate is the same idea, read on the old scale. |
| C: above EXCLUDED_SHARE_PROMINENCE (0.20) the box says what its count leaves out | `303f15f` | Not on gap-score. Cherry-picked in Part A. |
| D: page furniture among the main claims (`chrome-leak.mjs`, CHROME_LEAK_MAX, run bh-D) | `df16092`, `54925ca` | Not on gap-score. Cherry-picked in Part A. |

A dry run of the cherry-picks (`git merge-tree`):
- `303f15f` conflicts in four files: `checks/brief-top.test.mjs`, `checks/lib/brief.mjs`, Fixture C's brief target and `src/pages/MethodPage.jsx`. `briefTop.js` and `VerdictMark.jsx` merge cleanly.
- `df16092` then `54925ca` apply cleanly. `54925ca` alone conflicts, since it modifies files `df16092` creates.
- None of the conflicting files computes a score. **Gate 4 is not tripped.**

**What makes a document unscoreable** (run gs-D, AEC deduplicated by text, 1,854 documents; peer 150). The gap's own conditions, in `gap.js`'s order:

| Condition | AEC | Peer |
|---|---|---|
| speaks from experience (gated) | 0 | 0 |
| fewer than three claims, so no argument | 23 | 0 |
| design_undetermined: reports work of its own, design not read | 765 | 23 |
| ↳ no design-bearing sentence at all | 731 | 17 |
| ↳ a design sentence below DESIGN_CONFIDENCE_MIN | 34 | 6 |
| no key claim could be scored | 0 | 0 |
| a key claim rests on its own study, design not read | 765 (the same documents as design_undetermined) | 23 |
| **unscoreable, any condition** | **788 (42.5%)** | **23 (15.3%)** |

- No document fails both "fewer than three claims" and "design_undetermined".
- Every design_undetermined document also fails the key-claim condition, and no other document does: the two are one cause seen twice.
- The 23 short documents are 22 no_own_study and 1 cross-sectional survey.
- Upstream of the gap, 24 AEC documents never reach a row: 21 extract no text and 3 are not English. 3 more duplicate another document's text. So the 1,881 AEC documents in the manifest give 1,854 rows.
- The change set's "41.3% cannot be scored" is the design_undetermined share. Unscoreable for any reason is 42.5%, and the scored share is 57.5%, not 59%.

**The pre-run fix (D23) and the figures in COMPLETION_REPORT.md.** The fix moved 249 AEC documents and 4 peer papers from no_own_study to design_undetermined. Each had no design-bearing sentence. Each did report work of its own, which the broken test had never seen. Nothing else moved: run gs-A against gs-D, no other status changed.

Two readings (rule 3):
- **Carried** (secondary): does any figure in the report still hold the bug? No.
  - Every gap figure, class count and share is from gs-D, after the fix.
  - The confidence sweep, per-class precision and abstract–methods agreement read passages with the own-work test off (`design-validate.mjs`, ownWork default true), so the bug never reached them.
  - No other code reads the missing field (`grep attribution.strength`: nothing).
  - The report quotes the pre-fix value only once, labeled ("Before D23's fix the code read 27.8%").
- **Moved** (primary, rule 4: the reading that trips the gate claims less about the results): did the fix change figures other than the undetermined share? Yes. It moved 249 documents out of the scored set, so it moved:
  - the no_own_study count (710 → 461) and gap coverage (AEC 1,315 → 1,066, peer 131 → 127);
  - every figure computed on the scored set: P1's near-maximum share, AEC and peer; the median worst gap and median key-claim gap; the worst-gap distribution; the by-type and by-publisher tables; the second-readings table; P4's AUCs, including the shares read on the same documents (0.901, 0.687) and their paired differences;
  - P2b's step shares. The moved documents' own claims went from steps against nothing to unread, counted as zero steps (see the note in Part C below).
- **Not moved:** the 57.3% with no design sentence and the peer 12%; per-class precision, the confusion matrix, the sweep and the 86.5%; the counts of the determined classes; method statements and claim totals; the shipped-run AUCs on all documents (0.910, 0.669); P2a.

Under the moved reading, **gate 3 is tripped**. Per C1 the parts go on, and the fix is not undone. Part C reports each moved figure's value before the fix, reconstructed exactly from the gs-D rows. Under no_own_study, `gap.js` gives an own claim the limit "nothing" (`ownCeiling` returns NONE_CEILING). So each moved document's gap before the fix is each key claim's asserted level less the best limit it had apart from its own study, which the rows record. The reconstruction is from rows, not a replay.

**The fields Part B can read.**
- Every gs-D row carries the same engine build, `cc9b745-partD`, so the build splits nothing.
- `public/the-list.json` is empty (The List is the live table), so no per-entry build is held in the repo.
- Publication year is in the manifest for 1,418 of the 1,881 AEC documents; 463 have none.

## Part A: brief-headline retired

- **Part C carried** as `46257e4`, from `303f15f`. The four conflicts were in imports, the brief-top check and Fixture C's target; none was in a file that computes a score.
  - On gap-score the top box leads with the worst gap and keeps the share of claims that hold as a description, so the rule applies to that box too (decision C10).
  - Above EXCLUDED_SHARE_PROMINENCE (0.20, PROVISIONAL, unchanged) the gap box says what the share leaves out, under the description where the count is, so the line is not read as something the gap leaves out.
  - `check:brieftop` gains the gap box case. Fixture C is re-recorded for `header.leftOut` (null).
- **Part D carried** as `f3d7570` and `6a2e401`, from `df16092` and `54925ca`, which applied cleanly.
  - `scripts/chrome-leak.mjs` imported Part B's `topLineCandidates.js`, which is not carried. Its Part B block went in `ffbee70`.
  - On five corpus documents (`--shard 1/400`) the script on gap-score's engine gives every key claim and every leak test exactly as run bh-D did. The smoke rows were removed.
  - CHROME_LEAK_MAX stays exceeded (5.8% against 0.02), and the main-claim constants stay unoffered, as brief-headline reported.
- **Supersession, recorded so no later session rebuilds it.**
  - gap-score's headline (D26: the worst gap in words, the claim quoted, the design named) supersedes brief-headline's Part B, the three candidate top lines on severity (`c92dc5a`). They are not carried, and `check:topline` does not exist here.
  - brief-headline's Part A (`213882e`) is satisfied by the "statements" relabel (D27).
- **Retired.**
  - Local annotated tag `brief-headline-retired` on `54925ca` keeps every commit.
  - The worktree was removed with `git worktree remove --force`. Its `checks/data` was a link to the main checkout's, so no run rows went with it.
  - Its two untracked check reports (`links-303f15f.json`, `records-303f15f.json`) were copied to the scratchpad first.
  - The branch was deleted.
  - The Vite server another session had on port 5196 for that worktree was not stopped; it now serves a folder that is gone.
- **Another session, branch `design-ceilings`.** It is built on brief-headline's head and runs its own "Design ceilings" change set, reusing gap-score's design modules (its D1), with commits from 16:28 on. Deleting `brief-headline` does not touch it, since its branch holds those commits. Nothing here reads or changes it.

## Constants and readings, set before the numbers (C2–C9)

- **C2. BOUND_WIDTH_UNREPORTABLE = 0.20** (PROVISIONAL): a fifth of the figure's scale. Shares and AUCs are read on 0 to 1, and a gap in steps over the claim scale's span of 4.
  - Above it, the figure is withheld and its bounds printed in its place. At a fifth of the scale, a share can sit on either side of the landmarks a reader uses (a quarter, a third, half), so it says nothing about size.
  - No validation signal exists for a reportability width, so nothing is swept. The count withheld at 0.10 and 0.30 is printed beside it, for information only.
  - Second reading: a figure is withheld when its bounds take in the landmark its question turns on: 0.5 for "most" and for an AUC's chance, 0.40 for P3.
- **C3. NULL_MARGIN = 0.05 AUC** (PROVISIONAL): about the half-width of the bootstrap interval already on the worst-gap AUC ([0.413, 0.504], ±0.046). A smaller difference cannot be told from resampling in this corpus.
  - Second reading: the paired bootstrap interval of the candidate's AUC less length's takes in 0.
- **C4. The worst a document could read** (primary): what the data supports. The asserted level of every key claim is recorded even when its gap is not. The worst puts each unread key claim at its asserted level less the best limit it has apart from its own study, which is the no_own_study reading. The best puts it at 0.
  - Secondary: the scale's maximum, whatever the document asserts.
  - The 23 short documents have no key claims, so both readings put them at the scale's maximum (worst) and 0 (best).
- **C5. Bounds on an AUC** (primary): the sharp bounds. Unscoreable firm reports at their worst and unscoreable papers at their best give the upper bound; the reverse gives the lower.
  - Secondary, literally as written: every unscoreable document at its worst, then every one at its best. This is not a bound for an AUC, since the AUC does not move one way when both groups move together.
- **C6. The shares "the same way"** (primary): the gap's unscoreable documents are blanked for the shares too, and bounded at share 0 and share 1, so every candidate is read on the same documents.
  - Secondary: each share on every document where it exists, which needs no bound.
- **C7. Length.** Statements are the judged sentences; claims are the claim count. Statements are primary, since they do not depend on the claim grouping.
  - Length is read in whichever direction separates better (primary, the reading that makes length stronger) and also as oriented.
- **C8. Length matching.** Papers are taken in an order shuffled with seed 20261220. Each is matched without replacement to the firm report nearest in log length, within a caliper of 0.10 (about 10%).
  - The primary set is documents where all four candidates exist; the second set gives each candidate its own documents.
  - Intervals come from 2,000 resamples of matched pairs.
- **C9. "A particular kind of document"** (Part B's call; the rule is set here and decides the call): the unscoreable set is a particular kind if either holds:
  - any category of document type, publisher class, year or format with 30 or more documents has an unscoreable share more than 15 points from the corpus's 42.5%;
  - the unscoreable and scoreable medians of either length differ by more than a quarter.

  Otherwise it is read as like the corpus. Description only: no model, no weights, no imputation.

## Predictions, stated before any of these figures were computed

- **B.** A particular kind: shorter documents, more corporate and general web pages, fewer firm research reports.
- **C.**
  - Every AEC-wide headline figure on the scored set is withheld at 0.20, since a share's bound width is close to the unscoreable share (0.425).
  - Peer-only figures stay inside it (15.3% unscoreable).
  - More than half the headline figures are withheld, so with B, **gate 1 trips**.
  - Under the sharp bounds the retired share's lead over the worst gap does not survive: the two intervals overlap.
- **D.**
  - Length alone separates at an AUC between 0.55 and 0.75, best direction.
  - The retired share correlates with length more than the gap measures do.
  - Length comes within NULL_MARGIN of the worst gap and the median (both near or below chance), not of the retired share. **Gate 2 does not trip.**
- **F.** The 57.3% moves by under 2 points under Part C's bounds, since only the 24 documents with no readable text lack it.

## Gates

| Gate | Result |
|---|---|
| 1. The unscoreable are a particular kind, and more than half the headline figures are withheld | **TRIPPED.** A particular kind by C9 (document type), and 7 of 13 headline figures above 0.20. |
| 2. Length alone within NULL_MARGIN of every candidate | Not tripped. Length is within it of the worst gap, the median and the argument share, not of the retired share. |
| 3. The pre-run fix moves a figure other than the undetermined share | **TRIPPED** under the primary reading (moved); not under the secondary (carried). See Step 0. |
| 4. Cherry-picking Part A conflicts in a file that computes a score | Not tripped. |

Per C1, every part ran, and nothing was adjusted to clear a gate. Gates 1 and 3 are Kyle's to read.

## Results (`scripts/consolidation-read.mjs`, report `checks/reports/gap-score/consolidation.json`)

All from gs-D's rows. No corpus run, no constant from the first change set moved.

**Part B.**
- 788 of 1,854 AEC documents (42.5%) cannot be scored: 765 with an undetermined design and 23 with fewer than three claims. On the peer side it is 23 of 150 (15.3%).
- They are **a particular kind** by C9, by document type:
  - corporate pages 67.1% unscoreable (379 of 565);
  - journalism 73.0% (54 of 74);
  - general web 53.8%;
  - firm research 26.5% (155 of 586);
  - research 32.6%;
  - vendor studies, alone or with firm research, 0% (132 documents).
- Publisher class ranges from 28.2% (Architecture) to 49.4% (Construction); no class with 30 or more documents passes the 15-point rule.
- By year, 33.1% (2024) to 53.4% (2022); 455 documents have no year, at 46.8%.
- Unscoreable documents are shorter: median 108 statements against 127 (−15%) and 81 claims against 97.5 (−17%). Neither passes the 25% rule.
- The upper tail differs most: 90th percentile 419 statements against 776.
- Every row carries the same engine build (`cc9b745-partD`).
- The 24 documents with no readable text are 17 Design, 4 Construction and 3 Architecture.

**Part C.**
- 7 of 13 headline figures are withheld at 0.20 (8 at 0.10, 4 at 0.30):
  - AEC near maximum, AEC median worst gap, AEC median key-claim gap;
  - all four AUCs.
- The peer figures and P2b's step shares stay inside the width.
- The straddle reading withholds 7 of the 9 it can judge, and leaves the 4 medians to the primary.
- P2b's point figures were computed over every tally, with unread claims at 0 steps, which is the best reading. On the scored documents alone they are 24.7%, 22.7% and 2.8% against 24.1%, 22.2% and 2.7%.
- At the worst reading, causal claims with nothing behind them overtake descriptions as the largest single source (30.6% against 27.0%).
- P1's outcome survives its bounds: the AEC near-maximum share is at most 45.9% under the data reading, so "most" fails for every assignment. Under the scale reading it could reach 64.6%.
- P4 (primary, same documents): the worst gap [0.274, 0.579] and the retired share [0.440, 0.952] overlap, so P4's "contradicted" cannot be shown.
- Under C6's second reading, the retired share on every document where it exists needs no bound (0.910), and the worst gap's upper bound is below it, so P4 stays contradicted.
- A point figure can sit outside its own bounds (science news: point 0.444, bounds [0.348, 0.435]). The point counts scored documents only, and the bounds count every document. Even at its worst, an unscoreable document asserts too little to sit near the maximum.

**Part D.**
- Length alone, on the same 127 papers and 1,066 firm reports:
  - statements 0.700 [0.671, 0.730]; claims 0.690 [0.662, 0.720];
  - shorter reads worse; on every document 0.747.
- It is within NULL_MARGIN of:
  - the worst gap (0.457);
  - the median (0.568);
  - the argument share (0.687; paired difference −0.013 [−0.069, 0.041], which takes in 0).
- So by the rule those three have not been shown to measure anything else.
- The retired share is 0.201 [0.161, 0.237] above length.
- Length-matched (127 of 127 papers, statements; length AUC after 0.498):
  - worst gap 0.500 [0.420, 0.579];
  - median 0.518 [0.452, 0.582];
  - argument share 0.722 [0.663, 0.782];
  - retired share 0.923 [0.892, 0.950].
  - Matched on claims: 0.439, 0.492, 0.710 and 0.920.
- Correlation with length (Spearman, read as "worse", statements):
  - within firm reports: worst gap 0.08, median −0.10, argument share −0.03, retired share −0.04;
  - within papers: 0.04, 0.02, 0.17, 0.29.

**Part E.**
- The headline joins the median to the worst gap in one sentence: "Its furthest claim asserts a cause, two steps past what its one-time survey can show; the median key claim stays within its evidence."
- The median left the box and the gap section (C11).
- Four candidate wordings are in `gapCopy.js`; 'median' is shown, PROVISIONAL.
- Rendered on Fixture C and gba-news-2015, in node and in the browser.

**Part F.**
- 1,062 of 1,854 AEC documents (57.3% [55.0, 59.5]) state no design in any sentence the reader finds; peer 18 of 150 (12.0% [7.7, 18.2]).
- Bounds [56.5%, 57.8%]: only the 24 documents with no text lack a value.
- By type: corporate 91.3%, general web 92.3%, journalism 94.6%, research 38.8%, firm research 28.0%, vendor studies 8.8% and 12.0%.
- By class: Design 59.8%, Construction 60.5%, Architecture 33.1%, Engineering 41.5%.
- By year: from 40.0% (2024) to 64.5% (2016–2017); 78.7% where no year is recorded.
- The 7 papers whose abstract and methods disagree are in `partA-design.json` (`disagreements`) and in the report.

**Gate 3, reconstructed** (the 249 documents before the fix, read as no_own_study):

| Figure | Before | After |
|---|---|---|
| coverage AEC / peer | 1,315 / 131 | 1,066 / 127 |
| P1 near maximum | 40.5% | 38.5% |
| peer near maximum | 34.4% | 33.9% |
| median worst / median key, AEC | 2 / 1 | 2 / 1 |
| worst-gap AUC | 0.468 | 0.457 |
| median AUC | 0.593 | 0.568 |
| argument share, same documents | 0.694 | 0.687 |
| retired share, same documents | 0.909 | 0.901 |
| P2b describe / cause with nothing / cause on a survey (approximate) | 25.9 / 24.4 / 2.4% | 24.1 / 22.2 / 2.7% |

No prediction's outcome changes across the fix except P3's (27.8% before, 41.3% after).

## Predictions against outcomes

- **B: a particular kind.** Held, by document type. Lengths are shorter but under the rule.
- **C: every AEC-wide figure withheld.** Partly. P2b's AEC step shares are not withheld: their tallies include every document's read claims, and only uncited unread claims move.
- **C: peer figures inside.** Held.
- **C: gate 1 trips.** Held, 7 of 13.
- **C: the retired share's lead does not survive.** Held under C6's primary reading. Under the second it survives.
- **D: length AUC between 0.55 and 0.75.** Held, 0.700.
- **D: the retired share correlates with length more than the gap measures.** Contradicted within firm reports (−0.04 against 0.08 and −0.10). Held within papers.
- **D: length within the margin of the gap measures, not of the retired share.** Held, but the argument share is within it too, which I did not predict.
- **D: gate 2 does not trip.** Held.
- **F: moves under 2 points.** Held, 1.3 points.

## Part G: why the retired all-claims share stays retired

The retired share reads 0.901 on the scored documents and 0.910 on every document where it exists, against the worst gap's 0.457. This change set does not reinstate it. The reasons, so a later session with the separation table in front of it does not reopen this on that table alone:

1. **Telling papers from firm reports is not what the verdict is for.** The verdict says how far a document's claims go past what their evidence could show. A measure that separates the two genres has shown that the genres differ, not that it reads evidence: being peer-reviewed is a fact about a document's route to print, not a measure of how well each claim is backed. Separation was P4's test, and the change set rules that winning it does not by itself bring a measure back.
2. **It answers a different question.** It asks whether each claim passes the old flags (does it cite anything, is its wording firmer than its source), not how far what it asserts goes past what its study or its cited work could show. Two documents can tie on it while one asserts causes from a one-time survey and the other asserts findings.
3. **On the same documents, its lead cannot be shown once the unscoreable are bounded**: [0.440, 0.952] against [0.274, 0.579] (C6, primary). On its own documents it needs no bound and does lead (C6, second reading). That reading is reported, and it is not the primary.

**One reason given for retiring it does not hold.** The change set said the share detects writing style: length and restatement. The computed checks contradict that:
- matched on length it reads 0.923 [0.892, 0.950];
- matched on restatement (statements per claim, computed for this entry after Part D was read) it reads 0.914 [0.877, 0.947];
- within firm reports its correlation with length is −0.04;
- firm reports restate slightly less than papers (median 1.21 statements per claim against 1.27).

Whatever separates the genres on it, it is not length or repetition. No later session should cite length or restatement as the reason it is retired.

**What would change the decision** (computed; no labeling):
- **Within a genre.** Within one document type, documents with a determined study of their own read better on the share than documents with no study of their own, by more than length accounts for. That would show it tracks evidence and not only genre.
- **Citation habit.** Matched on how often statements cite anything at all, it still separates papers from firm reports. That would show it reads more than whether a sentence carries a citation.
- **A ranking test that is not genre separation.** The gap measures fail such a test and the share passes it.

None of these was run here.

## C12. The median's wording, decided

Kyle, asked which of the four wordings the headline should use: "make an executive decision". Chosen: **"the median key claim"**, which was the one already shown. The headline reads "…two steps past what its one-time survey can show; the median key claim stays within its evidence."

- **"half its key claims"** reads as exactly half: on Fixture C, 9 of 12 key claims are within their evidence.
- **"a typical key claim"** is vague about what "typical" means.
- **The count** ("it is the only one of its 12 key claims to go that far") answers exception or pattern most directly, but Part E asked for the median, and a count is not a median.
- "Median" is a common word, and it says exactly what is measured.

The other three wordings are removed from `gapCopy.js`; their renders stay in `CONSOLIDATION_REPORT.md`. No brief target moved.

## F. Dec. 21, 2026: Fixture A's misread fixed, and recommendations on the open items

Kyle: "make recommendations on all and continue". Same standing rules. Nothing pushed; The List and the live site untouched.

### F1. Two sentences the design reader passes over (DESIGN_READER_VERSION 2)

design-ceilings D13 found Fixture A (CADRE's state-of-the-field review) read as a **model** from three sentences under the heading the layout reads as "Methods & Measures":
- "Agent-based modeling and computational simulation enable the prediction of environmental effects before construction…": what a method can do, not what this document did;
- two entries in its directory of research centers, each carrying a web address ("…computational modeling of human-environment interactions").

Its own sentence, "This state of the field review… synthesizes emerging evidence…", already cued a review, one sentence against three.

The fix, in `src/engine/design/read.js` with the patterns in `src/engine/lexicons/design.js` (the design reader only: the profile does not read them, so no flag, tier or rung moves):
- **LISTING.** A sentence carrying a web address is passed over unless it is strongly attributed to the document's own current work, as a sentence citing other work already is. A web address points at another organization's work the way a citation points at another study.
- **CAPABILITY_AFTER.** A design cue that opens its sentence (at most CAPABILITY_LEAD_WORDS = 3 words before it) and is the subject of *can, could, may, might, enables, allows, permits, offers, provides, helps* or *makes it possible* is not counted. Rule 4: the reading that claims less.

Both are PROVISIONAL, stated defaults; nothing was swept.

**Fixture A** now reads review_synthesis (0.667, from its own abstract sentence). Its headline: "Its furthest claim asserts a cause, two steps past what its review of other studies can show; the median key claim goes one step past." It was "four steps past what its model can show".

**Validation** (`scripts/design-validate.mjs`): unchanged at the chosen 0.50, 45 of 52 papers agree (0.865), the same confusion matrix. At 0.70 the papers determined from both fall from 7 to 6, all agreeing.

**Runs** (frozen engines, as before; tooling in the session scratchpad):
- **gs-H0**: head `75cb864`, unchanged, as the control. It matches gs-D on every sentence and every gap value. It differs only in the limit labels D24 and D25 changed after gs-D (see the correction below).
- **gs-F1**: with the fix. Against gs-H0: no sentence's tier, rung or flag moved (1,900 AEC and 150 peer documents the same), and every peer row is identical. In AEC, 49 design readings changed, 30 gap rows and 23 claim counts. Eight documents changed class:

| Document | Before | After |
|---|---|---|
| Fixture A (CADRE) | simulation_model | review_synthesis |
| Perkins&Will research journal vol. 2.02 | simulation_model | review_synthesis |
| Dodge, safety management SmartMarket 2026 | design_undetermined | cross_sectional_survey |
| Dodge, prefabrication and modular SmartMarket 2020 | case_single_site | cross_sectional_survey |
| Arup, hydrogen production from thermal constraint management | simulation_model | design_undetermined |
| Arup, tomorrow's living station | case_single_site | design_undetermined |
| Arup, it's alive (tall buildings) | case_single_site | design_undetermined |
| Jensen Hughes, the case for universal design | case_single_site | design_undetermined |

The Arup hydrogen report's model reading came from "CfD" (Contract for Difference) in a footnote and glossary carrying a web address, which the profile's `\bCFD\b` cue reads case-insensitively as computational fluid dynamics. The listing rule drops those sentences. **Gap logged, not fixed:** the cue itself is in the profile's lexicon, which feeds rungs, so changing it is outside a read-only fix.

**Figures, gs-D (as reported) → gs-F1** (`scripts/consolidation-read.mjs`, `scripts/gap-read.mjs`; the three report files in `checks/reports/gap-score/` now read gs-F1):

| Figure | gs-D | gs-F1 |
|---|---|---|
| Unscoreable AEC share | 42.5% | 42.7% |
| design_undetermined / scored AEC | 765 / 1,066 | 768 / 1,063 |
| P1, near the maximum (withheld) | 38.5% | 38.5% |
| Worst-gap AUC (withheld) | 0.457 | 0.457 |
| Median key-claim AUC (withheld) | 0.568 | 0.568 |
| Argument share AUC (withheld) | 0.687 | 0.687 |
| Retired share AUC, same documents (withheld) | 0.901 | 0.901 |
| Length alone | 0.700 | 0.699 |
| Withheld at 0.20 | 7 of 13 | 7 of 13 |
| Gates 1, 2, 3 | tripped, not, tripped | the same |

**A correction found on the re-read (labels, not the fix).** The step shares by cell (P2b; H7 to H9) were computed on gs-D's labels. D24 and D25, both after gs-D, changed only labels: a tie between "nothing" and a determined own study now names the study. The steps are the same, but steps that gs-D filed under "nothing behind them" now sit under the document's own design. On today's labels:
- descriptions with nothing behind them: 16.0% [16.0%, 22.3%] (reported 24.1% [24.1%, 27.0%]);
- causal claims with nothing behind them: 14.9% [14.9%, 26.5%] (reported 22.2% [22.2%, 30.6%]);
- causal claims on a one-time survey: 2.8% [1.6%, 2.8%] (reported 2.7%).

P2b's outcome does not change: it stays contradicted, and the same cell leads at each reading (descriptions as reported, causal claims at the worst). Only the levels fall.

### Recommendations on the open items

**R1. What the brief leads with.** *Withdrawn by F2's rule, Dec. 21: the citation rate alone separates as well as the share does (0.905 against 0.910). See F2's results.* As first written: lead with the share of all claims that hold (Kyle's Dec. 20 lead, `result.whole`). Keep the gap headline beneath it as the explanation, and show it only where the design is determined. Rank nothing by the worst gap.
- The share exists on every document. The gap can't be read on 42.7% of AEC documents, and those are a particular kind (gate 1: corporate pages 67%, journalism 73%). A gap-led List would drop most of them.
- The objection to the share does not hold. It does not track length or restatement: 0.923 matched on length, 0.914 matched on restatement (Part G).
- The gap measures fall to chance once length is matched. 7 of the 13 headline figures are withheld, all four AUCs among them.
- Part G's first point stands, so this is not "the share separates the genres, so it wins". The case is that it can be read on every document, it is not a proxy for length, and it is what the brief already says in words. The gap answers the sharper question, how far the worst claim goes, and that is the line a reader checks first.
- Before Part G, run the computed test Part G names that needs no labeling: whether the share still separates papers from firm reports once matched on how often statements cite anything at all. If it doesn't, the share is mostly reading citation habit, and R1 should be revisited.
- This reverses the direction of the gap-score change set ("the score stops being a count"), so it is Kyle's to approve. Not built here.

**R2. The results past the tripped gates.** Let them stand as description. Keep the 7 withheld figures withheld. Put none of them on the Method page or the brief, and ratify no constant from runs gs-D or gs-F1. D23's fix stays: it is a bug fix, and both sides are recorded.

**R3. Fixture A.** Done (F1).

**R4. Part G** (the one corpus re-run at the build to be deployed, a new ledger tag, The List restamped).
- Kyle decided the lead on Dec. 21 (F3: the gap). Part G waits only for his go, since the restamp writes whatever leads, and The List should lead with the same measure as the brief.
- Then: re-run at that build, tag the ledger, and write the restamp. Kyle runs the v4 SQL in Supabase. Then merge gap-score into main and push.
- Merging takes Compare firms down (claim-unit `2f32b19`) until it is rebuilt on the new measure.
- Each of the restamp, the SQL, the merge and the push writes live data or publishes, so each waits for Kyle's go. The report pages (`/list/<firm>/<report>`) follow Part G.

**R5. The undetermined 768.** Settling them needs a person reading a sample. Under R1 they stop blocking anything: they keep the verdict and lose only the gap line. Defer.

**R6. Taken-as-given claims** (branch `given-claims`). Park it unmerged; every B–F result is stamped not interpretable. If it is reopened:
- Count prevalence by firm, not by document. All 20 of the most prevalent clusters are at least 80% one firm, so a document count measures house boilerplate.
- Read the 32 validation pairs it failed to join first: they decide whether the model can reach 0.90 at all.

**R7. Salience constants and the 5.8% page-furniture leak.** Leave them unratified. Design-ceilings' furniture filter didn't move the leak. Under R1 the key claims feed only the explanation line and the median. Revisit only if a title line or caption shows as the quoted furthest claim on a brief people see.

**R8. Housekeeping.** Fast-forward the main checkout's `main` to GitHub (one commit behind: the privacy page, `72a50ec`). Leave the untracked check-run reports as they are.

### F2. The citation-habit test (stated before any figure was computed)

Kyle: "Run the test". This is the computed test Part G names, and the one R1 said to run first. Does the retired share (the share of all claims that hold, as shipped at `cc9b745`, run ed-lead) still separate peer-reviewed papers from firm reports once the two are matched on how often their statements cite anything at all? If not, it mostly reads citation habit.

Seen before this was written: pooled over statements, 61% of peer-paper statements and 86% of firm-report statements sit at the unsourced rung (run gs-F1's sentence rows). No per-document citation rate, and no figure below, had been computed.

**The measure.** A document's citation rate is the share of its judged statements that cite outside evidence, by the engine's own test, `citesExternal` (`src/engine/claims/argument.js`): a marker, footnote or hyperlink, a "Source:" caption naming someone else, or a citation token in the sentence. It is recorded per document by `scripts/sentence-baseline.mjs` as `cites` (run gs-F1c: the gs-F1 engine, `0d04b7d`, with the field added). The share is `lead(d)` as in Parts D and G.

**Readings** (rule 3: both computed, never pooled):
- **Primary:** citation = `citesExternal`, on the share's own documents (every document with both the share and a citation rate).
- **Second, the citation:** any source = a rung above the floor. This includes the document's own data and named sources, the input the old unsupported flag reads.
- **Second, the documents:** Part D's same documents (those every candidate scores).

**Constants** (PROVISIONAL, stated defaults; nothing swept):
- CITE_CALIPER = 0.02, absolute, on the citation rate. Each paper takes the nearest unused firm report within it, papers in a seeded random order, as Part D's length match does. Pairs at 0.01 and 0.05 are printed for information; nothing is chosen from them.
- MIN_PAIRS = 30. With fewer matched pairs the matched reading is NOT INTERPRETABLE (rule 1).
- NULL_MARGIN = 0.05 (C3, unchanged). Seed 20261220, 2,000 bootstrap draws (pairs resampled).

**What decides R1** (primary reading). R1 stands only if all three hold:
1. At least 30 matched pairs.
2. Matched on citation rate, the share's AUC is at least 0.70, and its 95% interval lies above 0.5. 0.70 is what length alone reaches (0.699), so below it the share separates no better than one document trait does.
3. The citation rate alone is more than NULL_MARGIN below the share's AUC on the same documents.

If 1 fails, the test decides nothing and R1 rests on its other grounds. If 2 or 3 fails, R1 is withdrawn: the share mostly reads citation habit, and the lead goes back to Kyle with both measures' limits stated. The second readings are reported beside it and decide nothing.

**Predictions** (mine, before computing):
- PH1: the citation rate alone separates at 0.75 or more.
- PH2: at least 30 pairs match at 0.02.
- PH3: matched, the share falls from about 0.90 and stays at 0.70 or more, so R1 stands.
- PH4: on the any-source reading, the share falls further than on the primary, because the old unsupported flag reads that very rung.

### F2. Results (run gs-F1c; `scripts/consolidation-read.mjs`, `citationHabit` in `checks/reports/gap-score/consolidation.json`)

Run gs-F1c is gs-F1's engine (`0d04b7d`) with the `cites` field added. Every other row field is identical to gs-F1, and so is every other figure in the report.

**Citation rates.** Papers' median is 22.3% of statements citing outside evidence (quartiles 17.1% to 28.2%; 1 of 150 at zero). Firm reports' median is 4.6% (1.8% to 10.6%; 243 of 1,831 at zero).

| Reading | Share, unmatched | Citation rate alone | Matched pairs | Share, matched | Rule | Verdict |
|---|---|---|---|---|---|---|
| **Primary** (outside citations, own documents) | 0.910 [0.889, 0.929] | 0.905 [0.885, 0.922] | 144 of 150 (rate after: 0.502) | 0.742 [0.697, 0.787] | 1 holds, 2 holds, **3 fails** | **R1 withdrawn** |
| Any source (second) | 0.910 | 0.906 [0.887, 0.924] | 133 | 0.598 [0.566, 0.635] | 1 holds, 2 fails, 3 fails | decides nothing |
| Same documents (second) | 0.901 | 0.901 | 114 of 127 | 0.732 [0.680, 0.787] | 1 holds, 2 holds, 3 fails | decides nothing |

At the information calipers (primary), 0.01 gives 138 pairs and 0.745, and 0.05 gives 146 pairs and 0.742. Within each group, the share rises with the citation rate (Spearman: papers 0.34, firm reports 0.59), and much more with the any-source rate (papers 0.92, firm reports 0.72).

**What it says.**
- Across the corpus, counting how often statements cite does as well as the share at telling papers from firm reports. The share's lead over that count is 0.005.
- The share is not citation habit alone. Among documents that cite equally often, a paper still reads better than a firm report in 74% of pairs (matched medians: papers 0.45, firm reports 0.34). That is above what length alone reaches.
- Most of the rest is whether statements carry any source at all. Matched on that, the share falls to 0.60, and within papers it moves almost in step with that rate (0.92). That is the rung the old unsupported flag reads, so this was expected (PH4).

**Predictions.**
- PH1 held: 0.905.
- PH2 held: 144 pairs.
- PH3 contradicted in its conclusion. The matched share held at 0.742, but R1 fails on rule 3, which PH3 did not foresee: the citation rate alone does as well as the share.
- PH4 held: 0.598 against 0.742.

**Consequence.** R1 is withdrawn, as the rule says. Neither candidate has shown it reads evidence better than one document trait:
- the worst gap is at chance against papers, and can't be read on 42.7% of firm documents;
- length alone reaches 0.70;
- the share does no better than counting citations, and once matched on whether statements carry any source it reads 0.60.

The brief stays as built on gap-score: the gap leads, with the count of claims within their evidence beneath it. What leads, and what The List shows at Part G, is Kyle's call with these limits stated. Part G's third test (a ranking test that is not genre separation) was not run.

### F3. Kyle's decision: the gap leads the brief (Dec. 21, 2026)

Asked whether to keep the brief leading with the gap as built, after F2 withdrew R1, Kyle said: "Keep the gap lead".
- The brief stays as built on gap-score. The gap box leads, and the headline names the furthest claim and its limit, with the median key claim. The count of claims within their evidence sits beneath. No code changes.
- Documents whose design can't be read (42.7% of firm documents) get no gap reading. That is a known cost of this choice, stated to Kyle before he decided.
- What it decides for Part G (R4): The List should show the same measure the brief leads with, so its column becomes the gap, not the 0–10 number. How a List row shows a document the gap can't read is still open. It is decided when Part G is built, before any restamp. Each live step (the restamp, the v4 SQL, the merge, the push) still waits for Kyle's go.
- Not changed: none of the constants is ratified, and the withheld figures stay withheld (R2).

## G. Dec. 21, 2026: Part G prepared, nothing live

Kyle asked: "Prepare Part G". Everything below is on the branch and in the gitignored `checks/data/`. Nothing is pushed, merged or run in Supabase. The steps that make it live, in order, are in `docs/gap-score/PART_G.md`, and each waits for Kyle's go.

### G1. How The List shows a report the gap can't read

F3 left this open. Decided here, toward the reading that claims less: The List says what the brief says, in the brief's own words (`gapLabel`, `GAP_REASONS_SHORT` in `src/engine/gapCopy.js`, shared by the box and the cell).
- **A scored report:** "Within its evidence" or "Two steps past", and the scale (claim or advice).
- **A report not measured:** "Not measured" and the reason in a few words, e.g. "Doesn't say how its own work was done". It is never given a number, and it sorts after every measured report in both directions. A filter shows only these.
- **A reader's entry added before the gap:** "Earlier build". Its 0–10 number stays in the table and is not shown.
- **A firm's line:** the median worst gap of its measured reports, and how many were not measured.

### G2. Who is on The List: held as it is

Part G restamps; it does not reload. The update changes only the reading of the 1,809 audit entries already listed: the gap, the claim counts, the build, and the legacy score emptied. It adds no entry, removes none, and moves no name, date or link.

The run reads 45 AEC reports The List doesn't hold. The legacy score left them off because each has fewer claims than it needed. Of the 45, 17 get a gap reading; 5 are not measured because they don't say how their work was done, and 23 because they have fewer than three claims. `scripts/list-load.mjs --gap --add-new` adds them. Whether to add them is Kyle's call.

### G3. The ledger run

**Writer.** `scripts/audit-corpus.mjs` is extended, the details writer only (Part G: "Extend the details writer only. Never the engine."). Every new field is read from the result the site computes:
- **Row:** the gap (status, reason, worst, scale, median, design), the brief's claim counts, the run date, and each judged statement as `sentence-baseline.mjs` writes it.
- **Details (Option B):** for each picked statement, its severity, its claim's gap and ceiling, and its offset and end in the text as read. A statement is found the way `locateSentences` finds it, with whitespace runs as one space. With `--pages` it also gets its PDF page. Page texts are cached beside the text cache and used only when they rebuild the cached text exactly. The key claims are added too.
- **Smoke test:** on Fixture A, Fixture C and one Arup report, all 890 picked statements were found, and each span reads back as its statement.

**Runs.**
- `partg-7850bfb`: the dry run.
- `partg-953daf1`: the run at the build to be deployed. `953daf1` is the commit whose engine files the deploy must match.
- Both cover 1,900 documents, the same as the List's ledgers plus gold. Every AEC upload is read: 1,857 ok, 21 empty, 3 not in English. The 14 missing are gold-corpus documents.
- `partg-953daf1` matches the dry run on every statement, gap and engine signature, across all 1,900 documents. Eleven brief headlines differ: the quarter-step medians, worded at G5.

**Reconciliation**, on statements, not scores (`checks/reports/gap-score/partG-list.json`):
- All 1,854 AEC reports the List can take have every statement judged as in run gs-F1c: the same statements, tier, rung, flag and overreach.
- Every gap (status, worst, scale, median) is gs-F1c's.
- Each of the 791 reasons a gap was not measured maps to the brief's wording.

**On The List after the restamp:** 1,046 entries have a gap; 763 are not measured, all because the report doesn't say how its own work was done.

**Matched to the live List.** The restamp's 1,809 text hashes are exactly the 1,809 in the files that loaded and counted the live entries (`list-counts.sql`, `list-restamp-to-90fa8b3.sql`). Text extraction hasn't changed since `90fa8b3`.

### G4. The update, written and not run

**Version 4 of `docs/the-list.sql`, rewritten.**
- The version written on Dec. 19 for the argument (key claims held, a GRADE-style level) was never run. It is replaced, since the brief leads with the gap (F3).
- New columns: `gap_status`, `gap_reason`, `gap_worst`, `gap_axis`, `gap_median`, `claims_hold`, `claims_of`.
- New constraints: `list_entries_gap`, `list_entries_claims_hold` and `list_entries_score_or_gap`.
- The insert policy now takes an entry with a gap or a score, so a page loaded before the deploy can still add.
- Medians fall on quarter steps (0.25 to 2.25 occur), so both distances are `numeric(3,2)`.

**`scripts/list-load.mjs --gap --build <sha> --against gs-F1c`** writes `checks/data/list/list-gap-<sha>.sql`, a single transaction. It writes nothing unless:
- the build's engine files (`ENGINE_PATHS`: `src/engine`, `src/ingest`, `src/rubrics`, `briefTop.js`, `checks/lib`, `package-lock.json`) are the run's;
- every statement and gap reconciles;
- every listed report is read.

The SQL itself rolls back if any audit entry is left without its gap.

### G5. The copy

What still spoke of a score as the reading now speaks of the gap:
- The List's view label and the branch page's posture line;
- the footer's fine print and `/legal`;
- the add form, and Method's "Your document";
- Method's header, eighth step, "numbers on a brief" and limits heading.

**Data statements.** Legal, Method and the form list exactly what `rowOf` sends:
- the details confirmed;
- the gap with its scale and median, or why it wasn't measured;
- the claims within their evidence;
- the statement and flag counts;
- the build and the text's fingerprint.

The text is never sent.

**Method's limits** publish claim-unit decision 31's restatement limit in plain words: about seven in ten of a looser reading's restatements are joined, fewer in marketing and opinion.

**A wording fix on the brief.** A median that falls on a quarter step was rounded down to a half step: 0.75 read "half a step past", 1.25 "one and a half steps". It now reads "between half a step and one step past", and 0.25 reads "less than half a step past". This affects 11 of 1,070 scored briefs. It keeps C12's wording ("the median key claim"), and no brief target moved.

**Compare firms** stays down ("being rebuilt"), as on this branch since claim-unit.

### G6. Open for Kyle

1. **Go-live** (`PART_G.md`): run versions 3 and 4 in Supabase, merge `gap-score` into `main` and push, then write and run the restamp for the pushed build.
2. **The 45 reports** the legacy score left off (G2): add them or not.
