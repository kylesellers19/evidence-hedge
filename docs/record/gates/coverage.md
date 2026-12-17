# Gate: news coverage and claims repeated in it

Status: **too few** for all 18 organizations: no independent article was found for any
of the 32 window reports, in CC-NEWS, in Media Cloud's United States collections (report
titles only) or in GDELT (the Global Database of Events, Language and Tone) for recent
reports. No L1 or L2 link has a gold label; the propagation precision gate needs 60
labeled links per tier with a Wilson lower bound of 0.90.

## Where coverage comes from

The propagation engine, unchanged (research repo `propagation/`): Part A registry and
anchors, Part C discovery (Infini-News over CC-NEWS; GDELT DOC 2.0 for reports in its
three-month window; Media Cloud since 2026-12-04, see below), Part D ingestion and MinHash
syndication groups, Part E document links (L1, L2, L3, X). The Record counts L1 and L2
only, one per syndication group.

The map's 30 documents dated in the reporting window by the Record's date rule were run
through Gate 1 as `record-c11`, with predictions written first
(`reports/propagation/predictions.md`, R1 to R6). Two window documents dated only by
their file's creation date were not in that run; `record-c11m` added them (below).

## Parts F and G on the pilot reports

Run on the propagation session's Gate 1 pilot (8 reports), whose only links are 5 L1
articles (`reports/record/pickups-G1-pilot.json`):

| | Count |
|---|---|
| Claims picked up (M1 or M2), one per claim per independent article | 4, all M1 (near-verbatim) |
| Kept intact (figures, hedges, causal strength unchanged) | 3 |
| Repeated with a stronger causal claim than the report made | 1 |
| Only M3 (high similarity, no anchor; never a pickup) | 1 |

All four come from one report (two articles that linked to its PDF). Far too few to
estimate any rate; they show the matcher and the fidelity checks run end to end on real
articles.

## Capture-recapture

Needs at least two discovery sources that each found some of the same independent
articles. Two sources now have results for the same reports (Infini-News and Media
Cloud), but neither found an independent article, so there is no capture history to
model. Stated on the page.

## Results for the map (`record-c11`)

Run 02:25 to 09:35 on research branch `record` (propagation code at a92fd88 plus the
GDELT spacing fixes and the manifest fix 4144ae6), linking rules **E2**: the rules of the
propagation session's first pilot run (`pilot`); its widened run (`pilot-w`) used E3. The
manifest was written by an offline replay from cache (the live run crashed on the last
line, the manifest's index-version list; fixed by 4144ae6).

| | Count |
|---|---|
| Reports | 30 |
| Discovery queries | 2,074 |
| Candidates | 754, for 23 reports |
| Article texts the engine read | 547 |
| L1 links | 7, for 2 reports |
| L2, L3 | 0, 0 |
| X | 489: edition_anchor 323, undated 137, edition_title 20, upstream 8, predates 1 |
| none | 258 |

**All 7 L1 links are the firms speaking, not being heard.** Three of one firm's press
releases on wire services and two copies of one of them, and another firm's release and
its own web page. The Record counts an article as coverage only when it is independent:
not the firm's own release (Part B), not a wire copy of one (same syndication group), not
a page on the firm's own site. **Independent articles: 0.** Coverage share, coverage minus
contribution, and both pickup rows are "too few to estimate"; the figure says it has
nothing to plot. Claim matching ran and had nothing to match.

## Predictions (written before discovery)

| # | Prediction | Result |
|---|---|---|
| R1 | Infini-News yields a candidate for at most half of the 30 reports | **Miss**: 23 of 30 |
| R2 | No L2 link for any report | Hit |
| R3 | At most 3 L1 links across all 30, each a hyperlink or firm and title | **Miss on count**: 7, each by firm and title |
| R4 | Firm queries for Autodesk, Trimble, Arup and Bentley Systems too broad to resolve | **Miss**: with the cap at 250,000 every firm query resolved (Autodesk 242,081 occurrences) |
| R5 | Reports dated after April 2026 get no Infini-News candidate | **Miss**: one got 3 (earlier articles matching its phrases) |
| R6 | Every L3 candidate comes from a rare phrase | Hit, vacuously: no L3 |

Nothing was changed because of a miss.

## Media Cloud titles and the two added reports (`record-c11m`, 2026-12-04)

Run on research branch `record` at c0f48d4: the same code and linking rules (E2) as
`record-c11`, 32 reports (the 30 above plus the two window documents dated by their
file's creation date), run end date 2026-11-27. Infini-News and GDELT results for the 30
replayed from cache; the two added reports were searched live. Predictions R7 to R12
were written first.

Two things differ from a full engine run, both stated before any result:

- **Title queries only.** Media Cloud ran the 78 queries that pair a firm's names with a
  report's title (`--mediacloud-kinds title`). The engine's 1,385 anchor queries (a
  firm's names and one figure each) were not run: at Media Cloud's 2 requests a minute
  they take about 11.5 hours and a third of the key's 4,000 requests a week. That is
  Kyle's to spend. An L2 link (the firm and a distinctive figure) can therefore still
  be missing from Media Cloud.
- **Collections.** Media Cloud answers 422 unless a query names a collection or a
  source, so "search everything" cannot be run. The run names the two collections the
  engine's own note proposed, found in Media Cloud's directory by name: United States -
  National (34412234, 246 sources) and United States - State & Local (38379429, 9,035
  sources). PROVISIONAL; the engine's `MEDIACLOUD_COLLECTIONS` stays empty. The
  amendment to the predictions is dated and was written before any story came back.

| | `record-c11` | `record-c11m` |
|---|---|---|
| Reports | 30 | 32 |
| Discovery queries | 2,074 | 2,162 (78 of them Media Cloud, 6 GDELT) |
| Media Cloud stories returned | — | 40, for 6 reports |
| Candidates | 754, for 23 reports | 786, for 24 reports |
| Article texts the engine read | 547 | 563 |
| L1 links | 7, for 2 reports | 10, for 3 reports |
| L2, L3 | 0, 0 | 0, 0 |
| Independent articles | 0 | 0 |

Media Cloud's 34 candidates: 24 name another edition's title (X), 7 match nothing, 3
link at L1. Three of the 34 were also found by Infini-News. The two added reports got
one candidate between them (X) and no link.

**The three new L1 links are press releases too.** All three are PR Newswire releases
republished by news sites: one in a financial news site's press-release section, two in
local news sites' press-release feeds (two of the three are copies of one release). Two
of the releases are mainly about something else (an appointment, an acquisition) and
name the report in passing. The wire originals were not among the candidates, so Part B
(which reads wire hosts) and the syndication groups could not tie the copies to a
release, and the rule as coded counted them as 2 independent articles.

### The rule that changed, and why it is not a moved threshold

The independence definition already said a firm's release and its copies are the firm
speaking. The code could only see a release on a wire service's own host, or a copy
grouped with one. Added after reading the three links (`record/coverage.py`,
`RELEASE_TEXT` and `RELEASE_PATH`, both PROVISIONAL in the ratification table): an
article is a press release, and not coverage, when it is on a wire service's host, when
its text has a wire service's dateline (PR Newswire, GlobeNewswire, Business Wire, EIN
Presswire, Accesswire, Newsfile, PRWeb, CNW), or when its address is in a site's
press-release section.

- It can only lower a count, and no gate passes because of it: coverage was "too few"
  before the run and is "too few" after.
- Tested on real linked articles: it sets aside 9 of this run's 10 L1 links (the tenth
  is a firm's own page) and none of the 7 news and trade articles the propagation
  pilot linked.
- 72 of the 563 article texts the engine read for this run have a release marker.

### Predictions R7 to R12

| # | Prediction | Result |
|---|---|---|
| R7 | Media Cloud's title queries return a story for at most 8 of the 32 reports | Hit: 6 |
| R8 | At most 5 independent articles across all 32 | Hit: 0 (2 before the release rule, both releases) |
| R9 | More than half of the L1 links Media Cloud adds are the firms' own releases or copies | Hit: 3 of 3 |
| R10 | At most 2 articles are found by both Media Cloud and Infini-News | **Miss on count**: 3 candidates were found by both. None is an independent article, so capture-recapture still has nothing to work with |
| R11 | The two added reports get no L1 or L2 link from Infini-News | Hit |
| R12 | No L2 link for any report | Hit |

Nothing was changed because of a miss. The release rule was changed because of what the
links were, as said above.

### Replay

`gate1 --offline --tag record-c11m-replay` with the same arguments rebuilds the run from
cache; see `SESSION_LOG.md` for the table hashes.

## Media Cloud figure queries (`record-c11ma`, `record-c11mb-live`, 2026-12-04 to 06)

Kyle approved the search on 2026-12-04 ("Yes, run it"): the engine's 1,385 anchor queries
for the map's 32 window reports, a firm's names and one of its report's figures each, in
the same two Media Cloud collections. Predictions R13 to R20 and two stop rules were
written and pushed before the first query (research `reports/propagation/predictions.md`).

**The result in one line: no independent article is counted, and coverage stays "too
few".** The search found 29,133 articles that nothing else had found; 17,920 could be
read; the rules tied 7 to a report, each on a number alone; none is counted until Kyle
has checked them.

### What the plan showed before any query

- 1,024 of the 1,385 queries are for the 20 reports with no agreed publication date. The
  linking rules cannot link an article to such a report on a figure alone (an L2 or L3
  result becomes X, undated), so for those reports the search could only add an article
  that names the report's title or links to it. 361 queries are for the 12 dated reports.
- A query for a count drops the count's noun, so two figures with the same number and
  different nouns send the same search: the 1,385 queries are 1,213 requests. A firm's
  name and a bare number is a broad search. That is the engine's query form, left as it
  was and logged for the propagation engine.

### The search

| | |
|---|---|
| Queries | 1,385 (1,213 requests, 30% of the key's weekly 4,000) |
| Queries that returned a story | 1,140 |
| Queries cut off at 1,000 stories | 84 |
| Stories returned | 241,617 |
| Candidates (a report and an article) that only figure queries found | 47,110, for 30 reports |
| Different articles among them | 29,133 |

Set before the run: one request per query (up to 1,000 stories, earliest first); stop if
more than half of the first 200 figure queries fill their page (S1; it did not trigger:
84 of 1,385); read at most 3,000 of the articles that only figure queries found, ranked,
and record the rest as found and not read (S2).

### Reading every found article

At 80% of the search Kyle was shown the counts and that S2's ranking was a poor rule
(the articles that match the most figures are mostly stock-market pages that list a firm
beside many percentages), and decided on 2026-12-05: "Yes, read all". Predictions R21 to
R25 were written before any of these articles was read.

- **Archive lookups.** The engine looked up the earliest Wayback Machine copy for every
  article, five seconds apart: 40 hours for 29,000 articles. Before reading, this was
  changed to a lookup only when the live page fails, and for every linked article
  (`--archive-lookup`). For a page fetched live the lookup never fed a link decision. An
  offline replay of `record-c11m` with the changed code rebuilds its seven tables byte
  for byte.
- **The page fetch.** 29,865 addresses, 24 workers, a site to one worker, so no site got
  more than one request a second (research `propagation/prefetch.py`). 18,499 answered;
  11,366 did not: 5,972 refused (403), 2,586 rate limited (429), 1,694 not found, 781 no
  answer, the rest other codes. 3,758 of the failures are on two stock-market sites.
- **The Wayback stage did not run.** Reading archived copies of the 11,366 failed pages
  was refused by the session's permission check as unauthorized access (most of those
  pages had refused the fetch). It was not retried or worked around. Kyle decided on
  2026-12-17: leave them unread. The stage will not run.
- **So the reading is `record-c11mb-live`** (`--archive-lookup never`): every page that
  answered is read, and a page that failed is recorded as unavailable. Of the 29,133
  figure-only articles, 17,920 were read (4,377 of them only in part, behind a paywall)
  and 11,213 were not.

### What the rules did with the 47,110 candidates

| Outcome | Candidates |
|---|---|
| Text unavailable | 21,714 |
| Read; the figure is not the report's (no title, no anchor) | 14,909 |
| X: the article is older than the report | 4,194 |
| X: the figure is shared with another report of the same firm | 3,663 |
| The firm is named, but not near the figure | 1,692 |
| X: the report is undated | 925 |
| X: the figure is one the report cites from elsewhere | 6 |
| L3: the figure, and the firm is never named | 5 |
| L2: the figure, with the firm named near it | 2 |
| L1 | 0 |

**The seven links, as read.** The two at L2 are a newspaper's business story and a
political column; each names the firm and holds one of the report's numbers (a
percentage, a dollar amount) about something else. The five at L3 are three shopping
lists, a product roundup and a science feature, each holding the phrase "100 times".
None is about the report.

**Why they are not counted.** Under the rule as written (L1 or L2, independent) the two
L2 links are 2 independent articles for one organization. They are held out of the page,
and the page says so, for two reasons:

1. That reading above is this session's, and a language model's reading is not allowed
   to decide anything here. The seven links are on a labeling sheet for Kyle (research
   `data/record/labeling/figure-links-record-c11mb-live.csv`).
2. A figure query finds an article because it names the firm and holds one of the
   report's numbers. An L2 link then rests on that same number near the firm's name. The
   evidence for the link is the condition of the search, so the link adds nothing to the
   search that found the article. Whether a figure-only candidate may link on its figure
   is a linking-rule question for Kyle and the propagation engine (it bears on rules E3).

Nothing in `record.json` moved except the wording of the "News links" check: coverage is
still read from `record-c11m` (`--coverage-tag record-c11m --figure-search-tag
record-c11mb-live`), every organization is still "too few", and no threshold was moved.

### The capped pass, as set before the search (`record-c11ma`)

Rebuilt offline from the same cache, with the cap and the ranking set before the search
and the same archive rule as the pass above, so the result of the rule set in advance is
on record. The ranking admitted 3,000 articles (and 9 more that another route had also
found); 1,765 of them could be read. The rules tied none of them to a report (1,377
candidates X, the rest no link), and 39,984 candidates were recorded as found and not
read. Under the rule set in advance the answer is the one from before the search: no
independent article. The ranking was a poor one, as Kyle was told before he decided: the
articles that match the most figures are local news sites' feeds, a stock-market site
and sports pages.

### Predictions R13 to R25

| # | Prediction | Result |
|---|---|---|
| R13 | More than half of the 933 percentage queries return a story; fewer than a quarter of the 452 other queries do | **Half a miss**: 815 of 933 percentage queries (hit); 325 of the 452 others, 72% (miss) |
| R14 | Every query for the two firms whose names are also common words (29) fills its page; at most 70 of the other 1,356 do | **Miss**: 12 of the 29; 72 of the others |
| R15 | The figure queries find more than 3,000 candidates that nothing else found, so S2's cap applies | Hit: 47,110 candidates, 29,133 articles |
| R16, R21 | At most 3 independent articles across the 32 reports | Hit by the rule as written (2); 0 counted, see above |
| R17, R25 | No L2 or L3 link for the 20 undated reports; at most 5 L2 links for the 12 dated ones | Hit: 0, and 2 |
| R18, R22 | At least 95% (97% for the full read) of the figure-only candidates link X or not at all | Hit: 47,103 of 47,110 |
| R19 | At most 10 of the figure queries' stories were already candidates in `record-c11m` | **Miss**: 16 |
| R20 | The search sends 1,385 requests, one per query | **Miss, on the low side**: 1,213 (noted after ten queries) |
| R23 | No independent article on the two sites with the most found articles (two stock-market sites) | Hit, with little read: 3,758 of their pages could not be fetched |
| R24 | At least a quarter of the articles cannot be fetched live | Hit: 38.1% |

R21 to R25 were to be judged on a run with the archived copies. By Kyle's decision that
run will not be made, so they stand as reported on the pages that answered, with 11,213
articles unread. Nothing
was changed because of a miss.

### Run parameters, all PROVISIONAL

| Parameter | Value | Set |
|---|---|---|
| Media Cloud collections | United States - National (34412234), United States - State & Local (38379429) | before `record-c11m` |
| Requests per query | 1 (up to 1,000 stories, earliest first) | before the search |
| S1 | stop if more than half of the first 200 figure queries fill their page | before the search |
| S2, `MEDIACLOUD_ANCHOR_READ_CAP` | 3,000 articles, ranked: most different figures of the same report, then the smallest query, then the address | before the search; set aside by Kyle's "read all" |
| Archive lookup | only when the live page fails, and for linked articles; never, in the pass that was run | before reading |
| Page fetch | 24 workers, a site to one worker; after 5 failures in a row with no answer, a site's other pages get one attempt of 15 seconds | during the fetch, before reading |
| Engine batch | 400 texts per harness process (memory only; a text's result is the same alone as in a batch) | after the first linking try ran out of memory |

### Open, for Kyle

1. The seven links on the labeling sheet.
2. Whether an article that only a figure query found may link on that figure.
3. Dating the 20 undated reports. 925 candidates matched a figure of an undated report
   and were set to X for that reason alone; with every page already in the cache,
   linking again after a change to the date rule takes about half an hour.
4. The engine's query form: a count without its noun, and a firm whose name is a common
   word, make broad searches.

Decided: the 11,213 articles that could not be fetched stay unread (Kyle, 2026-12-17).
The page already says the rest "were refused, gone or gave no answer", so nothing on it
changes.

### Commands

In the research worktree (`record` at the commit named in `SESSION_LOG.md`):

    # the search (1,213 requests; pauses after 700 and resumes from the cache)
    PYTHONPATH=. envs/propagation/.venv/bin/python -m propagation.gate1 \
      --manifest data/propagation/record_c11m_manifest.csv --tag record-c11ma \
      --today 2026-11-27 --mediacloud --mediacloud-collections 34412234,38379429 \
      --mediacloud-max-pages 1 --mediacloud-max-live 700 --anchor-read-cap 3000 --discovery-only
    # the page fetch, then the pass over the pages that answered
    PYTHONPATH=. envs/propagation/.venv/bin/python -m propagation.prefetch live record-c11mb --workers 24
    PYTHONPATH=. envs/propagation/.venv/bin/python -m propagation.gate1 \
      --manifest data/propagation/record_c11m_manifest.csv --tag record-c11mb-live \
      --today 2026-11-27 --mediacloud --mediacloud-collections 34412234,38379429 \
      --mediacloud-max-pages 1 --archive-lookup never
    # the export
    PYTHONPATH=. envs/record/.venv/bin/python -m record.export --app <this checkout> \
      --coverage-tag record-c11m --figure-search-tag record-c11mb-live
