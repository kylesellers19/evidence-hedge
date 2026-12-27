# What was merged and what was retired

Dec. 24, 2026. Kyle asked that anything not yet merged be merged, and left the choice of what to retire to this session. Before this pass six branches of this repository held work `main` did not, and four of the private research repository's did. After it, every branch that remains is inside `main`, and each retired line ends at a tag.

Retired means: the code is not on `main` and will not be built on; a tag holds the branch as it ended; the branch itself is deleted here and on GitHub. Where a retired line ran a measurement, its documents and count reports are on `main`, so the result is on record beside the code that replaced it.

## This repository

| Branch | What it held | Decision | Why |
|---|---|---|---|
| `list-score` | The 0–10 score back on The List | Merged and deployed (`6559cae`) | Kyle's word. Record: `docs/no-verdict.md`, "The score on The List" |
| `claude/vibrant-easley-52c5bf` (Nov. 8) | Reference lists in the form Environmental Health Perspectives uses: a "References" heading set in small capitals, entries that open with authors and a year, surnames with initials after them, a year with a letter, a list of years after one author | Merged | A fix that was finished and never landed. On its two test papers the engine read 7 and 2 reference entries where there are about 39 and 43, and none of their citations resolved; with it, 32 and 55 resolve, as predicted before the code was written (`checks/reports/ehp-references-63124ff.md`). One conflict, in the document segmenter, settled by keeping `main`'s structure and adding the branch's heading test. One fixture moved, as the fix intends: on Fixture A two claims (one statement) whose citation was counted among "citations it never lists" now resolve to its reference list. And the Satish 2012 paper, one of the fix's two test papers, is read as 219 judged sentences where it was 292, because its reference list is no longer read as body text. Four targets were re-recorded for these two documents (`evidence-map.json`, `evidence-section.json`, `sentences-benchmark.json` and the salience target). No brief target moved |
| `propagation-plumbing` (Nov. 26) | Two scripts and a library that export every claim and body sentence of the corpus for the research repository's claim propagation engine | Merged | Three new files, nothing else touched. Every import still resolves on today's engine. Not run here: a run needs the corpus and writes document text to a gitignored folder |
| `validity-battery` (Dec. 22–24) | The validity battery: its log, scorecard, decision memo and completion report, its count reports, and its harness | Record merged; branch ends at tag `validity-battery-final` | The record belongs beside the pages that cite it. `docs/validity/` and `checks/reports/validity/` are on `main`. The harness (`checks/validity/`) reads the lane code below, so it stays at the tag |
| `claim-lanes` (Dec. 21) | A lane for each claim and a requirement table for marketing claims | Retired on Dec. 23 (tag `claim-lanes-retired`); record brought to `main` now | The lane measure failed the battery: it gave the same lane on a second reading 51% of the time. `docs/claim-lanes/` and `checks/reports/claim-lanes/` are on `main`; the code is at the tag |
| `given-claims-clean`, `given-claims` (Dec. 20) | Grouping the corpus's claims into "given claims" said by many reports, with Python scripts and added fields on each claim | Retired (tag `given-claims-retired`); record brought to `main` | Phase 1 did not reach its own bar: recall peaked at 0.765 against 0.90, and Parts B to F were stamped not interpretable. `docs/given-claims/` and `checks/reports/given-claims/` are on `main`; the scripts and the engine fields are at the tag. The local branch `given-claims` held one more file, the clusters themselves, which was kept out of the public repository and stays out |
| `chore/tksc-entity-address` (Nov. 14) | TKSC, LLC named as the operator, with its mailing address, in the footer, on Contact and on `/legal` | Retired (tag `tksc-entity-address-retired`) | Superseded by Kyle's decision of Dec. 17: the company and its address appear only in the footer's smallest line, on `/legal` and `/privacy`, and in the page's `<noscript>` text. That is on `main`. This branch would put them on Contact as well |

Branches that were already inside `main` (thirty of them, from `domain-cutover` to `own-work-quote`) were left as they are. They hold nothing `main` lacks.

Added Dec. 26, 2026:

| Line | What it held | Decision | Why |
|---|---|---|---|
| `outside-check` | A ninth item under "What it says about its own work": whether anyone checked the work | Not shipped (code at tag `outside-check-tested`); record in `docs/outside-check.md` | Its pass marks were written first. On reports held back for the test the quoted sentence was right 83% to 85% of the time against a mark of 85%, and 75% to 79% without one journal that repeats the same line |

## The research repository

All four of its unmerged branches merged into its `main` without a conflict (`c145d89`): `ehp-references-63124ff` (the comparison rerun for the reference-list fix above), `propagation` (the claim propagation engine and the claim-unit work), `record` (the package that writes The Record's figures) and `validity-battery` (the battery's data handling, models and lock file). The lock file kept every branch's entries, and every Python file compiles. Nothing there was retired. That repository is private and deploys nothing.

## Decisions, each with its alternative

| # | Decision | Alternative, and why not |
|---|---|---|
| R1 | Merge the reference-list fix, seven weeks old, into today's engine | Retire it as stale. It fixes a real failure on a common journal format, its predictions held, and the checks that read references, briefs and uploads all pass with it |
| R2 | The battery's harness stays at a tag, not on `main` | Put it on `main`. It imports the retired lane code, so on `main` it would not run |
| R3 | A retired line's documents and count reports go on `main`; its code does not | Leave everything at the tag. A measurement that failed is a result, and the next change set should find it without knowing a tag's name |
| R4 | Retired branches are deleted, each behind a tag | Keep them. A branch that is ahead of `main` reads as work waiting to merge |
| R5 | Branches already inside `main` are left alone, with their worktrees | Delete them. Nothing is gained, and several have folders with local data in them |
| R6 | The scores on The List stay the corpus audit's, from engine `5b40af6` | Rescore all 1,809 with today's engine, which now reads more reference lists. That is a corpus run and a write to the table, and needs Kyle's word |

## Not done

- No report on The List was rescored, and nothing was written to the table.
- The export scripts were not run.
- The reference-list fix was checked on the fixtures and the gold corpus, not on the 1,809 audit PDFs.
