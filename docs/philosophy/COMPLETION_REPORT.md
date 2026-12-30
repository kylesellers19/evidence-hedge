# The essay that opens the Method page: completion report

Session of Dec. 30, 2026. Branch `philosophy`, merged to `main` the same day on Kyle's word ("Merge and publish"). The Method page now opens on the essay, `/why` shows the same essay by itself, and the page's other sections no longer contradict it. The essay is set exactly as given: the rendered text was compared with the message, character for character. All 38 check scripts pass. The 37 that existed before print the same lines as before, apart from the name of the commit, and no engine, rubric, List or target file moved.

## What changed, by file

| File | Change |
|---|---|
| `src/pages/method/Philosophy.jsx`, `figures.js` | The essay, and how its counts are printed |
| `scripts/philosophy-figures.mjs`, `src/pages/philosophy-figures.json` | The five counts, each with its source and engine build |
| `src/pages/MethodPage.jsx` | The essay's place, "How we test it", the two score sections, and "carry" |
| `src/pages/WhyPage.jsx`, `src/App.jsx`, `vite.config.js` | `/why` |
| `src/styles/site.css` | The print of `/why` on Letter paper |
| `checks/philosophy.test.mjs`, `checks/philosophy-browser.mjs`, `package.json`, `checks/site-smoke.mjs` | `check:philosophy`, in `npm run check`; the browser check; `/why` in the after-deploy check |
| `CLAUDE.md`, `docs/philosophy/` | Notes, log, screenshots and the PDF |

`check:philosophy` was tested by breaking the essay 18 ways, one at a time. It caught all 18.

## Step 0's answers

1. **The score.** Outside the Method page, only Compare firms shows the number. Under the headline, a brief of a marketing, thought-leadership or opinion document still says "the score", with no number, and so do 349 report pages. The add form says the score is sent. The List says why it shows none. The homepage loop shows none.
2. **"Carry".** Ten lines on the Method page, plus a score band printed as "Carried". Others are listed below.
3. **The figures.** All five match.
4. **Checks that read the Method page.** `check:brieftop`, `check:gap` and `check:list` read parts of it; none reads the contents list.
5. **The worked example.** Unchanged, at 61%.

## Sentences reworded on the Method page

| Before | After |
|---|---|
| "Most misleading reports are not wrong so much as sure…" (paragraph) | The essay, then "Read the essay by itself" |
| "We have not yet measured, against human judgments of our own documents, how often a flag is right or how many flags the engine misses. Until we have, read a flag as a place to look, not a verdict." | "In our December 2026 tests, adding citation marks to a document and changing nothing else raised the 0–10 score in 74% of documents, and wording one main claim more firmly moved the score in 4%. In published medical abstracts that people had labeled, 27% of the sentences the tool marked as going past their evidence did go past it. No set of firm-report sentences labeled by people exists, so on firm reports we do not know how often a mark is right. Read a mark as a place to look, not a verdict." |
| (new, opens "From flags to a score") | "Outside this page, a reader still meets the 0–10 score in one place, Compare firms, and in our tests the score rose in 74% of documents when citation marks were added and nothing else changed." |
| (new, opens "What makes a 1 through a 10") | "Outside this page, only Compare firms still shows the score these numbers describe, and in our tests the score rose in 74% of documents when citation marks were added and nothing else changed." |
| "A brief shows the score rounded to the nearest whole number." | "A brief no longer shows the score; this section rounds it to the nearest whole number, as a brief did." |
| "…and the brief shows the sum (“82 of 200 claims hold…”)" * | "…and when the brief had a score it showed the sum (…)" |
| "…what the document is read as, the note under the headline and the verdict sentence." * | "…what the document is read as and the note under the headline." |
| "Fewer than half of the strongly stated claims carry any source." | "…have a source." |
| "…what its evidence and the study design can carry." | "…can support." |
| "What goes past is confidence the evidence does not carry." | "…does not support." |
| "What the study design can carry" (heading and its contents entry) | "What the study design can support" |
| "…the most certainty that grade of evidence can carry." | "…that grade of evidence allows." |
| "…that grade of evidence cannot carry the certainty it asserts." | "…cannot support the certainty it asserts." |
| "…the strongest certainty each rung may carry" (four table titles) | "…each rung allows" |
| "A claim holds when it carries no flag" | "…when it shows no flag" |
| "Text returned by r.jina.ai carries no links" | "…has no links" |
| "Carried" (score band) | "Supported" |

\* Not in the brief for this session. Both sentences said something about a brief that is no longer so.

## "Carry" left in place

- **A check compares it:** `src/engine/patterns.js:30`, "more certainty than that grade of evidence can carry", shown on a brief and held by `check:targets`.
- **In engine or rubric files, which this session could not change:** `patterns.js:17`, `src/engine/signals/journalism.js:19`, and `src/rubrics/frameworks.js:21` and `:35`. The last two still show on the Method page, in Sources.
- **On other pages:** the brief's document profile (`DocumentProfile.jsx:71`), the contact page (`ContactPage.jsx:23`), and the conference pages (`ConferenceRoutes.jsx:225` and one review).

## The look

Screenshots are in `docs/philosophy/screens/9bd1786/`, at 1440, 768 and 390 pixels; each was read. The essay's longest line is 74 characters. No heading runs past two lines at 390. The contents list is 321 pixels tall on a 900-pixel screen. The print is `docs/philosophy/why-evidence-hedge-exists.pdf`: three Letter pages.

## What went wrong

- The first print ran to a fourth page with only the fine print on it. Slightly smaller type and margins fixed it.
- One check, `check:records`, failed when the checks were run side by side, because it reads a file another check writes. In order, it passes.

## Seen and left alone

- **"A bracketed number"** (fourth paragraph). Where a document's reference list had no numbers, the test added an author and year in parentheses instead.
- **"The models leaned toward…"** (eighth paragraph). The paper names one model, GPT-4o, that did better than chance at resisting the made-up references.
- **Figures typed into the Method page before this session:** "93 of 100", "2 or 3 of 100", "three of four", "550 documents" and "four documents in ten". They agree with the tests, but a new run would not move them.
- **The counts and the score.** "From flags to a score" says the counts at the top of a brief are the ones the score is made from. "The numbers on a brief" says the score counts statements, not claims. The second is right.
- **Two tables** print a number hard against the next column ("3,045macro F1").

## Decisions that are Kyle's alone

Answered on Dec. 30, 2026, in Kyle's words: "date it nov 14 -- no byline -- yes compare firms -- and yes add sentence when done".

1. **Merge to `main`, which publishes the essay under his name.** Merged on Dec. 30, 2026 ("Merge and publish"). `/why` and the print say Nov. 14, 2026. The tests the essay describes ran on Dec. 22 and 23, 2026, and "How we test it" calls them the December 2026 tests, so the date comes before the work the essay reports. Kyle was told so before the merge.
2. **A line under the byline about Gensler, HKS and HLW.** No line. "No byline" was read as the answer to this question, so his name stays above the essay beside the date.
3. **Compare firms.** It goes on ranking firms by the score. Nothing changes.
4. **A sentence of results from the language-model test.** Yes, once the test has results. The sentence is Kyle's to write or approve, and has to pass `check:philosophy`.
