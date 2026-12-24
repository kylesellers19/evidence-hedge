# Claim lanes: completion report

Branch `claim-lanes`, worktree `.claude/worktrees/claim-lanes`, from `gap-score` at `1de1d0c` (tag `claim-lanes-baseline`, local). Nothing is pushed. Nothing is written to The List. The List's write path, Stage 4's proximity linker, the academic limit table and the conference module are untouched. Every figure below that rests on a claim's support rests on the proximity linker as it stands.

Decisions D1 to D22, each with its alternative, are in `SESSION_LOG.md`. The corpus figures come from one run, **cl-A** (engine `252baca`, frozen by `git archive`; the audit corpus, 1,900 documents in 5 shards, of which 1,854 AEC reports after deduplication by text; 150 peer papers in 2 shards). The control is **gs-F1c**, the run gap-score's Part G ledger reconciles with. Counts-only reports are in `checks/reports/claim-lanes/`; anything with claim text is in the gitignored `checks/data/claim-lanes/`.

## What was built

- **Part A**: the design reader (`design/read.js`, version 3) passes over a method sentence attributed to another named party, or carried over from one in its paragraph, outside the document's own abstract and methods. Such sentences still mark method statements, so no claim count can move (D3 to D5).
- **Part B**: a lane per claim (`lanes/assign.js`): academic, corporate, marketing or journalism. Lexicon and structure only. The document's standard is the prior; signals override it at or above `LANE_CONFIDENCE_MIN`. Every judged statement and claim record carries its lane, its confidence and the spans that decided it.
- **Part C**: the marketing requirement table (`lanes/requirements.js`), every row citing its authority. General praise needs nothing and raises no flag.
- **Part D**: `resolveCeiling(claim, lane, document)` (`lanes/resolve.js`), with four branches and no fallthrough. Each returns what the claim needs, what the document supplies, the distance, and a plain-words reason (`lanes/copy.js`). Corporate claims a report never says how it found are `undetermined` ("cannot be appraised") and never averaged.
- **Part E**: scope detection only (`lanes/scope.js`): generic framing, present tense over a past study, action-guiding language, each with its span.
- **Part F**: the rewrite harness, `checks/lane-rewrites.mjs` (`npm run check:lane-rewrites`).
- **Part G**: `scripts/lanes-read.mjs`, with the separation table and the negative control.
- **Part H**: drafted report-page lines, `COPY_CANDIDATES.md`. None ships.
- Checks: `npm run check` (37 scripts) passes with the lanes in place. `check:lanes` is new; `check:gap` now also scans every lane reason. The brief is unchanged (`check:targets`).

## Hard stops

| Stop | Reading | Result |
|---|---|---|
| Part A changes claim counts on a document whose study type did not change | cl-A against gs-F1c, every document | **Not tripped**: 0 documents with any claim count moved; 0 of 1,873 readable documents with any sentence's tier or rung moved |
| More than 60% of claims' ceilings change | L-P2's primary reading, AEC claims | **Not tripped**: 23.4% |
| A Part F rewrite that cannot be generated deterministically | each rewrite generated twice from the same input, and the whole harness run twice | **Not tripped**: 0 mismatches; the two runs match to the digit |

## Part A: what the fix moved

Three AEC documents had a design-bearing sentence passed over as another party's work (3 sentences); no peer paper did. One AEC report's design reading moved, from a single-site case study to design undetermined. Because of that report, 437 of the 3,682 figures in gap-score's three corpus reports moved. Every one is listed, old and new, in `checks/reports/claim-lanes/partA-moves.json`, made by `scripts/lanes-partA-moves.mjs`. The control's regenerated reports reproduce gap-score's recorded ones exactly. The recorded reports and the consolidation report are not touched.

| Figure | gs-F1c | cl-A |
|---|---|---|
| AEC reports whose design was read (gap scored) | 1,063 | 1,062 |
| AEC reports, design undetermined | 768 | 769 |
| Single-site case studies | 209 | 208 |
| Reports with no design sentence (consolidation Part F) | 1,065 (57.4%) | 1,067 (57.6%) |
| Worst-gap AUC, firm report vs paper | 0.4573 | 0.4576 |
| Median key-gap AUC | 0.5676 | 0.5675 |
| Argument-share AUC | 0.6866 | 0.6864 |
| Retired-share AUC | 0.9006 | 0.9006 |
| Length AUC (statements, same documents) | 0.6993 | 0.6991 |
| Near-maximum share, scored AEC (H1 point) | 0.385 | 0.385 |
| Withheld headline figures (consolidation Part C) | 7 of 13 | 7 of 13 |
| Abstract–methods agreement on the peer papers at 0.50 | 0.865 | 0.865 |

Part A changed no reading on the 150 peer papers or the three fixtures (D4). Its corpus effect is one report.

## Lane distribution per document type (AEC, claims)

| Document type | Reports | Claims | Academic % | Corporate % | Marketing % | Journalism % | By signal % | Limit changed % | Cannot be appraised % |
|---|---|---|---|---|---|---|---|---|---|
| hybrid:firm-research | 586 | 148,543 | 2.9 | 96.5 | 0.4 | 0.2 | 22.0 | 17.9 | 42.4 |
| research | 227 | 82,092 | 69.1 | 30.7 | 0.1 | 0.1 | 33.6 | 2.7 | 33.6 |
| corporate | 565 | 59,227 | 0.4 | 99.1 | 0.3 | 0.2 | 76.6 | 14.1 | 82.2 |
| hybrid:firm-research+vendor-study | 75 | 36,431 | 1.3 | 98.4 | 0.2 | 0.1 | 13.7 | 84.6 | 84.4 |
| general | 208 | 13,271 | 0.5 | 99.1 | 0.1 | 0.2 | 76.9 | 25.5 | 79.0 |
| hybrid:science-news | 23 | 11,553 | 2.3 | 0.0 | 0.2 | 97.5 | 2.6 | 53.3 | 0.1 |
| hybrid:mixed | 18 | 9,651 | 25.3 | 74.5 | 0.2 | 0.1 | 9.8 | 41.0 | 42.8 |
| journalism | 74 | 8,811 | 0.2 | 0.0 | 0.5 | 99.3 | 1.5 | 89.0 | 0.4 |
| hybrid:vendor-study | 57 | 7,358 | 0.6 | 0.0 | 99.3 | 0.1 | 1.2 | 3.2 | 0.0 |
| hybrid:brand-journalism | 10 | 925 | 0.0 | 0.0 | 99.5 | 0.5 | 1.1 | 1.4 | 38.3 |

All AEC: 382,914 claims. Academic 16.9%, corporate 74.0%, marketing 3.7%, journalism 5.4%. Peer papers: 36,695 claims. Academic 86.8%, corporate 11.6%, marketing 0.4%, journalism 1.2%.

In firm reports the lanes are almost all corporate. Marketing language inside a firm-research report is rare by these lexicons (0.4% of its claims). The marketing lane's claims come mostly from documents the hybrid layer already reads as promotional (vendor studies, brand journalism, press releases about a study).

## Signal- against prior-assigned

| | AEC | Peer |
|---|---|---|
| Decided by a signal | 32.0% (122,470) | 19.5% (7,157) |
| Decided by the document's prior | 68.0% (260,444) | 80.5% (29,538) |
| Signal agrees with the prior | 89,737 | 3,739 |
| Signal overrides the prior | 32,733 | 3,418 |

AEC signals that decided: no design anywhere (corporate) 112,692; the document's own study in results or discussion (academic) 7,914; named attribution 707; promotional superlative 698; product as the subject of a benefit 447; second person 47; call to action 17.

The threshold swept over 0.30 to 0.90 is for information only and is not re-chosen (D6). From 0.30 to 0.60 nearly nothing moves: limit changed 23.2% to 23.4%, signal-decided 32.9% to 31.8%. At 0.70 the corporate signal (weight 0.60) drops out: signal-decided falls to 2.3%, and the changed share stays at 22.9%. The figures rest on the weights, not on the threshold.

## Parts C to E

**Marketing (AEC, 14,138 claims).** Rows: objective 11,530, environmental 1,223, puffery 563, health or safety 422, quantified 351, establishment 48, comparative 1. Statuses: scored 12,452, cannot be appraised 1,123, exempt (puffery) 563.
- **Puffery raises no flag (0 of 563).** Today's engine flags 502 of those same statements, 492 as unsupported assertions and 10 as overconfident. Those flags stay, since the lanes are read-only (D15).
- The requirement rose above what the claim asserts for 157 claims (health and safety, and named support). Every other row needs what the claim asserts. Part F shows what follows from that.

**Corporate (AEC, 283,311 claims).** 178,024 (62.8%) cannot be appraised. In 174,675 of them nothing in the report says how the finding was reached; in 3,349 the report's own study is never described. 122 reports have every claim in that state. AACODS per report: authority 96.8%, method 42.4%, coverage 50.8%, objectivity 24.2%, date 12.6%. Only method moves a claim (D8).

**Journalism (AEC, 20,786 claims).** Attributed to a named party 2,633; to unnamed sources 37; no attribution 18,116. One limit is recorded and not changed (D11): a party named by role in lower case ("the mayor's office said") is not caught as attribution.

**Scope (detection only), share of each lane's AEC claims.**

| Lane | Generic | Present tense over a past study | Action-guiding |
|---|---|---|---|
| Academic | 12.0% | 12.6% | 14.6% |
| Corporate | 11.6% | 6.5% | 8.8% |
| Marketing | 12.4% | 5.7% | 10.6% |
| Journalism | 9.6% | 4.9% | 7.0% |

Peer: academic 11.1%, 12.6% and 7.8%. Known limits, recorded and not changed (D14): a leading percentage is not read as a quantifier, and present tense is a verb list.

**Second readings (AEC claims whose resolution differs).**
- Corporate strict (the document's own study counts only when the document also says what the work covered): 15,838.
- Journalism named only: 37.
- Marketing RCT-only: 0 in the AEC set, 1 among the peer papers. No AEC health or safety claim in the marketing lane is given the cause level by a non-randomized design; the four such claims in the run are in two gold-corpus press items, outside the AEC set.
- The corporate signal over every lane (literal, D9): 11,202 claims take another lane, and the L-P2 share is 22.3% (primary 23.4%).

## Part F: the three rewrite tests

From 161 AEC reports in a fixed shuffle (seed 20261221), with 200 rewrites in each test, at most 2 of each per report. Every input is a real judged statement; only that sentence changes, and the whole report is read again. Word count is held in the strength test and the control by construction. Sampled claims whose statement is not verbatim in the report text were skipped: strength 76, lane 69, control 111, plus 2 to 5 per test that occur twice. A rewrite whose sentence was no longer read as a claim counts as "lost": strength 6, lane 9, control 0.

| Test | Outcome | Count | Share |
|---|---|---|---|
| Strength: lane gap rises exactly one step (L-P3) | determined before and after | 8 of 84 | 0.095 |
| Strength: today's gap rises exactly one step | | 13 of 121 | 0.107 |
| Strength: hedge-lowered gap rises exactly one step | gap-score D16's second reading | 89 of 121 | 0.736 |
| Lane: what the claim requires rises (L-P4) | determined before and after | 12 of 189 | 0.063 |
| Lane: requires more, where what it asserts held | | 2 of 162 | 0.012 |
| Control: anything moves (tolerance 0) | lane, status, requirement or gap | 1 of 200 | 0.005 |

**Strength, by template.**
- Conditional to direct causal ("may" to "will"): 0 of 73 moved one step, 71 moved none. Both read as cause on the gap's scale.
- Correlational to conditional causal ("is associated with" to "may lead to"): all 3 determined moved two steps (associate to cause).
- Weak to strong advice: 8 of 8 moved one step.

The register's rungs do not map onto the gap's steps under the primary reading. Under gap-score's hedge-lowered reading they mostly do (73.6%).

**Lane.**
- 174 of 200 rewritten claims landed in the marketing lane; 15 stayed corporate and 2 stayed academic.
- Non-rises, by reason:
  - the row needs no more than the claim asserts: objective 105, environmental 29, quantified 17, health or safety 6 (the claim already asserted cause)
  - stayed in the corporate lane: 14
  - the rewritten sentence was not read as a claim: 9
  - already a marketing claim: 5
  - stayed academic: 2
  - read as general praise: 1
- Of the 12 rises, 10 came with a change in what the claim asserts, because a new subject can take the claim's causal words with it.

The requirement table, as built, holds most product claims to what they assert, so recasting a claim as a product claim seldom raises what it requires. What it changes is what counts as supply: an unnamed "studies show" supplies nothing. The status moves:
- undetermined to scored: 41
- scored to undetermined: 13
- unchanged: 135

**Control.** 1 of 200 moved: "our experience … increases" became "raises". "raises" is not in the lane lexicon's benefit verbs, so the product-benefit signal stopped firing and the claim fell back to its prior lane (corporate, cannot be appraised). That is a gap in the lexicon, recorded and not fixed (rule 5). It goes to ratification.

## Part G: one table, length as the null

AUC: the probability that a random peer paper reads better than a random firm report, ties half. 150 papers, 1,854 firm reports; intervals from 2,000 bootstrap resamples, seed 20261221. Bounds put a document that cannot be read on a figure at the scale's worst, then its best. A figure whose bounds span more than 0.20 is withheld. Length is statements, "shorter reads worse": AUC 0.7473 [0.7238, 0.7699] over every document.

| Candidate | AUC | Interval | Bounds | Width | Length on the same documents | Length within 0.05? |
|---|---|---|---|---|---|---|
| Per-claim measure (share of scored claims past their lane's limit) | 0.488 | [0.448, 0.528] | document: [0.452, 0.526]; claim: [0.207, 0.874] | 0.075; **0.667: WITHHELD** | 0.728 | **yes** |
| Retired share (claims that hold, as shipped at cc9b745) | 0.910 | [0.890, 0.928] | [0.898, 0.911] | 0.012 | 0.744 | no |
| Old score (0–10) | 0.922 | [0.903, 0.939] | [0.893, 0.924] | 0.031 | 0.746 | no |
| Method disclosure | 0.728 | [0.699, 0.754] | [0.728, 0.728] | 0 | 0.747 | **yes** |
| The gap, the brief's verdict now (worst key claim) | 0.458 | [0.411, 0.503] | [0.253, 0.705] | **0.452: WITHHELD** | 0.699 | **yes** |

**The per-claim measure ships no headline.** It does not separate papers from firm reports (0.488, its interval spans 0.50). Length separates them far better (0.728). Once the 185,541 firm-report claims that cannot be appraised are bounded (48% of the measure's claims), its width is 0.667. The table's own rule ("ship no headline if length lands within the null margin of every candidate") is not met as a whole: length does not reach the retired share or the old score. Those two are the measures earlier change sets retired, and nothing here brings them back without Kyle.

**Negative control (L-P5).** Firm reports split at the median statement count (113): 924 long against 930 short. AUC, long reads better:

| Candidate | AUC | Interval | Bounds |
|---|---|---|---|
| Per-claim measure | 0.496 | [0.467, 0.524] | [0.427, 0.570] |
| Retired share | 0.549 | [0.521, 0.575] | [0.535, 0.560] |
| Old score | 0.454 | [0.428, 0.482] | [0.433, 0.481] |
| Method disclosure | 0.657 | [0.636, 0.679] | 0.657 |
| The gap | 0.469 | [0.435, 0.504] | [0.202, 0.779] |

The per-claim measure does not separate long from short firm reports. Method disclosure does: long reports say how they did the work more often.

## Predictions against outcomes

| Prediction | As read (SESSION_LOG.md, fixed before Part A ran) | Outcome | Held? |
|---|---|---|---|
| L-P1: the median firm report has claims in at least two lanes | distinct lanes per AEC report, median ≥ 2 | median 2; 51.6% [49.3, 53.9] have two or more; firm-research reports alone, median 2. Lanes named by signals alone, median 1 | **Held**, narrowly: the second lane is mostly academic, from the report's own study in results or discussion |
| L-P2: lanes change the ceiling for 10–40% of claims | required, supplied or status differs from today's gap, AEC | 23.4% [23.3, 23.6]; secondary (gap value or status) 23.1%; literal corporate signal 22.3%; peer 3.2% | **Held**. 83% of the moves are corporate claims going from scored to "cannot be appraised" (74,353) |
| L-P3: the strength rewrite moves the gap exactly one step in ≥90% of cases | lane gap, determined before and after | 9.5% (8 of 84); hedge-lowered reading 73.6% | **Missed**. The register's two causal rungs read as the same step on the gap's primary scale |
| L-P4: the lane rewrite raises the required ceiling in ≥80% of cases | required level, determined before and after | 6.3% (12 of 189); 1.2% where what the claim asserts held | **Missed**. Most marketing rows need what the claim asserts, not more |
| L-P5: long and short firm reports do not separate on the per-claim measure | AUC in [0.45, 0.55] | 0.496 [0.467, 0.524] | **Held** |
| L-P6: marketing claims in firm reports are the largest source of unmet ceiling, larger than causal claims on surveys | gap steps by lane × asserted × source; marketing as one group | marketing 15,750 steps (10.9%), second to corporate causal claims on single-site case studies (20,427, 14.2%); larger than causal claims on surveys pooled across lanes (8,274, 5.8%). By count of claims, marketing is largest (8,961) | **Missed** on steps (the primary reading); held on the count (secondary) |

No constant was changed after any of these figures existed.

## Ratification table

Every constant below is marked `// PROVISIONAL — not ratified` in the code.

| Constant | Value | Where | Basis |
|---|---|---|---|
| `OTHERS_WORK_CUES` | named-source, according-to, study-by, published-in; plus paragraph carryover from such a sentence | `design/read.js` | D4: three versions tried on the peer development set |
| `LANE_CONFIDENCE_MIN` | 0.50 | `lexicons/lanes.js` | D6, stated default; swept 0.30–0.90 for information (`lanes.json`, `sweep`) |
| `SIGNAL_WEIGHTS` | product-benefit 0.6, promo-superlative 0.5, unnamed-comparison 0.4, call-to-action 0.3, second-person 0.3, own-study-results 0.8, named-attribution 0.7, quoted-speaker 0.7, no-design-finding 0.6 | `lexicons/lanes.js` | D6, stated defaults |
| `LANE_TIE_ORDER` | marketing, journalism, academic, corporate | `lexicons/lanes.js` | D6 |
| `PRIOR_BY_STANDARD`, `PROMOTIONAL_PRIOR` | research → academic; corporate → corporate; journalism → journalism; general → corporate; promotional mix → marketing | `lexicons/lanes.js` | D7 |
| `NO_DESIGN_OVERRIDES` | academic, corporate | `lexicons/lanes.js` | D9; literal second reading reported |
| `SUBJECT_WORDS` | 12 | `lexicons/lanes.js` | longest subject for the product-benefit signal |
| Lane lexicons | `OWN_PRODUCT` (product nouns, D13), `BENEFIT_VERB` (lacks "raise": the control's one move), `CALL_TO_ACTION`, `PROMO_SUPERLATIVE`, `COMPARATOR`, `SECOND_PERSON`, `UNNAMED_COMPARISON`, `ATTRIBUTION_VERB`, `NAMED_PARTY_CUES`, `OWN_STUDY_CUES`, `RESULTS_REGIONS` | `lexicons/lanes.js` | lexicon only, no model |
| Requirement row: establishment | the support it names, at the level it asserts; "clinically", "trials", "doctors recommend" → cause; "proven", "scientifically" → cause | `lanes/requirements.js`, `ESTABLISHMENT_LEVELS` | FTC Policy Statement Regarding Advertising Substantiation (1984), appended to Thompson Medical Co., 104 F.T.C. 648, 839 (1984) |
| Requirement row: health or safety | floor cause (claims), strong (advice) | `lanes/requirements.js` | FTC Health Products Compliance Guidance (Dec. 2022); POM Wonderful LLC v. FTC, 777 F.3d 478 (D.C. Cir. 2015). **Safety** rests on the Pfizer consequence factor, Pfizer Inc., 81 F.T.C. 23 (1972), and needs a decision |
| Requirement row: environmental | what it asserts; unqualified general claims marked | `lanes/requirements.js` | Green Guides, 16 C.F.R. Part 260 (2012), §§ 260.2, 260.4 |
| Requirement row: comparative | what it asserts | `lanes/requirements.js` | 16 C.F.R. § 14.15 (1979); Substantiation Policy (1984) |
| Requirement row: quantified | what it asserts | `lanes/requirements.js` | Substantiation Policy (1984), Pfizer type-and-specificity factor |
| Requirement row: puffery | nothing; exempt, no flag | `lanes/requirements.js` | FTC Policy Statement on Deception (1983), appended to Cliffdale Associates, 103 F.T.C. 110, 174 (1984) |
| Requirement row: objective (catch-all) | what it asserts | `lanes/requirements.js` | Pfizer Inc., 81 F.T.C. 23 (1972); Substantiation Policy (1984) |
| Requirement lexicons | `ESTABLISHMENT`, `HEALTH_SAFETY`, `ENVIRONMENTAL`, `GENERAL_ENVIRONMENTAL`, `QUANTITY`, `PUFFERY_WORDS` | `lexicons/lanes.js` | |
| AACODS items | authority, coverage, objectivity, date patterns; only method (`designBearing` > 0) moves a claim | `lexicons/lanes.js`, `lanes/resolve.js` | D8; Tyndall (2010) |
| Scope features | no numeric threshold. Generic = present tense, no quantifier, no sample; present over past = present tense on a claim resting on a study (its own only when its design was read); action-guiding = a recommendation or action cue | `lanes/scope.js` (claimRecord's markers) | D14 |
| `CONTROL_TOLERANCE` | 0 steps; a lane, status or requirement move counts | `checks/lane-rewrites.mjs` | D19 |
| `PER_DOC`, sample | 2 per test per report; 200 per test; seed 20261221 | `checks/lane-rewrites.mjs` | D19 |
| Reused, not new | `BOUND_WIDTH_UNREPORTABLE` 0.20, `NULL_MARGIN` 0.05 | `scripts/lanes-read.mjs` | consolidation C2, C3 |

## Still needing a person

1. **Whether lanes go any further.** L-P1, L-P2 and L-P5 held; L-P3, L-P4 and L-P6 missed.
   - The measure does not separate papers from firm reports, and length does.
   - Its honest width is 0.667 while half of firm-report claims cannot be appraised.
   - The largest effect of the lanes is moving 74,353 firm-report claims from a scored gap to "cannot be appraised".
2. **The requirement table's floors.** As built, only health and safety and named support ask more than a claim asserts, which is why L-P4 missed. Raising floors for environmental, comparative or quantified claims would be a new reading of the FTC doctrine. That is a person's call, not a retune. Also needs a decision: the safety row's authority (the Pfizer consequence factor).
3. **The lexicon gaps the run found**, recorded and not fixed:
   - "raise" is missing from the benefit verbs (the control's one move);
   - role-named attribution ("the mayor's office said") is not read as attribution;
   - a leading percentage is not read as a quantifier;
   - present tense is a verb list.
4. **The register and the gap's scale.** Under the primary reading, conditional and direct causal are the same step (L-P3). Whether a hedge should lower what a claim asserts (gap-score's D16 second reading) is the question the strength test reopens.
5. **Part H's four questions** (`COPY_CANDIDATES.md`): whether the authority is named on the claim line, how "cannot be appraised" is shown, the praise line, and the legend.
6. **Ratification** of every row above.
7. Nothing here touches The List, the brief or PART_G.md's go-live steps, which still wait for Kyle.

## Files

- Log: `docs/claim-lanes/SESSION_LOG.md` (D1–D22). Copy drafts: `docs/claim-lanes/COPY_CANDIDATES.md`.
- Engine: `src/engine/lanes/{assign,requirements,resolve,scope,copy}.js`, `src/engine/lexicons/lanes.js`, `src/engine/design/read.js` (v3), `src/engine/analyze.js` (lanes wired in, read-only), `src/engine/gap.js` (`ownUndetermined` field, no arithmetic).
- Checks: `checks/lanes.test.mjs` (`check:lanes`), `checks/gap.test.mjs` (lane reasons), `checks/design.test.mjs` (v3 cases), `checks/lane-rewrites.mjs` (Part F).
- Readers: `scripts/lanes-read.mjs`, `scripts/lanes-partA-moves.mjs`; `scripts/sentence-baseline.mjs` records each claim's lane; `--out` on `gap-read.mjs`, `consolidation-read.mjs` and `design-validate.mjs`.
- Reports (counts only): `checks/reports/claim-lanes/{lanes,rewrites,partA-moves,partA-design,partD-gap,consolidation}.json`.
- Rows: `checks/data/audit/{argument,sentences}-cl-A*.jsonl` (gitignored). Rewrites with text: `checks/data/claim-lanes/rewrites.jsonl` (gitignored).
