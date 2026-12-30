# The essay that opens the Method page: session log

Session of Dec. 30, 2026, unattended. Branch `philosophy`, worktree `.claude/worktrees/philosophy`, from `main` at `a9c36f6`, tag `philosophy-baseline` on that commit. `npm run check` passed before the first edit (37 scripts; `CLAUDE.md` said 36 and now gives the count with the new one, 38).

## Step 0: inventory

### 1. Where a reader can still see the 0–10 score

| Place | The number | Words about it |
|---|---|---|
| The brief | No | Yes, for three kinds of document. The line under the headline says "the score still asks each claim for its evidence" (marketing) or "the score counts only what its evidence shows" (thought leadership, opinion). The words are `GENRE_NOTES` in `src/engine/scoreDocument.js`, an engine file |
| A report's page on The List | No | Yes, the same line, on 349 of the 1,809 pages |
| The List | No | Yes: a note under the table says the score that stood there rose when citation marks were added |
| Compare firms | **Yes**: medians by report type, trends over the years, and sentences that say which firm scores higher | Yes |
| The add form | No | Yes: the score is among the things it says are sent |
| The homepage loop | No | No |
| The Method page | Yes: the score's arithmetic, the ten-point scale with example documents, and the worked paragraph (which gets "None") | Yes |

Compare firms is the one place outside the Method page where a reader meets the number. The contact page and `/legal` mention the score in words.

### 2. "Carry" in copy a reader sees

Found by reading every string and every piece of page text in `src/` with a parser (so comments and keys are out), then by searching the Method page as rendered.

On the Method page, `src/pages/MethodPage.jsx`, lines as at the baseline: 113, 142, 183, 204, 464, 476, 496 (shown four times), 566, 758, 835. The rendered page also showed the name of a score band, "Carried", in the band table and beside 8 and 7 on the scale; the word is the engine's key, printed as a label.

Shown on the Method page but written elsewhere: `src/rubrics/frameworks.js:21` and `:35` ("carried into the news"), in the list of sources.

Elsewhere: `src/components/results/DocumentProfile.jsx:71`, `src/conferences/ConferenceRoutes.jsx:225`, `src/pages/ContactPage.jsx:23`, `src/engine/patterns.js:17` and `:30`, `src/engine/signals/journalism.js:19`, and one rationale in `public/conferences/review-2026-11-22.json`. `gapCopy.js` has none. Report pages have the verb only inside excerpts of the reports.

### 3. The five figures

All five fields exist and all five values are the ones given: 139 of 187, 3 of 79, 302 of 324, 51 of 189, 784 of 1,809. No stop.

### 4. Checks that read the Method page

`check:brieftop` and `check:gap` render it. The first holds its anchors (none missing, none used twice); the second holds the disclaimer and the words of the gap section. `check:list` reads the source of "Your document". `check:severity` runs the worked paragraph's text. None reads the contents list, and none reads a sentence this session changed.

### 5. The worked paragraph

Unchanged: "In our survey of 412 office workers, 61% said they were more productive at home." No stop.

## The essay against its own rules, before it was set

The text passes every rule in Part D as written: 10 paragraphs, 64 sentences, none under nine words, one list, of six items.

## The essay against the record

The text was not changed. Two statements are worth Kyle's eye, and are in the completion report:

- "a bracketed number pointing to an entry in the reference list". The test wrote a bracketed number where the reference list was numbered, and an author and year in parentheses where it was not (`citationStuffing` in `checks/validity/interventions.mjs`, tag `validity-battery-final`). The committed counts do not say how many of the 1,141 marks were of each kind.
- "The models leaned toward the answer with references attached". The published test (Chen and colleagues, 2024) says that of the models it tried, only GPT-4o did better than chance at resisting the made-up references, so "the models" is true of the group with one exception. A helper read the paper's page and most of its web text, not all of it.

## Decisions

1. **The build beside each count.** The battery's files name no build. The script reads it from the battery's own report (`docs/validity/COMPLETION_REPORT.md`: the session started from `8f7ee81` and changed no engine file). The fifth count's build is in the index it comes from (`04fbaee`).
2. **The contents list.** It gets no new entry. One entry's words changed with the heading it names ("What the study design can support"), because Part B asks for the verb to go and an entry has to match its heading.
3. **The band "Carried" prints as "Supported".** The engine's key stays; the page maps it.
4. **Two sentences outside the list in Part B were corrected**, because the page would otherwise contradict the essay: one said the brief "shows the sum" that gives the score, and one said the brief has a "verdict sentence". Neither is on a brief now.
5. **The page title at `/why`** is the essay's title alone, as asked, without the " · Evidence Hedge" other pages add.
6. **The print** leaves out the closing line, which is a way around the site. Links inside the essay that lead to the Method page print as plain words; the one outside link prints with its address.

## What went wrong

- **The print ran to four sheets**, the last with only the fine print. The print type went from 11.5 to 11 points and the margins were trimmed. It is three sheets, with the fine print under the last paragraph.
- **`check:records` failed once.** The checks were run four at a time to save time, and that check compares itself with a file `check:linkage` writes, so it cannot run beside it. Alone and in order it passes. `npm run check` runs them in order and was never affected.
- **The first phone screenshot of "How we test it" stopped above the new paragraph.** The script now takes a taller picture.

## After the report, the same day

Kyle answered the report's four questions; the answers are at its end. The essay's date went from Dec. 30 to Nov. 14, 2026 (`WRITTEN` in `src/pages/WhyPage.jsx`), and the screenshots and the print were made again at `9bd1786`. All 38 check scripts pass there.

Kyle then said "Merge and publish", and `philosophy` went into `main` as a fast-forward.

The deploy at `167a868` was checked live. Kyle then asked for the date to come off ("this thing doesn't need a date"): `/why` and the print now show Kyle's name alone, and the screenshots and the print were made again at `4d0d77e`. All 38 check scripts pass there.
