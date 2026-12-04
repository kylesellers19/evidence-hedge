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

### To run the anchor queries later

In the research worktree, with the key in `work/propagation/secrets.env`:

    PYTHONPATH=. envs/propagation/.venv/bin/python -m propagation.gate1 \
      --manifest data/propagation/record_c11m_manifest.csv --tag record-c11ma \
      --today 2026-11-27 --mediacloud --mediacloud-collections 34412234,38379429

Everything already fetched replays from cache; only the 1,385 anchor queries go out.
Write predictions for the new tag first.
