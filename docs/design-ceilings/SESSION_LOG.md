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

(numbered as made)

## Runs

(predictions before each run, readings after)

## Where I am

- Setup done. Part A next.
