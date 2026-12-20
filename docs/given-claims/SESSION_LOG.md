# Given claims, Phase 1 (A–D, restricted F): session log

Unattended run, Dec. 20, 2026. Read this first after a context compaction.

## Pins

- **Engine:** branch `evidence-detection` at `f7298d9` (no engine file differs from `cfcf867`, the build of run `ed-P5`; `f7298d9` adds only the write-up and one harness script). Baseline tag `given-claims-baseline` = `f7298d9`. Branch `given-claims`, worktree `.claude/worktrees/given-claims`.
- **Relaxation of acceptance standard 1 (Kyle's decision, recorded):** the "shipped build" is this pinned, unmerged, unpushed commit. Allowed for this phase because nothing here is published or written to The List, and clustering reads canonical claim text, not tiers, rungs or weights.
- **Model:** SPICED, `copenlu/spiced` at revision `c32c33ade11aea83eab9e69f0683840a885f28d7`, run from the research repo's `envs/spiced` (CPU, one thread, deterministic algorithms). Content hash: recorded in every output once computed.
- **Seed:** 20261220, for every resample and permutation in this phase.
- **Ledger tag:** set when Part A0 runs (below).
- **Untouched:** the claim-unit worktree carries another session's uncommitted brief edits (`analyze.js`, `claims/argument.js`, `types.js`, modified 13:39 Dec. 20). This run never reads or writes that worktree; it branches from the clean commit.

## Predictions (written before any Phase 1 computation)

1. The prevalence-to-citation correlation (Spearman, across clusters) is negative.
2. The most prevalent clusters are dominated by firm-or-vendor documents.
3. Recall on the press-announcement pairs is below recall on the abstract-body pairs.
4. A majority of surviving clusters fail predicate agreement at 0.60 on the first pass.

## Standing rules (from the brief)

Halt a part, never the session; sweep a constant where a signal exists, else the stated default; two readings means both, one named primary, never pooled; ambiguity resolves to the reading that claims less; no merge, push, deploy or List write; no scoring constant retuned.

## Where I am

- [ ] A0 evidence union for every claim
- [ ] A clustering
- [ ] B prevalence
- [ ] C citation rate
- [ ] D map
- [ ] F restricted comparison
- [ ] completion report

## Decisions

(Each with its alternative, appended as taken.)
