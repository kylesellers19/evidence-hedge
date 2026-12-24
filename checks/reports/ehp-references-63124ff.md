# EHP reference lists — engine af3c2e7 → 63124ff

The PDF ingest fix (`checks/reports/pdf-ingest-af3c2e7.md`) left one gap. On the two Environmental Health Perspectives papers (Allen 2016, Satish 2012), the app read 7 and 2 reference entries against GROBID's 37 and 43, so none of their author-year markers resolved.

Predictions were committed before the fix, in `checks/ehp-references-predictions.json`:
- `484be4a`: the Step 0 findings and predictions.
- `b98fa71`: addendum 1, year lists.
- `c5e1d32`: addendum 2, first-author ranking. It was found while running the uncommitted fix on the two uploads, and committed before its own code.

The fix is commit `63124ff`.

- **Label tiers:** GROBID's links are tier predicted (a comparison point, never ground truth). Every engine value is tier predicted.
- **Sources:**
  - the three academic PDFs (`checks/data/academic/`, gitignored);
  - Fixtures A–C;
  - the 15 corpus documents present (3 are absent from the cache, as before).

## Why 7 and 2

1. **The heading.** EHP sets "References" in small caps. pdf.js gives three touching items: "Refe" at 9.5 px, then "R" and "ences" at 7.1 px. On the list's page they count as body-size (modal 7.5 px), and reconstruction joins items with a space. So the text reads "Refe R ences", which the case-sensitive heading pattern missed. `segmentDocument` found no list (cut −1).
2. **What the 7 and 2 were.** All of them came in by the body filter's `pattern` path. They were journal tails of the list with no author or year ("Indoor Air 7(3):158–172, doi:…").
3. **The rest of each list stayed in the body.** It made 165 and 182 units, and 76 and 84 claims.
4. **No split rule for the entry form.** Even with the heading read, `splitEntries` had no rule for "Surname AB, Surname CD, et al. Year.". With a plain heading, Allen gave 3 chunks and Satish's heading was rejected.
5. **Vancouver initials.** `parseReferences` put the initials into the first author ("Allen JG"), or gave null for a single initial ("Hedge A").
6. **Ruled out: small type.** The lists are small type, but that is the modal size on their last pages, and the whole list is in order after the heading.

## What changed

| | Before | After |
|---|---|---|
| Reference heading | listed forms only, case-sensitive | also a small-caps rendering: mixed case, at most 2 spaces inside the word ("Refe R ences", "RefeRences"). Letter-spaced capitals ("R E F E R E N C E S", Fixture A's running header) still do not count |
| Entry split | "Surname, S." (APA), numbered, `]` | also before an author-year head: "Surname AB, …, et al. 2016.", "ACRONYM (Expansion). 2015." or "Organization. 2008.", when a title follows the year. Not when a volume, page, e-locator or bracket follows (PMC's "Journal. 2012. 426:113" inside an entry), and never after "U.S." |
| First author | "Allen JG"; null for "Hedge A" | the surname: "Allen", "Hedge", "Bloch-Salisbury", "Brian" ("Brian JE Jr") |
| Year suffix | dropped: "ASHRAE 2013b" resolved to the 2013a entry | kept on the entry (`yearSuffix`); a suffixed cite matches the same suffix, or an entry without one |
| Year list | "(Satish et al. 2004, 2008)" resolved 2004 only | one cite per year |
| Several matches | first in list order: "Satish et al. 2009" → "Krishnamurthy S, Satish U, … 2009" | an entry led by the cited surname outranks one that only names it |

## Predicted vs. actual

**Uploads** (`node checks/export-academic.mjs`, engine 63124ff):

| | Allen: before → after | Predicted | Match | Satish: before → after | Predicted | Match |
|---|---|---|---|---|---|---|
| Reference entries | 7 → 39 | [36–41] | yes | 2 → 45 | [42–47] | yes |
| Of them by `pattern` | 7 → 0 | [0–2] | yes | 2 → 0 | [0–2] | yes |
| With first author and year | 0 → 34 | [32–39] | yes | 0 → 42 | [38–43] | yes |
| Units | 422 → 257 | [252–262] | yes | 432 → 250 | [245–255] | yes |
| Claims | 306 → 230 | [226–234] | yes | 314 → 230 | [226–234] | yes |
| Marker links | 34 → 34 | 34 | yes | 52 → 55 | 55 (addendum 1) | yes |
| Resolved | 0 → 32 | [30–34] | yes | 0 → 55 | [50–55] (addendum 1) | yes |
| Claims with a resolved marker | 0 → 25 of 26 | [23–26] | yes | 0 → 29 of 29 | [26–29] | yes |
| Ambiguous resolved links | — → 0 | 0 (addendum 2) | yes | — → 0 | [0–1] (addendum 2) | yes |

- **Allen's two unresolved markers** are both "ASHRAE 2013b". Its entry is set letter-spaced in the PDF's own text items ("A S H R A E . 2 0 1 3 b ."), so it stays inside the 2013a entry. The cite no longer resolves to 2013a.
- **Satish's "Satish et al. 2009"** now resolves to the Satish-led entry with high confidence, as predicted.
- **Entries over the true counts:**
  - The PDFs' hanging indents count 39 and 43 entries.
  - Allen: −1 (2013b inside 2013a), +1 (the page footer after the list).
  - Satish: +2 (the running head read between columns 2 and 3, and the tail of Cleckner 2006 after it), as predicted.
- **JCU pilot:** 49 references (40 numbered), 69 marker links, 56 resolved. Unchanged, as predicted.

**GROBID comparison** (research repo `reports/grobid-agreement-63124ff.json`, commit `edce204` on branch `ehp-references-63124ff`):
- **Setup:** native GROBID 0.9.1, as in `reports/deviations-cs4.md` row 1.
- **GROBID's side is unchanged:** units, callouts and targets are identical to the af3c2e7 run, and only the app's reference indices differ.

| | Allen | Satish | JCU | Predicted | Match |
|---|---|---|---|---|---|
| App reference entries | 7 → 39 | 2 → 45 | 49 → 49 | [36–41], [42–47], 49 | yes, yes, yes |
| Callout sentences mapped to an app unit | 21 → 21 | 30 → 30 | 27 → 27 | unchanged | yes |
| Unit-level agreement | 0.567 → 0.567 | 0.903 → 0.903 | 0.583 → 0.583 | [0.54–0.60], [0.87–0.93], 0.583 | yes, yes, yes |
| Same targets (of units both link) | 0 → 16 of 17 | 0 → 27 of 28 | 8 → 8 of 21 | [8–15], [16–26], 8 | **no** (higher), **no** (higher), yes |

- **Why same targets beat the prediction:** I expected units with several callouts, and the adapter's same-surname, same-year key collisions, to cost more. In fact the two sides agree on every unit but one in each paper.
- **The one Allen miss:** the app adds the NRC 2007 entry, which GROBID merged into another entry.
- **The one Satish miss:** the app adds "Brian JE Jr 1998", which GROBID reads as surname "Je".
- **Grobid-only and app-only units are unchanged** (Allen 4 and 9, Satish 2 and 1). They are marker detection, not the reference list.

**Fixtures and corpus:**
- **Benchmark:** `checks/reports/benchmark-compare-af3c2e7-63124ff.md` has 110 metrics, 0 changed. Predicted 0: yes.
- **Links and records reports:** `links-63124ff.json` and `records-63124ff.json` are identical to af3c2e7 apart from the commit. `pairs-63124ff.json` differs only in its engine label.

| | Predicted | Actual | Match |
|---|---|---|---|
| Fixture A (CADRE) | claims 242, flags 148 / 3 / 16, score 1, references 105, 41 of 88 markers resolved; ambiguous [0–1] | the same; ambiguous 1 | yes |
| Fixture B (Pew) | claims 231, flags 9 / 0 / 3, score 7.3, no list | the same | yes |
| Fixture C (Gensler) | claims 397, flags 212 / 5 / 23, score 1, brief target unchanged | the same; `check:targets` passes | yes |
| Corpus copy of Allen (PMC text) | references 28, 19 of 45 resolved, 3 ambiguous | the same | yes |

**Checks:** `npm run check` passes (479 PASS: the 468 before, plus 11 new) and `npm run build` succeeds.
- **New tests in `checks/linkage.test.mjs`, section 6:** synthetic, invented entries.
  - the small-caps heading cuts the list, and letter-spaced capitals do not;
  - "Surname AB, …. Year." entries split one by one, keeping "U.S.";
  - a PMC "Journal. Year. volume" is not split;
  - first author as the surname, and the year suffix;
  - a suffixed cite, a year list, and first-author ranking;
  - end to end: markers resolve and no entry is read as a claim.
- **Tested against the old engine:** 9 of the 11 fail; the 2 guards (letter-spaced capitals, PMC form) hold on both.

## Ratification items (all PROVISIONAL — not ratified)

| Item | Value | File |
|---|---|---|
| Small-caps heading | mixed case with a capital after the first letter; at most `SMALL_CAPS_SPLITS_MAX` = 2 spaces inside | `src/engine/measure/segment.js` |
| Author-year entry head | ≤ 200 characters, no full stop except after a single capital ("U.S."), parentheticals ≤ 160; then ". Year[a-z]. "; the year not followed by `[`, a volume, page or e-locator | same |
| No head split after a single-capital abbreviation | "U.S." | same |
| Vancouver author | surname, then 1–3 capital initials, optionally Jr / Sr / II / III / IV | `src/engine/lexicons/linkage.js` |
| Year suffix | a suffixed cite matches the same suffix or none | `src/engine/references.js` |
| Year list | one cite per year after one author | `linkage.js`, `references.js` |
| Ranking | an entry led by the cited surname outranks one that only names it; ambiguity counted within the winner | `references.js` |

## Left for later

- **Ingest:** the small-caps heading is still extracted as "Refe R ences"; the segmenter tolerates it. Items of one word at different sizes are joined with a space (`src/ingest/extractPdf.js`), and fixing that would move fixture text.
- **Letter-spaced entry:** Allen's ASHRAE 2013b entry comes letter-spaced from pdf.js, so its two markers stay unresolved.
- **Running heads and footers** inside or after a list become entries (Allen 1, Satish 2), and Cleckner 2006 is cut at the column break.
- **Organization heads:**
  - "U.S. …" and "R Core Team" parse no first author, so they resolve through the first 100 characters of the entry.
  - "Occupational Safety and Health Administration (OSHA)" parses as "Occupational Safety".
- **Undetected markers:**
  - "Kajtar et al. (2003, 2006)" (Satish, 2 claims) gets no token from the same-sentence detector, which takes one year. Giving it one changes the citations that grading reads.
  - "(U.S. EPA 1998)" and "(U.S. EPA 1999)" (Allen, 3 cites) are not detected as author-year tokens.
- **The corpus copy of Allen** (PMC text): its entries start with "." and put the year after the journal, so no first author parses; 19 of 45 resolve, unchanged.
