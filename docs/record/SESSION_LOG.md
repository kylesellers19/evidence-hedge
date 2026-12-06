# The Record: session log and summary

Session of 2026-11-27, 01:09 to 09:55 EST, unattended, and a continuation on 2026-12-03
and 04 (Kyle: "continue"). Spec: "Evidence Hedge: build The Record, unattended" (pasted by
Kyle). If context is compacted, reread this file first.

## Summary

**Shipped and live** at https://evidencehedge.org/record (first on 2026-11-27, main 80bfd17
and 9bde978; the continuation's deploy is in "Continuation" below). The page maps one question, digital tools and data
in how places are designed, built and run, from 86 corpus documents by 25
organizations, and measures the 18 with documents in the reporting window
(2023-01-01 to 2026-11-26). Every organization is unnamed (Organization 1 to 18) and
every figure is provisional.

| Part | State |
|---|---|
| Inventory | `INVENTORY.md` |
| Map (research `record/`) | Built, map 19ad617a8af2: 20,148 engine claims, 19 sub-questions, dates with sources, designs, stated sample sizes |
| New findings (anchors + SPICED) | 3,738 findings judged, 3,529 new; ranks robust to the thresholds, levels not |
| References (GROBID) | 731 entries parsed, none resolve to a map document; 12 text citations, all self-citations |
| News coverage (propagation Gate 1) | `record-c11` (30 reports, CC-NEWS and GDELT) and `record-c11m` (all 32, plus Media Cloud title queries): 2,162 queries, 786 candidates, 10 L1 links, all press releases, copies of them or a firm's own page; **0 independent articles**; predictions R1 to R6: 2 hit, 4 miss; R7 to R12: 5 hit, 1 miss |
| Parts F and G | Built; run on the propagation pilot's 5 L1 links: 4 pickups, 3 intact, 1 causal upgrade; nothing to match for the map |
| Measures and models | All nine measure rows; pooled rates; shares; staying power; open ground; "first" claims. Since 2026-12-03 every share and rate interval resamples whole documents (model version 0.2) |
| Research analyses | Half-life (Kaplan-Meier, Cox) run; citation-network methods too few; overreach plan written first, too few |
| AI assistant comparison | Harness and 50 questions built; **not run**: no assistant key configured |
| Page | Statement table, figure (waits for coverage), switch with four views, light and dark, 360 px up |
| Checks | `npm run check` (32 scripts on 2026-12-04) pass; `checks/record-browser.mjs` passes at 1440, 1024, 768, 390 px, light and dark, locally and live; `checks/site-smoke.mjs` live |
| Replay | Offline rebuild of map, analyses and export byte-identical; cold recompute of embeddings byte-identical |
| Reviews | `reviews/1-design-lead.md`, `2-three-users.md`, `3-adversarial-data-scientist.md` |

## What is provisional, and why

Every figure: no input has a gold label yet.

- The question cluster and the sub-questions were chosen by rules (embeddings, k-means,
  silhouette); the first cluster rule picked a leftover bin and was amended before any
  measure (`gates/map.md`).
- New-or-earlier decisions, designs, sample sizes and "first" verdicts are rules and a
  matcher, not yet checked by a person (`gates/novelty.md`).
- Citations rest on GROBID and title matching (`gates/citations.md`).
- Coverage rests on propagation links whose precision gate (60 labels per tier, Wilson
  lower bound 0.90) cannot yet be measured (`gates/coverage.md`).

## Gates

| Gate | Status | Report |
|---|---|---|
| Map: question and sub-questions | Provisional | `gates/map.md` |
| Dates | Provisional (60 collection records, 13 stated, 13 PDF creation dates) | `gates/map.md` |
| Designs and sample sizes | Provisional | sheet |
| New or made earlier | Provisional | `gates/novelty.md` |
| Citations | Provisional for the two rates (0 everywhere); too few for every network method | `gates/citations.md` |
| News links | Too few: 0 independent articles for all 18 organizations (none pending since `record-c11m`) | `gates/coverage.md` |
| Claims repeated in articles | Too few for the map; ran on the pilot | `gates/coverage.md` |
| Is overreach rewarded | Too few (needs 60 repeated claims in 20 reports; has 0) | `analysis_plan.md` |
| Assistant comparison | Not run (no keys) | `method.md` §11 |
| Naming organizations | Not passed: Kyle decides | — |

## Ratification tables

- The Record: `gates/ratification.md`, 44 constants, all PROVISIONAL, generated from
  `record/config.py` and the modules that register constants (42 until 2026-12-04, when
  `RELEASE_TEXT` and `RELEASE_PATH` were added; see `gates/coverage.md`).
- Changed after a first look at the data, before any organization was measured, each
  logged with its reason: `CLUSTER_MIN_SILHOUETTE`, `NEW_CLAIM_FUNCTIONS` and
  `NEW_ANCHORED`, `REFERENCE_LINE`. Changed at review: `SUBQ_MIN_SHARE`, label words of
  three letters or more, `OPEN_FORMS` (whole-word demand counts). Set before values:
  `RESONANCE_WINDOW` 5.
- Propagation constants the Record reuses: research `reports/propagation/gate1-pilot.md`.

## Labeling sheets waiting for Kyle

Research repo, gitignored `data/record/labeling/` (they hold claim text):

- `designs-19ad617a8af2.csv`: 86 documents, design, sample size with a short excerpt, and
  whether each belongs on the question.
- `subq-19ad617a8af2.csv`: 12 claims from each of 19 sub-questions; confirm and relabel.
- `newness-19ad617a8af2.csv`: 150 decisions (75 new, 75 made earlier), both claims side
  by side.
- `first-19ad617a8af2.csv`: every window claim with "first", and whether the check took it.
- The question's wording ("What are digital tools and data changing in how places are
  designed, built and run?") is proposed; reword freely.
- Older builds' sheets are in `labeling/superseded/`.
- The propagation pilot's own sheet (`data/propagation/labeling/doclinks-pilot.csv`)
  gates every coverage figure.

## Open items from the reviews

1. **Naming.** A communications lead cannot find their own organization and a journalist
   cannot check a claim while names and text are withheld. Kyle decides.
2. **The corpus.** It holds only what firms post on their own sites. The map's documents
   cite a literature entirely outside it (no overlap in 485 cited earlier works). Widening
   to consultancies, vendors' analysts, associations and journals would improve every
   number.
3. **Open ground's demand words.** Common label words ("net", "score", "awarded") count
   unrelated news, so boilerplate sub-questions lead the demand gap. Using only multi-word
   terms, or Kyle's labels, would fix it; left as written rather than tuned after seeing
   results.
4. **Typefaces and dark mode.** The Record uses IBM Plex and Newsreader and follows dark
   mode; the rest of the site uses Source Serif 4 and Libre Franklin and stays light.
5. **Two "Method"s.** The masthead's Method page and the Record's Method view share a
   word; the view now says which is which.
6. **Rates vs shares.** New-finding rates reorder when standardized to one sub-question
   mix (9 of 45 pairs); the page compares shares.
7. **Volume.** New findings weight long, figure-dense reports.
8. **Pooled shares' intervals** treated findings as independent. *Fixed 2026-12-03:* share
   and rate intervals resample documents (`method.md` §1 and §2). Pickup rates are not yet
   reweighted; there are no pickups.
9. **Small coverage totals.** If a later search finds a handful of independent articles,
   the share's prior (half an article for each of 18 organizations) will weigh more than
   the articles: 4 of 7 articles would read as about 27%, with an interval near 1% to 64%.
   The interval says so, but the value will look odd beside its basis. Kyle may want a
   minimum number of articles before any share is shown.
10. **Media Cloud's anchor queries** (1,385; about 11.5 hours and a third of the key's
    weekly quota) were not run. The command is in `gates/coverage.md`.
11. **Media Cloud's collections** are the two the engine's note proposed, never ratified.

## Coverage for the map (done 09:35 to 09:55)

- `record-c11` crashed on its last line (the manifest's index-version list); the
  propagation session's fix 4144ae6 was cherry-picked and the run replayed offline to
  write the manifest. Linking rules E2 (the first pilot's); the widened pilot used E3.
- All 7 L1 links were the firms speaking: press releases, wire copies of them, a firm's
  own page. Independent coverage counts none of these (`record/coverage.py`), so coverage
  is too few to estimate and the figure says it has nothing to plot.
- To refresh coverage later: `PYTHONPATH=. envs/record/.venv/bin/python -m record.export
  --app "<app worktree>" --coverage-tag <tag>` in the research worktree, then
  `npm run check:record`, build, browser check, fast-forward main.
- Widening coverage needs sources that hold the trade press: Media Cloud (the propagation
  session now has a client running), or a web search API.

## Continuation, 2026-12-03 and 04

Kyle wrote "continue". Main had moved on by 25 commits (Compare firms, severity levels);
`record` was fast-forwarded to it, and the page and its checks still passed.

- **Intervals resample documents.** Research 7bbafeb and ba24bd3: a Bayesian bootstrap over
  the window's 32 documents inside the Dirichlet posterior (shares) and the beta-binomial
  (rates). No value or field median moved. Share intervals are 2 to 12 times wider (38%:
  36% to 41% before, 14% to 64% now); rate intervals moved a little. Tests in the research
  repo's `record/tests/` run on the built map's own counts. Model version
  EH-Record-Pilot-0.2.
- **Coverage for all 32 window reports, with Media Cloud.** `record-c11m` (research
  219f828, c0f48d4, 1b1b7de): predictions R7 to R12 first; Media Cloud title queries only,
  in its two United States collections. Three new L1 links, all press releases on news
  sites. A press release now never counts as coverage, wherever it is published
  (`RELEASE_TEXT`, `RELEASE_PATH`). 0 independent articles; no organization is pending.
- **Replay.** `record-c11m-replay`, offline from cache, rebuilt all seven tables byte for
  byte (articles 7db14982bc6e, candidates 4c3b540c04f7, discovery_queries e78ff80f3fd8,
  doc_links 653e12b25212, press_releases a3b684692379, report_dates d4465cf32c55,
  coined_terms 4097a375ede0). The export is byte-identical on rerun, and the map's build
  hash recomputes to 19ad617a8af2 with today's code.
- **Project notes.** `CLAUDE.md` now has a note on The Record.
- **Deploy.** App dbb3525 and c45e559 (screens in `screens/dbb3525` and `screens/c45e559`),
  full `npm run check` passing, main fast-forwarded from f53c891 to 17b39c0, Pages run
  47278084488. Live checks pass at four widths, light and dark (`screens/live-17b39c0`);
  the live `record.json` is byte-identical to the repo's; `checks/site-smoke.mjs` passes
  for the rest of the site.

Failed, and what was done:

- The first Media Cloud query returned 422: a query must name a collection or a source.
  The run named the two collections the engine's note proposed; the predictions have a
  dated amendment written before any story came back.
- The first count of independent articles (2) was wrong: both were press releases on news
  sites that the rule could not see. Rule fixed, tested on real articles, logged in
  `gates/coverage.md` as a change made after reading results.
- The research cherry-pick of the propagation session's Media Cloud fix (bc3045b) hit one
  conflict in `gate1.py` (a table-cleanup hunk from a commit this branch does not have);
  this branch's side was kept.

## Media Cloud figure search, 2026-12-04 and 05 (in progress)

Kyle approved the figure-by-figure search ("Yes, run it"): 1,385 Media Cloud queries, a
firm's names and one of its report's figures each, for the map's 32 window reports.

Done:

- Predictions R13 to R20 and two stop rules, written and pushed before any figure query
  (research 9c7bf60, `reports/propagation/predictions.md`, run `record-c11ma`).
- Known from the plan alone: 1,024 of the 1,385 queries are for the 20 reports with no
  agreed publication date. The linking rules cannot link an article to such a report on a
  figure alone, so for them the search can only add an article that links to the report or
  names its title.
- Search code (research 70c467c): one request per query (up to 1,000 stories, earliest
  first); the search stops if more than half of the first 200 figure queries fill their
  page (S1); at most 3,000 articles that only figure queries found are read, ranked, and
  the rest are recorded as found and not read (S2). An offline replay of `record-c11m` with
  the new code rebuilds its seven tables byte for byte.
- Search started 2026-12-04, in two halves of 700 requests, 30 seconds apart. Log:
  research `work/propagation/logs/record-c11ma-discovery.log`.

- The search ended on 2026-12-05 (research `work/propagation/propagation/discovery-record-c11ma.json`):
  1,385 queries, which are 1,213 different searches and 1,213 requests (a count's query
  drops its noun, so "13 indicators" and "13 questions" send the same search); 1,140
  returned a story; 84 were cut off at 1,000 stories; 241,617 stories, which are 47,110
  candidates and 29,133 different articles that nothing else had found. S1 did not trigger.
  The laptop slept overnight with the lid closed, which cost about ten hours.
- Under S2 only 3,000 of those articles would be read. Kyle was shown the counts and that
  S2's ranking was a poor rule (the articles that match the most figures are mostly
  stock-market pages) and decided on 2026-12-05: "Yes, read all".
- Predictions R21 to R25 for the full read, written and pushed before any of those
  articles was read (research 4f14d8e). Run `record-c11mb`: the same search from the
  cache, no reading cap. `record-c11ma` (cap 3,000) is rebuilt from the cache afterwards,
  so the result of the rule set in advance is on record too.
- One change to reading, set before reading: the earliest Wayback Machine copy is looked
  up only for a page that could not be fetched live, and for every linked article
  (`--archive-lookup on-failure`); looking it up for all 29,000, five seconds apart, would
  take 40 hours. An offline replay of `record-c11m` with the changed code rebuilds its
  seven tables byte for byte.
- Pages are fetched first by `propagation/prefetch.py` (research 5a81e50), 24 workers, a
  site to one worker; started 2026-12-05 18:30 UTC. Log: research
  `work/propagation/logs/record-c11mb-prefetch.log`.

- The page fetch ended 2026-12-06 01:04 UTC (six and a half hours): of 29,865 addresses,
  18,499 answered and 11,366 did not (5,972 refused with 403, 2,586 with 429, 1,694 not
  found, 781 no answer; 3,758 of the failures are on two stock-market sites).
- An interim pass, `record-c11mb-live` (`--archive-lookup never`), links the 18,499 pages
  that answered; started 01:15 UTC. Log: research `work/propagation/logs/record-c11mb-live.log`.

Failed, and what was done:

- The Wayback stage (`prefetch archive`, archived copies of the 11,366 failed pages, about
  a day at five seconds apart) was refused by this session's permission check, as
  unauthorized access. It was not retried or worked around. Kyle decides whether and how
  it runs; until then those 11,366 articles are unread, and the coverage gate says so.
- The laptop slept overnight on 2026-12-04 with the lid closed; the search lost ten hours.
- The first page fetch (eight workers) was stopped after ten minutes: most of the time
  went to sites that never answer. Restarted with 24 workers, a site to one worker.

Next:

1. When `record-c11mb-live` ends: check R13 to R25 on it (research predictions.md; the
   script is in this session's scratchpad, `check_predictions.py`, and reads the tables).
2. The capped pass as set before the search, offline: the same command with
   `--tag record-c11ma --anchor-read-cap 3000 --archive-lookup never --offline`. Never run
   two Gate 1 runs at once (the engine bridge's temporary file is shared).
3. Export with `--coverage-tag record-c11mb-live`, run the checks, deploy, verify live, and
   write the results into `gates/coverage.md` and this log.
4. If Kyle allows the Wayback stage: `python -m propagation.prefetch archive record-c11mb --last benzinga.com,marketbeat.com`,
   then Gate 1 with `--tag record-c11mb --archive-lookup on-failure`, then export again.

Interim pass command (research worktree):
`PYTHONPATH=. envs/propagation/.venv/bin/python -m propagation.gate1 --manifest data/propagation/record_c11m_manifest.csv --tag record-c11mb-live --today 2026-11-27 --mediacloud --mediacloud-collections 34412234,38379429 --mediacloud-max-pages 1 --archive-lookup never`

## Session record

Worktrees: app `Evidence Hedge/.claude/worktrees/record` (branch `record`); research
`evidence-hedge-research-record/` (branch `record`, pushed). Baselines: tag
`record-baseline` in both (app aabc47f, research a92fd88). Preview server
`record-preview` (main checkout's `.claude/launch.json`, port 4174).

Times are EST.

- 01:10 Inventory, baseline tags, worktrees.
- 01:20 `envs/record` pinned; models pinned by revision: all-MiniLM-L6-v2 1110a24,
  nli-roberta-base 1be0567 (safetensors only), SPICED c32c33a.
- 01:30 Analysis plan written before any outcome (e11aff5).
- 01:35 Cluster choice; first rule picked a leftover bin; coherence rule added.
- 01:50 Map built; reference lines dropped; findings defined.
- 02:00 Pooled rates fixed (plug-in collapsed on all-zero counts).
- 02:05 Page built (450dfd7) and checked.
- 02:12 First deploy (fc48893), verified live.
- 02:20 Reviews and fixes (map 19ad617a8af2).
- 02:25 `record-c11` started, alone against Infini-News, coordinated with the
  propagation session by message; still running at 06:50.
- 02:35 Ratification table; offline replay byte-identical; cold embeddings identical.
- 02:40 Parts F and G on the pilot.
- 06:45 Open-ground demand recounted for the current labels during Gate 1's GDELT stage;
  second deploy (c08b176), verified live; session summary f4cc21c.
- 09:35 `record-c11` finished; manifest by offline replay; coverage folded in (0
  independent articles); fourth deploy (80bfd17), verified live.
- 2026-12-03 and 04: the continuation above (intervals, `record-c11m`, deploy 17b39c0).

## Failed, and what was done

- `pilot-w` (the propagation session's run) stopped on a GDELT 429; that session fixed the
  spacing; its fixes are on research `record` too.
- `record-c11` stopped once (01:53) on an Infini-News 429 because this session ran
  open-ground counts at the same time; rerun alone from 02:25.
- Open-ground counts, first try: byte substrings ("ai" inside "said"); fixed with
  whole-word forms.
- Killing a queued job by process ID was refused by the permission classifier; stopped
  the task through the tool instead.
- A wait loop matched its own command line and never ended; stopped.
- The propagation spec (`claude/evidence-hedge-propagation-engine-prompt.md`) is not on
  this machine; Parts were read from the code.
