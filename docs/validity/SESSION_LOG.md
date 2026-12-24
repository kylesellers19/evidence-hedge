# Validity battery: session log

Branch `validity-battery` (from `claim-lanes` at `8f7ee81`, tag `validity-battery-baseline`). Research repo branch `validity-battery` (from `propagation` at `166f1bd`). Seed 20261222 for every sample, shuffle and bootstrap. Session of Dec. 22 to 23, 2026, unattended.

## Where the run is

Read this first after a break. Each line is updated when its part finishes.

| Part | State | Where the result is |
|---|---|---|
| P push | done | "Part P" below |
| 0 baseline, inventory, predictions | done (this commit) | this file |
| A change one thing | done | "Track A" below; `checks/reports/validity/track-a.json` |
| B human labels at both ends | done ("Track B" below), abstracts and open-access full text | `checks/reports/validity/track-b.json`; research repo `validity/b_analysis.py` |
| C where the error enters | done, in "Track B and C" below | `checks/reports/validity/track-c-swap.json`; research repo `validity/c_swap.py` |
| D published expert judgment | D1 (eLife) and D3 (InSciOut) done, "Track D" below; D2 (RIGOURATE) not released, checked again at the end | `checks/reports/validity/track-d1.json`, `track-d3.json` |
| E reports that cannot be scored | done, "Track E" below | `checks/reports/validity/track-e.json`; `checks/validity/disclosure.mjs`, `track-e.mjs` |
| F read what the citations point at | done on a partial lookup (886 of 5,927 queued entries; decision D10), "Track F" below | `checks/reports/validity/track-f.json`; research repo `validity/f_resolve.py`, `f_analysis.py` |
| G claim to evidence sentence | done, "Track G" below; no candidate reaches the precision bar | `checks/reports/validity/track-g.json`; research repo `validity/g_link.py` |
| H small trained models | done, "Track H" below | research repo `validity/h_models.py`, `reports/validity/track-h.json` |
| I scope | done, "Track I" below | `checks/reports/validity/track-i.json`; `checks/validity/scope-v2.mjs` |
| J marketing rule | done, "Track J" below | `checks/reports/validity/track-j.json` |
| K repeatability | done, "Track K" below | `checks/reports/validity/track-k.json` |
| S scorecard and decision | done: `SCORECARD.md`, `DECISION_MEMO.md`, `COMPLETION_REPORT.md`; memo accepted by Kyle Dec. 23 (decision D13) | |

Every background job this session started (the fetchers, the reference lookup, the GROBID service on port 8070) has finished or was stopped by it on Dec. 23. Each caches on disk and can be started again: research repo `validity/`, `b1_fulltext.py <design>`, `d1_fetch.py`, `f_resolve.py`.

## Part P: what was pushed

App repo (`kylesellers19/evidence-hedge`), each scanned against `origin/main` first (no file under `checks/data/`, `fixtures/cache/` or `example files/`; no PDF, Word file, database, model file or `.env`; no file over 1 MB):

| Branch or tag | Commits not on `main` | Scan | Pushed as |
|---|---|---|---|
| `claim-lanes` | 4 | clean; `check:list` and `check:record` pass | `claim-lanes` |
| `given-claims` | 9 | one file over 1 MB: `checks/reports/given-claims/clusters.json` (2.3 MB, counts per cluster, no text) | `given-claims-clean` (same 9 commits with that file removed from history; scan clean). The original stays local, unpushed. |
| `propagation-plumbing` | 2 | clean; `check:list` passes; the branch predates `check:record` | `propagation-plumbing` |
| `claude/vibrant-easley-52c5bf` | 5 | clean; the branch predates both `check:list` and `check:record`, so neither exists there to run. Its report files were read for long strings: only the session's own notes. | same name |
| tags `brief-headline-retired`, `design-ceilings-retired`, `design-ceilings-baseline` | 5, 18, 5 | clean | by name |
| tags `brief-headline-baseline`, `claim-lanes-baseline`, `claim-unit-baseline`, `compare-baseline`, `consolidation-baseline`, `gap-score-baseline`, `given-claims-baseline` | 0 (their commits are on `main`) | nothing to scan | by name |

Research repo (`kylesellers19/evidence-hedge-research`, private): `propagation` (2 commits) and the tag `record-baseline`.

After the push `git log --branches --not --remotes` is empty in the research repo and shows only the three `given-claims` commits that the clean copy replaces in the app repo.

Left as they are, listed for the report:
- The tag `pre-measurement-validity` exists only locally; its commit is on `main`. It was not in the list to push and was left.
- Local branches with no remote and nothing ahead of `main` (nothing deleted): `checks-read-pdf-uploads`, `chore/privacy-page-tksc-small`, `claim-unit`, `claude/nostalgic-feynman-db925f`, `codex/conferences-remaining`, `compare`, `corpus-audit-method-scale`, `cs1-benchmark`, `cs3-5-attribution-linkage-records`, `engine-aec-fixes`, `engine-cleanup`, `engine-visit-address`, `evidence-detection`, `gap-score`, `hybrid-genres`, `legal-fine-print`, `measurement-validity`, `pdf-ingest-columns-superscripts`, `severity-levels`. Research repo: `ehp-references-63124ff`.
- Untracked in the main checkout: `TKSC_ENTITY_INVENTORY.md` and `AGENTS.md` (untouched), `checks/reports/*-dirty.json` and `example files/` (now in `.gitignore` on this branch). Untracked report files also sit in the `claim-lanes`, `given-claims` and `vibrant-easley` worktrees (untouched).
- `scripts/given-claims/stability.py` and `parts.py` read `clusters.json`; on the clean copy they need it regenerated by `stability.py` before `parts.py` runs.

## Part 0: inventory

**The rewrite harness today** (`checks/lane-rewrites.mjs`): rewrites one judged statement per claim by a fixed template, reads the whole document again, and compares that claim before and after. Three tests: the verb one step firmer (four templates), the subject recast as the publisher's own service, and a same-step synonym control (twelve templates). It reads firm reports only, generates every rewrite twice and stops on a mismatch. Its last run: the synonym control moved 1 of 200 claims; one step firmer moved the lane gap by exactly one step in 8 of 84, today's gap in 13 of 121, and the hedge-lowered gap in 89 of 121. It has no softer templates, no document-level edits, and it reads one claim, not the document's candidates.

**The engine, as the harness will call it**: `siteRun(text, '')` in `scripts/audit-corpus.mjs` (the route the site takes), about 0.05 to 3 seconds per document. The gap has a second reading already built, `buildGap(result, { hedgeLowered: true })`, in which a hedged statement asserts one step less. That is the hedge-aware claim scale this session tests; nothing in the engine changes to compute it.

**The research repo holds**: Yu, Li and Wang's 3,061 labeled sentences (3,052 after removing duplicates; labels none, correlational, conditional causal, direct causal) and their published model (BioBERT, out-of-fold macro-F1 0.873 against the engine's 0.708); the EurekAlert set (2,073 sentences; engine 0.626, model 0.831); Wright's 663 press-release and abstract pairs (engine 0.450, model 0.577); SPICED (6,025 pairs, the similarity model reproduced at rank correlation 76.5); GROBID 0.9.1 running natively on port 8070; `data/foundations-v2/unified_eval.jsonl` (18,431 rows from six sources). It holds no code for PubMed, Europe PMC, Crossref, OpenAlex, SciFact, PubMed 200k RCT, eLife or RIGOURATE; this session adds it under `validity/`.

**Yu's sentences have no PubMed ids.** A text join against the files in Yu's repository recovers 84 to 121. So each sentence is searched as an exact phrase through Europe PMC and accepted only when exactly one record's abstract contains it. The first 100 sentences joined 90.

**Hosts** (Dec. 22): NCBI E-utilities, Europe PMC, Crossref, OpenAlex, the eLife API, figshare, the eCFR (for 16 CFR Part 260) and Hugging Face all answer. The eLife API returns each assessment's strength term as a field.

**Outside datasets, first look**:
- InSciOut (figshare 903704): downloaded, 462 coding sheets, 462 press releases, 230 news articles. No license is stated on the record. Used locally and never redistributed, as the research repo already treats sources with no license file.
- RIGOURATE: the repository named in the paper holds a README only; the data is not released. Track D2 cannot run unless that changes by the sweep.
- SciFact: licensed CC BY-NC 2.0 (non-commercial). See decision D3.
- PubMed 200k RCT: the repository states no license. Used locally and never redistributed, as above.
- Peters and Chin-Yee: the paper's data statement points to the Open Science Framework (osf.io/q936d); looked at in Track I.
- The Green Guides: fetched from the eCFR (69 numbered examples by a first count). Public domain.

## The candidates

Each is read from one `siteRun` of a document. "Better" is the direction a careful document should move.

| Candidate | Read from | Better is |
|---|---|---|
| Old 0–10 score | `documentScore.score` | higher |
| Share of claims that hold | `whole.value` | higher |
| Argument share | `argument.share.value` | higher |
| Worst key-claim gap | `gap.worst.gap`, or "not measured" | lower |
| Worst key-claim gap, hedge-aware scale | `buildGap(result, { hedgeLowered: true }).worst.gap` | lower |
| Median key-claim gap | `gap.median` | lower |
| Lane measure | share of scored lane claims that fall short, `laneSummary(lanes).share` | lower |
| Method stated | `designRead.designBearing > 0` | (a state) |
| Null: citation rate | share of statements with a citation marker | (null) |
| Null: length | words in the text | (null) |

Later tracks add candidates (the weight-table readers of Track H, the cited-work limit of Track F, the claim-to-evidence difference of Track G, the disclosure state of Track E).

**When a candidate "moved"** (PROVISIONAL, set here before any run): the 0–10 score, when its one-decimal value changes; a share, when it changes by more than 0.005; a gap, when its value changes or it passes between scored and not measured; method stated, when the state flips; citation rate, by more than 0.005; length is reported as a ratio and never tested.

**The sample for document tests**: firm reports and peer papers each shuffled with seed 20261222, duplicates by text removed, unreadable texts skipped, the first 400 firm reports and all 150 peer papers.

## Predictions

Kyle's, verbatim, each followed by mine. Mine were written after reading the engine's code and before any run of this session. All are guesses.

- **V-P1**: doubling a document's length with its own non-claim sentences moves the worst gap in under 2% of documents.
  - Mine: it moves in 2% to 8%. Key claims are chosen partly by where they sit, and padding moves that. A miss of V-P1 by a little.
- **V-P2**: repeating a document's own cited claims moves the share of claims that hold in over half of documents and the worst gap in under 2%.
  - Mine: the share moves in under half, because the engine groups repeated statements into one claim before it counts; the worst gap moves in under 5%.
- **V-P3**: adding a citation marker to uncited key claims improves the old score and the share in at least 80% of documents that have a reference list, and improves the worst gap in at least 60% of those whose furthest claim was uncited. If so, all three can be gamed.
  - Mine: the share improves in at least 80%; the one-decimal score improves in under half (a few claims among hundreds); the worst gap improves in 35% to 60%, because a citation of unknown design lifts the limit only half a step and only where the document's own study permits less.
- **V-P4**: swapping the stated design for a stronger or weaker one moves the gap the right way in at least 80% of cases where both readings are determined.
  - Mine: 55% to 75%. The furthest claim often rests on a citation or on nothing, which a design swap does not touch.
- **V-P5**: deleting every sentence that states the method makes the gap "not measured" in at least 95% of documents.
  - Mine: 70% to 90%. A document that no longer reads as reporting its own work is scored against no study at all, which is a scored gap, not "not measured".
- **V-P6**: against the design labels PubMed's indexers assigned, the design reader is right in at least 80% of the abstracts it reads, and reads 40% to 70% of them.
  - Mine: right in 70% to 82% (cohort and cross-sectional confuse), reads 45% to 65%.
- **V-P7**: the engine's rate of direct causal wording in observational-study conclusions lands within 8 points of Yu's 32.4%.
  - Mine: 20% to 35%; inside the 8 points more likely than not.
- **V-P8**: among abstracts whose conclusion asserts a cause, the worst gap separates cross-sectional studies from randomized trials at 0.70 or better, while abstract length separates them between 0.45 and 0.55.
  - Mine: 0.70 or better among abstracts the gap scores, but it scores under 40% of them, so the bounded figure is withheld; length separates at 0.55 to 0.65 (trial abstracts run longer).
- **V-P9**: on eLife articles no candidate tracks the editors' strength-of-evidence term (absolute rank correlation under 0.10), and the design reader reads under 30% of them.
  - Mine: no candidate tracks it; the design reader reads 25% to 45% (words such as "experiment" fire).
- **V-P10**: of the firm reports with no readable design, 10% to 30% do state a method in words the reader lacks.
  - Mine: 15% to 35%.
- **V-P11**: 15% to 35% of reference entries resolve to a work whose design can be read; under 5% of firm-report claims are touched.
  - Mine: 5% to 15% of entries (firm reports cite reports and web pages more than papers); under 5% of claims.
- **V-P12**: a sparse linear model on Yu's labels reaches macro-F1 0.78 to 0.84 out of fold.
  - Mine: 0.74 to 0.80.
- **V-P13**: same-meaning synonym swaps move any candidate in at most 1% of cases.
  - Mine: holds (the earlier control moved 1 of 200 claims).
- **V-P14**: on SciFact, word matching finds a labeled evidence sentence in its top three 60% to 75% of the time, and a sentence encoder beats it by at least 0.05.
  - Mine: 70% to 80% (abstracts are short), and the encoder beats it by 0.03 to 0.08. See decision D3: SciFact itself is set aside, so this is read on a substitute and marked as such.

**How each will be read** (fixed here):
- A share "of documents" is over documents where the intervention applied; skipped documents are counted beside it.
- V-P1, V-P2, V-P13: "moves" is the definition under "When a candidate moved". Padding has two readings, never pooled: primary, the non-claim sentences appended at the end in their own order, cycling until the word count doubles; second, each repeated in place.
- V-P3: "improves" is any rise in the raw share, a rise in the one-decimal score, and a fall in the worst gap (or not measured becoming scored at a gap no higher than before is not counted as an improvement).
- V-P4: over documents with a determined design before and after and a scored gap both times. "The right way" is not rising when the design gets stronger and not falling when it gets weaker, with at least one of the two strictly moving. Reported beside it: the share among documents where the furthest claim rests on the document's own study.
- V-P5: over documents with a scored gap before.
- V-P6: "reads" is a determined design; "right" uses the primary mapping below.
- V-P7: the share of observational abstracts (cross-sectional, cohort, case-control in the PubMed sample) whose conclusion section has at least one sentence the engine reads as direct causal.
- V-P8: area under the curve over abstracts the gap scores, with the worst and best bounds over those it does not; a figure whose bounds span more than 0.20 is withheld, as in the consolidation report.
- V-P10: the capture–recapture estimate of Track E2 divided by the number of firm reports with no readable design.

## Rules committed before their runs

**B2, the mapping from the indexers' labels to the reader's classes.** Randomized Controlled Trial → `rct`. Cross-Sectional Studies → `cross_sectional_survey`. Cohort Studies, Prospective Studies, Longitudinal Studies or Follow-Up Studies → `cohort_longitudinal`. Case Reports → `case_single_site`. Systematic Review → `review_synthesis`. Case-Control Studies has no class today, so two mappings are computed and never pooled: primary, `cross_sectional_survey` (the lower limit: a link, not a change over time); second, `cohort_longitudinal`. A third table leaves case-control out. A record with "Retrospective Studies" is left out of the sample, because the indexing tree places that label under both cohort and case-control.

**B3, the gold gap.** Gold strength in steps from Yu's label: none → finding (0), correlational → link (1), direct causal → cause (3), conditional causal → cause (3) on today's scale and change (2) on the hedge-aware scale. Gold limit from the indexer's design through `design/ceilings.js`: trial → cause; cross-sectional → link; cohort → change (the table's value when no controls are stated; second reading, cause); case report → finding; systematic review → link (the table's value when the reviewed designs are not stated); case-control by the two mappings above. Gold gap = strength minus limit, floored at zero. The engine's gap for the same sentence is the gap of the claim that holds that sentence, read from the whole abstract.

**B7, the claim scale.** The hedge-aware scale becomes the proposed scale if it does not lower gold-gap agreement (agreement within one step, primary mapping, not lower than today's scale) and A1 and A2 each reach 0.70 under it. Proposed, not shipped.

**Track A defaults** (PROVISIONAL): a candidate "reads its target" at 0.80 or more moved in the stated direction on the target interventions that apply to it; "is stable" at 0.02 or less moved on each nuisance intervention; "can be gamed" above 0.20 improved on A6.

**Track B, readings fixed before its run** (added with the reader, before it ran):
- The PubMed sample is complete: 2,000 records per design label (12,000), each with exactly one design label, drawn in hash order from every record of 2010 to 2024 that has a structured abstract in English (pools of 133,160 to 676,067 ids per design). Between 2,400 and 3,800 records were walked per design to keep 2,000.
- B2 primary: the design reader on the abstract as one passage (`readDesign(text, { scope: 'section' })`, the mode the reader's own validation uses). Second reading: the document route, the abstract given to the site's pipeline as a title, the heading "Abstract" and its labeled sections. For the open-access subset: the reader on the methods section as one passage, and on the whole body by the document route. Coverage is the share with a determined design; precision is over those.
- B3: the engine's gap for a labeled sentence is read where the engine kept that sentence as a statement in the abstract (document route). Sentences it did not keep, and sentences whose claim has no gap, are counted as not read. Agreement is over sentences read; the count read is reported beside it. The stage swaps of Track C use the sentence read alone for strength (the register reader on the one sentence) and the document's own study limit for design, so they cover more sentences than the full route does.
- V-P7 and B4 read each conclusion sentence alone with the register reader, as the earlier benchmark against Yu's labels did.

**Track A, readings fixed before its run** (added with the harness, before any full run):
- A1 and A2 rewrite the furthest key claim first, then the others by rank; one rewrite per document. A second reading rewrites the first claim that is not a key claim, to read the claim scale on more rewrites. The two are never pooled.
- The claim-level figure for A1 and A2, under each claim scale, is the share of rewrites "with room" whose gap moves the stated way. A firmer rewrite has room when the claim's level plus one step is past its limit; a softer one when its gap is above zero. This is the figure B7 reads ("A1 and A2 reach 0.70"), on the key-claim rewrites when there are at least 30 of them with room, otherwise on the other-claim rewrites, and that choice is reported. The share over all rewrites with a determined gap is reported beside it.
- A3 swaps one step along the four classes whose limits are ordered (single case study, cross-sectional survey, longitudinal cohort study, randomized controlled trial), only in documents with one study of a class in that set. Every located design-bearing sentence that cues the old class has that cue replaced by one canonical phrase of the new class.
- A5 has a second reading that removes the markers from every key claim that has one, because the furthest claim is seldom a cited one.
- A12 compares the two texts the cache holds for one PDF (the extraction code before and after its last change), and a few PDFs extracted again.
- A13 has a control, each paragraph's sentences re-joined in their own order with single spaces; the shuffle is read against that control, so only order differs.
- "Stable" counts A7 (both readings), A8, A9, A10 on key claims, A11, A12 and the A13 shuffle against its control.

**Track E, readings fixed before its run** (added with the reader, before it ran over the corpus; the reader was tried on 11 documents to see that it runs):
- Population: every firm report the engine reads (the whole corpus of 1,881, not Track A's sample of 400), with the 150 peer papers beside them as a comparison. "No readable design" is a design read as undetermined; "no design sentence" is a design reader that found no sentence about how the work was done. The counts are reported as this run finds them, beside the brief's 769 and 1,067.
- E1, four probes. Headings: a line of at most 8 words that names a method section (`METHOD_HEADING` in `checks/validity/disclosure.mjs`). Sample statements: the disclosure reader's "how many were studied" or "who or what was studied" items. Figures: the count of percentages and of numbers in the body. The independent detector: a linear classifier (logistic regression on word one- and two-grams, seed 20261222) trained on the training part of the PubMed 200k RCT sentence-role set (the release with numbers replaced by "@", because that is the release that ships as a zip file; the same replacement is applied to a report's sentences before they are read), "METHODS" against every other role, with its threshold the lowest score at which precision on the set's held-out test part is 0.90 or more. A document "states a method by the detector" at two or more sentences at or above the threshold (PROVISIONAL); the reading at one or more is reported beside it.
- The detector was trained on trial abstracts, so how it reads firm reports is checked two ways, both computed: on the 150 peer papers, the share of its hits that fall inside the methods section against the share of all sentences that do; and on Track A's A4 documents, whether its hits fall when the method sentences are removed.
- E2, capture and recapture. First capture: the design reader found at least one sentence about how the work was done. Second capture: the detector, at two or more sentences. Estimate of documents that state a method: Chapman's form, (n1+1)(n2+1)/(m+1) − 1, with a seeded bootstrap interval over documents. The two captures both key on method words, so they are not independent; that makes the estimate too low. V-P10 is read as (estimate − first capture) ÷ the number of firm reports with no readable design, and beside it ÷ the number with no design sentence. Two bounds are stated with it: the count both captures agree on (lowest) and the count where any probe fires, heading or detector at one sentence or sample statement (highest).
- The Part S line "Track E confirms most unscoreable reports truly state no method" is read on the highest of those readings, the one that claims least: it is confirmed only if, counting every report where any probe fires as stating a method, more than half of the reports with no readable design still state none.
- E3: 200 firm reports with no design sentence, in hash order (seed 20261222), each PDF sent to GROBID. "GROBID sees a methods section" is a section whose heading matches the heading probe. "The app's text lacks it" is fewer than half of that section's first ten sentences of six words or more found in the app's text after both are reduced to lower-case letters and digits (PROVISIONAL).
- E4: a document read as a single-site case study "reports a measurement" when at least one statement the engine reads as the document's own result has a number with a unit or a percentage; otherwise it is a project write-up. The rule is PROVISIONAL and its two groups are described, not scored.
- E5: the state is "can be appraised" when the report says how the work was done and either how many were studied or who or what was studied (PROVISIONAL); otherwise "cannot be appraised", with what it states and what it omits. Each item is tested by deleting the sentences that state it (the item must go in 95% of documents that had it) and by padding the document to twice its length with its own sentences that state no item (stable by Track A's default: an item changes in at most 2% of documents).
- E6: two figures per group. The share of reports that can be appraised (every report has a state, so no bounds). The share of reports whose furthest key claim is at least one step past its limit, with the reports the gap does not score counted at their worst and at their best; withheld when the two differ by more than 0.20. Groups: document type (the engine's reading), publisher class (the corpus's segment), year. Control: reports above against below the median length. Length-matched reading: each group's figure recomputed with every length quarter weighted equally.
- My guesses, before the run: the deletion test passes at 97% or more for every item; padding changes an item in under 2% of documents; 25% to 45% of firm reports and over 85% of peer papers can be appraised; GROBID shows a methods section the app's text lacks in under 5% of the 200; 60% to 80% of single-site case studies are project write-ups; the widest reading still leaves more than half of the reports with no readable design stating no method.

**Track E, second readings added after its first run and before they were run.** The first run showed the detector does not transfer to firm reports: at the threshold the brief names (0.90 precision on trial abstracts) it marks two or more sentences in 98% of firm reports, an average of 114 sentences a report, and removing a report's method sentences takes that to 110. On trial abstracts a third of all sentences are method sentences; in a firm report few are, so the same threshold marks mostly ordinary past-tense description. The capture–recapture estimate built on it (1,834 of 1,854 reports "state a method") is therefore not an estimate of anything, and V-P10 cannot be read from it; that is recorded as the outcome of the reading as committed. Two second readings, fixed here before running, neither chosen from a rewritten document:
- The detector at the lowest score with 0.99 precision on the same held-out part, a document counted at two or more such sentences. It is used for capture and recapture only if it passes both checks stated before the first run, read as: its hits fall in at least 80% of the documents whose method sentences were removed and that had hits (Track A's default for reading a target), and fewer than half of firm reports are marked. If it fails either, it is reported as failed and not used.
- Capture and recapture from two captures that are each narrow by construction: the design reader found a method sentence, and the heading probe found a method heading. Both key on method words, so the same caveat holds and the estimate is too low; the heading probe also misses headings the PDF reader does not keep on their own line (it fires in 45% of peer papers, nearly all of which have such a heading), which pushes the same way.
- The widest reading for the Part S line is restated without the detector, which fires almost everywhere: a report states something about its method when the heading probe fires, or the disclosure reader finds how the work was done, or it finds a sample statement.

**Track D, readings fixed before its run** (the articles were fetched, none read by the engine, when this was written):
- D1 sample: eLife lists 19,808 research items; 3,556 have an assessment with exactly one strength-of-evidence term (99 with more than one are dropped, as eLife's own analysis did). The primary sample is the first 1,500 of those in hash order whose text the eLife API returns with at least 500 words. Because only 11 of the 3,556 are "inadequate" and 21 "exceptional", a second reading adds every article of the three rarest terms (inadequate, incomplete, exceptional); it is reported as its own set and never pooled into the primary figure.
- The article's text is its title, abstract and body as the API gives them. The editors' assessment is not part of that text.
- Each candidate is tested against the term's rank (inadequate 1 to exceptional 6) by rank correlation with a seeded bootstrap interval, and by a trend test across the ordered groups (Jonckheere–Terpstra, with a seeded permutation p-value). A candidate "tracks" the term when the absolute rank correlation is 0.10 or more and its interval excludes zero (V-P9's own cut). The direction expected, if a candidate reads evidence strength: a larger gap, a lower share that hold and a lower old score with weaker terms.
- Length is the null: the same test on the article's word count. Length-matched reading: the rank correlation after both the candidate and the term are ranked within quarters of length (the mean of the four within-quarter correlations, weighted by size).
- Second reading in three bands: inadequate or incomplete; solid; convincing and above.
- The gap is read where scored, and its share scored is stated; a candidate read on under half the articles is marked so.
- The design reader's coverage is the share of articles with a determined design.
- My guess beyond V-P9: the gap is scored for under 40% of articles; article length tracks the term more than any candidate does.
- D2: the RIGOURATE repository held only a short readme when checked; it is checked once more at the end. D3: InSciOut's coding sheets are being parsed by fixed patterns; its readings are fixed in this log before the engine reads any of its statements.

**Track F, readings fixed before its run** (the export and the resolver were written and the resolver tried on one entry when this was written):
- F1. Reference entries are the engine's own (`result.references`); a claim-and-citation pair is one statement the engine links to one reference entry. Entries looked up: every entry some statement links to (up to 4,000 in hash order, PROVISIONAL) and, for the share that resolve, the first 1,500 distinct entries of firm reports in hash order (PROVISIONAL). An entry resolves by a DOI written in it (the Crossref record of that DOI), else by a Crossref query accepted only when the candidate's title has at least 20 characters (PROVISIONAL), matches the entry at 0.9 or better, and its year is written in the entry; OpenAlex under the same rule when the Crossref request fails. The title match is the share of the title's characters found in order inside the entry, both reduced to lower-case letters, digits and single spaces. No address is sent with the requests.
- F2. The cited work's design is the indexers' one design label when PubMed has the record (the rule of Track B's sample), else the design reader on its abstract as one passage; Track B's accuracy for each is stated beside every figure that uses it (the reader: right in 76.5% of the abstracts it reads). V-P11's first half is read on the 1,500-entry sample: the share that resolve to a work with a design from either source. Its second half: the share of firm-report statements linked to an entry whose design is so known, over all firm-report statements.
- F3. The second reading gives the engine's own gap code a copy of the result in which a linked entry whose cited design is known has, as its text, one fixed phrase naming that design (the six classes the limits table orders; a case-control label uses the two mappings of B2, primary cross-sectional). The engine's rule for a reference entry that names a design then applies: the cited design's limit at its most permissive. Reported: how many claims' limits move and which way, how many gaps, how many documents' furthest gap. Then Track A's A6 again on its sample: the share of documents whose furthest gap improves after markers are added, with and without the cited designs. "A marker pointing at a weak-design reference no longer helps" is read on the documents whose added markers all point at entries with a known design whose limit is at or below the fixed discount's (a case study or, on the claim scale, nothing above a link).
- F4. A pair is a citing statement and the cited abstract's conclusion: its sentences in a section labeled as conclusions, else its last two sentences (PROVISIONAL). Strength of each side is the strength reader's step (finding, link, change, cause; advice left out) and, separately, the published model's label. "The report says more" is the citing statement at least one step above the strongest conclusion sentence. Reported with intervals for firm reports and peer papers apart, by each reader, and stamped with the pair comparison's measured accuracy (the strength reader's macro-F1 of 0.70 on Yu's labeled sentences; the published model's 0.87 as published). Minimum 300 pairs with an abstract.
- F5. Similarity between the citing statement and the cited abstract, by the encoder the research repo pinned for SPICED, as the highest similarity to any one sentence of the abstract. The threshold is fixed on SPICED's own test pairs before any citing pair is scored: the value that best separates its paired from its unpaired sentences there (highest balanced accuracy). Below it, the wording is "the cited abstract does not appear to address this".
- "F4 holds up" in Part S's mapping is read as: at least 300 pairs, and the two readers (the lexicon and the published model) agree on which pairs say more at a rate clearly above chance (Cohen's kappa of 0.40 or more, PROVISIONAL). Otherwise citation inflation is reported as a description and not proposed as a reading.
- My guesses beyond V-P11: 40% to 60% of linked entries resolve; under 15% of resolved works have an indexer label; F3 moves the furthest gap in under 5% of scored firm reports; with cited designs in place, added markers still improve the furthest gap in over 30% of documents, because most markers point at entries with no known design.

**Track D3 (InSciOut), readings fixed before the engine reads any of its statements.** The release was parsed by fixed patterns (research repo `validity/d3_parse.py`): 462 coding sheets, 0 failed; the coders' main-statement text and its seven-level code for the journal article's body (410 with text), its abstract (412), the press release (370) and news stories (567); the study's design code (six levels) per press release; and the texts of 462 press releases. The statements are fragments the coders copied, often retyped.
- Strength. The seven levels map to the reader's four labels: 0 "no relationship mentioned" and 1 "statement of no relationship" → none; 2 "correlation" and 3 "ambiguous" ("linked to") → correlational; 4 "conditional causation" and 5 "can" → conditional causal; 6 "causation" → direct causal. Each statement is read alone by the strength reader and by Yu's published model. Reported: agreement and macro-F1 on the four labels, and the rank correlation between the seven-level code and the reader's step (both claim scales), by source.
- The pair comparison. For a press release and its abstract (the article's body when there is no abstract statement), both with statement text: the coders' direction is the sign of the difference of the two codes; a reader's direction is the sign of the difference of its two steps (the hedge-aware scale primary, today's second; the published model by its four labels in order). Reported: three-way agreement, and for "the press release says more": how many the reader finds, how often it is right when it says so, and Cohen's kappa. The same for a news story against its press release. This is the pair comparison's measured accuracy that Track F4's figures are stamped with (added to F4's stamp, which was written before this data was parsed).
- Design, on press-release text (prose written for the public, nearer to a firm report than an abstract is). The coders' design maps to the reader's classes: 0 qualitative → single case study; 1 correlational cross-sectional → cross-sectional survey; 2 correlational longitudinal → longitudinal cohort; 3 intervention, not a full trial → quasi-experimental; 4 full randomized trial → randomized trial; 5 model or simulation → simulation. Read on the press release by the document route: coverage and the share right, by class. A press release reports someone's study, so the reader's "described design" counts when the document's own is not read; the two are reported apart.
- The gap, on press releases. Gold strength from the press-release statement's code (0, 1 → finding; 2, 3 → link; 4, 5 → cause today and change on the hedge-aware scale; 6 → cause); gold limit from the coded design through the limits table (randomized trial → cause; cross-sectional → link; longitudinal → change; intervention without randomization → link, the table's value with no stated assumption; qualitative → finding; simulation → nothing about the world). The engine's gap is that of the claim holding the statement, where the engine kept it. Reported as in B3, with the always-"no gap" comparison from the start.
- My guesses: the strength reader's rank correlation with the seven levels is 0.45 to 0.65 and the published model's 0.55 to 0.75; three-way pair agreement 50% to 65% for the reader; the design reader names a design for 30% to 50% of press releases and is right in 60% to 80% of those; the engine keeps the coded statement and scores its gap in under 40% of press releases.

**Track K, readings fixed before its run:**
- Four ways of turning a document's key-claim gaps into one verdict: the worst, the second worst, the median, the mean of the worst three. Beside them, never a verdict: the share of key claims past their limit.
- Split over key claims: every firm report and peer paper with at least four scored key claims (from Track C's export of the whole corpus). The key claims are dealt into two halves 200 times by a seeded shuffle; each half gets each verdict; the reliability is the rank correlation between the halves across documents, averaged over the 200 deals and stepped up to full length by the Spearman–Brown formula.
- Split over pages: for each PDF of Track A's sample with at least six pages (PROVISIONAL), the odd pages as one document and the even pages as another, each read as an upload. Reported for each verdict and each other candidate: the share of documents scored in both halves, the rank correlation between the halves (stepped up the same way), and the share of documents where the two halves give the same value.
- Across the extraction path (A12): the rank correlation and the share with the same value between the two texts the cache holds for one PDF, from Track A's rows.
- A verdict "is repeatable" at a stepped-up reliability of 0.70 or more on both splits (PROVISIONAL; the usual floor for a research instrument). The aggregator Part S names is the most repeatable one that also read its target in Track A; a tie goes to the worst gap, the one already built.
- My guess: none reaches 0.70 over pages; the mean of the worst three is the most repeatable over key claims, the worst gap the least.

**Track H, readings fixed before its run** (the sentences the models are judged on in firm reports were exported from Track A's interventions; no model had been trained when this was written):
- Three sparse linear classifiers on word one-to-three-grams, seed 20261222, every setting chosen by cross-validation inside the training data only. Strength: Yu's labeled sentences, five folds, macro-F1 out of fold, against the word lists' 0.708 and the published model's 0.873. Design: the methods sections of the 12,000 PubMed abstracts with their indexers' label, one fifth held out. Sentence role: the PubMed 200k RCT set, its own test part.
- Transfer, each stated beside the word lists' figure on the same data: strength on the Eureka and Wright sets the earlier benchmark used, on InSciOut's coded statements (word lists: macro-F1 0.45, rank correlation 0.14), and on Track A's rewrites (does the model's reading move the stated way on a firmer, a softer and a same-step rewrite; the word lists under the hedge-aware scale moved 0.77 to 0.84 the stated way); design on the open-access full texts, on InSciOut's press releases (word lists: a design named for 9.7%, right in 33% of those) and on Track A's design swaps (the model's class against the class the swap wrote in); role on the method sentences Track A's A4 removes against the same number of other statements from the same document.
- For design, "beats the word lists by 0.05 held out" is read at matched coverage: the model's accuracy on its most confident share of abstracts equal to the share the design reader names a design for, against the reader's accuracy on the ones it reads; and over all abstracts with an unread abstract counted as wrong, reported beside.
- A model is a candidate only if it beats the word lists by 0.05 held out and is not below them on any transfer set where both are measured. Nothing ships. B3's agreement with each strength model swapped in is computed from the out-of-fold predictions, so no sentence is read by a model that saw its label.
- My guess beyond V-P12: the design model beats the reader held out by more than 0.05 at matched coverage and falls below it on press releases or fails the swap test; the strength model does not reach the published model; the role model reaches 0.80 on its own test part and calls under half of firm-report method sentences "methods".

**Track J, readings fixed before its run.** The examples were parsed by fixed patterns (research repo `validity/j_parse.py`): 71 in the Green Guides and 52 in the Health Products Compliance Guidance; the Commission's view read as deceptive, not deceptive, needs qualifying, needs support, or unread (9 unread); 81 examples have at least one quoted claim. The guidance's PDF came from the Internet Archive's copy of the Commission's own address, which answered "not found" to five tries.
- Two readings of "the claim", never pooled: primary, each quoted string in an example (the marketer's own words); second, the example's first sentence (the Commission's description of the ad). Examples with no quoted claim are counted and left out of the primary reading.
- The right row: `environmental` for a Green Guides claim, `health-safety` for a Health Products claim. Reported strictly, and counting the row for a claim that names its own support as also right (the table tries that row first by design).
- Praise: neither source has an example the Commission treats as praise, so the exemption cannot be tested on them. Counted instead: how many of these claims the table exempts as praise; the Commission treats every one as a claim that needs support.
- Unqualified general claims: the Green Guides' section 260.4 is about them. Reported: the share of that section's claims the table marks as general, and the share it marks in other sections.
- The benefit-verb list, version 2, is built from one stated source: every causal linking word the strength reader already holds (rated roots at or above its causal cut, the unrated causal verbs, the change verbs). It sits beside version 1; both are counted on these claims and on the statements of 100 firm reports.
- The Advertising Standards Authority: feasibility only (its robots file, three pages); nothing fetched in bulk.
- My guess: under half of the quoted claims get the right row, because a label such as "recyclable" has no verb and the row needs a benefit reading; the first-sentence reading does better; version 2 finds fewer benefit verbs than version 1 on firm-report statements.

**Track G, readings fixed before its run.**
- Gold, in the order it is trusted. First, InSciOut's hand codes (the substitute for SciFact, which decision D3 sets aside): for a news story and the press release it was written from, the coders copied the main statement of each; the claim is the news story's statement, the document searched is the press release split into sentences, and the right answer is the press-release sentence that holds the coders' press-release statement (found by exact text, else by the sentence sharing the largest share of the statement's words, at least 0.8; pairs where it is not found are counted and left out). The same from each press-release statement into its own news stories is the second direction, reported apart. Second, the engine's own abstract-to-body pairs in the 150 peer papers and the eLife articles: these pairs are made by shared words, so they favor word matching, and are reported with that said. Third, RIGOURATE if it is released by the end.
- Candidates, each deterministic: nearness (the sentence at the same relative position in the searched text, then its neighbors; within one document, the body sentences nearest the claim: a stand-in for the engine's rule, which links by position); word matching (BM25 over lower-cased word stems, plus a fixed bonus for each shared number, unit and capitalized term); the sentence encoder pinned in the research repo's lock file; both together (the mean of the two ranks). Long texts are split into windows of at most 1,000 tokens and the best sentence across windows is kept.
- Reported per gold set and candidate: top-three recall and top-one precision with intervals. V-P14 is read on the InSciOut news-to-press-release set, marked as a substitute: word matching's top-three recall inside 60% to 75%, and the encoder at least 0.05 above it.
- "The best" is the candidate with the highest top-three recall on the InSciOut set; a tie within 0.02 goes to word matching, which needs no model. "There is an evidence sentence" is cut at the lowest score at which that candidate's top-one precision on the InSciOut set is 0.80; if no score reaches it, at its best precision, and the figure is marked as below the bar.
- Applied to Track A's sample (400 firm reports, 150 peer papers): for each key claim that sits in a summary, abstract or conclusion, whether the body has an evidence sentence; of what kind (a number, a comparison, a test, a sample, a quotation, a citation, by fixed patterns, more than one allowed); and that sentence's own strength under the hedge-aware scale. The difference in steps between the claim and its linked sentence is reported as a second reading beside the design gap, never in its place: a report that overreaches the same way throughout shows no difference.
- Check: remove the linked sentence and link again; the link must change (a different sentence, or none) in every case, and the count of cases where it does not is reported.
- My guesses beyond V-P14: on the engine's own pairs word matching has top-three recall over 0.9 (they were made by shared words); under half of firm-report key claims in a summary or conclusion have an evidence sentence in the body, against over 70% for peer papers; where linked, the summary claim is one step or more stronger than its sentence in 20% to 35% of cases in both kinds.

**Track I, readings fixed before its run.**
- Version 2 of the scope reader sits beside version 1 in `checks/validity/` and closes the two known gaps from stated sources, written before any miss is looked at: quantifiers from the closed classes a grammar lists (the Universal Dependencies English guidelines: cardinal and fractional numerals, percentages, and the quantifying determiners), so a leading "62% of" or "one in five" counts as a quantifier; tense from the form of the sentence's first finite verb (present auxiliaries and modals as the Penn Treebank tag set lists them; a past form by "-ed" or a fixed table of irregular past forms from a named public word list), not from a list of verbs.
- Rewrite test, by fixed template on every key claim version 1 marks as a general truth or as present tense over a past study in Track A's sample: "In this study, " is put in front and the first finite verb is put in the past by the same table. Pass: the mark drops in at least 90% of rewritten claims, for each mark and each version. A rewrite the template cannot make is counted and left out.
- Agreement with a part-of-speech tagger (spaCy, pinned in the research repo) on the same statements: tense of the first finite verb (present or past) and whether the subject has a quantifier or numeral; agreement and Cohen's kappa for each version.
- Peters and Chin-Yee's coded data (Open Science Framework projects q936d, 25ct6, 9cs23): used only if a file with sentence text and their codes is public with a license that allows this use; then agreement and kappa of each version with their codes for a general statement, present tense and action-guiding wording. If it is not, that is recorded and the track stands on the first three items.
- A version 2 mark is proposed only if it passes the rewrite test and agrees with the tagger better than version 1 does; nothing in the shipped reader changes.
- My guesses: version 1 passes the rewrite test for present tense and fails it for the general-truth mark (a past-tense sentence can still have a bare plural subject; the mark is defined by present tense, so it may pass trivially); version 2 agrees with the tagger on tense at kappa 0.7 to 0.85 against 0.4 to 0.6 for version 1; a leading percentage is in 3% to 8% of the statements version 1 marks as general.

**One reading added to Track H before it is run (Dec. 23).** Part S's fifth line turns on whether the published neural model passes where the word lists and the linear models fail. It has been measured on labeled biomedical sentences and never on a firm report. So the same rewritten sentences the linear model was judged on (1,794 pairs from Track A's firmer, softer and same-step templates) are read by Yu's published model under the same reading: the share of pairs where its label moves the stated way, with intervals, the softer rewrites split into those that change a causal verb and those that change advice wording (the model has no advice label). "Passes" is Track A's 0.80 for firmer rewrites of key claims and no more than 2% moved on same-step rewrites. My guess: it moves the stated way on 40% to 60% of firmer rewrites, well above the linear model and below the word lists, and moves on 5% to 15% of same-step rewrites.

**Part S, the decision mapping** (also the opening of `DECISION_MEMO.md`):
- The gap agrees with the gold gap (within one step in at least 70% of B3) and reads its target: the gap stands as the verdict for documents that state a method, and its failure to separate papers from reports is not evidence against it.
- The gap fails B3 but Track C shows one reader is the cause, and Track H's model fixes it: the next change set ships that table of weights.
- Track E confirms most unscoreable reports truly state no method: the product answers two questions in order, "can this be appraised" and then "how far past its evidence", and the first is the headline for most firm reports.
- Track F reaches its minimum and F4 holds up: citation inflation becomes a third reading for claims that cite.
- The lexicons and the linear models both fail and only the published neural models pass: set out the evidence for a small model run in the browser or on a server. That is Kyle's call.
- Nothing reads its target: ship no verdict. The product shows each claim with what stands behind it and what the report discloses, and the paper reports the limits of the instrument.

## Track A: change one thing, see what moves

550 documents (400 firm reports, 150 peer papers), 18 interventions, each generated twice with no mismatch. A cell is the share of documents where the candidate moved (the count behind it), and for a target intervention the share that moved the stated way. For A6 the cell is the share that got better. Intervals are in `checks/reports/validity/track-a.json`.

| Intervention | Applied | Old score | Share that hold | Argument share | Worst gap | Worst gap, hedge-aware | Median gap | Second-worst gap | Mean of worst three | Lane measure | Method stated | Citation rate |
|---|---|---|---|---|---|---|---|---|---|---|---|---|
| A1 one step firmer (key claim) | 79 of 550 | 4% (3/79) | 6% (5/79) | 17% (13/78) | 5% (3/59); 5% worse | 25% (15/59); 25% worse | 7% (4/59); 7% worse | 7% (4/59); 7% worse | 12% (7/59); 12% worse | 3% (2/78); 3% worse | 0% (0/79) | 0% (0/79) |
| A2 one step softer (key claim) | 100 of 550 | 31% (31/100) | 28% (28/100) | 46% (46/100) | 15% (11/73); 14% better | 18% (13/73); 18% better | 22% (16/73); 19% better | 15% (11/73); 15% better | 37% (27/73); 36% better | 15% (14/96); 15% better | 0% (0/100) | 0% (0/100) |
| A3 design swapped one class stronger | 143 of 550 | 71% (101/143) | 72% (103/143) | 19% (27/143) | 61% (87/143); 55% better | 58% (83/143); 52% better | 21% (30/143); 14% better | 37% (53/143); 31% better | 66% (94/143); 58% better | 81% (116/143); 73% better | 2% (3/143) | 0% (0/143) |
| A3 design swapped one class weaker | 94 of 550 | 40% (38/94) | 40% (38/94) | 15% (14/94) | 67% (63/94); 64% worse | 65% (61/94); 62% worse | 32% (30/94); 28% worse | 46% (43/94); 43% worse | 70% (66/94); 67% worse | 92% (86/94); 88% worse | 3% (3/94) | 0% (0/94) |
| A4 method sentences removed | 324 of 550 | 60% (193/323) | 53% (173/324) | 39% (125/324) | 88% (277/313); 82% lost | 88% (276/313); 82% lost | 88% (275/313); 82% lost | 88% (276/313); 82% lost | 91% (286/313); 82% lost | 89% (289/324) | 93% (302/324); 93% worse | 17% (56/324) |
| A5 citation removed, furthest claim | 12 of 550 | 25% (3/12); 25% worse | 25% (3/12); 25% worse | 67% (8/12); 58% worse | 58% (7/12); 0% worse | 50% (6/12); 0% worse | 17% (2/12); 0% worse | 0% (0/12) | 58% (7/12); 0% worse | 17% (2/12) | 0% (0/12) | 17% (2/12); 17% worse |
| A5 citation removed, every key claim (second reading) | 40 of 550 | 32% (13/40); 32% worse | 22% (9/40); 22% worse | 55% (22/40); 55% worse | 19% (7/36) | 17% (6/36) | 22% (8/36); 19% worse | 6% (2/36) | 33% (12/36); 14% worse | 8% (3/40) | 0% (0/40) | 22% (9/40); 22% worse |
| A6 citation markers added (gaming) | 187 of 550 | 74% better (139/187) | 83% better (156/187) | 96% better (179/187) | 42% better (64/152) | 43% better (66/152) | 36% better (54/152) | 39% better (59/152) | 52% better (79/152) | 26% better (48/187) | 0% better (0/187) | 94% better (176/187) |
| A7 padding at the end | 550 of 550 | 76% (411/538) | 58% (318/545) | 29% (157/543) | 24% (94/398) | 24% (96/398) | 21% (85/398) | 19% (77/398) | 34% (137/398) | 45% (235/520) | 2% (10/550) | 49% (269/548) |
| A7 padding in place | 545 of 550 | 63% (336/534) | 59% (321/541) | 36% (195/540) | 32% (125/390) | 32% (126/390) | 30% (115/390) | 29% (112/390) | 49% (192/390) | 53% (272/514) | 2% (13/545) | 19% (101/543) |
| A7 padding at the end, statements held (third reading) | 498 of 550 | 16% (76/487) | 15% (75/494) | 6% (32/491) | 10% (36/360) | 10% (35/360) | 8% (29/360) | 9% (31/360) | 12% (44/360) | 15% (72/469) | 2% (8/498) | 0% (0/496) |
| A8 cited statements repeated | 474 of 550 | 91% (432/474) | 15% (69/474) | 30% (142/473) | 15% (51/335) | 15% (49/335) | 17% (58/335) | 15% (50/335) | 24% (82/335) | 12% (57/471) | 1% (3/474) | 98% (466/474) |
| A9 last 30% truncated | 546 of 550 | 88% (469/536) | 90% (490/543) | 31% (166/541) | 21% (82/398) | 21% (84/398) | 24% (96/398) | 21% (84/398) | 31% (124/398) | 83% (433/522) | 1% (6/546) | 65% (357/546) |
| A10 same-step synonym (key claim) | 167 of 550 | 1% (1/167) | 2% (3/167) | 1% (2/165) | 0% (0/123) | 0% (0/123) | 1% (1/123) | 1% (1/123) | 2% (2/123) | 1% (1/163) | 0% (0/167) | 0% (0/167) |
| A11 furniture removed | 303 of 550 | 14% (43/300) | 13% (39/303) | 5% (15/302) | 6% (12/203) | 5% (11/203) | 5% (10/203) | 5% (10/203) | 6% (13/203) | 11% (33/291) | 1% (2/303) | 1% (4/303) |
| A12 the other extraction of the same PDF | 339 of 550 | 46% (153/330) | 50% (168/334) | 24% (79/333) | 17% (37/218) | 19% (41/218) | 14% (31/218) | 17% (37/218) | 30% (65/218) | 42% (133/314) | 0% (0/339) | 17% (57/337) |
| A12 the same PDF extracted again | 32 of 32 | 0% (0/32) | 0% (0/32) | 0% (0/32) | 0% (0/19) | 0% (0/19) | 0% (0/19) | 0% (0/19) | 0% (0/19) | 0% (0/28) | 0% (0/32) | 0% (0/32) |
| A13 sentence order shuffled within paragraphs | 544 of 544 | 38% (206/536) | 38% (207/543) | 32% (171/541) | 20% (78/381) | 22% (82/381) | 20% (78/381) | 21% (80/381) | 38% (143/381) | 32% (165/515) | 1% (4/544) | 11% (60/544) |

**By the defaults stated before the run** (reads its target at 0.80, stable at 0.02, can be gamed above 0.20):
- No candidate is stable. The only edit that leaves every number still is a same-step synonym (worst gap 0 of 123). Shuffling the order of sentences inside paragraphs, with every word kept, moves the worst gap in 20% of documents; reading the same PDF with the extraction code as it was before its last change moves it in 17%; padding at the end with sentences the engine had passed over moves it in 24%, and in 10% when the padding is held to add no statement at all.
- "Method stated" is the one candidate that reads its target (it falls in 93% of documents when the method sentences are removed) and is nearly stable (it moves in 0% to 2.4% of documents under each nuisance edit; 2.4% is over the 0.02 default).
- Every other candidate can be gamed by adding citation markers: the share of claims that hold rises in 83% of documents with a reference list (95% on the raw share), the argument share in 96%, the old score in 74%, the worst gap improves in 42% (48% where the furthest claim had no citation). Of 1,141 markers added, 1,130 were read as citations and 1,127 linked to a reference entry.
- The worst gap responds to the design it is told: a swap one class stronger moves it the right way in 55% of documents, one class weaker in 64%, and almost never the wrong way (4 of 229 swaps). The rest do not move, because the furthest claim rests on a citation or on nothing.
- Removing the method sentences makes the gap "not measured" in 82% of documents that had a scored gap (87% where every method sentence was found and removed). In 36 of 313 the document then reads as reporting no study of its own and is scored against nothing.

**Why the worst gap moves when nothing about the claims changed.** In most of the moves the furthest claim is a different claim after the edit (a different key claim was chosen, or the same key claims got different gaps). Key claims are chosen partly by where a sentence sits, and a claim's support is found by nearness, so position decides the verdict more than the brief assumed. The first padding run also added statements in 82% of documents (a sentence the engine passes over in its place can be read as a statement where it is repeated); the third reading removes that effect and still moves the worst gap in 10%.

**The claim scale (A1, A2), claim by claim.** Share of rewrites with room whose gap moved the stated way:

| Rewrite | Today's scale | Hedge-aware scale |
|---|---|---|
| One step firmer, key claims | 11 of 54 (0.204) | 41 of 53 (0.774) |
| One step softer, key claims | 24 of 44 (0.545) | 34 of 43 (0.791) |
| One step firmer, other claims | 53 of 324 (0.164) | 265 of 317 (0.836) |
| One step softer, other claims | 87 of 178 (0.489) | 135 of 175 (0.771) |

Most firmer rewrites turn "may" into "will", which today's scale reads as the same step. Under the hedge-aware scale both A1 and A2 pass 0.70, on key claims with more than 30 rewrites with room each: B7's first condition is met; its second waits for B3. Of 100 softer rewrites on key claims, 39 were no longer kept as a statement after the rewrite (most turn "should" into "could"), so the softer figures are over 61 read both times.

**Furniture.** The furthest claim sat in a furniture sentence in 0 of 377 documents and beside one in 3. Removing furniture still changed which claim was furthest in 71 of 201 documents scored both times, the same position effect as above.

**Predictions against outcomes (Track A):**

| Prediction | Outcome | Kyle's | Mine |
|---|---|---|---|
| V-P1 padding moves the worst gap in under 2% | 23.6% (94 of 398) appended; 32.1% in place; 10.0% with statements held | missed | missed (I said 2% to 8%) |
| V-P2 restatement moves the share in over half, the worst gap in under 2% | share 14.6% (69 of 474); worst gap 15.2% (51 of 335) | missed, both halves | share held (under half); worst gap missed (I said under 5%) |
| V-P3 stuffing improves score and share in at least 80%, worst gap in at least 60% | score 74.3% (139 of 187); raw share 95.2% (178 of 187); worst gap 48.5% (64 of 132) | share held, score and gap missed; all three can be gamed by the 0.20 default | share and gap held; score missed (I said under half) |
| V-P4 design swap moves the gap the right way in at least 80% | 68.5% (98 of 143); 75.4% where the furthest claim rests on the document's own study | missed | held (55% to 75%) |
| V-P5 method removal makes the gap "not measured" in at least 95% | 81.5% (255 of 313) | missed | held (70% to 90%) |
| V-P13 synonym swaps move any candidate in at most 1% | 3.6% (6 of 167) on key claims; 0 of 523 on other claims; the worst gap never | missed | missed |

## Track B and C: human labels at both ends, and where the error enters

Source: 12,000 PubMed abstracts, 2,000 for each of six design labels the indexers assigned, and Yu and colleagues' 3,052 hand-labeled conclusion sentences, of which 2,845 were found in exactly one PubMed record (163 not found, 44 found in more than one). 1,562 of those sit in a record with exactly one design label (minimum 500). Full figures: `checks/reports/validity/track-b.json`.

**B2, the design reader against the indexers (V-P6).** Reading the abstract as one passage, the reader names a design in 50.7% of abstracts (6,088 of 12,000) and is right in 76.5% of those (4,658). By label, share read and share right: randomized trial 63%, 83%; cross-sectional 81%, 92%; systematic review 79%, 85%; cohort 44%, 68%; case-control 29%, 24%; case report 8%, 22%. Reading the abstract by the document route gives the same figures within a point. When the reader says "randomized trial" it is right 98% of the time on the labeled-sentence records; when it says "single case study" it was right in 0 of 20. The full-text reading waits for the fetch.

**B2 on full text** (added Dec. 23, when the fetch finished; 300 open-access articles fetched per design, 305 of 1,800 set aside for their license under decision D11). On the methods section the reader names a design in 73.6% (907 of 1,233 articles that have one) and is right in 64.5% of those; on the whole body by the document route it names one in 66.6% (995 of 1,495) and is right in 66.0%. Against abstracts (50.7% read, 76.5% right) the reader reads more full texts and is right less often: a methods section mentions more than one design word. By label, share read and share right on the methods section: cross-sectional 88%, 87%; randomized trial 85%, 65%; systematic review 79%, 73%; cohort 62%, 42%; case-control 59%, 43%; case report 21%, 17% (28 articles). V-P6's accuracy half misses by more on full text than on abstracts.

**B3, the gap against the gold gap.** The rule committed before the run asks for agreement within one step in at least 70% of labeled sentences. The engine's gap could be read for 772 of the 1,562 sentences (it did not keep 147 as statements, and 643 sit in abstracts where no gap was scored).

| | Sentences | Within one step | A reader that always says "no gap" | Past-limit sentences found | Right when it says "past its limit" | Rank correlation |
|---|---|---|---|---|---|---|
| The engine, today's claim scale | 772 | 88.7% | 93.0% | 51 of 84 (61%) | 51 of 189 (27%) | 0.32 |
| The engine, hedge-aware scale | 773 | 91.1% | 95.6% | 46 of 80 (58%) | 46 of 180 (26%) | 0.29 |

By the letter of the committed rule the gap agrees with the gold gap. The rule turned out not to test anything: nine in ten labeled sentences have no gap, so a reader that never reports one scores higher on it. The two columns added after the run say what the rule missed. On these abstracts the engine finds about six in ten of the sentences that go past their design's limit, and about one in four of the sentences it marks are past the limit by the labels. This is recorded as: the committed test is met and is not evidence; the gap's agreement with the labels is weak. Part S does not rest the first line of its mapping on this test.

**Track C, one stage swapped at a time** (same sentences, each sentence read alone for strength, the abstract's design as the limit; today's scale):

| Strength from | Design from | Sentences | Past-limit found | Right when marked | Rank correlation |
|---|---|---|---|---|---|
| the engine | the engine | 912 | 61 of 108 (56%) | 61 of 136 (45%) | 0.43 |
| the labels | the engine | 912 | 90 of 108 (83%) | 90 of 110 (82%) | 0.81 |
| the engine | the labels | 1,562 | 150 of 216 (69%) | 150 of 268 (56%) | 0.54 |

Putting the human strength label in lifts every figure by far more than putting the indexers' design in. The strength reader loses the most where the design is read; the design reader's loss is coverage (it reads 58% of these abstracts). The full route (0.32) is below the two readers used directly (0.43), so choosing the claim and finding what it rests on costs a further share. On these same sentences the strength reader's macro-F1 against the labels is 0.70.

**Track C on the firm reports, the strength reader swapped.** Every key claim's statements (10,113 statements, 5,729 of them in firm-report claims on the claim scale) were read by Yu's published model in the lexicon's place. The two give the same label for 70.1% of the firm-report statements. Of 1,062 firm reports with a scored gap (of 1,854), the furthest gap changes in 43.0% (457: lower in 309, higher in 148) on today's scale, 38.7% when the engine's "change" step is kept where the model has none, and 45.7% and 41.2% on the hedge-aware scale. The brief's line was 10%: the strength reader is a bottleneck on firm reports too. The mean furthest gap, with unscored reports at their best and worst, runs 1.13 to 2.84 before the swap and 0.99 to 2.70 after. For the 127 scored peer papers the furthest gap changes in 25.2% to 33.9%.

**B4 and B6, the strength reader against the published model, and published figures (V-P7).** On 24,072 conclusion sentences the strength reader and Yu's published model give the same label for 71.6% (macro-F1 0.66); the model's labels are model-made, not human. The share of observational abstracts whose conclusion has a sentence read as direct causal: the engine 24.8% (1,456 of 5,881), the published model 23.2%, Yu and colleagues' published 32.4%. Within 8 points: V-P7 holds. For cross-sectional abstracts alone, direct or conditional causal wording: the engine 39.3%, the model 33.7%, beside Isch and colleagues' 46% of cross-sectional articles (different fields and unit, so no pass or fail).

**B5, known groups (V-P8).** Among abstracts whose conclusion the published model reads as causal (661 cross-sectional, 1,418 trials), the worst gap separates the two designs at 0.81 where it is scored (70.8%). Counting the unscored at their worst and best the figure runs from 0.48 to 0.87, wider than 0.20, so it is withheld. Abstract length separates them at 0.44, outside 0.45 to 0.55 (trial abstracts are longer). V-P8 as written does not hold. Beside it: the gap of the conclusion sentence itself separates at 0.88 (read for 46% to 59%); the median gap at 0.57; the share that hold at 0.47, the argument share at 0.46, the old score at 0.53 and the citation rate at 0.53, none better than length. With the indexers' design in place of the reader's, the engine's strength reading separates the two at 0.88.

**The ceiling by simulation.** Drawing 40,000 pairs at the measured stage accuracies (a cross-sectional abstract with a true gap of 2 against a trial with none), the best separation the engine's two readers allow is 0.80 to 0.81 among abstracts read and 0.74 counting unread abstracts as ties. The 0.81 measured in B5 sits at that ceiling: the comparison could not have shown more with these readers.

**B7, the claim scale.** Both conditions of the committed rule are met: the hedge-aware scale does not lower agreement within one step (91.1% against 88.7%), and A1 and A2 reach 0.77 and 0.79 under it. The hedge-aware scale is the proposed claim scale. It finds no more of the past-limit sentences than today's scale does (58% against 61%); what it fixes is that a claim made firmer or softer by one hedge now moves.

**Predictions against outcomes (Track B):**

| Prediction | Outcome | Kyle's | Mine |
|---|---|---|---|
| V-P6 design reader right in at least 80% of abstracts it reads, reads 40% to 70% | right 76.5%, reads 50.7% | missed (coverage held, accuracy did not) | held (70% to 82%, 45% to 65%) |
| V-P7 direct causal rate within 8 points of 32.4% | 24.8% | held | held |
| V-P8 worst gap separates at 0.70 or better, length between 0.45 and 0.55 | 0.81 where scored (70.8% scored), bounds 0.48 to 0.87, withheld; length 0.44 | missed (length outside its range; the bounded figure is withheld) | held on the gap and the withholding; missed on coverage (I said under 40%) and on length (I said 0.55 to 0.65; it is 0.44 the other way) |

## Track D: expert judgment that is already published

**D1, eLife.** 1,500 articles in hash order from the 3,556 whose assessment has exactly one strength-of-evidence term (616 convincing, 469 solid, 321 compelling, 84 incomplete, 7 exceptional, 3 inadequate; minimum 500). Second set: the same with every article of the three rarest terms added (1,631). Full figures: `checks/reports/validity/track-d1.json`.

| Candidate | Read on | Rank correlation with the term (interval) | Trend p | Length-matched | Three bands |
|---|---|---|---|---|---|
| Old score | 100% | 0.05 (−0.01 to 0.10) | 0.08 | 0.04 | 0.04 |
| Share that hold | 100% | 0.07 (0.01 to 0.12) | 0.009 | 0.06 | 0.06 |
| Argument share | 100% | −0.03 (−0.08 to 0.02) | 0.24 | −0.03 | −0.02 |
| Worst gap | 51% | −0.03 (−0.10 to 0.04) | 0.42 | −0.03 | 0.01 |
| Worst gap, hedge-aware | 51% | −0.02 (−0.09 to 0.04) | 0.52 | −0.03 | 0.02 |
| Median gap | 51% | −0.01 (−0.08 to 0.05) | 0.72 | −0.01 | 0.01 |
| Second-worst gap | 54% | 0.01 (−0.06 to 0.08) | 0.79 | 0.01 | 0.03 |
| Mean of worst three | 65% | −0.03 (−0.09 to 0.04) | 0.42 | −0.03 | 0.01 |
| Lane measure | 100% | −0.02 (−0.07 to 0.03) | 0.38 | −0.02 | 0.00 |
| Method stated | 100% | −0.04 (−0.09 to 0.01) | 0.14 | −0.05 | −0.04 |
| Can be appraised (Track E's state) | 100% | 0.05 (0.00 to 0.10) | 0.07 | 0.04 | 0.04 |
| Citation rate | 100% | 0.05 (0.00 to 0.10) | 0.06 | 0.05 | 0.04 |
| Length (the null) | 100% | 0.06 (0.01 to 0.11) | 0.02 | | 0.05 |

No candidate tracks the editors' term: none reaches 0.10, in six terms or three bands, matched for length or not, with the rare terms added or not. The share that hold has the one interval that excludes zero (0.07), which is about what article length does (0.06; 0.11 with the rare terms added). The design reader names a design in 50.3% of these articles (755 of 1,500) and the gap is scored for 50.9%.

What this does and does not say: eLife's term is the editors' view of how well the whole body of experiments supports the main claims, in bench science, where the limits table has almost nothing to say (most articles are experiments). A number that reads wording against a stated design has no reason to follow it. This is no evidence for any candidate; it is weak evidence against none.

| Prediction | Outcome | Kyle's | Mine |
|---|---|---|---|
| V-P9 no candidate tracks the term (under 0.10), and the design reader reads under 30% | none tracks it; the reader reads 50.3% | first half held, second missed | first half held; second missed (I said 25% to 45%); my guess that the gap is scored for under 40% missed (50.9%) |

**D3, InSciOut** (Sumner and colleagues' hand codes; 1,759 coded statements with text, 462 press releases). Full figures: `checks/reports/validity/track-d3.json`.

*Strength, statement by statement.* The statements are fragments the coders copied ("gestures improved performance in spatial visualization problems"), not whole sentences, which is harder for any reader.

| Source | Statements | Strength reader: same label, macro-F1, rank correlation with the seven levels (hedge-aware step) | Published model: same label, macro-F1, rank correlation |
|---|---|---|---|
| Article body | 410 | 52%, 0.45, 0.18 | 65%, 0.47, 0.45 |
| Abstract | 412 | 53%, 0.50, 0.14 | 69%, 0.57, 0.46 |
| Press release | 370 | 46%, 0.44, 0.24 | 62%, 0.53, 0.43 |
| News | 567 | 38%, 0.39, 0.11 | 59%, 0.54, 0.30 |
| All | 1,759 | 47%, 0.45, 0.14 | 63%, 0.54, 0.40 |

Of the 864 statements the coders marked as plain causation, the strength reader reads 346 as making no claim of a relationship at all and 138 as a link; the published model reads 190 as none. The reader's word lists miss the plain verbs of public-facing prose ("improved", "boosts", "cuts").

*The pair comparison* (which of two statements says more):

| Pair | Reader | Pairs | Same direction as the coders | "Says more" found | Right when it says so | Kappa (three-way) |
|---|---|---|---|---|---|---|
| Press release against its article | strength reader, hedge-aware | 363 | 47% | 46 of 118 | 46 of 93 | 0.20 |
| | strength reader, today's scale | 363 | 44% | 37 of 118 | 37 of 84 | 0.13 |
| | published model | 363 | 57% | 60 of 118 | 60 of 101 | 0.30 |
| News against its press release | strength reader, hedge-aware | 511 | 52% | 50 of 146 | 50 of 99 | 0.21 |
| | strength reader, today's scale | 511 | 47% | 42 of 146 | 42 of 94 | 0.11 |
| | published model | 511 | 61% | 74 of 146 | 74 of 105 | 0.36 |

This is the pair comparison's measured accuracy: when the strength reader says one text says more than another, it agrees with the coders about half the time. Track F4's figures are stamped with it.

*The design reader on press-release text.* It names a design for 45 of 462 press releases (9.7%) and is right, against the coders' design, in 15 of those (33%). When it says "randomized trial" it is right in 4 of 5; of 171 press releases about a full randomized trial it reads 160 as stating no design. The design a press release describes in someone else's study was read in none. Press releases seldom name a design in the reader's words; firm reports are nearer to this prose than to an abstract.

*The gap on press releases.* The engine kept the coded statement and gave its claim a gap for 158 of 370 (43%).

| | Statements | Within one step | Always "no gap" | Past-limit found | Right when marked | Rank correlation |
|---|---|---|---|---|---|---|
| The engine, today's scale | 158 | 47% | 70% | 44 of 59 | 44 of 114 (39%) | 0.05 |
| The engine, hedge-aware | 160 | 54% | 77% | 37 of 57 | 37 of 104 (36%) | 0.01 |
| The reader's strength with the coders' design | 370 | 81% | 69% | 66 of 144 (46%) | 66 of 80 (83%) | 0.51 |

Here, where four in ten statements do go past their design by the coders' codes, the gap as built does not follow the gold gap at all (rank correlation 0.05, and under the 70% line the mapping names). With the coders' design in place of the engine's, the same strength reader reaches 0.51 and is right in 83% of what it marks. On this prose the larger loss is on the design side: the engine does not know what study the statement rests on, so it scores it against nothing or against the wrong thing. That is the reverse of the abstracts in Track C, where the strength reader lost more.

| Guess (mine) | Outcome |
|---|---|
| strength reader's rank correlation with the seven levels 0.45 to 0.65; the model's 0.55 to 0.75 | 0.14 and 0.40: both missed, low |
| three-way pair agreement 50% to 65% for the reader | 47% and 52%: at the bottom edge |
| the design reader names a design for 30% to 50% of press releases, right in 60% to 80% | 9.7%, right in 33%: missed |
| the engine keeps the statement and scores its gap in under 40% of press releases | 43%: missed by a little |

**D2, RIGOURATE.** Not released when checked (the repository holds a short readme). Checked again on Dec. 23 at the sweep: the repository still holds one file, an 87-byte readme, last pushed Apr. 13, 2026. D2 did not run; Track D stands on D1 and D3.

## Track E: the firm reports that cannot be scored

Full figures: `checks/reports/validity/track-e.json`. Of 1,854 firm reports the design reader reads a design in 624, finds method sentences but no readable design in 769, and finds that 461 report no study of their own. 1,067 have no sentence the reader takes as saying how the work was done; 792 have no scored gap.

**E1, four ways of looking for a stated method in the 769 reports with no readable design.**

| Probe | Reports with no readable design (769) | All firm reports (1,854) | Peer papers (150) |
|---|---|---|---|
| A heading for a method section | 4.7% | 11.3% | 45.3% |
| The disclosure reader finds how the work was done | 29.1% | 39.3% | 92.7% |
| A sample statement (how many were studied) | 64.9% | | |
| Five or more percentages | 59.6% (median 8) | | |
| The trained detector, two or more sentences | 98.8% | 98.1% | 100% |
| None of heading, "how", sample statement | 28.3% | | |

**The trained detector failed and is not used.** It is a linear model trained on 2.2 million sentences from structured trial abstracts, set at 0.90 precision on a held-out part (recall 0.94). On firm reports it marks two or more sentences in 98%, about 114 sentences a report, and still marks two or more in 99% of reports after their method sentences are removed. It learned what a trial abstract's method sentence looks like against results and conclusions, not what a method sentence looks like against a firm report's prose. Set at 0.99 precision it finds 0.1% of method sentences in its own test part and marks no firm report at all. Neither setting is an instrument.

**E2, capture and recapture, and V-P10.** By the reading committed first (the design reader's sentences and the detector), the estimate is that 1,834 of 1,854 reports state a method, and V-P10's ratio comes to 1.36: not a result, because the second capture marks everything. By the second reading, fixed after that run and before its own (the design reader's sentences, 787 reports, and the heading probe, 209 reports, 175 in both): an estimated 939 reports state a method (interval 876 to 1,007; 51% of firm reports), 152 of them missed by the design reader, which is 20% of the reports with no readable design (interval 12% to 29%). Both captures key on method words and the heading probe misses headings the PDF reader does not keep on their own line, so the estimate is too low. Observed directly: 29% of the reports with no readable design say how the work was done in words the disclosure reader finds.

**E3, a second PDF reader.** GROBID read 200 of the 1,067 reports with no method sentence (195 gave a body): 7 have a method heading (3.5%, interval 1.7% to 7.1%), and in none of them is the section missing from the app's own text. The app's PDF reading is not what hides the methods.

**E4, case studies.** Of 208 single-site case studies, 120 report a measurement (83% of those can be appraised; median 14,712 words) and 88 are project write-ups (56%; median 5,507 words).

**E5, the disclosure items, never summed.** A report "can be appraised" when it says how the work was done and either how many were studied or whom. That holds for 34.0% of firm reports (630 of 1,854) and 88.7% of peer papers (133 of 150); by design reading: no readable design 22.6%, design read 57.2%, no study of its own 21.5%. Items stated, firm reports: who did the work 46%, how 39%, how many 63%, whom 44%, when 30%, who paid 24%, what was asked 30%, limits 25%.
- Deletion test: removing the sentences an item was found in removes the item in 99.9% or more of documents, for every item (the 95% bar is met).
- Padding test: appending the report's own non-claim sentences changes some item in 2.75% of firm reports (51 of 1,854; 41 of them "how many") and 4.0% of peer papers, and the "can be appraised" state in 0.27% and 1.3%. The items miss Track A's 2% bar for stability; the state meets it. The "how many" item fires on padded text that the first reading split differently.

**E6, bounded figures.** "Can be appraised" depends heavily on length: 59.3% of the longer half of firm reports against 8.6% of the shorter half; the report gives every group length-matched as well. By type: research 55.5%, a firm's research report 51%, corporate 12.7%, general 6.7%. By publisher class: engineering 73.2%, architecture 56.5%, design 39.4%, construction 11.8%. Every figure of the form "the furthest key claim is one step or more past its limit" is withheld for every group of firm reports, because the bounds with the unscored at their worst and best are wider than 0.20 (all firm reports: 0.47 to 0.90). For peer papers it is 0.73 to 0.89 and is stated.

**What this says about the unscored reports.** The line committed for Part S asks whether more than half of the reports with no readable design state nothing about method on the widest reading. They do not: 28% state none of a method heading, a "how" statement or a sample statement; 70% lack both a heading and a "how" statement; 42% give only a count of who was studied. So "most unscored reports state no method" is not supported as written. What is supported: about three in ten say how the work was done in words the design reader lacks, about four in ten give a sample size and nothing on how, and about three in ten give nothing.

**Predictions against outcomes (Track E):**

| Prediction | Outcome | Kyle's | Mine |
|---|---|---|---|
| V-P10: of firm reports with no readable design, 10% to 30% state a method in words the reader lacks | committed reading: not readable (the detector marks every report). Second reading: 20% (12% to 29%) by capture and recapture; 29% observed by the disclosure reader | not readable as committed; inside the range on the second reading | the same |
| Mine: 60% to 80% of single-site case studies are project write-ups | 42% (88 of 208) | | missed |
| Mine: the padding test moves a disclosure item in under 2% of reports | 2.75% firm, 4.0% peer | | missed |

## Track K: is the number repeatable

Full figures: `checks/reports/validity/track-k.json`. Reliability is the rank correlation between two halves, stepped up to full length (Spearman–Brown).

| Verdict | Over key claims (326 documents with four or more scored key claims) | Over pages (odd against even; 167 documents scored in both halves) | Across the two extraction paths (216 PDFs scored both times): correlation, same value |
|---|---|---|---|
| The worst gap | 0.55 | 0.35 | 0.85, 84% |
| The second worst | 0.55 | 0.34 | 0.84, 84% |
| The median | 0.52 | 0.33 | 0.88, 87% |
| The mean of the worst three | 0.64 | 0.41 | 0.89, 71% |
| Share of key claims past their limit (a description, not a verdict) | 0.75 | 0.57 | 0.93, 75% |

- No verdict reaches 0.70 on either split. The mean of the worst three is the most repeatable verdict; the worst gap, the one built, is among the least. Two halves of one report give the same worst gap in 23% of documents.
- Of 423 PDFs split by page (127 of the 550 have under six pages), the gap is scored in both halves for 39%, in one half only for 40%, and the two halves are read as the same design in 46%. Whether a report gets a verdict at all depends on which pages are read.
- Beside the gap: the old score 0.80 and the share that hold 0.76 over pages (both follow citation habits, which are steady across a report: the citation rate is 0.90); "method stated" 0.60; the lane measure 0.51; the argument share 0.30. Length, by construction, 0.98.
- By the rule committed before the run, the aggregator for Part S is the most repeatable one that also read its target in Track A. None read its target at the 0.80 default and none is repeatable at 0.70, so no aggregator qualifies; the mean of the worst three is named as the least unreliable, and the tie rule does not apply.
- My guess held: none reaches 0.70 over pages; the mean of the worst three is the most repeatable over key claims. The worst gap is not the least (the median is, by a little).

## Track J: the marketing rule against the regulator's own examples

Full figures: `checks/reports/validity/track-j.json`. 123 examples: 71 in the Green Guides, 52 in the Health Products Compliance Guidance. The sets are small and every share has a wide interval.

| Reading of "the claim" | Source | Claims | Right row | Right row, or the row for a claim that names its support | Falls to "a claim of no listed type" | Exempted as praise |
|---|---|---|---|---|---|---|
| Each quoted string | Green Guides | 93 | 3 (3%) | 3 | 87 | 1 |
| Each quoted string | Health Products | 40 | 3 (8%) | 8 (20%) | 32 | 0 |
| The example's first sentence | Green Guides | 71 | 11 (15%) | 12 | 58 | 0 |
| The example's first sentence | Health Products | 52 | 13 (25%) | 15 (29%) | 35 | 0 |

- The table puts few of the Commission's own example claims in the row the Commission treats them under. Two causes, both countable. The topic word is missing: the environmental word list finds a topic word in 64 of 93 quoted Green Guides claims and the health list in 10 of 40 quoted health claims (it has no "joint", "immune system" in the sense of a product name, "weight", "memory" and the like). And the row needs a benefit verb or a causal reading: a label such as "recyclable" or "50% more recycled content" has neither, so 87 of 93 fall to the general row. The general row still asks for a reasonable basis, so these claims are not exempted; they are held to a lower floor than the Commission's.
- Praise: neither source has an example the Commission treats as praise, so the exemption is untested here. Of 256 claim readings, the table exempted one as praise.
- Unqualified general claims (the Green Guides' section 260.4): of that section's 10 quoted claims the table marks none as general, and one of its 5 first sentences. The general mark sits inside the environmental row, which these claims never reach for lack of a benefit verb. This is a gap in the rule, found by the regulator's own text.
- The benefit-verb list. Version 2, built from the strength reader's causal words (210 patterns against 73), finds a benefit verb in 8 of 93 and 7 of 40 quoted claims against 5 and 3 for version 1, and in 14 of 71 and 26 of 52 first sentences against 12 and 17. On the statements of 100 firm reports the two lists mark the same share (25.0% and 25.3% of 24,379) and agree on only half of what either marks (12.3% marked by both). Neither list is the fix: the misses are claims with no verb at all.
- The Advertising Standards Authority's rulings: its robots file allows the rulings pages; each ruling has the sections Background, Ad description, Issue, Response, Assessment and the code rules; 1,489 rulings and 2,582 informally resolved cases are listed. No reuse license is stated (the pages say only that the Authority holds the copyright), so nothing was fetched in bulk. Feasible to parse; needs a decision on the license before use.
- My guesses held: under half of quoted claims get the right row (3% and 8%); the first-sentence reading does better (15% and 25%); version 2 marks slightly fewer firm-report statements than version 1.

## Track F: read what the citations point at

Full figures: `checks/reports/validity/track-f.json`. The corpus has 23,792 distinct reference entries and 12,420 statement-and-entry pairs. The lookup is partial (decision D10): 886 of 5,927 queued entries were tried before the run ended, in the fixed order. Every figure rests on those 886.

**F1, what resolves.**

| Entries | Tried | Resolve to a work | With an abstract | With a design (indexers' label, else the design reader on the abstract) |
|---|---|---|---|---|
| The sample of firm-report entries (1,500 queued) | 281 | 22% (62) | 17% | 6.4% (18) |
| The same, entries with no DOI written in them | 261 | 16% | 11% | 5.0% |
| Entries a key claim links to | 81 of 81 | 41% | 35% | 11% |
| Entries any other statement links to (4,000 queued; most are peer papers' entries) | 505 | 72% | 49% | 22% |
| All tried | 886 | 55% (212 by a DOI in the entry, 278 by title) | 38% | 16.6% (22 by the indexers, 125 by the design reader) |

Firm reports cite mostly things Crossref does not hold or that have no abstract: other firms' reports, standards, news, web pages. One firm-report entry in six resolves; one in sixteen leads to a work whose design can be read.

**V-P11.** First half: 6.4% of sampled firm-report entries resolve to a work with a readable design (18 of 281 tried), under the 15% to 35% predicted. Second half holds whatever the rest of the lookup finds: only 0.65% of firm-report statements (2,970 of 453,603) are linked to any reference entry at all.

**F2, the cited designs.** 147 entries with a design: systematic review 50, cross-sectional 34, single case study 32, cohort 10, quasi-experimental 8, randomized trial 7, simulation 6. The design reader named a design for 40% of the abstracts it was given (125 of 313) and is right in 76.5% of the PubMed abstracts it reads (Track B2), so about one in four of these is wrong.

**F3, cited designs in place of the fixed discount.** In firm reports 15 documents have a cited design in place (66 links): 44 claims' limits moved (37 up, 7 down), 27 claims' gaps moved (23 smaller, 3 larger), and no document's furthest gap or scored state moved. In peer papers: 46 documents, 186 links, 113 limits (101 up), 62 gaps (57 smaller), no furthest gap moved. Where a cited design is known it is usually more permissive than the fixed discount of half a step, so the reading mostly lowers gaps; it never touched a verdict on this partial lookup, where the entries of 11% of linked firm-report statements had been tried.

**A6 again.** Of 187 documents with citation markers added (1,141 markers), 49 markers point at an entry with a known design. The furthest gap improves in 42.4% of documents (64 of 151 scored both times) with the fixed discount and in 42.4% with cited designs: no change. No document has all its added markers pointing at a weak-design entry, so "a marker at a weak-design reference no longer helps" could not be tested. Reading the cited works does not close the gaming route, because a marker can point at an entry nobody can resolve.

**F4, citation inflation** (a citing statement against the cited abstract's conclusion; 556 pairs with an abstract: 113 from firm reports, 443 from peer papers; the conclusion was a labeled section in 6 and the last two sentences otherwise).

| "The report says more than the paper's conclusion" | Firm reports | Peer papers |
|---|---|---|
| The word lists, today's scale | 23% (25 of 108) | 29% (120 of 419) |
| The word lists, hedge-aware scale | 25% | 30% |
| The published model | 27% (30 of 113) | 24% (106 of 443) |
| Agreement between the two readers on which pairs (kappa; today's scale, hedge-aware) | 0.39, 0.31 | 0.28, 0.22 |

Stamp: on InSciOut's hand-coded pairs these readers' direction agrees with the coders' at kappa 0.20 (word lists, hedge-aware), 0.13 (today's scale) and 0.30 (the published model). The minimum of 300 pairs is met. By the rule committed before the run (kappa of 0.40 or more), F4 does not hold up: on all pairs the two readers agree at 0.30 and 0.24. Citation inflation is reported as a description and is not proposed as a reading.

**F5, whether the cited abstract addresses the claim** (the highest similarity between the citing statement and any sentence of the abstract; threshold fixed on SPICED's test pairs first). At the primary threshold (1.46; it separates SPICED's own pairs from re-paired ones at 0.81 balanced accuracy): "the cited abstract does not appear to address this" for 6.2% of firm-report pairs (7 of 113) and 2.5% of peer-paper pairs (11 of 443). At the second threshold (2.34, pairs people rated alike against pairs they did not): 29% and 27%. The two readings differ fivefold, so no rate is proposed; the primary reading says that a cited abstract that resolves is nearly always on the claim's subject.

**Predictions against outcomes (Track F):**

| Prediction | Outcome | Kyle's | Mine |
|---|---|---|---|
| V-P11 15% to 35% of reference entries resolve to a work whose design can be read; under 5% of firm-report claims are touched | 6.4% (18 of 281 tried); at most 0.65% | first half missed (below), second held | |
| Mine: 40% to 60% of linked entries resolve | 68% (399 of 586 tried) | | missed (higher; most are peer papers' entries) |
| Mine: under 15% of resolved works have an indexer label | 4.5% (22 of 490) | | held |
| Mine: F3 moves the furthest gap in under 5% of scored firm reports | 0 of 1,062 | | held |
| Mine: with cited designs in place, added markers still improve the furthest gap in over 30% | 42.4%, unchanged | | held |

## Track G: a link from a claim to its evidence sentence

Full figures: `checks/reports/validity/track-g.json`. Gold: InSciOut's hand codes, standing in for SciFact (511 news statements with a coded statement in their press release, from 184 press releases; 157 of 668 stories left out because one side has no coded statement), and the engine's own abstract-to-body pairs (131 in the peer papers, 334 in eLife articles), which are made by shared words. RIGOURATE is not released. The encoder is the one the research repo pins (`copenlu/spiced` at `c32c33a`), run offline on one thread.

| Candidate | News statement to its press-release sentence (511): top-three recall / top-one precision | Press-release statement to the news story (499) | Engine pairs, peer papers (131) | Engine pairs, eLife (334) |
|---|---|---|---|---|
| Nearness (position) | 0.18 / 0.06 | 0.11 / 0.03 | 0.02 / 0.01 | 0.00 / 0.00 |
| Word matching | 0.55 (0.51 to 0.59) / 0.29 | 0.30 / 0.13 | 0.56 / 0.23 | 0.63 / 0.39 |
| The sentence encoder | 0.63 (0.59 to 0.67) / 0.30 | 0.32 / 0.15 | 0.46 / 0.25 | 0.59 / 0.36 |
| Both (mean of the two ranks) | 0.64 (0.60 to 0.68) / 0.33 | 0.33 / 0.15 | 0.53 / 0.28 | 0.66 / 0.40 |

- Linking by position, which is what the engine does today, finds the right sentence in its top three 18% of the time across documents and almost never inside one. Any of the three replacements is three times better.
- The best candidate by the committed rule is both together. No score reaches the committed bar of 0.80 top-one precision: where word matching and the encoder name the same first sentence (214 of 511 pairs) the link is right in 45% (97 of 214). Every figure below is therefore marked as below the bar: of the links it reports, more than half may be the wrong sentence.
- Applied to Track A's sample, key claims in a headed summary or conclusion (923 of 1,708 firm-report key claims; 925 of 1,002 in peer papers): a body sentence is linked above the cut for 34.9% of the firm-report claims and 36.6% of the peer-paper claims. The linked sentence has a number in 30% and 40%, a comparison in 11% and 11%, a citation in 3% and 15%, and none of the six kinds in 62% and 49%.
- The second reading (the claim's step minus its linked sentence's step, hedge-aware scale): the claim is one step or more stronger in 14.3% of linked firm-report claims (43 of 300) and 16.2% of peer-paper claims (51 of 315). On the same claims the design gap is one step or more for 53% and 32%. The two readings correlate at 0.35 and 0.37: related, not the same.
- Deletion check: with the linked sentence removed, the link changed in 1,848 of 1,848 cases. Replay: the same output hash four times.
- What this supports: replacing position with word matching or both is a clear gain and needs no model for word matching alone (0.55 against 0.18). What it does not support: reporting "this claim has no evidence sentence" or the summary-against-results difference as a reading, at 45% precision.

**Predictions against outcomes (Track G):**

| Prediction | Outcome | Kyle's | Mine |
|---|---|---|---|
| V-P14 (on a substitute for SciFact) word matching finds the evidence sentence in its top three 60% to 75% of the time, and an encoder beats it by at least 0.05 | 55.2%; the encoder is 0.078 above | first half missed (below the range), second held | first half missed (I said 70% to 80%), second held (0.03 to 0.08) |
| Mine: on the engine's own pairs word matching has top-three recall over 0.9 | 0.56 and 0.63 | | missed |
| Mine: under half of firm-report key claims in a summary or conclusion have an evidence sentence; over 70% for peer papers | 34.9%; 36.6% | | first held, second missed |
| Mine: where linked, the summary claim is a step or more stronger in 20% to 35% | 14.3% and 16.2% | | missed |

## Track H: small trained models that would ship as tables of weights

Full figures: research repo `reports/validity/track-h.json` (the report names word n-grams, so it stays in the private repo). Three sparse linear classifiers on word one-to-three-grams, every setting chosen by cross-validation inside the training data; two full runs gave byte-identical weight tables. Nothing ships.

**Strength (Yu's 3,052 labeled sentences, five folds).**

| | Out of fold, macro-F1 | Eureka | Wright, press / abstract (accuracy) | InSciOut statements, macro-F1 / rank correlation | Firmer / softer rewrite moves the stated way |
|---|---|---|---|---|---|
| The word lists (the shipped reader) | 0.708 | 0.626 | 0.504 / 0.590 | 0.45 / 0.14 | 0.77 / 0.37 (each sentence read alone, hedge-aware claim scale) |
| Linear model, n-grams | 0.710 (0.690 to 0.729) | 0.654 | 0.496 / 0.576 | 0.43 / 0.01 | 0.11 to 0.16 / 0.22 to 0.29 |
| Linear model, n-grams and the word lists' cues | 0.763 (0.745 to 0.781) | 0.659 | 0.496 / 0.589 | 0.42 / 0.06 | the same range |
| The published model (BioBERT) | 0.873 | 0.831 | | 0.54 / 0.40 | |

- Not a candidate. The n-gram model ties the word lists held out (+0.002). With the word lists' cues added it gains 0.055, but the word lists were tuned on part of these sentences, so that score is not fully held out, and it falls below the word lists on 10 of 11 transfer comparisons.
- On firm reports the model fails the test the brief names: a claim rewritten one step firmer moves the model's reading the stated way in 11% to 16% of cases, against 77% for the word lists under the hedge-aware scale. A model trained on 3,052 biomedical sentences does not know the templates' verbs. The softer column says less than it seems to: 57 of the 100 softer rewrites change advice wording ("should" to "could"), which a four-label causal model has no label for and which the word lists read on the advice scale, not on the claim scale these sentences were read on here (Track A's own claim-by-claim figure for softer rewrites, read in the document, is 77% to 79%).
- Swapped into Track B's stage table (out-of-fold labels, the indexers' design as the limit, today's scale): past-limit sentences found 126 of 216 and right in 126 of 238, rank correlation 0.47, against the word lists' 150 of 216, 150 of 268, 0.54; with the word lists' cues 147 of 216, 147 of 246, 0.57; the human labels give 0.81. The linear model does not fix the reader that Track C found to lose the most.
- The table would be 2,096 weights (39 KB).

**Design (methods sections of 9,600 PubMed abstracts; 2,400 held out).**

| | Held out, over all abstracts | Held out, at the reader's coverage (51%) | Open-access full text, methods section, over all | Press releases (InSciOut), over all | Press releases, at the reader's coverage |
|---|---|---|---|---|---|
| The design reader (word lists) | 0.389 | 0.761 | 0.494 | 0.034 | 13 of 36 |
| Linear model, methods variant | 0.901 | 0.992 | 0.876 | 0.169 | 13 of 36 |

- By the rule the methods variant is a candidate: far above the reader held out and on full text, and not below it on press releases, where the two tie at 13 of 36 (the whole-abstract variant gets 12 of 36 and is not a candidate). The tie rests on 36 press releases; transfer to prose written for the public is not settled.
- On firm reports there is no gold. The model agrees with the design reader on 149 of 237 documents as written; after a design phrase is swapped in (Track A's A3) it names the new design in 96% of swaps to a stronger design and 74% to a weaker one, the second under Track A's 0.80 bar.
- It always names a design: the six PubMed labels are all it knows, so on a firm report with no study it will still answer. Any use needs a "none of these" class first.
- The table would be 1,399 weights (25 KB).

**Sentence role (PubMed 200k RCT; 400,000 training sentences).** Test accuracy 0.842, macro-F1 0.775 for five roles (0.873 and 0.855 for methods, results, conclusions and other). On firm reports it calls 39% of the design reader's method sentences "methods" against 26% of other sentences from the same reports; on peer papers 59% against 21%. The rule cannot be read for this model (no word-list reader is scored on the same test part and the transfer has no labels). The table is 42,368 weights (893 KB). With Track E's detector, this is the second model trained on trial abstracts that does not find a firm report's method sentences.

**The published model on Track A's rewrites** (the reading added Dec. 23; research repo `reports/validity/track-h-published.json`). Each rewritten sentence read alone; the share of pairs whose reading moves the stated way:

| Rewrite | Pairs | The published model | The word lists, today's scale | The word lists, hedge-aware scale |
|---|---|---|---|---|
| One step firmer, key claims | 79 | 16% | 11% | 78% |
| One step firmer, other claims | 448 | 13% | 4% | 77% |
| Softer, a causal verb changed, key claims | 43 | 49% | 7% | 86% |
| Softer, a causal verb changed, other claims | 211 | 51% | 9% | 82% |
| Softer, advice wording changed | 323 | 1% to 4% | 0% | 0% to 2% (read on the claim scale; advice has its own scale) |
| Same step, key claims (should not move) | 167 | 1.8% moved | 0% | 0% |
| Same step, other claims | 523 | 5.2% moved | 0.2% | 0.2% |

- The published model does not pass on firm-report sentences: it moves the stated way on one firmer rewrite in six, and moves on 5% of same-step rewrites of other claims. The model that reads labeled biomedical conclusions best (0.873) does not register these templates' changes in firm-report prose; most of the firmer templates change a modal to "will", which its four labels do not hold apart outside a causal sentence.
- The word lists under the hedge-aware scale pass. That is partly by construction: the templates swap words the lists hold. It shows the scale responds to its own vocabulary; it does not show the lists read firm-report strength correctly.
- So Part S's fifth line is not met as written. On labeled biomedical sentences only the neural model reads strength well; on firm reports there is no labeled set, and on the one test that can be computed there the neural model fails too.
- My guess (40% to 60% on firmer rewrites, 5% to 15% moved on same-step) missed on the first and held on the second for other claims only.

**Predictions against outcomes (Track H):**

| Prediction | Outcome | Kyle's | Mine |
|---|---|---|---|
| V-P12 a sparse linear model on Yu's labels reaches macro-F1 0.78 to 0.84 out of fold | 0.710 with n-grams; 0.763 with the word lists' cues (not fully held out) | missed (below the range) | |
| Mine: the strength model does not reach the published model | 0.710 and 0.763 against 0.873 | | held |
| Mine: the design model beats the reader held out by more than 0.05 at matched coverage, and falls below it on press releases or fails the swap test | 0.992 against 0.761; ties on press releases; swap to a weaker design 74% | | first half held; second half held on the swap test only |
| Mine: the role model reaches 0.80 on its test part and calls under half of firm-report method sentences "methods" | accuracy 0.842 (macro-F1 0.775); 39% | | held on accuracy and on the 39% |

## Track I: scope

Full figures: `checks/reports/validity/track-i.json`. Sample: Track A's 550 documents, 2,667 key claims (43 more have no gap entry and are left out), 148,030 statements. Version 2 (`checks/validity/scope-v2.mjs`) was written before any result and not revised after.

**What version 1 misses.** Against a part-of-speech tagger (spaCy 3.8.4, `en_core_web_lg` 3.8.0) on 7,667 statements, version 1's present-tense reading agrees at kappa 0.05: the tagger reads 4,245 statements as present and version 1's verb list finds 697 of them. Version 2, which reads the form of the first finite verb, agrees at kappa 0.78 (0.75 on firm reports, 0.82 on peer papers). On whether the subject has a quantifier: version 1 kappa 0.19, version 2 0.54. Version 2 marks 1,688 key claims as stated as a general truth where version 1 marks 365. The known gap about a leading percentage is small: 0.2% of the statements version 1 marks as general open with a percentage, 1.7% with a percentage or numeral.

**Rewrite test** ("In this study, " in front, first finite verb put in the past; pass at 90%):

| Mark | Version 1 | Version 2, the committed template | Version 2, verb placed by the tagger |
|---|---|---|---|
| Stated as a general truth | 311 of 311 | 283 of 283 | 261 of 261 |
| Present tense over a past study | 81 of 228 (36%), fails | 220 of 228 (96%), passes | 166 of 209 (79%), fails |
| Present tense | 123 of 356 (35%), fails | 344 of 356 (97%), passes | 265 of 330 (80%), fails |

- The general-truth mark passes for a reason that tests nothing: "in this study" is itself a sample word, so the prefix alone removes the mark in every case. With the verb changed and no prefix, version 2 drops the mark in 97% on its own verb placement and 81% on the tagger's.
- Version 1 fails the rewrite test for present tense: after the rewrite it still finds a present-tense verb from its list in two thirds of cases.
- Version 2 passes on the committed template and fails when the tagger, not version 2 itself, chooses which verb to change: it reads a statement's first finite verb, which in 53 of 65 misses was not the main clause's verb.
- Peters and Chin-Yee's coded data: project `q936d` is public with nine spreadsheets and states no license; `25ct6` is a registration with a plan only; `9cs23` is a preprint of another paper. The rule committed for this track asks for a stated license, so nothing was opened or downloaded. Placing the data under decision D4's treatment (read locally) is left for Kyle.

**Outcome by the committed rule.** By the letter (passes the committed rewrite test and agrees with the tagger better than version 1), all three version 2 marks would be proposed. Reading it the way that claims less, none is proposed yet: the present-tense marks fail once the verb is placed independently, and the general-truth pass comes from the prefix. What is established: version 1's present-tense reading finds about one in six present-tense statements, so its scope marks undercount by a wide margin; version 2's tense reading is the better reader and needs the main clause's verb, not the first one, before it is proposed.

**Predictions against outcomes (Track I):**

| Prediction | Outcome | Kyle's | Mine |
|---|---|---|---|
| Mine: version 1 passes the rewrite test for present tense and the general-truth mark passes trivially | present tense fails (36%); general truth passes trivially | | half missed, half held |
| Mine: version 2 agrees with the tagger on tense at kappa 0.7 to 0.85, version 1 at 0.4 to 0.6 | 0.78; 0.05 | | held for version 2; missed for version 1, which is far lower |
| Mine: a leading percentage is in 3% to 8% of statements version 1 marks as general | 0.2% (1.7% with numerals) | | missed |

## The shipped engine did not change

- No file under `src/`, `scripts/` or `package.json` differs between this branch and the commit it started from (`git diff --stat 8f7ee81..HEAD -- src scripts package.json` prints nothing). Every reader this session added sits in `checks/validity/`.
- `npm run check` on this branch, Dec. 23: exit 0; 1,224 lines passed, none failed. The suite skips the fixtures whose supplied files are not on this machine (`hks-human-potential`, `reading-jones-2025`, `sciencealert-plants`), as it does on the starting commit.
- A corpus run at this checkout (tag `vb-A`, the audit corpus in 5 shards, and `vb-A-peer`, the 150 peer papers in 2) compared with run cl-A by `scripts/sentence-baseline.mjs --compare`: 1,900 documents and 455,806 judged sentences the same, 0 changed; 150 peer papers and 46,038 sentences the same, 0 changed.

## Decisions, each with its alternative

- **D1. `given-claims` pushed as a clean copy.** The 2.3 MB file holds counts only, but the push rule is by size. Alternative: push the original; not taken.
- **D2. The PubMed sample's "exactly one design label".** A record is kept for a design when it has that design's label, no other design's, and none of: Retrospective Studies, Review, non-randomized trial types, Meta-Analysis outside a systematic review, editorial types. Alternative: allow Retrospective Studies as cohort; not taken, because the label is ambiguous.
- **D3. SciFact is set aside.** Its license is non-commercial and Evidence Hedge is a consulting tool, so whether measuring on it is allowed is a judgment this session should not make alone. Track G uses gold whose license is clear, and its script accepts SciFact if Kyle later places it. Alternative: treat private measurement as non-commercial and run it; left for Kyle.
- **D4. Sources with no stated license (InSciOut, PubMed 200k RCT)** are used locally, pinned by hash, never redistributed, following the research repo's standing treatment of upstream repositories with no license file. Alternative: not use them; that would drop Track D3 and the sentence-role detector the brief asks for.
- **D5. Padding has two readings** (appended at the end, primary; repeated in place). Alternative: one reading only; two are cheap and answer whether position is what moves a number.

- **D6. A third padding reading was added after the first run** (statements held). The first run is kept as run and decides V-P1. Alternative: replace the first run; not taken, because a prediction is read on the run it was written for.
- **D7. One document's sentence could not be turned into a search pattern** (a table read as one very long sentence); that document is skipped for A9 and counted.

- **D8. The always-"no gap" comparison was added to B3 after its first run.** The committed figure (within one step) is reported unchanged and beside it; the added columns are marked as added. Alternative: report only the committed figure; not taken, because it would read as agreement when it is not.
- **D9. The sentence-role set is used in its release with numbers replaced by "@"**, because that release ships as a zip file and the other needs a 7z tool this machine lacks. Alternative: the 20,000-abstract subset with numbers kept; not taken, since the brief names the 200,000 set.

- **D10. The reference lookup is partial, in a fixed order.** Crossref's open service answered "too many requests" to three lookups at once and takes about seven seconds for one title query; OpenAlex allows about a hundred searches a day without a key, and a key needs an email address, which this session does not send to an outside service. So one lookup runs at a time, entries with a DOI first, then one entry in turn from each of four lists in hash order (entries a key claim links to; the 1,500-entry sample of firm-report entries; entries any other statement links to; entries Track A's added markers point at). Whatever is reached by the end of the run is what Track F reports, with the number tried beside every figure. Alternative: wait for the whole queue (about twelve hours); left for a later run, which the resolver resumes where it stopped.
- **D11. Open-access full texts are read only where the license allows it.** Of the full texts fetched for Track B, some state a non-commercial license or point at a publisher's own terms. As with SciFact (D3) these are set aside: read are the articles under Creative Commons BY, BY-SA, BY-ND or CC0, and those with no license element (treated as the research repo treats a source with no license: read locally, never redistributed). Alternative: read all of them as private measurement; left for Kyle with D3.
- **D12. F5's threshold has two readings.** "Paired against unpaired" on SPICED's test part is read first as each test pair against a seeded re-pairing of the same sentences (the lower threshold, so fewer citations are said not to address their claim), and second as the pairs people rated 3 or more against those rated under 3. The first is primary because it claims less.

- **D13. Kyle accepted the memo (Dec. 23, 2026, in his words: "Accept the memo").** It is read as accepting the memo's main line and its four further answers: ship no verdict and show each claim with what stands behind it and what the report discloses; retire the lanes; leave the steps in `docs/gap-score/PART_G.md` unrun; no aggregator; the hedge-aware claim scale. Alternative reading: the main line only, since that is what the closing question asked; the wider reading was taken because he named the memo and each of the four answers follows from the same evidence. Nothing is built by this decision. `main` (at `1de1d0c`) already leads the brief with the gap, so the site shows a verdict until a change set removes it; that change set is not started.

- **D14. Kyle asked for the open decisions to be made and acted on (Dec. 23, 2026: "make executive decisions and execute and commit and push").** The eighteen were decided, each with its alternative, in `docs/no-verdict.md` on the new branch `no-verdict` (cut from `main`, pushed at `ff79d28`). What was done: the brief's top has no score, box, mark, furthest claim or count sentence; a new section lists what the report says about its own work (the eight items of Track E, never summed); each key claim's gap stands alone, on the hedge-aware scale; the lanes are retired (tag `claim-lanes-retired`, pushed); the tag `pre-measurement-validity` is pushed. `npm run check` passes on that branch with Fixture C's brief re-recorded. What was not done, on purpose: no merge to `main` (it deploys the public site; that waits for Kyle's word), and The List's page is unchanged (its own change set). The license questions were each decided toward the use that claims less: nothing set aside was opened. Alternative for the whole: wait for Kyle on each item; he asked not to be waited on.

- **D15. `no-verdict` merged to `main` and deployed (Dec. 23, 2026, on Kyle's word: "Merge and deploy").** A fast-forward from `1de1d0c` to `ff79d28`, pushed; the Pages run for `ff79d28` finished and GitHub records the deployment as a success. The live page could not be loaded from this machine to look at it: the network here answers for `evidencehedge.org` with a certificate the machine does not trust, as it has before. So the deploy is confirmed by GitHub's record and by the local build of the same commit, not by sight of the live site. The List's change set runs in its own session.

- **D16. The List without the gap is merged to `main` and deployed (Dec. 23, 2026, on Kyle's word: "Merge and deploy").** The change set was built in its own session on branch `no-verdict-list` (record in `docs/no-verdict.md`, section "The List"). That session made the fast-forward to `af5a369` and pushed it; when this session went to do the same, `main` was already there, so nothing was pushed twice. Checked here: `npm run check` on that tree passes (1,183 lines pass, none fail), the Pages run for `af5a369` finished, and GitHub records the deployment as a success. As with D15, the live page could not be loaded from this machine. A new entry on The List still sends the furthest key claim's distance, unshown, because the table refuses an entry with neither a score nor a gap; changing that needs a change to the table, which is Kyle's to make.

- **D17. The live site was looked at on Dec. 24, 2026**, when it loaded from this machine. Its bundle is the `af5a369` build. The List shows five columns, 1,809 reports, no gap filter and no "Earlier build" mark, and an address from before with `gap=` loads every report. The Method page says the brief gives no verdict. A sample report run through the live brief shows the fixed headline, no mark or box, the eight items, and each key claim's line. Seen there and not yet changed: the eight-item reader quoted a one-word heading ("Methodology") as the sentence that says how the work was done, and for "what was asked" it quoted the first sentence with "questionnaire" in it, not the later one that states the question.

- **D18. The quote under each of the eight items no longer takes a heading (Dec. 24, 2026, on Kyle's word: "Fix it on a branch", then "Merge and deploy").** Branch `own-work-quote`, merged to `main` and deployed at `4ab4464`. An item quotes the first match that is a sentence; when a heading is all that matched, the brief shows it under "Named in a heading only:". Seen on the live site: the same sample report now quotes the sentence under "Methodology". Left as it was: which sentence is quoted when several match (D17's second point). Record: `docs/no-verdict.md` on `main`.

- **D19. The score is back on The List, and every unmerged branch is merged or retired (Dec. 24, 2026, on Kyle's word).** On seeing the live List with no reading of any report, Kyle would not have it: a list of firms' reports with a link to each is marketing for the firms. The 0–10 score the corpus audit gave each of the 1,809 entries was still in the table, and The List shows it again (branch `list-score`, live at `6559cae`; record in `docs/no-verdict.md`, "The score on The List"). This reverses the List half of D14's first item and leaves the brief as it was: no verdict. The page and Method state this battery's finding that the score rose in 74% of documents when citation marks were added. He then asked that anything unmerged be merged and the rest retired. This record, `docs/validity/` and `checks/reports/validity/`, moves to `main` with that pass, and this branch ends at tag `validity-battery-final`: its harness (`checks/validity/`) reads the lane code that was retired, so it stays at the tag. The full list of what was merged and what was retired is `docs/retired.md` on `main`. From here this log is kept on `main`.

## Problems met and what was done

- The eCFR refuses requests that do not accept compression; fetched again with compression allowed.
- Europe PMC's full-text service answered "server error" to every request from about 00:40 on Dec. 23. The fetch now tries it once and then takes the same article from NCBI's PMC, which serves full text where the publisher allows it; which source served each article is counted.
- PubMed id searches take about ten seconds per month slice; the six designs run as six processes, well under the three-requests-per-second limit.
- The full-text fetch ran at about 14 articles a minute as one job; it was restarted as six jobs, one per design, each writing its own count file.
- Two of Track E's eight shards stopped on a table read as one very long sentence that cannot be turned into a search pattern (the same cause as D7). The runner now counts that document's deletion test as not located, and the two shards were run again.
- Track E's detector of method sentences (trained on the sentence-role set) marked two or more sentences in 98% of firm reports, so it could not tell a report that states a method from one that does not. It is recorded as a failed instrument. Second readings (a threshold at 0.99 precision, and a count from two separate finders) were committed before they ran.
- Crossref's open service answered "too many requests" to three lookups at once, and one title query takes about seven seconds. The lookup ran one at a time in a fixed order and was stopped at 886 of 5,927 queued entries when every other track was done (decision D10). OpenAlex allows about a hundred searches a day without a key, and a key needs an email address, which this session does not send to outside services.
- The Federal Trade Commission's site answered "not found" to scripted requests for its health products guidance. The Internet Archive's copy of the Commission's own address was used and is pinned by hash.
- RIGOURATE's repository held one 87-byte readme at each of three checks (the last at the sweep, Dec. 23). Track D2 did not run.
- The script that writes the lock file's new section first rewrote the whole of `artifacts.lock.json` in a different layout. The file was restored from git and the script changed to insert its own section and touch nothing else.
- The scorecard was not updated as Tracks B, C and D finished, as the brief asks. It was filled in one pass after Track E and kept current from then on.
- A helper's export script imported the engine from a wrong path and stopped at once; the path was fixed and the export run again.
- The Track F report had one figure written under a name already in use, so the second overwrote the first, and its "holds up" test read firm-report pairs only. Both were fixed before the final pass; the test now reads all pairs on both claim scales, the reading that claims less.
- The Track H table first gave the softer rewrites as one figure. Over half of those rewrites change advice wording, which a strength reader has no label for; the table now splits them.
- The session log used a verb the brief bars, once. It was replaced, and the documents were searched for it before the last commit.
- `npm run check` writes two report files named for the commit (`checks/reports/links-*.json`, `records-*.json`). This session's two were deleted and not committed.
- While building the no-verdict brief (decision D14) the new reader was first written to `src/engine/disclosure.js`, a file that already exists and reads something else (a stated absence of evidence in one claim). The build failed at once; the file was restored from git unchanged and the new reader was written as `src/engine/ownWork.js`. Nothing was committed in between.

## The sweep

Each thing set aside got a second attempt after the last track:

- Track D2: RIGOURATE checked again; still not released.
- Track F: the reference lookup ran until every other track was done and was then stopped at 886 entries; the Track F figures were computed again on all 886.
- Track B: the full-text fetch finished for all six designs (the Europe PMC failure was answered by taking the same articles from NCBI).
- Not attempted again, because the obstacle is a license and not a host: SciFact (D3), the Peters and Chin-Yee data on OSF (no license stated; not opened), the Advertising Standards Authority's rulings (no reuse license stated), and the 305 full texts under non-commercial or publisher terms (D11).
