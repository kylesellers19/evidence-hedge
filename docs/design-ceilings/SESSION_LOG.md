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

## Runs

### Run dc-A (Part A), predictions written before it

- **A-P1.** Papers' key claims have no support attached *less* often than firm reports', or within 5 points: a paper's key claims are mostly its own results and readings, which reach the in-document rung without a citation. The linker is not the cause by D3.
- **A-P2.** Fewer than 20% of papers' unsupported key claims carry a numeral marker with a matching entry.
- **A-P3.** Papers' serious claims are made serious mostly by the design overreach leg or a causal claim citing nothing, not by steps over an unsourced rung.
- **A-P4.** The engine resolves numbered markers on most papers that have a numbered list: more than half of papers' marker links are resolved to an entry.

## Where I am

- Setup done. Part A next.
