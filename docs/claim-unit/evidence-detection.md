# In-document evidence and detection: what the runs found

Dec. 20, 2026. Branch `evidence-detection`, off `claim-unit` at fde80ab. Nothing pushed. This is the sibling of `parts-cdf.md`; the predictions are P15 to P19 in `checks/evidence-detection-predictions.json`, committed (ef54d27) before any part was built or run.

## What the run found

- **Structure separates the two groups best, and judges nothing** (Part 0). Whether claims sit on citations, figures and the document's own data, and how deep the reasoning nests, tells papers from reports at 0.957 (P18 supported). It correlates only −0.41 with the background (P19 supported).
- **The document's own study now supports its interpretations** (Part 1, one rung below its results). The argument rises from 0.584 to 0.634, short of the 0.80 P15 predicted. Most failing interpretations have no tie to the study the rule can see.
- **Advice with no study and no source is its own outcome** (Part 2): 1,982 AEC key claims and 11 peer key claims. It is shown on the brief, the only brief change in the run.
- **The detection fixes barely move the measures** (Part 3, five commits). Across the bundle, the argument +0.011, the background −0.001, the old score −0.001, all within noise. P16 is not resolved. The largest fix, unread superscripts, gives the reports citations they had and narrows the old score's gap.
- **Salience by position alone** (Part 4) raises the argument to 0.669 once method sentences are kept out of it, and finds the authors' summary at least as well as before.
- **The background still beats the argument**, by 0.29 after Part 3 (P17 supported); at the end, 0.926 against 0.669.
- **Recommendation** (Part 5): lead with a whole-document rate of claims that hold, the argument underneath as the explanation, structure described and not scored. Kyle chose all claims over the background, and the brief now leads with it; the headline and the stats row count the same claims (Kyle's second decision). Before the argument ranks anyone, someone has to read whether the sort is right: it moves 27.8% of shares.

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
| Part 0 (measurement only) | 1ee8ad1 | 0.584 | 0.932 | 0.920 |
| Part 1: own study supports interpretations, one rung below | 4b5c70c | 0.634 [0.592, 0.676] | 0.933 [0.918, 0.949] | 0.923 [0.905, 0.940] |
| Part 1, same-rung variant (not shipped) | run ed-P1s0 | 0.632 [0.590, 0.674] | 0.924 [0.908, 0.941] | 0.914 [0.896, 0.932] |
| Part 2: advice with no study, its own outcome | 7027129 | 0.630 [0.593, 0.668] | 0.931 [0.915, 0.947] | 0.923 [0.905, 0.940] |
| Part 3a: "Abstract" opens a results section | 6836938 | 0.637 [0.601, 0.675] | 0.931 [0.915, 0.947] | 0.923 [0.905, 0.940] |
| Part 3b: a hedge is not a disclosure | f249ff2 | 0.637 [0.601, 0.674] | 0.932 [0.917, 0.948] | 0.924 [0.907, 0.942] |
| Part 3c-1: superscripts with nothing to read them against (gap 11) | eb5631a | 0.641 [0.605, 0.678] | 0.930 [0.914, 0.946] | 0.921 [0.904, 0.939] |
| Part 3c-2: parenthesized numeric markers (gap 12) | 53575d1 | 0.641 [0.605, 0.678] | 0.930 [0.914, 0.946] | 0.922 [0.904, 0.939] |
| Part 3c-3: a resolved marker carries its entry's DOI (gap 14) | 3c496db | 0.641 [0.605, 0.678] | 0.930 [0.915, 0.946] | 0.922 [0.904, 0.939] |
| Part 4, literal: salience by position only (not shipped) | run ed-P4 | 0.716 [0.677, 0.756] | 0.926 [0.910, 0.942] | 0.922 [0.904, 0.939] |
| Part 4: salience by position only, method claims never key | cfcf867 | 0.669 [0.627, 0.712] | 0.926 [0.910, 0.942] | 0.922 [0.904, 0.939] |
| Part 5: the final state, measured again (no engine change) | run ed-P5 at cfcf867 | 0.669 [0.627, 0.712] | 0.926 [0.910, 0.942] | 0.922 [0.904, 0.939] |
| Paired change, baseline → final | ed-B0v → ed-P5 | +0.085 [0.049, 0.120] | −0.006 [−0.010, −0.002] | +0.002 [−0.002, 0.005] |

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

## Part 1: the document's own study supports its interpretations

**The rule** (`src/engine/inDocument.js`). Before, only an own result, or a statement a caption or the results section linked to the study, reached the in-document rung. Now an interpretation, or a statement the classifier leaves unnamed, reaches it too when one of three ties links it to the document's own study:
- **Reference:** it names the study or its results ("our survey", "these findings", "we found", "respondents").
- **Figure:** it states a figure that one of the document's own results states.
- **Restatement:** it shares most of its content words with an own result (60% of the shorter's, at least four).

**The two guards.**
- **No blanket pass.** A statement with none of the three ties gets nothing, in any document. The study must be the document's own: a narrative review, or a document reporting no study, has none.
- **The design ceiling still applies.** An interpretation is still checked against what the design licenses, whatever rung it now reaches. Not one sentence in either corpus gained or lost an overreach flag.

**The rung.** An interpretation of its own results sits one rung below the results, for the inferential step. Under the research standard that is the secondary rung, where a statement in measured terms passes and a confident one does not. This was decided before the run (P15's text). The same-rung variant was run beside it:

| | Argument | Background | Old score |
|---|---|---|---|
| One rung below (ships) | 0.634 | 0.933 | 0.923 |
| Same rung | 0.632 | 0.924 (paired −0.008 [−0.011, −0.005]) | 0.914 |

The same rung buys nothing on the argument and costs the background. It lifts firm studies under the corporate standard: 4,931 AEC sentences rise against 1,457. The firm discount composes with the step below. Under the corporate standard an interpretation of a firm's own survey drops two rungs from the own-result rung, back to unsourced, so Part 1 changes nothing for it. Under the research standard, where firm research hybrids are judged, it lands one rung above unsourced.

**What moved.**

| | Documents changed | Sentences up a rung | Flags removed | Unsupported became overconfident | Overreach changed |
|---|---|---|---|---|---|
| AEC | 93 of 1,857 | 1,457 | 1,090 | 8 | 0 |
| Peer | 76 of 150 | 1,243 | 951 | 12 | 0 |

Across the claim set, 377 AEC documents and 76 papers have a statement tied by Part 1. AEC: 2,297 by figure, 1,204 by reference, 1,180 by restatement. Papers: 510 by restatement, 548 by reference, 127 by figure. Most AEC ties do not move a rung, because the firm discount takes the gain back.

**P15 is contradicted on its first half.** The argument AUC rose 0.050 [0.034, 0.068], to 0.634, far short of 0.80. The background held (+0.001 [−0.001, 0.003]), as predicted.

**Why the build falls so far short of the test version's 0.83.** The test version credited every failing interpretation and unclassified key claim in any document with a detected design. It required no tie and counted narrative reviews as studies. The two guards each cost most of that:

- **Narrative reviews** (63 papers) stay at 0.519 against AEC. They report no study of their own, so nothing ties their conclusions to one. Their 283 failing key claims state what the reviewed literature found, uncited where the abstract or conclusion states them. The body statements that cite the literature are not joined to them, because identity misses paraphrase (P14; the I4 gap, settled as option c).
- **Papers with their own study** (83). 290 key claims still fail on evidence at the bottom rung, and 270 of those are interpretations or unclassified statements with no tie. They neither name the study, nor state its figures, nor restate an own result in the same words.

Where the design is strong, the argument now separates the two:

| Design (papers) | Argument AUC against AEC |
|---|---|
| Narrative review (63) | 0.519 |
| Cross-sectional (38) | 0.772 |
| Case or qualitative (23) | 0.574 |
| Modeling (6) | 0.808 |
| Controlled experiment, trial, cohort, quasi-experiment (8) | 0.86 to 0.98 |

Part 3's first change, Abstract in Tracker B's section words, links own-current abstract claims to the study by section scope. It reaches part of the 270, and it is measured there, not added here after seeing this number.

**The brief.** Fixture C's evidence section now lists 30 more claims as resting on its own study ("Its own study", 100 → 130), because their figures and wording tie them to the survey. Their rung is unchanged: the firm discount takes the step back to unsourced. Re-recorded in this commit:
- the Fixture C brief target;
- the evidence map and evidence section targets (claims move from "none" to "own-implied" in five benchmark documents);
- the salience check's arguments (Allen 3 → 4 of 10 key claims hold, Satish 3 → 4 of 6);
- the benchmark sentence target. The sort check used to hold every benchmark sentence to 90fa8b3. That invariant is lifted, so it now holds them to `checks/targets/sentences-benchmark.json`, which a change re-records on purpose (`node checks/claim-sort.test.mjs --write`). Four benchmark documents moved: 61 sentences up a rung.

## Part 2: advice with no study, its own outcome

**The rule** (`src/engine/claims/argument.js`). A claim is a third outcome, neither holding nor failing, when all three are true:
- it recommends action (the sort calls it prescriptive);
- the document reports no study (no design detected, or only one inherited from a study it cites);
- none of its statements cites external evidence: a marker, a footnote, a hyperlink, a caption naming a source, or a citation token in the sentence.

It applies whatever the old design check said. That check compared the advice with a design that does not exist, and that comparison means nothing whichever way it came out. So 340 AEC key claims that held before move to the new outcome, as well as the 1,642 that failed. A narrative review is a design, so advice in one is still judged against what a review licenses.

The share that holds is now out of the key claims that can hold or fail. The background counts the outcome apart too. No sentence moved: flags, the headline, the stats rows and the old score are as they were. This is the claim's outcome, not a reclassification of any sentence.

**On the brief.** The argument box adds the count ("1 of 1 key claims hold. It is stated no more strongly than its evidence supports. 2 more recommend action, citing nothing, in a document that reports no study of its own."), and so does the context line. A document whose key claims are all such advice reads "3 of 3 key claims are advice" and shows the unscored mark. The Method page's section on the argument says so. Checked in the browser on gba-news-2015.

**What it moved.**

| | Key claims in the new outcome | Documents | Every key claim such advice | Background claims in it |
|---|---|---|---|---|
| AEC | 1,982 (340 held before, 1,642 failed on design) | 832 | 135 | 16,390 in 1,077 documents |
| Peer | 11 (6 held, 5 failed) | 7 | 0 | 121 in 7 documents |

| AEC documents | Before Part 2 | After |
|---|---|---|
| With a share | 1,831 | 1,696 (135 have only advice) |
| No key claim holds, of those with a share | 38.8% | 44.4% |
| Median share | 0.25 | 0.167 |
| Mean share | 0.242 | 0.254 |

The share of documents with no key claim holding goes up, not down. The advice that held was often a document's only holding key claim, and it no longer counts as holding. Counting the advice as holding would have given 18%, the claim-unit run's figure. That was a silent reclassification, and Kyle ruled it out.

**The AUCs barely move.** The argument changes −0.004 [−0.015, 0.007], within noise; the 135 advice-only documents leave its population. The background changes −0.003 [−0.004, −0.001], small but outside noise: some of its separation came from counting brochures' unsourced advice as not holding. The old score is unchanged, since no sentence moved.

Re-recorded: the salience check's arguments, where four news benchmarks carry the new count (gba-news-2015 goes from 3 of 3 to 1 of 1 plus 2 advice), and its argument version, now 3.

## Part 3a: "Abstract" opens a results section

**The change.** Tracker B (`src/engine/lexicons/attribution.js`, `SECTION_KINDS`) did not recognize an "Abstract" heading. A paper's abstract states its own findings, but it fell outside any results section, so its sentences never got the own-study section link. "Abstract" now opens a results section, as "Executive summary" and "Highlights" already did. This is the claim-unit doc's gap 1.

**What it moved.** 22 AEC documents and 18 peer papers. 90 AEC and 49 peer sentences go up a rung; no rung goes down and no tier changes. Flags removed: 57 AEC (all from unsupported to none) and 27 peer. No overreach changes.

| Paired change | Argument | Background | Old score |
|---|---|---|---|
| Part 2 → 3a | +0.007 [0.000, 0.017] | 0.000 [−0.000, 0.000] | +0.000 [0.000, 0.001] |

The peer papers' key claims that hold go from 35.6% to 36.4%, all among "other" and background claims. The argument's rise is barely outside noise. The fix is right but small: most papers have no "Abstract" heading the segmenter can see. Their abstract runs into the title block or the first section.

## Part 3b: a hedge is not a disclosure

**The change** (`src/engine/disclosure.js`). `isDisclosedAbsence` used to return true for any sentence with a Hyland hedge cue, as well as for an explicit statement of absence ("declined to comment", "we did not verify", "in my experience", "no data were available"). A disclosed absence lowers the severity of an uncited sentence, and below "flag" the unsupported flag comes off. Now only the explicit statement counts.

A hedge already lowers a sentence's certainty tier. Counting it again as a disclosure excused the sentence twice for one word, and a hedge says how sure the writer is, not that the evidence is missing.

**What it moved.** Only flags were added; no rung or tier moved, and nothing was removed.

| | Documents changed | Unsupported flags added | Flags before → after |
|---|---|---|---|
| AEC | 860 | 2,628 | 322,982 → 325,610 (+0.8%) |
| Peer | 89 | 198 | 21,274 → 21,472 (+0.9%) |

Every added flag is on a sentence at the "measured" certainty tier with nothing cited. A hedge cue in a sentence the certainty measure still reads as measured (a hedge outweighed by a booster, or a cue the tiering does not weigh) used to pass. Hedged-tier sentences were never flagged as uncited by any rubric's table, so the old rule changed nothing for them.

| Paired change | Argument | Background | Old score |
|---|---|---|---|
| Part 3a → 3b | +0.000 [−0.006, 0.005] | +0.001 [0.000, 0.002] | +0.001 [0.000, 0.003] |

The added flags fall almost equally on both groups (+0.8% against +0.9%), so they barely separate them. On the brief, Fixture C gains two uncited flags (228 to 230 of 416), and the context line goes from 191 to 192 of 328.

Re-recorded on purpose: Fixture C's brief, the evidence map (Allen 2016, the BDC blog, CO2Meter, the JCU pilot), the evidence section (the same four) and the salience arguments' background counts.

## Part 3c: the citation gaps (claim-unit gaps 10 to 14)

Each gap gets its own commit and reading, so each movement can be traced to one change. First I checked which gaps can move a rung at all. Grading reads the types of a claim's citation tokens (`gradeEvidence.js`), and on a sample (50 peer papers, 154 AEC documents) I counted the statements each gap touches. Counts only, in `scratchpad/ed/gap-try.mjs`, not committed.

- **Gap 10, tokens dropped by routing: no change.** A token the attribution does not route becomes a proximity link, but `linkEvidence.js` still adds it to the claim's citations, and grading reads those. On the sample, no statement with a formal proximity token sits at the lowest rung (0 of 106 peer, 0 of 235 AEC). Routing decides how the brief shows the link ("a citation nearby, not tied to the claim"), not the rung. So closing it would move none of the three measures, and how the brief words it is a display decision outside this run.
- **Gap 13, the reference-list cut: no change.** Changing the cut changes the sentence set itself (lines move between body and references), so no sentence-level reading before and after would be paired. Its 31 documents' markers already count as citations, unresolved. The only thing they lose is gap 14's upgrade.
- **Gaps 11, 12 and 14** are below, one commit each.

### Part 3c-1: superscripts with nothing to read them against (gap 11)

**The rule** (`linkEvidence.js`, `CITATION_GAPS.superscriptMin = 3`, provisional). A superscript marker counted only against a numbered reference list, or as a note anchor where the note was found. Now one with neither counts as an unresolved marker, as an unresolved bracket marker already did, in a document where at least three statements carry one: one stray superscript is not a citation system.

**Two readings.** The first gate copied the list case, which takes a marker only where the sentence's attribution routes markers. That moved 176 AEC sentences. With no list, the attribution reads a superscript as a note anchor, so most such sentences route footnotes, not markers. The rule now takes either route. The first reading is kept in `part3c1-superscripts-marker-route.json`: every paired change 0.000. The change to the gate fixes a rule that was not doing what it says; no constant moved.

| | Documents | Rungs up | Flags removed | Flags changed |
|---|---|---|---|---|
| AEC | 275 | 4,130 | 2,655 | 22 to overconfident |
| Peer | 7 | 52 | 39 | 0 |

| Paired change | Argument | Background | Old score |
|---|---|---|---|
| Part 3b → 3c-1 | +0.004 [−0.002, 0.014] | −0.002 [−0.004, 0.000] | −0.003 [−0.004, −0.001] |

**It narrows the gap.** Unread superscripts are a grey-literature habit: footnoted reports whose notes the engine does not find. Counting them gives AEC documents citations they had, and the old score's separation falls, outside noise. A detection fix is judged by whether it reads the document correctly, not by whether it widens the gap.

What no one has checked is how many of these superscripts point at a source rather than an aside ("all figures in 2023 dollars"). An aside counted as a citation overstates the evidence. That needs a person reading a sample of the notes (see "What needs a reader").

On the benchmarks, the Pew report gains six unresolved-marker links (its own footnotes), four sentences go up a rung, and its context line goes from 49 to 47 of 193 not holding. Re-recorded on purpose: the evidence map, the evidence section, the benchmark sentences and the salience arguments.

### Part 3c-2: parenthesized numeric markers (gap 12)

**The rule** (`linkEvidence.js`, `PAREN_MARKER`, provisional). "(12)", "(3, 4)" and "(5–7)" cite, in a document with a numbered reference list, when four conditions hold:
- the marker follows a word or a closing mark;
- it comes before a stop, a comma or a semicolon;
- every number in it is within the list;
- it does not come after "Figure", "Table", "Eq." and the like.

The rule is strict on purpose: "(1) reduce costs, (2) test…" is an enumeration, and "Eq. (3)" an equation. It takes a marker or footnote route, the lesson of gap 11, decided before this run.

**What it moved: very little.** 11 AEC sentences in 8 documents and 21 peer sentences in 9 papers go up a rung; 8 and 15 flags come off. Every paired change is 0.000. The JCU timber pilot, the calibration case, gains its parenthesized markers on the evidence map.

The sample count of statements with a parenthesized number (166 in 50 peer papers) was mostly enumerations, years, equations and markers mid-sentence. The rule leaves mid-sentence markers out ("as shown (12) and later"). That is a recall gap kept on purpose, since letting them in would admit enumerations.

Re-recorded on purpose: the evidence map, the evidence section and the benchmark sentences (the JCU pilot).

### Part 3c-3: a resolved marker carries its entry's DOI (gap 14)

**Why resolution moved nothing before.** Grading reads token types. A marker that resolved to a reference entry and one that did not both added the same "numeric" token, so resolving more markers could not move a rung. The claim-unit doc's line "resolution moves rungs, not this rate" was true of the evidence map, not of grading.

**The rule** (`linkEvidence.js`, `CITATION_GAPS.version 3`, provisional). A marker that resolves unambiguously to an entry carrying a DOI now also cites that DOI, as a DOI written in the sentence does. On the research ladder that is the peer-reviewed rung.

**What it moved.** 126 AEC sentences in 28 documents and 366 peer sentences in 15 papers go up a rung. No AEC flag moves; 5 peer flags come off. Every paired change is 0.000.

A sentence that already cites a numbered source sits at the "primary" rung, which already clears its tier, so the DOI changes the rung and almost never the flag. And few markers resolve to an entry with a DOI, because the cut finds a list in few documents and resolution fails on more than half the markers where it does (gap 14's 2,695 of 4,805). Making more markers resolve is the remaining work. It would move the evidence map more than any of the three measures.

### The bundle, and P16 and P17

Read from the Part 2 commit (run ed-P2) to Part 3c-3 (run ed-P3c3), paired on the same documents. Report: `part3-bundle.json`.

| Paired change, Part 2 → 3c-3 | Argument | Background | Old score |
|---|---|---|---|
| The bundle | +0.011 [−0.000, 0.026] | −0.001 [−0.003, 0.002] | −0.001 [−0.003, 0.001] |
| 3a, Abstract | +0.007 [0.000, 0.017] | 0.000 | +0.000 |
| 3b, hedge not a disclosure | +0.000 | +0.001 [0.000, 0.002] | +0.001 [0.000, 0.003] |
| 3c-1, superscripts | +0.004 [−0.002, 0.014] | −0.002 [−0.004, 0.000] | −0.003 [−0.004, −0.001] |
| 3c-2, parenthesized markers | 0.000 | +0.000 | +0.000 |
| 3c-3, resolved DOIs | 0.000 | +0.000 | +0.000 |

Across the bundle: AEC 4,355 rungs up in 968 documents, 2,586 flags added (3b) and 2,678 removed; peer 486 up in 105 papers, 198 added, 86 removed.

**P16, "the detection bundle raises all three AUCs": not resolved.** No AUC rises with its interval above zero, and none falls with its interval below zero across the bundle. In substance, the bundle leaves all three where they were.

The prediction assumed detection gaps cost the peer papers more than the reports. Most did not touch either group much. The one large gap (unread superscripts) cost the reports more: once the reports' footnotes count, the old score separates the groups slightly less.

**P17, "after Parts 1 to 3 the background still beats the argument": supported.** The background AUC exceeds the argument's by 0.286 [0.249, 0.324] on the same 1,846 documents. Parts 1 to 3 raised the argument from 0.584 to 0.641 and left the background at 0.930, from 0.932.

## Part 4: salience by position only

**The change** (`src/engine/claims/salience.js`, version 3, config d671724a2a72). Claim function (+2 for an own result, an interpretation or advice, −3 for a method) and the title term (+2 for a claim sharing a figure or two uncommon words with the title block) are gone from the score. A claim's score is now its position alone: a summary or a close, the title block, the opening, the first claim after a heading. The threshold (4), the floor of three and the cap of 12 are unchanged. A claim's function is still recorded as a label, and the validation's function-only baseline keeps the old weights; neither is scored.

**Two readings, and what I shipped.** The first reading removed the function weights entirely. That let method statements into the argument: 139 key claims in 73 of the 150 peer papers, against 133 in 99 of 1,850 AEC documents. The engine never judges a method statement (the brief says so: "…describe its methods and aren't judged"), so a method key claim holds by default, and the peer papers' abstracts are full of them.

The shipped version keeps one rule of eligibility: a claim whose every statement describes a method is never key (`SALIENCE.methodKey = false`). This is not a weight. It keeps the argument consistent with what the engine judges. I decided it after the first reading, so both readings are reported.

| Paired change, Part 3c-3 → 4 | Argument | Background | Old score |
|---|---|---|---|
| Literal (method claims can be key) | +0.075 [0.048, 0.102] | −0.004 [−0.006, −0.002] | 0.000 |
| Shipped (method claims never key) | +0.028 [0.002, 0.054] | −0.004 [−0.006, −0.003] | 0.000 |

About two thirds of the literal gain was method statements holding by default. What remains, +0.028, is just outside noise.

**What the argument is made of now.**

| Key claims | Before (Part 3c-3) | After |
|---|---|---|
| Peer, total | 1,414 (median 10.5 a paper) | 1,002 (median 6.5) |
| Peer, own results / interpretations / advice / "other" | 202 / 396 / 206 / 574 | 123 / 84 / 71 / 680 |
| AEC, total | 8,617 | 7,490 |
| AEC, own results / interpretations / advice / "other" | 915 / 775 / 2,873 / 3,830 | 311 / 300 / 635 / 5,879 |
| AEC documents with exactly three key claims | 1,198 of 1,850 | 1,522 of 1,850 (82%) |
| AEC key claims that are advice with no study | 1,975 | 401 |

Without the +2, fewer claims reach the threshold, so the floor fills more arguments. Most key claims are now ones the function classifier calls "other". Advice falls out of the AEC arguments: 2,873 key claims to 635.

The background falls slightly in both readings: the claims that leave the argument join the background. Peer papers' share is unchanged at the median (0.333). The AEC median falls from 0.167 to 0.111, and the share of AEC documents with no key claim holding goes from 44.7% to 48.9%.

**P13, the held-out summary lift.** Reader `scripts/salience-lift.mjs`; reports `part4-salience-lift.json` and `-literal.json`. It reproduces the recorded 5.759 at claimunit-C2 and at ed-P3: Parts 1 to 3 never touched salience.

| | Lift, identity | Matched on statement count | AEC | Peer | Containment rule | Top k by position (baseline) | Top k by function (baseline) |
|---|---|---|---|---|---|---|---|
| Before (version 2) | 5.76 [4.50, 7.06] | 3.34 [2.57, 4.22] | 5.62 | 5.95 | 3.22 | 5.76 | 5.09 |
| Literal | 7.88 [5.97, 10.00] | 3.33 [2.59, 4.22] | 6.71 | 9.39 | 4.35 | 7.88 | 6.57 |
| Shipped | 8.14 [6.24, 10.28] | 3.59 [2.80, 4.54] | 6.47 | 10.27 | 4.35 | 7.88 | 6.57 |

The raw lift rises a lot, but matched on statement count it barely moves (3.34 to 3.59, within noise). Most of the rise is in which claims are picked: fewer key claims, more of them stated more than once, and a claim stated twice is likelier to touch the summary whatever ranked it.

The fair reading is that position alone finds the authors' summary at least as well as position plus function did. The function weights were not helping. Before the change, the version 2 baseline "top k by position alone" already equaled the full score's 5.76, while function alone reached 5.09.

**The title term** had no reading of its own. Its effect is folded into the change, since the two were removed together, as the change set asked.

Re-recorded on purpose: the salience check's targets (config d671724a2a72; the Pew report goes from 10 key claims to 3, the JCU pilot from 8 to 3). The brief's argument box reads the new key claims; no other brief text changed.

## Part 5: which measure leads

Run ed-P5, the engine at cfcf867 (after Parts 1 to 4) with structure measured again, read against the baseline run (ed-B0v, the claim-unit engine). Report: `part5-which-leads.json`. Structure is read again because it starts from the key claims, and Part 4 changed them.

| Measure | Judges claims against evidence? | AUC, paper above [95%] | At the baseline |
|---|---|---|---|
| Statements carrying a marker at all | no | 0.977 [0.970, 0.984] | 0.977 |
| Leaf ratio | no | 0.968 [0.959, 0.976] | 0.968 |
| Structure composite (depth, narrowness, leaf ratio) | no | 0.953 [0.936, 0.967] | 0.957 |
| Structure, shape only (depth, narrowness) | no | 0.884 [0.856, 0.909] | 0.890 |
| All claims that hold, key and context (diagnostic, added here) | yes | 0.929 [0.913, 0.945] | not read |
| All claims that hold, as the brief shows it from Dec. 20 (method-only claims left out; see the correction below) | yes | 0.910 [0.891, 0.929] | not read |
| The background (context claims that hold) | yes | 0.926 [0.910, 0.942] | 0.932 |
| The old score | yes, sentence by sentence | 0.922 [0.904, 0.939] | 0.920 |
| The argument (key claims that hold) | yes | 0.669 [0.627, 0.712] | 0.584 |
| Background and structure together (unfitted) | partly | 0.980 [0.971, 0.987] | 0.981 |

Structure correlates with the background at −0.41 [−0.45, −0.37] pooled, as at Part 0. By design, the argument still separates nothing among the 63 narrative reviews (0.53), but does among the papers reporting a study: cross-sectional 0.83 (38 papers), case and qualitative 0.63 (23), the 12 papers with a controlled, cohort, quasi-experimental, pre-post or trial design 0.88 to 0.98.

**The caveat on all of it.** The AUC measures whether a measure tells peer-reviewed papers from firms' grey literature. That is a separation between genres, not a check that any judgment is right. 63 of the 150 papers are narrative reviews and 77 are MDPI papers, journals whose review is often light. A clean, careful pole would sit further from the reports, so 0.93 is more notable than it looks, and 0.58 (now 0.67) no better.

### The recommendation

**Lead with a whole-document rate: the share of claims that hold. Put the argument underneath it, as the explanation. Describe structure; do not score it.**

1. **Not structure, though it separates best.** It judges nothing: it counts whether claims sit on citations, figures and the document's own data, and how deep the reasoning nests. A firm could raise it by adding footnotes without changing a single claim. It is the clearest sign that a document is built the way research is built, and the brief can say that in words (for example, "4 in 10 of its claims rest on a citation, a figure or its own data"). But a score built on it would grade format.

2. **Not the argument, though it is the measure closest to what the brief promises.** It moves when salience changes, with no claim judged differently: Part 4 moved it by 0.03 to 0.075 that way. It sits on the floor of three for 82% of AEC documents, so for most of them it can take only four values. It separates nothing among narrative reviews. And it rests on two choices no one has checked: which claims are key, and the sort, which moves 28% of documents' shares (next section).

   It is the right explanation: which claims carry the document, which of them hold, and the weakest. Underneath the headline it tells a reader where to look. As a headline it would rank documents on its own noise.

3. **The background or all claims: the same measure for this purpose.** Both separate at 0.93, within noise of each other and of the old score. The background held between 0.920 and 0.933 through every part of this run, while the argument moved from 0.58 to 0.72 and back to 0.67.

   I would lead with all claims rather than the background. As a headline, "the other claims" says the measure leaves out the claims the document leads with, and the split between them depends on salience. The all-claims rate needs no split. It was read only at Part 5 and decided nothing, so the choice between the two is Kyle's. This is the order P17's own text anticipated ("the product leads with the background rate and the argument verdict becomes the explanation underneath it"), with all claims in place of the background.

4. **The old score** separates as well, but counts sentences, not claims. A claim stated five times is charged five times, and advice is charged as a cause. It can stay on The List until Part G is taken up (held; The List is not restamped in this run). When it is, The List should lead with the same rate as the brief, so a firm sees one number in both places.

Nothing in the brief changed for this recommendation. Part 2's advice line is the only brief change in the run, and Part 4 changed which claims the argument box names.

### Kyle's decision (Dec. 20): all claims

Kyle chose all claims. The brief now leads with them:
- **Engine.** `wholeOf` (`argument.js`) gives `result.whole`: held, of, adviceNoStudy, value. It is set only when there is an argument (three claims or more), the same rule the mark and the count had.
- **Lead box.** The box under the mark reads "41 of 96 claims hold". The argument is the line beneath it ("2 of its 3 key claims hold.") with the weakest key claim named. The mark's size, color and coherence follow the all-claims share.
- **Context line.** It is gone: all claims include the context claims. Advice with no study, which the count leaves out, gets its own line ("Not counted: 12 claims recommend action, citing nothing, in a document that reports no study of its own.").
- **Method page.** The section is renamed "How much of it holds, and the argument". It no longer lists claim function and the title term among salience's signals; Part 4 removed both and had left the page behind. It also says method sentences are never key claims.
- **The List and Compare firms are unchanged.** Part G is held, so The List still shows the 0–10 score.

### Kyle's second decision (Dec. 20): the headline counts claims

The headline counted sentences ("34 of 53 claims say more than their evidence shows") while the box counted claims ("10 of 40 claims hold"). Kyle chose claims. Now:
- **Engine.** `claimCountsOf` (`argument.js`) counts every claim once, into `summary.claimCounts`: those judged, strong, flagged, by kind of flag, by level, advice with no study, and method-only claims. The headline is built from it, and `result.whole` is now read from the same counts, so the box, the headline and the row cannot disagree.
- **Headline and row.** "30 of 35 claims say more than their evidence shows, none of them seriously." The row beneath it ("35 claims weighed · 1 read as strong · 30 flagged"), the line by level and the line by kind count the same claims. A failing claim takes the most serious level of any of its sentences; `check:severity` holds that every failing claim has a flagged sentence to take it from. When every claim is advice with no study, the headline says so ("Its 4 claims all recommend action and cite nothing, with no study behind them.").
- **Method-only claims are left out.** In the first all-claims commit (b89601a) a claim whose every sentence describes a method counted as one that holds, since nothing judged it. The brief says elsewhere that such sentences "aren't judged", so they now count in neither the claims that hold nor the claims weighed. On gba-news-2015 the box went from "10 of 40" to "5 of 35".
- **Advice fails one way, not two.** On Fixture C, 10 sentences carried two flags (an uncited advice sentence that also goes past the survey); as claims, none does, because advice is held to the design test only. That rule is the claim unit's, from Part D, and the Method page already states it.
- **The List is unchanged.** The add form still sends the sentence counts (`statsOf`), as the 1,809 entries already on The List carry them, until Part G. The 0–10 score is made from the same sentence counts, and `check:brieftop` now holds it to them rather than to the row.
- **Fixture C's brief, re-recorded:** "202 of 321 claims say more than their evidence shows, 1 of them seriously." (it was 230 of 416 sentences), and "119 of 321 claims hold" (it was 138 of 340).

**A correction to Part 5.** The 0.929 that Part 5 read for all claims counted method-only claims as holding. Papers have many more of them (9.4% of their claims, against 1.5% in the reports), so they lifted the papers' shares. As the brief now counts, the all-claims share separates at 0.910 [0.891, 0.929] (run ed-lead, report `dec20-claim-counts.json`), 0.016 below the background on the same documents (paired, [−0.023, −0.010]) and 0.019 below Part 5's reading. So recommendation 3 ("the same measure for this purpose... within noise of each other") no longer holds: the background separates a little better. The reasons given there for leading with all claims are not about separation (it needs no split between key and context claims, and does not move with salience), and they stand. The argument, the background and the old score read the same as at Part 5 (0.669, 0.926, 0.922): this change judges nothing differently.

One mismatch remains on the page. The evidence section ("What each claim stands on") still counts sentences: "34 of 53 claims are stated as fact with nothing cited", with "7 more sentences describe its methods and aren't judged" under it, and its map of the parts ("Part 2 of 12: 7 of 14 claims need checking") counts sentences too. The section follows its own design brief, held by `check:evidencesection` to Fixture A's recorded numbers, so it was left for Kyle.

## What needs a person reading, and when

Every reading in this run is either a separation between genres or a consequence: what moves when a rule changes. None says whether a judgment is right. These questions cannot be answered from the corpus by any automated reading tried here.

| Question | What is known | When it has to be answered |
|---|---|---|
| **Is the sort right?** Each statement is sorted as a claim, as advice (prescriptive), or as unsupportable, and advice and unsupportable statements are judged differently. | Turning the sort off changes the share in 509 of 1,831 AEC documents (27.8%), 268 of them by a quarter or more, and the key set in 33% of documents (Parts C–F, section 6). So the sort's correctness is unmeasured, and it is material: it decides a quarter of the argument readings. Part 2's advice outcome rests on it too. | Before the argument's share, or the advice count, is used to rank or compare anyone: The List's restamp (Part G) and any Compare firms figure built on the argument. The brief can show both before then, because they explain a document. They do not rank it. |
| **Are the key claims the document's key claims?** | Salience finds the authors' own summary about 3.6 times as often as random claims of the same size (P13 after Part 4). Agreeing with an author's summary is not the same as being right, and 95% of key claims are not in the summary. | Before the argument leads anything (see the recommendation). |
| **Is a flag right?** Uncited, overreach, a hedge, an own-study tie. | Only the shape of the counts, and how they move. | Before any of these numbers is shown to a firm as a finding about its own report, which The List's restamp and Compare firms would do. |
| **Do the unread superscripts point at sources?** (Part 3c-1) | 4,130 AEC sentences rose on them, and some notes will be asides, not sources. | Before the footnoted reports' citation counts are compared across firms. |
| **Are Part 1's ties readings of the study?** A reference phrase, an own figure, a restatement. | 1,457 AEC and 1,243 peer sentences rose in Part 1, and most AEC ties are discounted again for provenance. | With the sort question; same occasion. |
| **Is the peer set a fair "careful" pole?** | 63 reviews, 77 MDPI papers. | Before any threshold is set on these AUCs, such as a score at which a report "reads like research". |

None of this blocks the brief. It describes a document, and every reading in it is shown with its reason. It does block ranking: The List restamp, Compare firms figures built on the new measures, and any headline that puts one firm's report above another's on the argument.

## Decision log

Decisions taken in this run, in order. Each is provisional.

1. **Instrument.** Same population as the claim-unit run: 150 peer papers against AEC texts deduplicated by text, with an argument. Ties count half; bootstrap of 2,000 resamples within groups, seed 20261219. The paired change uses the same documents in both runs, each run from a frozen copy of the engine.
2. **Part 0.** The top of the structure is the key claims. Depth comes from headings (numbered levels, capped at 4) and connectives; branching is the claims directly under a top-level claim; the leaf ratio counts citations, figure or table references and own-data references. P18 is decided on a three-measure composite set before the run; shape-only and the variants are reported, not deciding.
3. **Part 1.** The document's own study supports interpretations and unclassified claims tied to it (a reference phrase, an own figure, or a restatement of 60% and at least four stems) one rung below the own-result rung. The same rung was measured and not shipped. The design ceiling still applies, and no overreach moved. The tie was not widened after the P15 reading. The rule lives in its own module (`inDocument.js`) so it can be replaced.
4. **Part 1.** The sentence check re-based from 90fa8b3 to `sentences-benchmark.json`, re-recorded on purpose.
5. **Part 2.** Advice with no study and no external source is a third outcome, whatever the old design check said. The share is over the claims that can hold or fail, and the weakest is chosen among them. The background counts the outcome apart. No sentence flag moves.
6. **Part 3a.** "Abstract" opens a results section.
7. **Part 3b.** Only an explicit statement of absence is a disclosure; a hedge is not.
8. **Part 3c.** One commit per gap, finer than the change set's three. Gap 10 is not changed: its tokens are already graded. Gap 13 is not changed: a cut moves the sentence set, so no paired reading is possible.
9. **Gap 11.** At least three superscripted statements make a citation system. After the first reading, the route widened from marker to marker or footnote; that fixed a rule that was not doing what it said, and no constant moved. Both readings are reported.
10. **Gap 12.** A strict pattern, with the marker-or-footnote route decided before the run.
11. **Gap 14.** An unambiguous resolution to an entry with a DOI cites the DOI.
12. **Part 4.** Function weights and the title term are removed. Method-only claims are barred from the argument by eligibility, decided after the literal reading; both readings are reported.
13. **Part 5.** The all-claims rate was added as a diagnostic at Part 5. It decides nothing, and the recommendation stands with either whole-document rate.

## Gaps this run leaves

1. A sentence of advice with no study can still be flagged as overreach at sentence level (Part 2 left sentence flags alone). The argument and the pattern section may describe the same sentence differently.
2. For a document with no reference list, an unresolved marker reads "which isn't in its references". That was already true of brackets; Part 3c-1 adds superscripts.
3. Parenthesized markers in mid-sentence are not read (gap 12's rule).
4. Marker resolution fails on more than half the markers where a list is cut, and the cut misses 31 documents' lists (gaps 13 and 14, partly open). Resolution now moves a rung, so closing it would matter.
5. A token the attribution does not route is graded but shown as "nearby, not tied" (gap 10's display).
6. After Part 1, 290 key claims still failed on evidence in papers reporting their own study, and 270 of them were interpretations or unclassified claims with no tie the rule can see (the P15 diagnosis).
7. 82% of AEC arguments are exactly three key claims after Part 4.
8. Narrative reviews have no in-document route. Their evidence is the sources they cite, and their interpretations rarely cite in the sentence. The argument separates nothing among them.
9. Structure is a measurement script, not part of `analyze`, and it depends on salience.
10. The title term was removed with function weights in one commit, so it has no reading of its own.
11. Position-only salience takes up page furniture that extraction leaves in a document's opening. On gba-news-2015 a newsletter sign-up line ("…in your inbox.") became a key claim after Part 4, and it is now the brief's weakest key claim; before, the weakest held. The fix belongs to the reader's site-chrome filter, not to salience.

## Ratification table

Every constant this run added or changed. All are PROVISIONAL, none ratified.

| Constant | Value | Where | Status |
|---|---|---|---|
| `STRUCTURE` | headingMaxWords 8, headingMaxChars 80, runningHeaderMin 3, numberedLevelCap 4 | `src/engine/claims/structure.js` | PROVISIONAL, measurement only |
| `IN_DOCUMENT` | step 1 (one rung below), functions interpretation and other, restateShare 0.6, restateMin 4 | `src/engine/inDocument.js` | PROVISIONAL |
| `ARGUMENT.version` 3, `OUTCOMES` | holds, fails, advice-no-study | `src/engine/claims/argument.js` | PROVISIONAL |
| External evidence for advice | marker, footnote, hyperlink, source caption, proximity token (numeric, author-year, DOI, URL, phrase) | `argument.js`, `citesExternal` | PROVISIONAL |
| Advice line on the brief | "N more recommend action, citing nothing, in a document that reports no study of its own." | `src/components/results/briefTop.js`, `adviceText` | PROVISIONAL (template) |
| Disclosure | explicit statement of absence only | `src/engine/disclosure.js` | PROVISIONAL |
| Results section heading | "Abstract" added | `src/engine/lexicons/attribution.js` | PROVISIONAL |
| `CITATION_GAPS` | version 3, superscriptMin 3 | `src/engine/linkEvidence.js` | PROVISIONAL |
| `PAREN_MARKER`, `NOT_A_CITE` | after a word or closing mark, before a stop or comma, within the list | `linkEvidence.js` | PROVISIONAL |
| Resolved DOI | an unambiguous resolution to an entry with a DOI cites the DOI | `linkEvidence.js` | PROVISIONAL |
| `SALIENCE` | version 3: position weights as version 2, threshold 4, floor 3, cap 12, methodKey false | `src/engine/claims/salience.js` | PROVISIONAL |
| `FUNCTION_LABEL` | version 2's weights, as a label order only | `salience.js` | PROVISIONAL, never scored |
| `DIAGNOSTICS.claims` | key and context claims that hold, advice left out | `scripts/detection-read.mjs` | reading only |
