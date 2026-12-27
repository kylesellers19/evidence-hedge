# Report pages and what a row of The List links to

Branch `report-page`, Dec. 24, 2026. Baseline tag `report-page-baseline` (`2428c79`).

## What this is

Every report on The List has a page of its own on this site, at `/list/<firm>/<report>`. A row of The List opens that page from the report's name and from anywhere on the row. No row links off the site.

Kyle asked for this on Dec. 19, 2026 ("Report Page and Link Hierarchy"): the report's name went to the firm's own PDF and the score went to a definition on the Method page, so the audit had nowhere to go. The work was put behind another change set that never ran. On Dec. 24 he found the row unchanged, with the old score back on it, and said so. This builds it.

## What a page shows

A page is the evidence brief for one report, as one build of the engine read it, kept as a file. It is in the brief's order and the brief's words:

1. The report's name, its firm, type and date.
2. What it was read as and the standard it was held to; the sentence that says what the page shows; what its own study could show.
3. The counts: claims weighed, read as strong, flagged, by level and by kind.
4. What the report says about its own work: the eight items, each with an excerpt of the first sentence matched and its page.
5. How far each key claim goes past its evidence, claim by claim.
6. What each statement stands on: the four counts, the claims to check first, what the statements cite.
7. How it was judged.
8. Where it came from: the web page the report was found on and the PDF, the SHA-256 of the text we read, the engine build, the date it was read.

It gives no verdict and no score, as the brief gives none (`docs/no-verdict.md`).

A page leaves out four parts of a brief: the list of every statement that needs checking and the page-by-page map (both quote the whole report), the patterns' examples, and the rubric's sources (on Method).

## Where a page comes from

`scripts/report-pages.mjs` reads each row of The List (read from the table, never written back), finds its PDF in the corpus by its source address, reads it as the site reads an upload (`scripts/audit-corpus.mjs`: the same text, gates and pipeline) and takes every value from `briefOf` (`checks/lib/brief.mjs`), the library that records every field of a brief for the benchmark fixtures. It writes:

- `public/list-reports/<firm>/<report>.json`, one per report;
- `public/list-reports/index.json`: each List entry's address and whether it states a method.

The run of Dec. 24, 2026, engine build `38991ce` (the last commit that changed what reads a document):

| | |
|---|---|
| Rows on The List | 1,809 |
| Pages written | 1,809 |
| Rows without a page | 0 |
| Pages where a string outside the excerpts repeats eight of the report's words in a row | 0 |
| Most words quoted on one page | 500 |
| Words quoted on all pages | 427,716 |
| Reports that state a method | 784 of 1,809 |
| Reports whose key claims could not be measured | 762 |
| Size of the files | 14 MB |

Run again on Dec. 26, 2026, engine build `c17f7a0`, after the fix that keeps "the U.S. Census Bureau" in one sentence (`src/engine/extractClaims.js`): 1,809 pages, none without. 237 pages changed, from the same source texts; which reports state a method did not. 427,854 words quoted on all pages, 500 at most on one, and no page with a string outside its excerpts that repeats eight of the report's words. The scores in the table were not touched.

And again the same day, engine build `d2c95ef`, after the fix that keeps a block of author affiliations apart from the text around it: 1,809 pages, none without; 22 changed, from the same source texts, and which reports state a method did not. 427,841 words quoted on all pages, 500 at most on one, and no page with a string outside its excerpts that repeats eight of the report's words. The scores in the table were not touched.

And again after the package updates (`04fbaee`, PDF.js 6.1.200 to 6.5.438; no engine file changed, so the run was stamped by hand with `ENGINE_SHA=04fbaee`): 1,809 pages, none without. 14 reports' text reads differently, because PDF.js 6.1 dropped periods, dot leaders and some digits in some fonts (two differ only in spacing); 11 of them show different findings, and which reports state a method did not change. 427,792 words quoted on all pages, 500 at most on one, and no page with a string outside its excerpts that repeats eight of the report's words. The scores in the table were not touched.

The build copies the app's shell to every report's address (`vite.config.js`, from the index), so an address opened directly, shared or reloaded answers with a 200. The first deploy (`6ec7fec`) lacked this: a report opened from The List worked, and the same address opened directly showed the page but answered 404, which keeps search engines from indexing it and can break link previews.

`npm run check:reportpages` holds the counts, the caps, the addresses and the row's links.

## What the row shows

The List's last column is "Its method": "States its method" or "No method found". It is read from the index, not the table. The 0–10 score, its filter, its sort and the firm's median are off The List.

Why this reading: the validity battery (`docs/validity/`) tested every number The List could show. "A method is stated" was the only one that read what it claims: it fell in 93% of documents when the method sentences were removed, moved in 0% to 2.4% under edits that should not matter, and did not move when citation marks were added. The old score rose in 74% of documents when citation marks were added. Kyle, Dec. 24: the old score "doesn't matter".

The reading is `result.designRead.designBearing > 0`, the battery's own definition. It is not the own-work item "How the work was done", which matches set phrases. The two differ on 542 of 1,809 reports (300 state a method by the first and not the second; 242 the other way). A page says so where they differ.

The table has no column for the reading, so a method filter asks the table for the ids the index keeps (`restFilter`'s `ids`). The List cannot sort by it until the table has a column.

## Decisions

Kyle's standing instruction is to make the decision and say what the other choice was.

**P1. The page gives no verdict sentence and no score.** The Dec. 19 spec asked for "the verdict in a sentence … with the score and band". Since then the brief stopped giving a verdict (Dec. 23) and the battery failed the score. Other choice: follow the spec's letter.

**P2. The score comes off the row.** The spec said the score stays on the row and stops being a link. Kyle rejected the score on Dec. 24. Other choice: keep it, unlinked.

**P3. The row shows whether a method is stated.** See above. Other choices: nothing (Kyle rejected a List that names reports and links to them, Dec. 24); a count of the eight own-work items (the battery found a count of them follows a report's length).

**P4. Pages are read on today's engine, not taken from the ledger of Dec. 21.** The spec makes the ledger the source. The Dec. 21 ledger (`partg-953daf1`) predates the brief without a verdict, the own-work reader, the hedge-aware scale and the reference-list fix, so its pages would not match what the site shows for the same PDF. The generator is the ledger's own reader with one more writer. Other choice: the Dec. 21 details files.

**P5. Excerpt caps.** PROVISIONAL, not ratified: 25 words an excerpt, 500 words a page, and never more than a tenth of the report. The conference pages keep to 25 words a source in all; at that cap a page could quote one claim. Past the cap a passage is not quoted and keeps its page number. Excerpts are taken in turn from the key claims, the claims to check first and the own-work items, so no section uses the whole allowance. Other choice: the conference cap, with page numbers in place of nearly every quote.

**P6. The address.** `/list/<firm>/<report>`, each segment the name in lowercase letters, digits and hyphens, cut at 80 characters. Two reports of one firm with the same name both take six characters of the document's key. An address does not change with the engine build. It does change if a report is renamed on The List.

**P7. Nothing is written to the table.** The pages and the row's reading are files the site ships. Other choice: a column in the table, which would let The List sort by the reading; it needs Kyle's word.

**P8. The page uses the brief's typefaces and styles.** The spec named Newsreader and IBM Plex, The Record's faces. The page is a brief, so it looks like one. Other choice: The Record's faces.

## For ratification

- The route pattern and the source of each segment (P6).
- The three excerpt caps (P5).
- The reconciliation: 1,809 rows, 1,809 pages, none without.
- "Its method" as The List's reading (P3) and its two wordings.

## Not done

- **The spec's gate 2 by hand.** Ten pages were not compared by eye with `/results` for the same PDFs. Each page's values come from the library that records a brief, and `check:pdfupload` holds Node's reading of a PDF to the browser's on the fixtures.
- **Archive address and retrieval time.** Neither exists for the corpus's reports; the page says so.
- **The Record** (the spec's Part E): no line on a report page, no change to The Record's first screen. A line naming a firm's place in The Record would name an organization The Record keeps unnamed.
- **Pages for reports a reader adds.** A reader's entry has no page and its row says "Not read". There are none today.
- **The firm page** at `/list/<firm>`: not built; the address leaves room for it.
- **Compare firms** still reads the 0–10 score.
- **Sorting by the reading**, which needs a column in the table.
- **A report whose PDF the firm changes or removes**: the page describes the earlier file and says so. The saved text is what is left of it.

## The link to the report, and saved text (Dec. 27, 2026, branch `report-links-saved-text`)

Kyle asked for the link to go to the firm's web page where the report is offered, not to the PDF, and for a corpus that can grow past AEC without a growing store of PDFs.

- **The link.** "Get the report from its publisher", under a report's name, opens the web page the report was found on (`source.page`), or the PDF where there is none. The PDF stays in "Where this came from", and an excerpt's page number still opens the PDF at that page. `scripts/check-web-pages.mjs` asks each web page once whether it still answers: of 1,272, 1,157 do, 21 are gone and are left out, and 94 can't be told, because their sites refuse automated requests; those links stay. Whether each page still offers the report was not checked. Some pages list many reports.
- **Saved text.** `scripts/save-text.mjs` keeps each PDF's text by page in the gitignored `checks/data/aec/text-store/` (`scripts/lib/text-store.mjs`): 1,881 reports, 103 MB, against 8.8 GB of PDFs. Where a PDF is gone, the corpus scripts read the saved text; `TEXT_ONLY=1` makes them do so where it isn't.
- **The proof.** All 1,809 pages were made again with `TEXT_ONLY=1`. Apart from `source.page`, every one is the same as the page made from the PDF.
- **What saved text can't do.** A change to the engine or the normalizer needs no PDF. A change to how a PDF is read does (`extractPdf.js` or a new PDF.js; the update of Dec. 26 changed the text of 14 reports). Without the PDF, a report keeps its earlier reading.
- **No PDF was deleted**, and nothing here deletes one.

## Re-running

For new reports, first `node scripts/save-text.mjs checks/data/aec` and `node scripts/check-web-pages.mjs`; `save-text.mjs <dir> --check` says which reports can be read without a PDF.

```
node --max-old-space-size=6144 scripts/report-pages.mjs --rows <rows.json> --shard 1/5   # and 2/5 … 5/5
node scripts/report-pages.mjs --rows <rows.json> --index
```

`<rows.json>` is The List's rows as the table gives them. The run takes about two minutes in five parts. Re-run it whenever the engine changes what a brief shows, so a page never differs from the brief of the same PDF.
