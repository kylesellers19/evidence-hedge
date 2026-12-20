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
