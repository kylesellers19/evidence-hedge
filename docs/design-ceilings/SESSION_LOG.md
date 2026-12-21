# Design ceilings: session log

Read this first after a compaction. Unattended session, Dec. 20, 2026. Commits on the branch are approved; nothing is pushed (the repo is public and `main` deploys).

## Setup

- Branch `design-ceilings`, worktree `.claude/worktrees/design-ceilings`, from the head of `brief-headline` (54925ca). Baseline tag `design-ceilings-baseline` = 54925ca, set before the first edit.
- `node_modules` and `checks/data` are linked; `fixtures/cache` is copied. `scripts/worktree-setup.sh` does all three, and CLAUDE.md now points new worktrees at it.
- Seed for every bootstrap and any sampling: **20261220** (mulberry32). Corpus runs record the engine commit; a run on uncommitted engine code says `-dirty`.

## Prior art: branch `gap-score`

A parallel session today built, on branch `gap-score` off cc9b745 (commits 337f48b, cbe96ee), a design reader (`src/engine/design/read.js`), a ceiling table, citation-target designs and a gap verdict, with copy and `check:gap`. Its findings: abstract–methods agreement 0.865 at its threshold 0.50 (only 7 papers at 0.70); 41.3% of AEC documents design_undetermined; the worst gap does not separate peer papers from firm reports (AUC 0.457).

- **D1. Reuse, don't redo.** Parts D and E start from gap-score's design modules, brought in as files and adapted to this prompt. Where this prompt differs (DESIGN_CONFIDENCE_MIN 0.70; no new method-statement rule that moves claim counts; Parts F and G gated on Part A), this prompt wins. Every file brought in is named in the commit that brings it.

## Decisions

- **D1** (above): reuse gap-score's design modules for Parts D and E.
- **D2. Part A's measures, defined before the run.** For each key claim (a salience key claim, the unit of the argument), over its member statements:
  - *support attached*: any member statement's rung is above the rubric ladder's bottom rung (rank 0, "unsourced"), which is what severity's steps are counted from. Reported beside it: any link at all (evidence status not `unlinked`).
  - *by how*: the link bases on any member (marker, hyperlink, footnote, caption, speaker, proximity, section-scope), with `own-study` meaning an own-study link target or an in-document rung (own result, or a reading tied to the study). A claim can have several; each basis's share is reported, and a primary basis by the order own-study, marker, footnote, hyperlink, caption, speaker, proximity.
  - *numeral markers* on an unsupported key claim, by form: Unicode superscripts (what PDF ingest makes of a raised glyph), bracketed `[12]`, parenthesized `(12)`, and a 1–3 digit number glued to the end of a word or a stop (`buildings.12`), the form a superscript takes when ingest misses the rise.
  - *a matching entry*: for each numeral, (a) the engine's parsed reference list has a numbered entry with that number; (b) generously, the document text after its last reference-list heading (References, Bibliography, Works cited, Literature cited, Notes, Endnotes) has a line or a run starting with that number. (b) can over-count; it is the generous reading in the linker's favour.
  - Firm reports are the AEC corpus (documents with an argument); papers are the 150 peer papers.
  - Intervals: Wilson 95% for shares; the paper–report difference by a document-level bootstrap (2,000 resamples, seed 20261220), since a document's key claims are not independent.
- **D3. Part A's decision rule, fixed before the run.** The linker is the cause when both hold:
  1. papers' key claims have no support attached more often than firm reports' by at least 10 percentage points, with the bootstrap interval of the difference above zero; and
  2. papers' unsupported key claims carrying a numeral marker with a matching entry (reading b) are at least half of the excess, the difference times papers' key claims. That is: counting them as supported would close at least half the gap.
  Otherwise the linker is not the cause, and the session continues through F and G. Severity's own legs are read beside it (D4) but do not enter the rule.
- **D4. The severity finding read directly.** For each document's serious failing claims (the same roll-up as brief-headline), which leg made it large: steps of tier over the rung's ceiling, the design overreach distance, or a causal claim citing nothing; and whether the claim had support attached and a matchable numeral marker.

- **D5. Part C: one word for the unit.** "Statements" wherever the brief, the signals or the Method page count or name the sentence unit; "claim" now means only the unit the headline counts. The evidence section's title becomes "What each statement stands on", since its old title named the sentence unit "claim". Its first line is "N claims across M statements" (claimCounts.claims over the section's judged statements, as the prompt's form; the statements include advice left out and sentences sorted as not a claim, which the design brief says). Its design brief (`docs/evidence-section.md`) and Fixture A's recorded dek are changed to match; descriptions of how text is split into sentences keep "sentence", with "each one a statement". Label only: Fixture C's target moved in four labels and gained the title and relation fields; no number moved.

- **D6. Part B: what "furniture first" cuts, and from what.** The filter's furniture drops (brief-headline Part D's set: navigation, calls to action, boilerplate, copyright, bylines, contents lines, captions, title lines, self-description, affiliations, contributors, correspondence, and the filter's low-likelihood demotions of these) are cut from the body, each span replaced by a paragraph break, and claim identity's member positions and salience's layout are read from what is left (`src/engine/claims/furniture.js`; SALIENCE version 4, no constant changed). Extraction, the filter, attribution, evidence linking and every judgment read the body as before: a "Source:" line is a caption to the filter but evidence to the linker, so cutting it before linking would remove evidence. A span holding a heading salience reads is never cut. The furniture spans are recorded on the result (`salience.furnitureRemoved`, sentence index and rule, no text).
- **D7. Part B's re-measure is brief-headline Part D's measure, unchanged.** `scripts/chrome-leak.mjs` with CHROME_LEAK_MAX 0.02 from `checks/brief-headline-predictions.json`; test (b) still reads adjacency in the document's own sentence order, so a key claim that sat next to a title block before the cut still counts. Measuring adjacency in the cut text would read zero by construction and say nothing. The 1.9% narrow count stays in the report as a count defined after seeing the data, never as the measure.

- **D8. Part D: the design reader is gap-score's, at 0.70.** `src/engine/design/read.js`, `classes.js`, the reader's cues in `lexicons/design.js` and the exports in `profile/design.js` come from gap-score commit 337f48b unchanged, except DESIGN_CONFIDENCE_MIN = **0.70**, the prompt's value. It is not chosen by a sweep: the prompt states it, and gap-score's sweep on the same papers is already known, so a sweep here would be choosing with the answer in view. The sweep is still printed, for information. Under the reader's confidence, s / (s + 0.5 + o), a design stated in one sentence reads 0.667, so at 0.70 a study needs its design stated at least twice. gap-score's rule that moved design-naming statements into the method count (1,094 AEC statements) is **not** brought: the prompt keeps cc9b745's method rule and asks only that the method text be read. Per study: each determined class is a study; a claim attaches to the one study whose tie words it uses (`STUDY_TIES`), and an untied claim, or one tied to more than one, takes the weakest design in the document. A quasi-experiment's identifying assumption (parallel trends, a discontinuity, a matched comparison, an instrument, or the controlled exposure of an experiment) is a field (`identifyingAssumption`), as are a cohort's controls and a review's strongest reviewed design.

- **D9. `documentLayout` memory fix (engine, same output).** Shard 5 of dc-B ran out of memory at 10 GB on aec:top100/aecom/ferry-technical-analysis (916,205 characters). `documentLayout` alone took 7,039 MB on it, on the baseline engine too: it built the collapsed text one character at a time and sliced each line from the growing string, so every line pinned its own full copy of the document so far. Part B's second layout (the furniture-free one) doubled that. The text is now built from pieces and joined once, with each line cut from the finished text: 19 MB on the same report. Output is identical (norm, paragraph starts, lines, headings, paragraphAt at four points) on all 2,033 corpus texts (2,018 together plus the 15 over 400,000 characters one per process), plus seven synthetic edge cases. No recorded number can move.

- **D10. Part F: citation targets are gap-score's, with one reading added.** `src/engine/design/targets.js` from 337f48b. Each link is `design_stated` (the citing sentence names the design), `design_inferable` (the reference entry, note or source line names a journal or document type that fixes it) or `design_unknown`, beside `own-study`, `self` and `none`. UNKNOWN_TARGET_DISCOUNT = **0.5**, PROVISIONAL: a stated default, since nothing computable says how much a citation of unknown design is worth (separating papers from reports does not). An unknown design sits half a step below `associate`. Sensitivity at 0 and 1 is reported and chooses nothing. **The publisher's own earlier work gets no independence credit**: it is its own source class (`self`), never counted as independent support, and takes the unknown-design ceiling whatever design it states, since only the publisher says what that design was. A second reading gives it nothing (`self: 'none'`). **Not built, logged as a gap: whether a cited work says what it is cited for.** The engine cannot see the cited work. No output may imply that it can, and the copy says "the design its source states" or "a source whose design is not stated", never "the source shows".
- **D11. Part G: the roll-up is gap-score's.** Per claim unit, its strongest statement's assertion (describe 0, associate 1, change 2, cause 3; advice weak 1, strong 2) against the most permissive support it has (own study by Part E's table, cited work by D10, nothing at −1 or 0). The gap is asserted less ceiling, never below 0, so the maximum is 4 on the claim scale and 2 on the advice scale. The verdict is the largest gap among the argument's key claims, with that claim named, beside the median and every key claim's gap. NOT INTERPRETABLE, with the reason, when the design is undetermined, the document speaks from experience, there are fewer than three claims, or a key claim rests on an own study whose design could not be read. Second readings are computed beside the primary and never pooled: the secondary design mapping, an unattributed statement resting on nothing, a hedge lowering the assertion one step, the literal maximum for uncited claims in a no-study document, "studies show" given nothing, discount 0 and 1, and self given nothing. The share that holds stays a description and is no longer a verdict. The 0–10 number is not this engine's verdict; it is still computed because The List keeps it until the claim-unit Part G re-run.

- **D12. Part H: the brief is gap-score's (cbe96ee), on this branch's Part C.** The headline states the worst key-claim gap in words and names the design that sets it ("Its furthest claim asserts a cause, two steps past what its one-time survey can show."), and the claim is quoted under it. A design line says what the document's own study is and what it can show, in Part E's plain terms, linked to the Method page's list of what each kind of study can show. The top box leads with the worst gap and the median; the share of claims that hold stays inside it as a description, and above EXCLUDED_SHARE_PROMINENCE the box still says what that count leaves out (brief-headline Part C, carried into the gap box). The gap section lists every key claim's distance and every claim by distance. Kept from this branch, not from gap-score: Part C's evidence-section wording and its relation line. Since F and G ran, cc9b745's headline is replaced and not kept as an interim, and none of the three severity candidates ships. Every reader string is built in `src/engine/gapCopy.js`. **Nothing may read as a challenge to whether a claim is true:** the disclaimer ("This measures how far a claim goes past what its evidence could show. It does not say whether the claim is true.") is on the brief's gap section and the Method page, the code comments in gap.js, gapCopy.js and GapSection.jsx say so, and `npm run check:gap` holds every gap string over the gold corpus and fixtures against TRUTH_WORDS and the words kept from readers, along with the arithmetic and the design pins (all pass at 0.70). One label rule comes with it (gap-score's D25): on a tie between nothing and a determined own study, the own study is named. The gap is the same, and only a simulation's claim about the world can tie. Run dc-G predates the rule, so its rows label such ties `none`. Fixture C's brief target is re-recorded (score, box, the gap's fields).

## Runs

### Run dc-A (Part A), predictions written before it

- **A-P1.** Papers' key claims have no support attached *less* often than firm reports', or within 5 points: a paper's key claims are mostly its own results and readings, which reach the in-document rung without a citation. The linker is not the cause by D3.
- **A-P2.** Fewer than 20% of papers' unsupported key claims carry a numeral marker with a matching entry.
- **A-P3.** Papers' serious claims are made serious mostly by the design overreach leg or a causal claim citing nothing, not by steps over an unsourced rung.
- **A-P4.** The engine resolves numbered markers on most papers that have a numbered list: more than half of papers' marker links are resolved to an entry.

### Run dc-A: reading (engine 9302438, clean; 1,857 AEC documents read, 150 papers; report `checks/reports/design-ceilings/partA-support.json`)

| | Firm reports (AEC) | Peer papers |
|---|---|---|
| Documents with an argument | 1,834 | 150 |
| Key claims | 7,499 | 1,002 |
| Support attached (a rung above unsourced) | 13.8% [13.1, 14.6] | 32.4% [29.6, 35.4] |
| Any link at all | 9.5% [8.9, 10.2] | 12.8% [10.9, 15.0] |
| No support attached | 86.2% [85.4, 86.9] | 67.6% [64.6, 70.4] |
| By how: own study | 6.7% | 24.7% |
| marker | 2.0% | 3.4% |
| proximity | 3.8% | 4.8% |
| caption | 1.7% | 1.8% |
| speaker / footnote / hyperlink | 0.5% / 0.2% / 0.1% | 0 / 0 / 0.4% |
| Unsupported key claims with any numeral marker | 94 of 6,462 (1.5%) | 8 of 677 (1.2%) [0.6, 2.3] |
| …with a matching entry in the text (generous) | 9 (0.1%) | 2 (0.3%) [0.1, 1.1] |
| Marker links resolved to an entry | 37 of 289 (12.8%) | 61 of 74 (82.4%) |
| Documents with a serious claim | 44.3% [42.1, 46.6] | 87.3% [81.1, 91.7] |
| Serious claims' legs (a claim can have several) | design overreach 3,651, causal citing nothing 2,309, steps over unsourced 795, over a rung 91 (of 5,113) | design overreach 802, causal citing nothing 277, steps over unsourced 97, over a rung 3 (of 939) |
| Serious claims unsupported and matchable | 14 (0.3%) | 3 (0.3%) |

Paper minus firm-report share with no support attached: **−18.6 points [−23.5, −13.7]** (document bootstrap, 2,000 resamples, seed 20261220). Papers' key claims have support attached *more* often, not less.

- **Decision (D3): the linker is not the cause.** Condition 1 fails (the difference runs the other way); condition 2 fails (2 matchable claims against no excess). The session continues through Parts F and G.
- **What the severity finding is.** It is not the linker: almost every serious claim in a paper is serious by the design-overreach leg (802 of 939), a claim asserting more than the document's own design, as the engine reads that design, allows. So the finding is about the old design reading (`profile/design.js`) as much as about papers. Part D replaces that reading; the finding should not be used for ranking until it is re-read on Part D's designs. It is used for nothing now (none of brief-headline's severity lines ships, Part H).
- **The engine does parse reference lists** (`src/engine/references.js`, change set 4): numbered entries, first author and year, DOI and URL; it resolves bracketed numbers, Unicode superscripts (PDF ingest raises small glyphs into them), parenthesized numbers against a numbered list, and author-year pairs, to an entry; a marker no entry matches is an unresolved-marker link that still lifts the rung. On papers whose list loses its numbers in extraction, markers stay unresolved but still count as citing.
- Predictions: **A-P1 holds** (papers less often unsupported, beyond 5 points); **A-P2 holds** (0.3%); **A-P3 holds** (design overreach); **A-P4 holds** (82.4%).
- Read after the run, deciding nothing: most unsupported key claims in both groups have function "other" (papers 528 of 677, firm reports 5,384 of 6,462): neither the document's own result nor a reading of it, so the in-document rung never reaches them.

### Run dc-B (Part B re-measure), predictions written before it

- **B-P1.** The leak rate stays above 2%: between 4% and 8%. Cutting the title block makes the first real paragraph the title block, and the lede sits next to where the title block was, so position-only selection keeps choosing statements beside furniture. That would be the floor the prompt names.
- **B-P2.** Title-line neighbours stay the largest driver of test (b).
- **B-P3.** Key claims change in a minority of documents: under 30% of documents with an argument get a different key set.
- **B-P4.** Peer papers' rate moves less than firm reports' (their furniture is mostly author blocks ahead of a headed abstract, which salience reads by heading).

### Part B re-measure: reading (run dc-B, engine 8a5614d; report `checks/reports/design-ceilings/chrome-leak-dc-B.json`)

Shard 5 ran out of memory on the ferry report (D9). After the layout fix (71b55fb) its remainder ran on that commit. To check that rows from the two commits can be pooled, 60 documents shard 5 had already measured on 8a5614d were measured again on 71b55fb: all 60 rows are identical apart from the engine field. The tree was dirty only in `design/targets.js`, `gap.js` and the runner, none of which the measure imports. Status: 1,873 ok, 21 empty, 3 not English, 3 missing.

| | Before (bh-D, brief-headline head) | After (dc-B, furniture out first) |
|---|---|---|
| Key claims beside or in furniture, all | 439 of 7,569, **5.80%** [5.16, 6.48] | 441 of 7,574, **5.82%** [5.19, 6.51] |
| AEC | 428 of 7,499, 5.71% | 430 of 7,502, 5.73% |
| Peer papers | 74 of 1,002, 7.39% [5.77, 9.06] | 77 of 1,002, 7.68% [5.96, 9.50] |
| Documents with a leak | 18.1% | 18.2% |
| All claims | 4.0% | 4.0% |

Intervals are document-level bootstraps (mulberry32, seed 20261220, 2,000 resamples).

**The rate did not move: 5.8% before and after, still above CHROME_LEAK_MAX 0.02, which stays untuned.** Cutting furniture before position changed the key set in 60 of 1,850 AEC documents (3.2%) and 5 of 150 papers (3.3%). The measure counts a key claim beside furniture in the original order (D7), and the key claims it counts are body sentences that sit next to a removed line. They are where they are because of their own position (a first paragraph after a title, a section lead after a caption), not because furniture raised them. The leaking key claims by the removed neighbour's rule (now recorded per claim): title line 156, caption 61, correspondence 42, call to action 36, affiliation 29, copyright 22, contents line 19, contributors 18, boilerplate 7, self-description 5, navigation 2, byline 2. This is the floor that position-only selection has, as the prompt expected; a selection that reads content and not only position would be needed to go lower.

By document type (≥ 10 documents), after (before): firm research 5.1% (5.2%), corporate 5.5% (5.3%), research 6.3% (6.3%), general 7.2% (7.2%), firm research plus vendor study 4.1% (4.7%), journalism 6.5% (5.7%), vendor study 4.1% (4.1%), science news 7.0% (5.2%), mixed 8.5% (8.5%), brand journalism 6.7% (6.7%). No type moved beyond its noise.

The narrow count, **defined after the brief-headline run's data and deciding nothing**: a pattern match, a reader-page chrome neighbour, or a neighbour that is a call to action, copyright line, boilerplate, navigation, self-description or byline. dc-B: 145 of 7,574 (1.9%), papers 11 of 1,002 (1.1%). It says where the rate comes from. It is not the measure, and the measure is 5.8%.

Predictions: **B-P1 holds** (5.8%, between 4% and 8%). **B-P2 holds** (title-line neighbours, 156 of 441, the largest). **B-P3 holds** (3.2% of documents changed key set). **B-P4 is contradicted**: papers moved more than AEC (+0.29 points against +0.02), though both moves are inside their intervals.

### Part D validation (design-validate, the 150 papers), predictions written before it

- **D-P1.** At 0.70, fewer than 15 of the 150 papers are determined from both the abstract and the methods passage, since an abstract states its design once; among those, agreement is at least 0.85.
- **D-P2.** Each passage's top class at any confidence agrees between the two passages on 0.75 to 0.85 of the papers where both name one.
- **D-P3.** Whole document: about 12% of papers and 55 to 60% of AEC documents have no design-bearing sentence at all (read from the Part G corpus run).
- **D-P4.** design_undetermined is above 45% of AEC documents at 0.70.

### Part D validation: reading (report `checks/reports/design-ceilings/partD-design.json`)

124 papers have an abstract the reader finds, 115 a methods passage; 48 abstracts and 15 methods passages name no design.

- **At 0.70: 7 papers are determined from both passages, and all 7 agree: 1.00 [0.646, 1].** Per class, n is 1 to 3 (survey 2/2, simulation 3/3, case 1/1, review 1/1): **per-class precision at 0.70 is NOT INTERPRETABLE** (n ≤ 3 per class), so it is not reported as a precision.
- **Second reading, each passage's top class at any confidence** (never pooled with the above): 48 of 59, **0.814 [0.696, 0.893]**. By class (by abstract / by methods): cross-sectional survey 26/28 [0.774, 0.980] / 26/30 [0.703, 0.947]; simulation 9/10 [0.596, 0.982] both ways; review 5/8 [0.306, 0.863] / 5/5 [0.566, 1]; cohort 3/4 / 3/3; case 3/5 [0.231, 0.882] / 3/8 [0.137, 0.694]; quasi-experimental 2/2 / 2/3; rct 0/2 / 0/0. Confusions: case study is the class most often on the other side (it takes 6 of the 11 disagreements).
- The sweep, for information only: agreement 0.865 at 0.50 and 0.55 (52 papers), 0.875 at 0.60 and 0.65 (48), 1.00 at 0.70 to 0.80 (7), 1.00 at 0.85 (4), none above.
- Agreement between two passages of one paper is not accuracy: both can share an error, and the reader's cues were developed on these papers (in-sample).
- Predictions: **D-P1 holds** (7 papers; 1.00). **D-P2 holds** (0.814). D-P3 and D-P4 are read from the Part G corpus run.

### Part G corpus run (tags dc-G, dc-G-peer), predictions written before it

The prompt's predictions, stated as given:
- **G-P1.** Most AEC documents are at or near the maximum gap (near: worst ≥ max − 1 on the claim scale, = max on advice), among those whose gap can be read.
- **G-P2.** cross_sectional_survey is the most common determinable design, and causal claims on it are the largest single source of gap.
- **G-P3.** design_undetermined is above 40% of AEC documents.
- **G-P4.** Papers separate from firm reports better on worst gap than the retired share did (AUC of worst gap above the share's, paired, with the interval of the difference above zero).

What I expect, written down because gap-score's run (gs-D, at DESIGN_CONFIDENCE_MIN 0.50, with its method rule) is already known to me, so these are not blind: G-P1 contradicted again, 30% to 45% near the maximum; G-P2's first half holds and its second does not (a claim with nothing behind it, `none`, contributes the most steps); G-P3 holds, at 50% or more at 0.70; G-P4 contradicted (worst-gap AUC under 0.6, below the shares). A coverage note: at 0.70, papers whose design is stated once will be design_undetermined, so the paper side of G-P4 shrinks and its comparison is over the documents both measures can read.

### Part G corpus run: reading (dc-G, dc-G-peer, engine d7015b8; reports `checks/reports/design-ceilings/partG-gap-dc-G.json` and `partD-design.json`'s `documents`)

1,854 AEC documents (deduplicated by text) and 150 papers. Claim counts are identical to cc9b745's (run ed-lead): 365,684 AEC claims and 36,849 paper claims, with 0 documents whose count moved. Method statements stay out of every count and denominator.

**The design read (Part D, whole documents).** AEC: determined 325, no study of its own 461, **design_undetermined 1,068 (57.6% [55.3, 59.8])**. 1,062 (57.3% [55.0, 59.5]) have no design-bearing sentence at all. Determined classes, primary mapping: study over time 116, single case 109, one-time survey 42, model 39, review 19, with no randomized trial and no controlled comparison. 115 of the 116 "studies over time" are repeated surveys (quarterly and annual market reports). Under the secondary mapping, which reads a repeated survey as a one-time survey and is computed beside the primary, never pooled: one-time survey 156, single case 110, model 39, review 19, study over time 1. No AEC document states a controlled comparison, so no identifying assumption is ever surfaced in AEC; papers: 5 controlled comparisons, all 5 with a stated assumption. Papers: determined 98, undetermined 48 (32.0% [25.1, 39.8]), no study of its own 4; no design sentence 18 (12.0% [7.7, 18.2]). Paper classes: one-time survey 46, single case 14, model 14, review 11, controlled comparison 5, randomized trial 5, study over time 3.

**Coverage.** The gap can be read for 764 of 1,854 AEC documents (41.2%): 1,067 are undetermined and 23 have fewer than three claims. Of those 764, about 450 report no study of their own. Papers: 102 of 150 (68.0%).

**The worst gap (the verdict), AEC, among the 764:** 0 steps 109, 0.5 2, 1 167, 1.5 15, 2 92, 2.5 13, 3 78, 4 222 (claim scale, max 4); advice scale (max 2): 0 1, 1 24, 1.5 2, 2 39. Median 2 (IQR 1 to 4). **Median key-claim gap beside it: median 1.** Every key claim's gap (AEC): claim 0 1,084 · 0.5 22 · 1 1,177 · 1.5 20 · 2 228 · 2.5 44 · 3 143 · 4 315; advice 0 14 · 1 109 · 1.5 11 · 2 122. Papers, among 102: worst median 2 (IQR 2 to 3), median key-claim gap 0.

**Where the steps come from (every scored claim, AEC, primary):** describe with nothing behind it 25.9% of all steps; cause with nothing 24.3%; cause on a source of unstated design 8.7%; cause on a single case 8.6%; associate with nothing 6.4%; firm advice with nothing 5.5%; cause on the weakest of several studies 4.1%; change with nothing 2.0%; **cause on a one-time survey 1.7%**. On key claims, cause with nothing is the largest (31.3% of key-claim steps), then describe with nothing (26.7%). The worst claim's cell, by documents: cause with nothing 217, describe with nothing 123, associate with nothing 62, cause on a single case 41.

**Supports, Part F (per statement, AEC):** own study 374,375; nothing 340,133; design_unknown 50,901; design_stated 2,528; self 162; design_inferable 34. Papers: own study 30,898; nothing 22,169; design_unknown 16,549; design_stated 789; design_inferable 187; self 7. A cited work's design is almost never known from the citing document: in AEC, 4.8% of the supports that point to another work (2,562 of 53,463, the publisher's own earlier work left out) say or fix its design.

**By document type (AEC, primary; worst-gap median, share near the maximum among those read):** firm research 586 documents, 276 read, median 1, 27.9% near max; corporate 565, 149, 2, 49.7%; research 227, 78, 2, 51.3%; general 208, 82, 2, 51.2%; firm research plus vendor study 75, 75, 4, 69.3%; journalism 74, 16, 1.5, 43.8%; vendor study 57, 57, 4, 56.1%; science news 23, 14, 2.5, 42.9%.
**By publisher class:** Design 1,118, 447 read, median 2, 52.3%; Construction 532, 208, 1, 22.6%; Architecture 124, 68, 3, 66.2%; Engineering 41, 21, 2, 33.3%; AEC technology 29, 16, 2, 31.3%; Construction data 10, 4, 2, 25.0%.

**Separation, papers from firm reports (AUC: the chance a random report reads worse than a random paper; document bootstraps, seed 20261220, 2,000 resamples):**

| Measure | AUC | Documents (papers / reports) |
|---|---|---|
| Worst key-claim gap (the new verdict) | **0.477 [0.428, 0.528]** | 102 / 764 |
| Median key-claim gap | 0.638 [0.583, 0.694] | 102 / 764 |
| Share of claims that hold (cc9b745's lead, retired as verdict) | 0.910 [0.889, 0.929] | 150 / 1,831 |
| Share of key claims that hold (retired) | 0.669 [0.626, 0.712] | 150 / 1,826 |

Paired on the same documents (102 papers and 764 reports): worst gap less lead share −0.438 [−0.491, −0.385]; worst gap less key-claim share −0.221 [−0.287, −0.150].

Second readings (worst-gap AUC; near-max share, AEC): secondary design 0.495, 44.5%; unattributed rests on nothing 0.414, 54.6%; hedge lowers a step 0.476, 43.1%; literal maximum for uncited claims in no-study documents 0.660, 69.1%; "studies show" given nothing 0.470, 44.4%; discount 0 0.478, 44.4%; discount 1 0.479, 46.3%; self given nothing 0.477, 44.4%. No second reading changes a prediction's outcome except literalMax on G-P1 (69.1% near max). literalMax is the reading that says more against the document, so it is not the primary (gap-score's D18).

**Predictions against outcomes:**
- **G-P1 contradicted.** 339 of 764 AEC documents whose gap can be read are near the maximum: 44.4% [40.9, 47.9], under half. Over all AEC documents it is 18.3%. The worst gap is spread, not piled at the top: 4 steps 222, 1 step 167, none 109. Since P1 does not hold, no banding is proposed (the prompt asked for banding only if P1 held strongly). My expectation (30% to 45%) held.
- **G-P2 contradicted on both halves under the primary mapping.** The most common determinable design is the study over time (116), almost all repeated surveys, ahead of the single case (109) and the one-time survey (42). Under the secondary mapping, never pooled, the one-time survey is the most common (156). Either way, causal claims on a survey are not the largest source of gap: 1.7% of all steps. The largest are claims with nothing behind them (describe 25.9%, cause 24.3%).
- **G-P3 holds.** design_undetermined 57.6% [55.3, 59.8], above 40%.
- **G-P4 contradicted.** The worst gap separates papers from firm reports worse than either retired share (AUC 0.477 against 0.910 and 0.669; paired differences −0.438 and −0.221, both intervals below zero). The median key-claim gap does better than the worst (0.638) but not better than the shares.
- **D-P3 holds** (AEC 57.3%, papers 12.0% with no design sentence). **D-P4 holds** (57.6% undetermined at 0.70).

What this means, without retuning anything: on the documents where it can be read, the worst gap does not tell a paper from a firm report. That is expected of a measure that asks how far the furthest claim outruns its design and not how often claims do. Papers state a design and then sometimes assert a cause on a survey (2 steps). Firm reports with no study of their own reach 1 step for every uncited finding, and the worst of a few key claims lands in the same range for both. The share counts how many claims hold and separates them far better. That is a property of the measures, not a defect to tune away. It belongs in front of Kyle with the ratification table.

### Browser check (preview `design-ceilings-dev`, port 5196)

- Pew fixture (`fixtures/pew-workplace-ai-normalized.txt`): box "Within its evidence", with "The median key claim stays within its evidence. 28 of 33 claims stay within what their evidence shows."; headline "Every key claim stays within what its one-time survey can show."; the design line and its Method link; the gap section with the disclaimer and twelve key-claim lines; no console errors from the app. The only errors are 403s on font files that Vite's dev server refuses from the linked `node_modules` outside the worktree, a preview artifact of the worktree setup (the build bundles them).
- Fixture A (CADRE): box "Four steps past", with "The median key claim goes one step past. 73 of 207 claims stay within what their evidence shows."; headline "Its furthest claim asserts a cause, four steps past what its model can show.", with the claim quoted; evidence section "207 claims across 231 statements".
- **D13. A misread, logged and not fixed after the run.** Fixture A is a state-of-the-field review, and the document profile reads it as a narrative review. The design reader determines it a **model** (0.857, 3 sentences). The stored spans show why: three sentences about the field's methods ("Agent-based modeling and computational simulation enable…", "computational modeling" in a contributor's bio), in garbled two-column text under a heading the layout reads as methods. Its own framing ("state of the field review", "synthesizes emerging evidence") matches no review cue. Fixing the cues now would make run dc-G stale, so it is reported instead. It is the first thing a person should read in the design reader: method words about a field, or a contributor's work, read as the document's own method. The matched spans make it auditable.

## D14. Which branch carries forward (Kyle: "make a decision", Dec. 20)

**gap-score carries forward; design-ceilings is retired into it** (tag `design-ceilings-retired`).
- **The consolidation is there.** Kyle's consolidation change set was built on gap-score: brief-headline folded in, bounds on every headline figure, length as the null, the median on the headline's line. Rebuilding that here would duplicate a finished change set.
- **Its threshold is the one with evidence.** DESIGN_CONFIDENCE_MIN 0.50 was chosen by a criterion stated before the sweep (agreement 0.865 [0.747, 0.933] over 52 papers). 0.70 rests on 7 papers, gives no interpretable per-class precision, and mostly encodes the confidence formula (a design stated once reads 0.667). It stays PROVISIONAL either way, and run dc-G stands as the 0.70 reading.
- **The verdict question is the same under both.** The worst gap fails to separate papers from firm reports at 0.50 (0.457) and at 0.70 (0.477); the threshold moves coverage, not what Kyle has to decide.

Carried to gap-score:
- the `documentLayout` memory fix (D9), whose output is identical;
- `scripts/worktree-setup.sh` and its CLAUDE.md note;
- Part C's evidence-section title ("What each statement stands on") and its relation line ("N claims across M statements"), which Kyle asked for and gap-score did not have;
- this log, the completion report, Part A's measure (`scripts/support-links.mjs`) and the four reports, as the record.

Not carried:
- **Part B's furniture filter.** It did not move the leak (5.8% before and after), changed key sets in 3.2% of documents with no measured gain, and would move every key-set figure the consolidation recorded. It stays on the tag for when selection reads content.
- **The 0.70 threshold** and this branch's two Part F additions (the self-citation second reading, which changed nothing, and the supports count).

Still open, on gap-score: Fixture A's misread (D13) applies there too (0.857, above both thresholds), and fixing it needs a corpus re-run.

**Fixed on gap-score, Dec. 21, 2026** (gap-score log, F1): the design reader passes over sentences carrying a web address, and a design named as the subject of what such a method can do. Fixture A now reads as a review; run gs-F1 moved no headline figure.

## Where I am

- **Done.** Setup; Part A (linker not the cause); Part B (furniture out first; 5.8%, unmoved, the floor); Part C (statements); Part D (reader at 0.70, validation); Part E (ceiling table); Part F (citation targets); Part G (run dc-G read against predictions); Part H (the brief, check:gap). `npm run check` (39 scripts) and `npm run build` pass; browser checked. Completion report: `COMPLETION_REPORT.md`. Nothing pushed. **Retired (D14): gap-score carries forward.**
