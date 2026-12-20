# In-document evidence and detection: what the runs found

Dec. 20, 2026. Branch `evidence-detection`, off `claim-unit` at fde80ab. Nothing pushed. This is the sibling of `parts-cdf.md`; the predictions are P15 to P19 in `checks/evidence-detection-predictions.json`, committed (ef54d27) before any part was built or run.

## The instrument

The claim-unit run is the baseline (claimunit-C2, engine a288401, unchanged at fde80ab). Every part is read the same way (`scripts/detection-read.mjs`, one report per part in `checks/reports/evidence-detection/`):

- 150 open-access peer-reviewed papers, fetched by DOI and read as PDF uploads, against the 1,831 AEC documents with an argument.
- Three AUCs, each the chance that a random paper reads better than a random AEC document:
  - the argument: the share of key claims that hold;
  - the background: the share of other claims not holding, lower reading better;
  - the old score: the legacy 0–10 score.
- 95% bootstrap intervals, and against the part before, the paired change: the same documents resampled in both runs.

Hard stop 1 is replaced. Sentence tiers, rungs and flags move on purpose now, one commit per part. Each part's report carries its before-and-after AUCs, its distribution tables and the count of sentences whose rung, tier or flag moved.

**The peer set is weaker than ideal.** 63 of its 150 papers are narrative reviews and 77 are MDPI papers, and the fetch took the most cited first. That makes the background's 0.93 more notable and the argument's 0.58 no better.

## The AUC after every part

| State | Commit | Argument | Background | Old score |
|---|---|---|---|---|
| Baseline (claim-unit run) | fde80ab | 0.584 [0.546, 0.624] | 0.932 [0.917, 0.948] | 0.920 [0.902, 0.938] |
| Part 0 (measurement only) | this commit | 0.584 | 0.932 | 0.920 |

## Part 0: the shape of the claim structure

Measured first, as asked. It involves no evidence detection: position and connectives only (`src/engine/claims/structure.js`; analyze never calls it, and nothing on the brief reads it).

**The tree.**
- The key claims are the top level.
- A heading line opens a section. A numbered heading ("2.1 Study area") nests by its number; any other heading sits at the first level.
- A section's first statement is its lead and the rest sit under it. A lead that is not a key claim sits under the enclosing section's lead, or directly under the top level.
- Connectives override sections. A statement opening on a premise ("Because …", "For example …") sits under the one before it. One opening on a conclusion ("Therefore …", "This suggests …") takes the one before it underneath. A premise or conclusion inside a sentence ("… because …", "…, which means …") adds a level beneath it.
- Every pattern and value is provisional, set before the run.

**The measures.**
- **Depth:** the most levels below the top level.
- **Branching:** statements directly under the top level, as a count and as a share of the statements outside it (narrowness is one minus the share).
- **Leaf ratio:** the share of statements with a citation token, a figure or table reference, or a reference to the document's own data at or beneath them. These markers are read by pattern from the text, nothing from evidence linking, grading or flags.

**Results** (run ed-B0v; its sentences equal the baseline's on all 501,844):

| Measure | AUC, paper above [95%] | Paper median | AEC median |
|---|---|---|---|
| Composite of the three (decides P18) | **0.957 [0.941, 0.971]** | | |
| Shape only: depth and narrowness | 0.890 [0.862, 0.917] | | |
| Depth (most levels) | 0.843 [0.812, 0.871] | 4 | 3 |
| Mean depth | 0.907 [0.878, 0.931] | 2.21 | 1.84 |
| Narrowness | 0.846 [0.810, 0.880] | 0.91 | 0.80 |
| Branching, as a count | 0.540 [0.505, 0.575] | 24 | 21 |
| Leaf ratio | 0.968 [0.959, 0.976] | 0.41 | 0.10 |
| Statements carrying a marker at all | 0.977 [0.970, 0.984] | 0.32 | 0.04 |
| The background, for comparison | 0.932 [0.917, 0.948] | | |

**P18 is supported.** Shape separates peer from grey well above 0.70, and the shape-only composite does too, so the signal does not depend on anything citing anything.

**P19 is supported.** The composite correlates with the background rate at −0.41 [−0.44, −0.37] pooled, and more weakly within each corpus (papers +0.12, AEC −0.29). An unfitted average of the two ranks separates the corpora at 0.981 [0.973, 0.988], against the background's 0.932 alone. Structure adds to the background rather than restating it.

**Checks on the result.** These were added after the first reading and decide nothing:

| What | AUC |
|---|---|
| Size alone (judged sentences; papers' median 288.5, AEC 115) | 0.744 |
| Size alone, within the size range both share (164 to 518 sentences: 135 papers, 432 AEC) | 0.538 |
| Shape only, within that range | 0.882 |
| Numbered headings alone | 0.818 |
| Shape only, every heading read at the first level | 0.822 |
| Shape only, no headings at all (connectives alone) | 0.789 |
| Connectives per 100 statements alone | 0.759 |

- **Length is not the explanation.** Matched on size, the shape still separates the corpora at 0.88.
- **Journal numbering is part of it.** Numbered headings alone give 0.82 and ignoring the numbers costs about 0.07. Connectives with no headings at all still give 0.79.
- **The strongest single signal is the plainest.** The share of statements carrying any citation, figure reference or own-data reference separates the corpora at 0.977, above every argument-level measure in the system. It does not say whether a claim holds, only that papers show their working.
- **Shape separates genres, not papers among themselves.** Within the peer set the composite runs slightly the wrong way against the background (+0.12).

**What it means for the nested argument model.** The ground is there. A tree built from position and connectives separates the corpora at 0.89 on shape alone, survives size matching, and is not the background in another form. Two cautions for that model:
- Part of the signal is the journal template: numbered headings and IMRaD sections.
- The connective lexicon is small. Connectives alone give 0.79, and a nested model would lean on them hardest.
