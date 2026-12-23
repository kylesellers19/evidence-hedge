# Part G: going live

Prepared Dec. 21, 2026 (`SESSION_LOG.md`, section G). Nothing here has run. Each numbered step waits for Kyle's go, and the order matters: the List page that ships in step 2 asks the table for the version 4 columns.

## 1. The table: versions 3 and 4 (Supabase SQL editor)

Run `docs/the-list.sql` from the "Version 3" heading to the end of the file. Both blocks are safe to run again, so it doesn't matter whether version 3 ran in November.

The live site keeps working afterwards:
- it reads the columns it names (the score among them), and the score stays filled until step 3;
- its add form still sends a score, which the new insert policy accepts.

## 2. The deploy: merge and push

```bash
git checkout main && git merge --ff-only gap-score && git push origin main
```

`main` is an ancestor of `gap-score` (main was merged in at `7850bfb`), so this is a fast-forward. GitHub Pages deploys the pushed commit, and the site stamps a reader's entry with that commit's short SHA.

What changes on the live site:
- The brief leads with the gap.
- The List shows the gap column. Until step 3, every audit entry shows "Earlier build".
- Compare firms shows "Firm comparison is being rebuilt."
- The footer, `/legal` and Method describe the gap.

## 3. The restamp: The List on the gap

Not needed since Dec. 23, 2026: The List no longer shows the gap (`docs/no-verdict.md`, "The List"), so there is nothing on the page for the restamp to fill. Kept as the record of what was prepared.

Right after step 2, write the update for the commit that was pushed:

```bash
node --max-old-space-size=6144 scripts/list-load.mjs --tag partg-953daf1 --gap --build "$(git rev-parse --short=7 origin/main)" --against gs-F1c
```

It writes `checks/data/list/list-gap-<sha>.sql` (gitignored). It refuses if the pushed commit's engine files differ from `953daf1`'s. If they do, re-run the ledger from a `git archive` of that commit (about 20 minutes in five shards), then use its tag in the command above:

```bash
for k in 1 2 3 4 5; do ENGINE_SHA=<sha> node --max-old-space-size=5120 scripts/audit-corpus.mjs --tag partg-<sha> --pages --shard $k/5 & done; wait
```

```bash
ENGINE_SHA=<sha> node scripts/audit-corpus.mjs --tag partg-<sha> --merge
```

Then run the file in the Supabase SQL editor. It is one transaction:
- 1,809 audit entries take their gap, the claim counts and the build, and their score is emptied;
- nothing is added or removed;
- readers' own entries are untouched;
- if any audit entry is left without its gap, nothing changes.

The last query prints the entries by origin, build and gap status. Expect audit: 1,046 scored and 763 not measured.

Optional, Kyle's call (G2): `--add-new` also adds the 45 reports the legacy score left off.

## 4. After

- Look at `/list` live: sort by the gap, filter "Not measured", open a firm.
- The memory notes and CLAUDE.md already describe the gap on The List.
- `public/list-flag-counts.json` and `checks/targets/compare/` belong to Compare firms, which is down until it is rebuilt on the gap. Leave them.
