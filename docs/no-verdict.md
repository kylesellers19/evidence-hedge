# The no-verdict brief

Dec. 23, 2026. Branch `no-verdict`, cut from `main` at `1de1d0c`. Not merged: merging deploys the site, and that waits for Kyle's word.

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

- The List still shows the furthest key claim's distance for a report a reader adds, and its filter, sort and firm line still use it. Every corpus-audit entry shows "Earlier build".
- The footer and `/legal` still describe "the gap". What they say is still accurate of the gap shown claim by claim; they were left alone because no lawyer has reviewed a rewrite.
- The 0–10 score and the count sentence are still computed in the result; nothing on the brief reads them.
- How a reader takes the new headline is not something a check can compute.
