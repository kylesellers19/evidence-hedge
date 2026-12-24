# The no-verdict brief

Dec. 23, 2026. Branch `no-verdict`, cut from `main` at `1de1d0c`. Merged to `main` and deployed on Dec. 23, 2026 at `ff79d28`, on Kyle's word ("Merge and deploy").

## Why

The validity battery (branch `validity-battery`, `docs/validity/`) tested every number the brief could lead with on 550 documents, on public data labeled by people, on published expert judgments and on two halves of the same report. Only one reading held up: whether a report states a method. The gap as a document number moved in 5% of documents when a key claim was made one step firmer, improved in 42% when citation markers were added, and repeated across two halves of a report at 0.35. Kyle accepted the battery's memo on Dec. 23 ("Accept the memo"), then asked for the open decisions to be made and acted on ("make executive decisions and execute and commit and push").

No figure here says or implies that a claim is true or false.

## What changed

| Where | Before | Now |
|---|---|---|
| Top of the brief | A sphere and a box with the furthest key claim's distance; a headline naming that claim and the median; the claim quoted; a sentence counting how many claims "say more than their evidence shows" | One fixed sentence that names what the page shows. No score, box, mark, furthest claim or count sentence. The document's own design and the counts of claims stay |
| New section | | "What it says about its own work": eight items, each with the first sentence matched, or "Not found". Never added up |
| "How far each key claim goes" | The furthest claim named and set in bold | Every key claim's line, none singled out; every claim counted by distance |
| The claim scale | A hedged claim read at the same step as a flat one | The hedge-aware scale: a hedged claim is one step lower, and its line says so |
| Advice left out of the counts | Named in the box above a threshold, else on a line | Always on the "Not counted" line |
| Method page | "The brief leads with the gap" | Says the brief gives no verdict and why; a section on the eight items; the hedge rule |
| Add form | "the gap this brief leads with" | "the distance of its furthest key claim", which is what The List shows |

Engine: `src/engine/ownWork.js` is new and read-only. `analyze.js` passes `hedgeLowered: true` to `buildGap` and sets `result.ownWork`. `gap.js` marks a claim whose hedge lowered it (`lowered`). No flag, count, score or evidence-section field moves. On Fixture C the claims counted by distance moved (one step: 4 to 8; two steps: 12 to 8) and no key claim's line moved; its target is re-recorded in this commit.

Removed: `VerdictMark.jsx` and the box functions in `briefTop.js`. `gapHeadline`, `gapBox`, `gapLabel` and the median wording stay in `gapCopy.js` because The List uses them.

## Decisions taken on Dec. 23, each with its alternative

Kyle asked for these to be decided and acted on. Each can be reversed.

| # | Decision | Alternative, and why not |
|---|---|---|
| 1 | Take the verdict off the brief now, on this branch. Merging to `main` waits for Kyle | Merge at once: it changes the public site's main page in ways he has not seen |
| 2 | The lanes are retired: tag `claim-lanes-retired` at `8f7ee81`, pushed; the branch is not merged. No lanes code is on `main` | Remove the branch: nothing is deleted |
| 3 | The List's restamp stays unrun (`docs/gap-score/PART_G.md`, step 3). The List's page is not changed here | Take the gap column, filter, sort and firm line off The List in this change set: its check alone holds the gap in 127 places, so it is its own change set |
| 4 | The hedge-aware claim scale is adopted for the gaps the brief shows | Keep today's scale: it does not move when a claim is hedged or unhedged (20% and 55% against 77% and 79%) |
| 5 | Linking a claim to its evidence by word matching is not adopted here | Adopt it: it moves flags and counts on every document and reaches 45% precision at its best cut; it needs its own change set and baselines |
| 6 | The eight items are shown as a list with the matched sentence, never as one yes or no | A "can be appraised" line: it followed the report's length (59% of longer reports, 9% of shorter) |
| 7 | The trained design model is not taken further now | Ship its table: it always names a design, with no "none of these", and is untested on firm reports |
| 8 | Version 2 of the scope reader is not taken further now | Ship it: where it places the main verb is unsettled |
| 9 | A set of firm-report sentences with strength labels made by people should be made. Nothing was started: it needs people, and who they are is Kyle's choice | Skip it: then no strength reader can be checked on the documents the product reads |
| 10 | SciFact stays unused (non-commercial license) | Use it for measurement only: a judgment about license terms that should not be made by default |
| 11 | The figures that rest on InSciOut and the PubMed 200k RCT set are kept. The data stays local, pinned by hash, never redistributed | Withdraw the figures: they are counts from published research data; the choice is easy to reverse |
| 12 | The OSF project `q936d` stays unopened | Write to its authors: that is a message in Kyle's name |
| 13 | The 305 open-access full texts under non-commercial or publisher terms stay set aside | Read them: same reasoning as 10 |
| 14 | The Advertising Standards Authority's rulings stay unused | Ask for a license: same as 12 |
| 15 | `given-claims` stays local beside its pushed copy `given-claims-clean` | Replace the branch with the copy: it rewrites a local branch for no gain |
| 16 | The tag `pre-measurement-validity` is pushed; its commit is on `main` | Leave it local |
| 17 | `TKSC_ENTITY_INVENTORY.md` and `AGENTS.md` stay untracked and untouched | Commit them: the first may hold private details, and the repository is public |
| 18 | `docs/validity/` and the harness stay on `validity-battery`; `CLAUDE.md` here points at them | Merge that branch to `main`: it would bring the retired lanes code with it |

## What is not done

- The List showed the furthest key claim's distance when this was written. It no longer does: see "The List" below.
- The footer and `/legal` still describe "the gap". What they say is still accurate of the gap shown claim by claim; they were left alone because no lawyer has reviewed a rewrite. (`/legal`'s paragraph on The List and its privacy list were changed with The List, below.)
- The 0–10 score and the count sentence are still computed in the result; nothing on the brief reads them.
- How a reader takes the new headline is not something a check can compute.

## The List

Dec. 23, 2026. Branch `no-verdict-list`, cut from `no-verdict` at `ff79d28`, which is also where `main` was. Merged to `main` on Dec. 23, 2026, on Kyle's word ("Merge and deploy"); pushing `main` deploys the site. No SQL was run and nothing was written to the table; the live table was read only.

The List now matches the brief: it names the reports weighed and gives no verdict on any of them.

| Where | Before | Now |
|---|---|---|
| The table (`src/pages/ListPage.jsx`, `src/list/fields.js`) | Six columns, the last one "Gap": the furthest key claim's distance, "Not measured" with a reason, or "Earlier build"; a title on each cell with the build, the scale, the median and the claims that hold | Five columns: company, industry, report type, report name, publication date. No cell has a title |
| Filters and sort | A "Gap" filter with six bands; a sort by the gap | Industry, report type and who added the entry. The gap is not a sort |
| A firm's line | Its number of reports, the median gap of those measured, how many were not measured or came from an earlier build | Its number of reports |
| The page's words | A dek and two notes that described the gap; "Every report and its gap" under the "Reports" view | A dek that says what The List names and that it gives no verdict, with a link to Method's account of why; notes on firm names, links and the corpus audit |
| What a page asks the table (`src/list/store.js`) | The seven columns of version 4 with every page, and `gap_status,gap_worst` for a firm | No gap column and no score. A firm is asked for its ids, to count them |
| An address from before (`src/list/filter.js`) | `gap=two` narrowed The List; `sort=gapWorst.desc` sorted it | Both load and are read as nothing: every report shows, in the default order. The next address the page writes drops them (`RETIRED`). The static file and the table's query ignore them alike |
| The add form (`AddToList.jsx`) | "the distance of its furthest key claim (two steps past for this one)"; "Added, with its gap: …" | Says what The List names and that it gives no verdict. "Added." No distance and no link to the gap |
| A new entry (`src/list/entry.js`) | The distance, its scale, the median key claim, the claims that hold, or the reason it was not measured | The distance and its scale, or the reason. The median and the claims that hold are no longer sent |
| `/legal`, Method | Described an entry's gap, and what was sent with it | Say The List shows no score and no gap, and what a new entry sends, in the same words as the form's note |

`gapLabel`, `medianWords`, `GAP_REASONS_SHORT`, `gapHeadline` and `gapBox` stay in `gapCopy.js`. No page reads them now. `check:gap` still holds their wording, and `check:brieftop` uses them as the list of words The List and the form must not show.

### Decisions, each with its alternative

| # | Decision | Alternative, and why not |
|---|---|---|
| L1 | A new entry still sends the furthest key claim's distance and its scale (or the reason it was not measured), and nothing else of the gap. The form's note, Method's "Your document" and `/legal` say so, and say The List does not show it | Send no gap at all, which was preferred. The table refuses it: `docs/the-list.sql` version 4 takes no entry that has neither a score nor a gap (`list_entries_score_or_gap`, and the same clause in the insert policy), and a gap that is "scored" must have its distance and scale (`list_entries_gap`). The live table has the version 4 columns (a read on Dec. 23 found them; the rules themselves cannot be read with the public key and are taken from the file). So an entry with no gap would be refused, and the form would stop working. Changing the rule is a change to the table, which this change set does not make |
| L2 | The median key claim and the count of claims that hold are no longer sent. The table lets both stay empty | Keep sending them: nothing on the site reads them |
| L3 | Sending the 0–10 score in place of the gap was not considered further | It would satisfy the table's rule, and it is the other document number the battery did not support |
| L4 | An old `gap=` address is ignored and left in the address bar until the page next writes the address | Rewrite the address on load: the page has never rewritten an address a reader did not change, and `score=` from before is handled the same way |
| L5 | The table's definition (`docs/the-list.sql`) is unchanged, comments included | Mark version 4 as no longer shown: `check:list` reads that file by its version headings, and nothing in it is wrong |
| L6 | `/legal`'s paragraph on The List was changed, though no lawyer has reviewed it | Leave it: it said each entry shows its gap, which would no longer match the page |

### What is not done

- Sending no gap with a new entry. It needs Kyle to change two rules on the table: drop `list_entries_score_or_gap`, and take `and (score is not null or gap_status is not null)` out of the insert policy. After that `requiredReadingOf` and the four `gap_` lines in `rowOf` can go, and the three places that describe what is sent lose a sentence each.
- The restamp (`docs/gap-score/PART_G.md`, step 3) stays unrun, and The List no longer needs it: the page shows no gap for it to fill. The 1,809 audit entries keep their 0–10 score in the table, which only Compare firms asks for.
- The table still has the gap's columns, and anyone with the public key can read them. Readers' entries added while the gap build was live (none on Dec. 23) and any added from here on have a distance there.
- Compare firms still says it is being rebuilt. It was left alone.
- The "Added." line could not be looked at in a browser without adding an entry to the live table. It is held from source.

## The quote under each of the eight items

Dec. 24, 2026. Branch `own-work-quote`, cut from `main` at `af5a369`. Merged to `main` and deployed on Dec. 24, 2026, on Kyle's word ("Merge and deploy").

Seen on the live site: a sample report's "How the work was done" quoted the one-word heading "Methodology", with the sentence that says how the work was done right under it. The reader took the first match, and a heading comes first.

| Where | Before | Now |
|---|---|---|
| The quote (`ownWorkOf` in `src/engine/ownWork.js`) | The first sentence that matched, a heading included | The first match that is a sentence. A heading is a short line (`HEADING_MAX_WORDS`, the sentence splitter's own figure) that does not end in a full stop, question mark or exclamation mark (`isHeading`) |
| When a heading is all that matched | The heading, quoted as if it were the sentence | The heading, under the words "Named in a heading only:" (`OWN_WORK_HEADING_ONLY` in `gapCopy.js`; the item has `headingOnly`) |
| Whether an item is found, and its count | Any match | Unchanged: a heading still counts |
| Method, "What a report says about its own work" | Said the first sentence is quoted | Adds that a heading is not quoted when a sentence matched too |

`check:brieftop` holds it: on two made documents, on the rendered section, and on every corpus and fixture document (no item quotes a heading unless a heading is all that matched). Fixture C's brief moved in two places and was re-recorded: "Who did the work" is now marked as named in a heading only, and "Who paid for it" quotes a sentence where it quoted a heading.

Not changed: which sentence is quoted when several sentences match. On the same sample, "What was asked or measured" quotes the first sentence with "questionnaire" in it, not the later one that states the question. Choosing the best of several matches is a ranking, and this reader has none; the section's opening line tells the reader a match can be a sentence about something else.

## The score on The List

Dec. 24, 2026. Branch `list-score`, cut from `main` at `4ab4464`. Merged to `main` and deployed on Dec. 24, 2026, on Kyle's word ("Go").

Kyle, on seeing the live List with five columns and no reading of any report: it shows no score, only a link to each firm's PDF, and reads as a directory for the firms. He wants a score on it. This section puts back the 0–10 score The List showed until Dec. 21, and so reverses "The List" above on that point. The brief is unchanged: it still gives no verdict.

No SQL was run and nothing was written to the table. The score never left it: all 1,809 entries hold the score, the claims weighed and the claims flagged that the corpus audit gave them (engine `5b40af6`), and the page had stopped asking for them.

| Where | From Dec. 23 | Now |
|---|---|---|
| The table (`src/pages/ListPage.jsx`, `src/list/fields.js`) | Five columns | Six: the last is "Score", the figure to one decimal place with its bar, linked to what it means on Method, and under it the count it starts from ("188 of 416 claims hold"). A report with too few claims for a score says "No score" |
| Filters and sort (`src/list/filter.js`) | Industry, report type, who added it | A "Score" filter with five ranges, named by their numbers alone ("3 to 4"); the score is a sort. An address from before Dec. 21 with `score=` or a sort by the score works again |
| A firm's line (`src/list/store.js`) | Its number of reports | Its number of reports and the median score of those that have one |
| What a page asks the table | No score | The score, with the claims and flagged counts it already asked for. Still no gap column |
| The page's words | "It gives no verdict on a report" | What the score is, that it is not a judgment of whether a report's conclusions are right, and one finding from the validity battery (below) |
| A new entry (`src/list/entry.js`, `AddToList.jsx`) | The furthest key claim's distance and scale, or the reason | The same, and the report's 0–10 score when it has one, so an added report shows a score too |
| `/legal`, Method, the form's note | Said The List shows no score | Say The List shows the score, that a score describes one document as one build of the engine read it, and that an entry sends the score |

What the validity battery found about this score, which is why the brief does not lead with it (`docs/validity/SCORECARD.md` on branch `validity-battery`, row "Old 0–10 score"): it rose in 74% of documents when citation marks were added and nothing else changed; it has no edit of its own target to be tested on, and removing citations lowered it in only 25% to 33% of documents; on papers whose editors had graded the strength of evidence it did not follow the grades (rank correlation 0.03 or less); it was the most repeatable of the document figures (0.80 across halves of a document's pages, 0.97 across two extractions). The List's note and Method's note on the score state the first of these, and Method the third. They are on the page because the score now sits beside firms' names.

### Decisions, each with its alternative

| # | Decision | Alternative, and why not |
|---|---|---|
| S1 | The 0–10 score, as before Dec. 21 | The count alone ("188 of 416 claims hold"), which is the same reading with no scale. Kyle asked for a score, and the count is shown under it |
| S2 | The score's ranges are named by their numbers, not by the words the brief once used for them | The words (strong, mixed, weak and the rest). The brief no longer uses them, and a word is a verdict where a number is a count |
| S3 | The gap stays off The List | Putting it back. The battery found it does not hold up as one number for a document, and no entry has one |
| S4 | The page states one test finding against its own score | Saying nothing. The score is public and beside named firms; a reader should know a report can raise it by citing more |
| S5 | The report's name still links to the report | Dropping the link. Kyle's complaint was that the link was all The List offered; with the score beside it, the link is how a reader checks one. His to reverse |
| S6 | Entries keep the score the audit gave them, from engine `5b40af6` | Scoring all 1,809 again on today's engine. That is a corpus run and a write to the table, which needs his word |

`check:list` and `check:brieftop` hold the six columns, the filter, the sort, the firm's median, the query, what an entry sends and the three texts that say so.

## After the score: report pages

Kyle rejected the 0–10 score on The List the day it went back (Dec. 24, 2026): it is the count of claims in another form, and the battery failed it. He also found the row still linked a report's name to the firm's PDF and the score to a definition. Branch `report-page` gives every report a page of its own and takes the score off The List; the last column now says whether the report states its method. Decisions S1 to S6 above are superseded where they keep the score on the row. Record: `docs/report-pages.md`.
