# Report for fix S: severity levels

Engine `69ed0d6` against `aabc47f` (engine identical to `90fa8b3`). Predictions: `checks/severity-predictions.json`, committed at `6dd52d1` before any fix code entered `src/`. Every value is PROVISIONAL, not ratified.

**20 of 24 predictions hit, 2 hit in part and 2 missed.** The brief now ranks overstatements; flags, counts and scores did not move on any of the 1,873 documents. In the score test, a weighted rule lands nearer what reviewers stated was fair. Adopting it is Kyle's call (it reopens decision 38).

## What changed

Each flagged claim gets one level from two things the engine already measured (`src/engine/severity.js`):

- **Central:** the document's own result, its reading of its results, or its advice.
- **Large:** two or more steps past its evidence: certainty over the ceiling, or a cause or advice past the design. A cause stated outright with nothing cited also counts.

Both make it serious, one makes it moderate, neither makes it minor. On the brief:

- The headline says how many of the flagged are serious ("212 of 318 claims say more than their evidence shows, 9 of them seriously.").
- A line under the stats row splits the flagged by level.
- Check these first takes the serious first.
- Every claim the evidence section shows names its level.
- A page's panel counts its serious claims.
- Each pattern's examples lead with its most serious.
- The Method page defines the levels under "How much an overstatement matters".

## Predictions against results

All 1,873 listed documents, run as the site runs them at both commits (scratch runner, not committed). AEC reports are 1,857 of them.

| Prediction | Predicted | Result | |
|---|---|---|---|
| Flags changed (tier, rung, flag, overreach per claim) | 0 | 0 of 1,873 | hit |
| Scores changed | 0 | 0 | hit |
| Claim counts changed | 0 | 0 | hit |
| Serious share of flagged | 2.5–3.5% | 2.2% (7,474 of 336,046) | **miss** |
| Moderate share | 28–33% | 28.6% | hit |
| Minor share | 64–69% | 69.1% | **miss** (by 0.1) |
| Documents with a serious claim | 58–70% | 64.6% of 1,856 with a flag | hit |
| Serious per document, median | 1–2 | 1 | hit |
| Serious per document, 90th percentile | 5–9 | 8 | hit |
| Every flagged claim has one level | yes | yes; levels sum to the flagged | hit |
| Headlines that change | every flagged, ungated document | 1,856 of 1,856; none other | hit |
| Longest headline | ≤ 15 words | 14 | hit |
| Check-first opens on a serious claim where a quotable one exists | all | 1,044 of 1,044 | hit |
| Levels never rise along the quotable list | all | 0 exceptions | hit |
| First check-first claim changed | 35–60% | 49.3% (911 of 1,848) | hit |
| Fixture A | 9 / 82 / 121, headline, opens serious, 2.3 | same | hit |
| Fixture B | 2 / 12 / 50, headline, opens serious, 7.5 | same | hit |
| Fixture C | 1 / 31 / 196, headline, opens serious, 3.5 | same | hit |
| Brief targets that move | Fixture C's headline, level line, check-first, panels, examples; counts, bar, rows, score stay. Evidence-section targets: check-first only | as predicted (check-first moved on 11 of 14) | hit |
| Score test: flat | miss 1.0–1.25, bias −0.85 to −0.45, within 1: 52–62% | 1.10, −0.65, 58% | hit |
| Score test: central weighted | within 0.08 of flat; bias moves < 0.3 | 1.09–1.10; −0.66 to −0.68 | hit |
| Score test: serious weighted | bias 0.02–0.2 lower, miss 0–0.10 worse | ×2: −0.13, +0.04; ×3: −0.24, +0.10 | **part** |
| Score test: minor discounted | bias ≥ +0.5, miss ≥ 0.15 worse | +0.58, 0.04 worse | **part** |
| Score test: best | none beats flat by > 0.05 miss or 0.03 ρ (all targets) | best beats by 0.03 and 0.027 | hit |

**Why the serious share missed.** The share came from every 10th document, where one report alone held 172 serious claims, so the sample ran high. The range was too narrow for a sample with documents that heavy. The minor share missed by a tenth of a point.

## The score test

`scripts/severity-calibrate.mjs`, 8 shards. 1,500 documents carry a target, the same set the Nov. 9 cleanup used. On 1,012 of them the reviewer stated a fair score. On the other 488 the target is the shown score, which the reviewer did not dispute. The flat rule equals the engine's own score on all 1,500.

Each claim weighs C if central and 1 if not. A claim that does not hold loses its weight times S if serious, 1 if moderate, and M if minor.

| Rule (C, S, M) | All: miss | bias | within 1 | ρ | mean | Stated: miss | bias | within 1 | ρ | mean |
|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|
| flat, adopted (1, 1, 1) | 1.10 | −0.65 | 58% | 0.552 | 2.31 | 1.27 | −1.02 | 51% | 0.493 | 2.44 |
| central ×1.5 | 1.09 | −0.66 | 58% | 0.560 | 2.30 | 1.27 | −1.03 | 51% | 0.511 | 2.43 |
| central ×2 | 1.09 | −0.67 | 59% | 0.561 | 2.30 | 1.27 | −1.03 | 52% | 0.518 | 2.42 |
| central ×3 | 1.10 | −0.68 | 58% | 0.555 | 2.29 | 1.28 | −1.04 | 51% | 0.524 | 2.42 |
| serious ×2 | 1.14 | −0.78 | 56% | 0.551 | 2.18 | 1.36 | −1.16 | 49% | 0.489 | 2.29 |
| serious ×3 | 1.20 | −0.89 | 55% | 0.531 | 2.07 | 1.46 | −1.28 | 46% | 0.461 | 2.17 |
| minor ×0.75 | 1.14 | +0.58 | 51% | 0.571 | 3.54 | 0.96 | +0.19 | 61% | 0.523 | 3.65 |
| central ×2, serious ×2 | 1.18 | −0.87 | 56% | 0.547 | 2.09 | 1.43 | −1.25 | 46% | 0.491 | 2.20 |
| **central ×2, minor ×0.75** | **1.07** | +0.43 | 54% | **0.579** | 3.39 | **0.92** | **+0.05** | **64%** | **0.542** | 3.50 |

Split in two halves by a hash of the document id, the ranking holds. Central ×2 with minor ×0.75 has the lowest stated miss in both halves (0.92, 0.92) and the highest ρ in all four cells. Serious weighting is worse than flat in every half.

What the numbers say:

- **Counting serious claims extra makes the score worse**, both in level and in how it orders documents (ρ falls). This fits the read sample in the predictions: about a third of serious claims are the document overstating its own case, and nearly half are a causal cue read in a word that is not one. The serious level is good enough to sort a reading list. It is not good enough to take points off.
- **Weighting the document's own case improves the order a little** (ρ 0.493 → 0.524 on stated targets) and leaves the level alone. Central claims hold about as often as the rest (24.9% against 26.6%).
- **Counting a minor overstatement as three quarters fixes the level against what reviewers stated.** On stated targets the flat rule runs a point low (bias −1.02); the discount brings it to +0.19. Against the 488 undisputed shown scores it runs high instead, since those targets are the old scale by construction.
- **Together (central ×2, minor ×0.75):**
  - Stated targets: typical miss 1.27 → 0.92, within a point 51% → 64%, bias −1.02 → +0.05, ρ 0.493 → 0.542.
  - All targets: about even on miss (1.10 → 1.07), better in ρ (0.552 → 0.579), but bias +0.43 and within a point 58% → 54%.
  - The corpus mean rises about a point (2.3 → 3.4), and fewer reports sit on the floor.

The Nov. 9 cleanup rejected a discount on plain uncited statements because it scored most documents high on all targets. Split by the kind of target, the picture changes: on the reviewers' stated scores, the discount, with the document's own case weighted double, is the best rule tested. Adopting it changes what the score means. It would become a weighted share of claims that hold, not a plain count. That would be its own fix with its own predictions.

## Checks

`npm run check` (30 scripts, with the new `check:severity`) passes in the fix worktree except `check:corpus`. Its one failing line, "fixtures/cache/ is gitignored", fails only because the worktree's `fixtures/cache` is a symlink to the main checkout's (`git check-ignore` refuses a path beyond a symlink). The same check passes in the main checkout. The brief was run in the browser on a 12-claim paragraph:
- the headline;
- the level line;
- check-first (serious, then moderate, then minor), each item naming its level;
- the page panel's serious count;
- the pattern counts;
- the Method page's new section and Level column.

## Open

- **The causal cue lexicon on firm prose** decides most serious claims and most of their misreads ("produces", "impactful", "launched"). Better precision there is the way to a serious level that could carry points.
- **A cited source stated as a cause** ("According to industry commentary, hybrid schedules clearly improve retention") is minor. The cause clause covers only claims citing nothing, as predicted. Whether a weak source should change that is open.
- **"Our data prove…"** read as function *other* in the browser test, so it is moderate, not serious. Claim function decides centrality.
