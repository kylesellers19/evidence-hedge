# Brief headline and two checks

Dec. 20, 2026. Branch `brief-headline`, worktree `.claude/worktrees/brief-headline`, off cc9b745 (tag `brief-headline-baseline`). Nothing pushed. One commit per part; Part D's measure and threshold were committed (df16092) before its corpus run.

## Summary

- **Base.** The change set named b89601a. Kyle chose cc9b745 instead: his second decision, made after the change set was written, already counts claims in the headline, the stats row and the box. The roll-up that gives a claim a level (the most serious of its sentences) is kept as PROVISIONAL.
- **Part A.** Done before the branch began. The top line and the box count the same claims, so the two numbers no longer disagree in what they count. The Method page now says why the evidence section's totals run higher. That section still calls sentences "claims" ("34 of 53 claims are stated as fact with nothing cited"). It was left alone because its design brief fixes its dek.
- **Part B.** Three candidate top lines, none live. None restates the box. On the corpus, severity reads the peer papers as more seriously overstated than the firm reports: 87% of papers have a serious claim, against 44% of reports. The "distance" candidate says "three steps" on 56% of documents.
- **Part C.** EXCLUDED_SHARE_PROMINENCE 0.20. Above it the box says what its count leaves out; 118 of 1,850 reports cross it, and 1 of 150 papers.
- **Part D.** 5.8% of key claims leak (439 of 7,569), against CHROME_LEAK_MAX 0.02. **The main-claim constants are not offered for ratification.** The rate is driven by key claims that sit beside removed title lines, captions and author blocks. Narrowed after the run to navigation, calls to action, legal lines and furniture kept as claims, it is 1.9%. That reading came after the run and decides nothing.

## Totals on the brief, before and after

| Document | b89601a (the change set's base) | cc9b745 (Kyle's base) | brief-headline head |
|---|---|---|---|
| Fixture C, top line | 230 of 416 claims say more than their evidence shows (sentences) | 202 of 321 claims say more… (claims) | unchanged: 202 of 321 |
| Fixture C, box | 138 of 340 claims hold | 119 of 321 claims hold | unchanged: 119 of 321 |
| gba-news-2015, top line | 34 of 53 claims say more… (sentences) | 30 of 35 claims say more… (claims) | unchanged: 30 of 35 |
| gba-news-2015, box | 10 of 40 claims hold, 4 not counted on a line below | 5 of 35 claims hold, 4 not counted on a line below | unchanged: 4 of 39 is 10%, under 0.20, so the line stays below |

The evidence section still shows the sentence totals: 219 of 416 on Fixture C, 34 of 53 on gba-news-2015.

## Part A

The top line already counts claims, so the word for the sentence-level unit is needed only where the brief counts sentences. **Proposed: "sentences."** It is already the reader's word, in the evidence section's methods line ("24 more sentences describe its methods") and on the Method page ("counted once however many sentences say it"). "Statements" would add a second word for the same thing.

Under "Claims weighed" on the Method page: "Several sentences can be one claim, since a document often says the same thing more than once; the section 'What each claim stands on' counts every sentence, so its totals run higher."

**Left for Kyle:** the evidence section's dek and its map of parts. Its design brief (`docs/evidence-section.md`) says "The dek and the bar do not change", and `check:evidencesection` holds the dek word for word to the build target. A document signal ("11 of 11 top-tier claims fall short…") also counts sentences. Its file feeds the score, so it was not touched.

## Part B: candidate top lines

The module is `src/components/results/topLineCandidates.js`, and nothing on the page reads it. It rebuilds the claim outcomes with the engine's own `claimEvidence`. `check:topline` holds the rebuilt counts to `summary.claimCounts` field by field, and on the corpus run they matched on all 1,873 documents read and all 150 papers. No candidate shows the number of claims that fail, that hold, or the total. Breadth drops its number when every failing claim is at the top level, which happened on 38 documents.

| Candidate | Emphasis | Fixture C (box "119 of 321 claims hold") | gba-news-2015 (box "5 of 35 claims hold") |
|---|---|---|---|
| breadth | how many fail at the most serious level present | 1 claim goes seriously past its evidence. | No claim goes seriously past its evidence; 5 go moderately past it. |
| worst | the worst claim, quoted, with its level (quotable claims first) | Its worst overstatement is serious: "…" (claim `ea39a0465096`) | Its worst overstatement is moderate: "…" (claim `220cd931a2c3`) |
| distance | how far the furthest claim goes | At worst, a claim goes three steps past what its evidence allows. | At worst, a claim goes three steps past what its evidence allows. |

Quotes are hashed here because document text stays out of the repo; `node checks/top-line.test.mjs --show <id>` prints them.

What the corpus says about each (run bh-D, 1,856 reports with a failing claim, and 150 papers):

- **Severity runs the wrong way.** A serious claim is the top level on 44% of reports and 87% of papers. As a share of failing claims, serious is a median of 0 (mean 1.7%) on reports and 2.8% (mean 7.2%) on papers. Serious needs the document's own result, reading or advice, and papers have more of those. A top line on severity would tell readers that peer-reviewed papers fail worse than firm reports.
- **Distance barely varies.** Three steps is the furthest on 56% of reports and 55% of papers.
- **Breadth's number matches the box's "hold" count** on 75 reports (4%), as on gba-news-2015 ("5 go moderately", "5 of 35 hold"). That is a coincidence, not a restatement, but a reader sees the same number twice.
- **The worst claim is itself page furniture** (fails a Part D test) on 71 reports (3.8%). Before quotable claims were preferred, gba-news-2015's worst was a comment byline.

## Part C: EXCLUDED_SHARE_PROMINENCE

The share is advice with no study over the claims the box could count: those it counts plus that advice. Method-only claims stay out of both. Above 0.20 the box shows "Not counted: 30 of its 70 claims, which recommend action, citing nothing, in a document that reports no study of its own.", linked to the Method page, and the line under the stats row goes. The Method page says when this happens. Checked in the browser on a corpus report: "3 of 17 claims hold / Not counted: 17 of its 34 claims…".

Distribution (run bh-D; identical to the ed-lead ledger):

| Share | Reports | Papers |
|---|---|---|
| 0 | 687 | 142 |
| up to 5% | 318 | 3 |
| 5–10% | 372 | 3 |
| 10–15% | 223 | 1 |
| 15–20% | 119 | 0 |
| 20–25% | 69 | 0 |
| 25–30% | 36 | 1 |
| 30–40% | 20 | 0 |
| 40–50% | 4 | 0 |
| 50% and up | 2 | 0 |

Reports: median 4.1%, 75th percentile 10%, 90th 17.1%, 95th 22.4%, 99th 33.5%, max 59.7%. There is no natural break. 0.20 ("one claim in five") sits near the 94th percentile and puts 118 reports (6.4%) above it.

## Part D: page furniture among the main claims

Measure and threshold: `checks/brief-headline-predictions.json`, committed before the run. A key claim leaks when one of its sentences:
- matches a site-clutter pattern one test short of removal, or
- sits beside something a filter removed as furniture.

Runner: `scripts/chrome-leak.mjs`. Reports: `checks/reports/brief-headline/chrome-leak-bh-D.json`, and `…-bh-D-detail.json` (a second pass over only the documents with a leak, which records the removed text beside each one and reproduced every test of the first pass).

| | Documents | Key claims | Leaking | Rate | Documents with a leak | Rate among all claims |
|---|---|---|---|---|---|---|
| All (AEC and benchmark) | 1,850 | 7,569 | 439 | **5.8%** | 18.1% | 4.0% |
| AEC | 1,834 | 7,499 | 428 | 5.7% | 17.8% | 4.0% |
| Benchmark | 14 | 55 | 11 | 20% | 57% | 10.6% |
| Peer papers | 150 | 1,002 | 74 | 7.4% | 41% | 4.2% |

By document type (the standard or scenario the document was held to, 10 or more documents):

| Type | Documents | Key claims | Rate |
|---|---|---|---|
| firm research (hybrid) | 590 | 2,652 | 5.2% |
| corporate | 563 | 1,860 | 5.3% |
| research | 231 | 1,167 | 6.3% |
| general web | 189 | 610 | 7.2% |
| firm research + vendor study | 75 | 466 | 4.7% |
| journalism | 75 | 245 | 5.7% |
| vendor study | 57 | 194 | 4.1% |
| science news | 25 | 134 | 5.2% |
| mixed | 18 | 129 | 8.5% |
| brand journalism | 10 | 30 | 6.7% |

What drives it, among the 439 leaking key claims (a claim with several sentences can count under more than one heading):
- **Beside a removed title line:** 151.
- **Beside an author or affiliation block** (correspondence, affiliation, contributors): 85.
- **A heading or figure caption kept and made a key claim:** 68.
- **Beside a caption:** 61.
- **Beside a call to action:** 35.
- **Beside a contents line:** 24.
- **Beside a copyright line:** 22.
- **The rest:** boilerplate (8), self-description (5), bylines (4), reader-page chrome lines (4), navigation (2), and two pattern near-misses.

Key claims leak about 1.45 times as often as claims in general (5.8% against 4.0%). Position-only salience picks openings, and openings sit beside title blocks and front matter. Much of that is a real opening claim next to a title, which the test cannot tell from furniture. In the other direction, a related-articles rail item that is gba-news-2015's third key claim passes neither test.

**Five worst** (share of key claims leaking; four of them tie at all of them):
1. `aec:architecture/hks/HKS-LonelinessBuiltEnvironment-Peavey-2020` (research): 3 of 3; kept headings, beside removed lines.
2. `aec:top100/aecom/cdp-cities-report-2012` (journalism): 3 of 3.
3. `aec:top100/arup/accelerating-australias-circular-water-economy` (research): 3 of 3.
4. `aec:top100/arup/shaping-our-cities-how-digital-technology-is-disrupting-global-real-es` (firm research): 3 of 3.
5. `aec:top100/mortenson/healthcare-industry-study-via-mortenson` (firm research): 7 of 10.

**Decision.** 5.8% is above CHROME_LEAK_MAX (0.02). The constants that pick main claims partly measure how cleanly the page was extracted, and they are not offered for ratification here. They are SALIENCE in `src/engine/claims/salience.js`: position weights, threshold 4, floor 3, cap 12, title block 300 characters, opening 1,500 characters.

A reading taken after the run counted only what reads as furniture: a pattern match, a reader-page chrome neighbor, or a neighbor that is a call to action, copyright line, boilerplate, navigation, self-description or byline. It gives 146 of 7,569 (1.9%) and 11 of 1,002 papers (1.1%). It was defined after seeing the data, so it decides nothing. It says where the rate comes from, not whether the constants can be ratified.

## Ratification table

| Constant or choice | Provisional value | What it decides | Status |
|---|---|---|---|
| Word for the sentence-level unit | "sentences" | What the brief calls a count of sentences | PROVISIONAL; not yet applied to the evidence section (Kyle's call) |
| Claim severity roll-up rule | The most serious level among a claim's sentences | How several sentences become one claim's level | PROVISIONAL (Kyle, Dec. 20: keep it provisional); `argument.js`, `topLineCandidates.js` |
| Top line wording | Candidates only: breadth, worst, distance | Not chosen in code; the live headline is still cc9b745's | For Kyle; see the corpus readings above before choosing any severity line |
| EXCLUDED_SHARE_PROMINENCE | 0.20 | When the box must admit what it leaves out | PROVISIONAL; `briefTop.js` |
| CHROME_LEAK_MAX | 0.02 of key claims | When main-claim selection is measuring page cleanup | PROVISIONAL; exceeded (5.8%) |
| Part D's tests | One test short of removal; beside a furniture drop or a removed reader line | What counts as a leak | PROVISIONAL; over- and under-count |

## Stop gates

1. **Severity only per sentence, no ratified roll-up.** Raised at Step 0. Kyle chose cc9b745 with the roll-up kept PROVISIONAL.
2. **The filter records nothing.** Not tripped. The sentence filter records what it dropped, with positions. The reader stripper's drops and near misses are recomputed from cached raw pages.
3. **A candidate restates the box.** Not tripped on any document: 1,873 reports, 150 papers and the 15 benchmark documents in `check:topline`.
4. **Part D's rate above its threshold.** **Tripped.** Reported here, and the main-claim constants are not offered.

## Notes on the run

- Shard 5 ran out of memory at 4 GB on one large report and was resumed with 8 GB. The resume skips finished documents, so no document was read twice.
- `fixtures/cache` must be a real folder in a worktree, not a link: `check:corpus` asks git whether it is ignored, and git will not answer through a link.
