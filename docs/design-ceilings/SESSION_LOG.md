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

## Where I am

- Setup, Part A (linker not the cause), Part C done. Part B code in; run dc-B re-measures. Then D, E, F, G, H.
