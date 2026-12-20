# Evidence Hedge repo

Two independent apps share this repo. Each keeps its own dependencies; nothing is shared or hoisted, and there are no npm workspaces.

| Path | What | Stack |
|---|---|---|
| `/` (root) | Evidence Hedge: client-only document analyzer, deployed to GitHub Pages on every push to `main` | React 18, Vite 5, Tailwind 3, JS |
| `Reference/` | "gigi", a separate reference app (Supabase); not built by CI | React 18, Vite 5 |

## Commands

Evidence Hedge (repo root):
- `npm run check` (32 check scripts) · `npm run build`
- `node scripts/weigh-folder.mjs <dir>`: weighs a folder of PDFs (manifest-*.json plus reports/) linked and uploaded, as the AEC corpus in the gitignored `checks/data/aec/`; it caches extracted text in `<dir>/text-cache`. When another session is editing the engine, run it from a `git archive` of the commit with `ENGINE_SHA=<sha>`.

Worktrees (`.claude/worktrees/<name>`): after `git worktree add`, run `sh scripts/worktree-setup.sh` inside the new worktree. It links `node_modules` and `checks/data` and copies `fixtures/cache`; a linked cache fails `check:corpus`, which asks git whether the folder is ignored and gets no answer through a link.

## Ports

Every Vite config sets `strictPort: true`, so a busy port fails instead of moving.

| Server | Dev | Preview |
|---|---|---|
| Evidence Hedge | 5174 | 4174 |
| Reference | 5175 | 4175 |

## Notes

- Evidence Hedge judges mixed-genre documents (a firm's research report, a press release about a study, news built on one firm's survey) as hybrids, with no manual choice. `src/engine/profile/genre.js` reads four roles (speaker, form, stake, evidence), and `src/rubrics/hybrids.js` maps the mix to a scenario: one evidence standard, added audits, frameworks (`src/rubrics/frameworks.js`). Spec: `docs/hybrid-genres.md`. Corpus gold carries `genres` and `hybrid`; `npm run check:hybrid` holds them.
- `checks/targets/<fixture>.brief.json` records what the evidence brief showed for a benchmark fixture, every field of the page (`checks/lib/brief.mjs`); `npm run check:targets` fails on any field that moves. Quotes from the document are stored as hashes, since fixture text stays out of the public repo. A change that moves a brief on purpose re-records it in the same commit with `node checks/brief-targets.test.mjs --write <fixture-id>`. Fixture C's PDF lives in the gitignored `checks/data/`, so without it the check skips.
- The checks read every PDF as an upload: the corpus loader extracts committed and cached PDFs at load (`checks/lib/corpus.mjs`), as it runs reader bodies through the reader pipeline, so no check holds text a reader never sees. `npm run check:pdfupload` holds that, and holds Node's legacy pdf.js build to the browser's per-page text and claim counts, recorded in `checks/targets/pdf-upload.json` (`checks/lib/upload-record.mjs` re-records it in the browser). `fixtures/cadre-neuroarchitecture-normalized.txt` is kept only as the text the evidence section's design brief was recorded on.
- Not every overstatement counts alike on the brief: `src/engine/severity.js` gives each flagged claim a level (serious when it is the document's own result, reading or advice and two or more steps past its evidence; moderate for one of the two; minor for neither). The headline, the check-first list and the pattern examples follow the levels; the flags, counts and score never read them (`npm run check:severity`). `scripts/severity-calibrate.mjs` tests weighted scores against the corpus reviewers, in shards.
- The brief's evidence section ("What each statement stands on"; it counts statements, one sentence each, and its first line relates them to the headline's claims) follows `docs/evidence-section.md`: four plain verdicts, reason lines from templates, a list of words never shown to readers, and the decisions taken where the design brief was open. `src/engine/evidenceSection.js` reads it from the analysis (and `evidenceMap.js`'s grounds); `npm run check:evidencesection` holds it, Fixture A against the design brief's recorded numbers. A PDF upload keeps its per-page text in `meta.pages` so claims show on their page (`src/engine/pages.js`).
- Evidence Hedge's look follows Delgam (delgam.org): its typefaces (Source Serif 4, Libre Franklin), tokens in `src/index.css`, the site frame and editorial pages in `src/styles/site.css`, and Delgam's copy rules on the new pages. The orbit (`src/components/ParticleMark.jsx`) stays as it is.
- The List (`/list`, `src/list/`) reads and writes a Supabase table (`docs/the-list.sql`) when the build has `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY` (repository variables `SUPABASE_URL` and `SUPABASE_ANON_KEY` in CI); without them it reads `public/the-list.json` and the add form on the evidence brief is hidden. Entries never carry the document text; `npm run check:list` holds that. Its search, filters and sort live in the page's address (`src/list/filter.js`), and the live table and the static file apply the same filters, which `check:list` also holds.
- Compare firms (`/list/compare`, `src/list/compare/`) compares one firm's reports on The List with up to three others': scores by report type, flag rates, trends and generated text, with no language model. One engine build per comparison; the report is the unit; Holm within families; every constant in `COMPARE_CONSTANTS`, PROVISIONAL unless listed in `RATIFIED`. The List's two views, "Reports" and "Compare firms", sit at the top of both pages (`src/list/ListViews.jsx`). Flag counts come from the table once it has docs/the-list.sql's version 3 columns, else from `public/list-flag-counts.json` (`scripts/list-counts-file.mjs`, held by `check:list`). Spec: `docs/compare.md`; build notes: `docs/compare/`. `npm run check:compare` holds the statistics to a Python reference (`scripts/compare-reference.py`) and the text to `checks/targets/compare/`; `checks/compare-browser.mjs` checks the page.
- The Record (`/record`, `src/record/`) reads only `public/record/record.json`, which the private research repo's `record/` package writes (`python -m record.export --app <this checkout> --coverage-tag <tag>`); nothing in this repo computes a figure. Organizations stay unnamed (Organization 1 to 18, no titles, no claim text) until Kyle decides naming; `npm run check:record` holds that against hashed firm names and titles (`checks/record-name-hashes.json`), and `node checks/record-browser.mjs <base> <outdir>` checks the page at four widths, light and dark. Every figure is provisional: the gates, the ratification table, the reviews and the session log are in `docs/record/`. The page uses its own typefaces (Newsreader, IBM Plex) and follows dark mode, unlike the rest of the site.
- The fine print sits in the footer of every page and prints with it (`src/components/layout/SiteLayout.jsx`); its full text is `/legal` (`src/pages/LegalPage.jsx`), linked from the footer and from the add form on the brief. What it says about a document and a visitor's details has to match the code and the Method page's "Your document" section, so a change to where data goes changes all three. No lawyer has reviewed it.
- The repo is public: anything pushed is published.
- DELIB (Decision Precision), a separate decision-graph tool, sat in decision-precision/ from Oct. 24 to Nov. 29, 2026 as a snapshot that had stopped tracking DELIB's own repository. It was removed from the tree on Nov. 29 (the public history still holds it) and lives in a private repository; don't add it back here.
