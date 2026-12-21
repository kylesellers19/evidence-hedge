# Claim lanes: session log

Read this first after a compaction. It holds the baseline, the inventory, the predictions as stated before any run, every decision with its alternative, every constant and where the run is.

## Where the run is

- [x] Baseline tag, worktree, log
- [x] Part 0: inventory (below)
- [x] Predictions L-P1 to L-P6 written, with how each is read, before Part A runs
- [ ] Part A: the design reader passes over method sentences attributed to other work
- [ ] Parts B to E: lane per claim, the marketing requirement table, `resolveCeiling`, scope features
- [ ] The one corpus run (cl-A), and Part A's moved figures
- [ ] Part F: the rewrite harness
- [ ] Part G: the separation table and the negative control
- [ ] Part H: copy candidates, none shipped
- [ ] Completion report

## Baseline

- Branch `claim-lanes`, worktree `.claude/worktrees/claim-lanes`, from `gap-score` at `1de1d0c`. Tag `claim-lanes-baseline` (local, not pushed) on `1de1d0c`.
- `checks/data` and `node_modules` are links to the main checkout; `fixtures/cache` is a copy (`scripts/worktree-setup.sh`).
- Nothing is pushed. Nothing is written to The List. The List's write path, Stage 4's proximity linker, the academic ceiling table and the conference module are not touched.
- Seed for every bootstrap and every sample: 20261221.

## Standing rules (from the prompt's decision rules)

1. Halt the part, not the session. A part that cannot be read says `NOT INTERPRETABLE` and why.
2. Sweep a constant where there is something to sweep against, and report the sweep; otherwise use a stated default.
3. Two defensible readings: compute both, name the primary, never pool them.
4. Resolve ambiguity conservatively: the reading that claims less.
5. Never retune a scoring constant to fit a result. Record the miss.
6. Every constant introduced is marked `// PROVISIONAL — not ratified` and listed in the ratification table.

Hard stops (from the prompt): Part A changing claim counts on any document whose study type did not change; lane assignment changing more than 60% of claims' ceilings; any Part F rewrite that cannot be generated deterministically.

## Part 0: inventory

### 1. Where a claim record is built, and what it holds

There are three claim-shaped records today, at three grains.

- **The judged statement** (one sentence), built in `src/engine/analyze.js` (`claims = raw.map(...)`, from `extractClaims`). Fields: `text`, `k` (sentence index), `citations`, `tier`, `rung`, `citedRung`, `inDocument`, `inDocumentBasis`, `discounted`, `flag`, `explanation`, `disclosed`, `certainty`, `function`, `register`, `recommendation`, `attribution`, `evidence`, `overreach`. Later passes add `sort`, `sortRule`, `designMethod`, `claimId`, `severity`.
- **The claim record** (`src/engine/claimRecord.js`, `buildClaimRecord`), one per judged statement, read-only: `text`, `causal_strength`, `certainty`, `attribution`, `evidence`, the three scope markers `generic`, `present_tense`, `action_guiding`, `identification_strategy`, six coded fields (unresolved until human coding), `genre`. Each field is `{ value, tier, span, status }`.
- **The claim unit** (`src/engine/claims/identity.js`, `result.units`): one claim however many statements say it (`id`, `canonical`, `members`, `statements`, `sort`, tier spread). The gap scores units (`src/engine/gap.js`, `result.gap.claims`): `asserted`, `assertedLevel`, `ceiling`, `gap`, `max`, `source`, `sourceDesign`, `weakest`, `sourceBasis`, `assumption`.

None of the three carries a lane. The scope markers Part E asks for already exist on the claim record (`scopeMarkers`), except "present tense where the study was past", which needs the document's study.

### 2. Where rubric and posture are read, and every place that assumes one per document

One rubric and one posture are chosen per document, before `analyze` runs, and everything downstream reads them as the document's:

- Routing: `src/rubrics/route.js` `routeDocument` (genre roles → `judgmentFor` in `src/rubrics/hybrids.js` → the standard and a composed rubric; `classifyPosture` → posture). Callers: `src/App.jsx`, `src/pages/EntryPage.jsx` (`autodetect`), `src/pages/RubricBranch.jsx`, `src/pages/MethodPage.jsx`, `scripts/sentence-baseline.mjs` `engineAt`, `checks/lib/fixtures.mjs` `runFixture`, `scripts/audit-corpus.mjs`, `scripts/weigh-folder.mjs`.
- In `analyze(document, rubric, posture)`: `extractClaims(body, rubric.extraction, { rubricId })`; `judgePosture = rubric.strictestPosture`; `measureAssertiveness(c, rubric, …)`; `gradeEvidence(…, rubric.ladder)` (twice, cited and in-document); `inDocumentSupport(…, rubric)`; the provenance discount (`DISCOUNTED_PROVENANCE`); `detectMismatch(…, rubric.tolerance, judgePosture)`; `isDisclosedAbsence(c.text, rubric)` and `rubric.tolerance.nullSeverity`; `overreachOf(m, profile.design, posture, …)`; `runSignals(…, posture, rubric, profile)` and the posture gate; `claimEvidence(…, { tolerance: rubric.tolerance, posture: judgePosture })`; `argument.ceilings = rubric.tolerance.ceilings[judgePosture]`; `buildVerdict({ rubric })`; `scoreDocument({ claims, signals, posture, rubric, profile })`.
- Elsewhere in the engine: `src/engine/scoreDocument.js`, `src/engine/claims/argument.js`, `src/engine/evidenceMap.js`, `src/engine/evidenceSection.js`, `src/engine/inDocument.js`, `src/engine/gradeEvidence.js`, `src/engine/detectMismatch.js`, `src/engine/measureAssertiveness.js`, `src/engine/nullSeverity.js`, `src/engine/signals/*` (corporate, journalism, general, hybrid, completeness, titles), `src/engine/profile/standards.js`.
- The gap (`src/engine/gap.js`) reads no rubric: one rule, the study design, for every claim. That is what a per-claim lane changes.

Every one of these is a per-document assumption. This change set leaves all of them in place (the flags, rungs, tiers and score stay per document) and adds the lane beside them, read-only, as the gap is.

### 3. What the study-type reader returns, and where Fixture A's misread came from

There are two readers.

- `src/engine/profile/design.js` `profileDesign`: twelve profile designs, the evidence spans, `inherited`, `selfDisclaimsCausality`, and a GRADE ceiling on the causal register. It feeds `measureClaim`, the causal-overreach flag and `inherited`. Not touched here.
- `src/engine/design/read.js` `readDesign` (gap-score Part A): `{ version, status (determined | design_undetermined | no_own_study), class, confidence, reason, studies[] (class, confidence, sentences, evidence, identifyingAssumption, controls, strongestReviewed, randomization, from), candidates, designBearing, bearingAt, methodsSection, ownWork, inherited, described, secondary }`. A sentence votes when it frames the document's own study (or sits in its abstract or methods section), carries no citation marker (`OTHER_WORK`), no web address (`LISTING`) and does not deny the design; a design that opens its sentence as the subject of a capability verb does not count. `bearingAt` also decides method statements: a statement inside a design-bearing sentence that names the design and asserts nothing past the method leaves the claim count (`analyze.js`, `designMethod`).

**Fixture A is already fixed at the base.** design-ceilings D13 traced the misread to three sentences under the heading the layout reads as "Methods & Measures": one about what agent-based modelling can do, two directory entries with web addresses. gap-score F1 (`0d04b7d`, DESIGN_READER_VERSION 2) passed over both kinds. At `1de1d0c` Fixture A reads `review_synthesis` at 0.667 from its own abstract sentence, gap scored, worst 2, median 1 (checked this session).

**What is still open is the general rule the prompt names**: a method sentence attributed to other work. The reader drops a sentence only for a citation marker, a web address or a capability verb. It keeps a sentence the attribution layer (`src/engine/attribution.js`) already reads as someone else's: "according to X", "a study by X", "researchers at X surveyed", "published in", a DOI, an unnamed "studies have used", a quotation, and a following "the researchers surveyed…" that the paragraph carries over from a named study. `FRAME` admits such sentences because it matches "the researchers", "the study", "participants". Part A closes that.

### 4. Recorded figures on `gap-score` computed from the study-type reading

They move if Part A moves the reading:

- `checks/reports/gap-score/partA-design.json`: the validation agreement (abstract against methods on the 150 peer papers, by class and the sweep) and the corpus design distribution.
- `checks/reports/gap-score/partD-gap.json`: the gap distributions by type and class, the second readings, P1 to P4.
- `checks/reports/gap-score/consolidation.json`: the unscoreable share (gate 1), the bounds and withheld figures (Part C), the gap AUCs and the length comparison (Part D), the method-disclosure figure (Part F), the citation-habit test (F2).
- `checks/reports/gap-score/partG-list.json` and `docs/gap-score/PART_G.md`: the restamp's 1,046 measured and 763 not measured entries.
- `checks/targets/*.brief.json`: each fixture's gap headline and design line.
- The tables of `docs/gap-score/COMPLETION_REPORT.md` and `CONSOLIDATION_REPORT.md` that print those figures.

Not computed from the reader, so they cannot move unless the claim count moves: the old 0–10 score, the retired shares (the claim count excludes method statements, so they would move only through `bearingAt`), length, the citation rate.

## Predictions (stated before Part A runs; verbatim from the prompt)

- **L-P1**: the median firm report contains claims in at least two lanes.
- **L-P2**: lane assignment changes the ceiling for between 10% and 40% of claims. Below 10% the lanes do nothing; above 60% is a hard stop.
- **L-P3**: the strength rewrite (Part F) moves a claim's gap by exactly one step in ≥90% of cases.
- **L-P4**: the lane rewrite (Part F) raises the required ceiling in ≥80% of cases.
- **L-P5**: on the per-claim measure, long firm reports and short firm reports do not separate (negative control; area under the curve within 0.05 of 0.50).
- **L-P6**: marketing-lane claims inside firm reports are the single largest source of unmet ceiling, larger than causal claims on surveys.

### How each is read (fixed now, before any figure exists)

- A "firm report" is an AEC corpus document, deduplicated by text as `scripts/gap-read.mjs` does. A "claim" is a claim unit the gap scores (unsupportable and method-only units excluded).
- **L-P1**: per firm report, the number of distinct lanes among its claims, signal- and prior-assigned both. Holds if the median is ≥ 2.
- **L-P2**: a claim's ceiling changes when its lane's resolution differs from today's gap (the academic rule applied to every claim) in what the claim needs (`required`), what it is given (`supplied`), or its status (scored, undetermined, exempt). Read over the AEC claims; the peer claims are reported beside it. The hard stop reads the same figure. Secondary reading, reported beside: the gap value or its status differs.
- **L-P3**: over strength rewrites whose claim's gap is determined before and after, the share whose gap rises by exactly one step. Holds at ≥ 0.90.
- **L-P4**: over lane rewrites whose claim's required level is determined before and after, the share whose required level rises. Holds at ≥ 0.80.
- **L-P5**: the per-claim measure's document reading (below, Part G) on AEC reports split at the median statement count. Holds if the AUC lies in [0.45, 0.55].
- **L-P6**: unmet ceiling is the sum of gap steps over AEC claims with a gap above zero. The marketing lane is one group; every other claim falls in a cell of lane × what it asserts × what sets its ceiling (gap-score P2b's cells, with the lane in front). Holds if the marketing group's steps exceed every other cell's, and the cell "a cause on a one-time survey" in particular. Secondary: counts of claims instead of steps.
- **Part G's per-claim measure, document reading**: the share of the document's scored claims (status scored, not exempt) whose gap under their lane is above zero. Higher reads worse. A document with no scored claim is unscoreable and is bounded, at its worst (1) and its best (0), as the consolidation does.

## Decisions

Each with the alternative not taken.

- **D1. Part A builds the general rule, not a Fixture A patch.** Fixture A already reads as a review at the base (Part 0, item 3). The prompt's sentence is general ("a method sentence attributed to other work is not read as the document's design"), and the attribution layer already reads attribution, so the reader asks it. *Alternative:* record Part A as already done and run nothing. Rejected: the general rule is still missing, and the hard stop is meant for exactly this kind of change.
- **D2. One corpus run, after Parts A to E are built.** Everything after Part A is read-only (no flag, tier, rung, count, design reading or gap moves), so one run serves Part A's moved figures and every later table, and nothing is built on a reading from before the fix. The control is gs-F1c, the run the Part G ledger (`partg-953daf1`) reconciles with on every statement and gap; `1de1d0c`'s engine files match `953daf1`'s. *Alternative:* a run after Part A and another after Part E. Rejected: the prompt says to run the corpus once, and a second run invites reading the first.
- **D3. The authors' own earlier work is not "other work".** The attribution scheme keeps `own-prior` apart from `cited-other`, and the prompt names other work. A firm's repeated survey names its earlier wave ("compared with our 2022 survey"), and that is the repeated design the reader is meant to see. *Alternative:* pass over own-prior sentences too. Not computed.
- **D4. Which attributed sentences the reader passes over (DESIGN_READER_VERSION 3).** Three versions were tried on the reader's development set (the 150 peer papers, in-sample, as gap-score D12 developed the cues), never on the AEC corpus:
  1. Any sentence labeled `cited-other` or `quoted`, in any section and in the validation's passages. Abstract–methods agreement at 0.50 fell from 0.865 to 0.846, and D9's criterion would have picked 0.60. It passed over the papers' own method ("The questionnaire items were adopted from prior research…", "The materials were selected from a long list developed through a literature review…") and a section opener the attribution layer misread as a named source ("This section presents a bibliometric analysis of 435 peer-reviewed studies").
  2. Labeled `cited-other` with high confidence, or quoted, or carried over; never in the document's own abstract or methods section, nor in the validation's passages. On whole peer papers it passed over 5 sentences, 3 of them the paper's own method: a software citation read as author–year ("…using … DesignBuilder (2013)"), "The survey was conducted on four townhouse projects in Dubai…" read as a marker, and "Generalizing from our cases and interviews, we argue…" under a heading with a colon read as a quotation.
  3. **Chosen**: labeled `cited-other` on a cue that names another party (`named-source`, `according-to`, `study-by`, `published-in`), or carried over in its paragraph from such a sentence; never in the document's own abstract or methods section. Citation markers were already passed over (`OTHER_WORK`); quotations are not used. On the peer papers it passes over nothing and changes no reading; the validation is gap-score's to the digit (0.865 at 0.50, the same sweep); Fixtures A, B and C read as before. Three constructed cases in `check:design` hold that it passes over "A 2019 study by Stanford University … The study surveyed 2,000 office workers" and "Researchers at Cornell University surveyed 1,200 employees", and keeps "We surveyed 1,200 employees".
  *Alternative:* version 2, which reads more attributed sentences as other work and errs on the papers' own method. Rule 4: the reading that claims less about whose work a sentence reports. `DESIGN_CONFIDENCE_MIN` stays 0.50 whatever the sweep would choose; it is a scoring constant and is not re-chosen here.
- **D5. A sentence passed over still marks a method statement.** `bearingAt`, which keeps method statements out of the claim count, holds every sentence version 2 held; only the vote and `designBearing` (the document saying how its own work was done) lose them. Whose method a statement describes does not decide whether it asserts anything past a method, and so no claim count can move: the hard stop holds by construction, and the run checks it anyway. *Alternative:* drop them from `bearingAt` too, as gap-score F1 did with its two sentence kinds (F1 moved 23 claim counts for 8 class changes). Under this prompt that would be the hard stop.
