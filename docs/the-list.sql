-- The List: the table behind https://evidencehedge.org/list
--
-- Run once in a Supabase project's SQL editor. The site reads and writes it
-- over the REST API with the project's anon key (src/list/store.js), so
-- row-level security is the whole gate: anyone may read entries and add one;
-- no one may change or delete one except from the dashboard (service role).
--
-- The checks repeat the add form's own (src/list/entry.js validateEntry) and
-- vocabularies (src/list/fields.js), so a request made outside the site meets
-- the same rules. If those lists change, change these to match.

create table if not exists public.list_entries (
  id            bigint generated always as identity primary key,
  created_at    timestamptz not null default now(),
  company       text not null check (char_length(company) between 1 and 120),
  industry      text not null check (industry in (
                  'Communication services', 'Consumer goods and retail', 'Education and research',
                  'Energy', 'Financial services', 'Government and public sector',
                  'Health care and life sciences', 'Industrials', 'Information technology',
                  'Materials', 'Media and publishing', 'Nonprofit and advocacy',
                  'Professional services and consulting', 'Real estate', 'Utilities', 'Other')),
  report_type   text not null check (report_type in (
                  'Research report', 'Survey report', 'White paper', 'Industry or market report',
                  'Annual or impact report', 'Policy brief', 'Academic paper', 'Press release',
                  'News article', 'Opinion or commentary', 'Blog post', 'Marketing material',
                  'Sponsored content', 'Other')),
  report_name   text not null check (char_length(report_name) between 1 and 300),
  published_on  date not null check (published_on between date '1900-01-01' and current_date + 1),
  score         numeric(3, 1) not null check (score between 1 and 10),
  engine        text not null check (char_length(engine) between 1 and 40),
  -- SHA-256 of the document text, hex. One report, one entry.
  doc_hash      text not null unique check (doc_hash ~ '^[0-9a-f]{64}$')
);

alter table public.list_entries enable row level security;

drop policy if exists "Anyone can read The List" on public.list_entries;
create policy "Anyone can read The List"
  on public.list_entries for select
  to anon, authenticated
  using (true);

drop policy if exists "Anyone can add to The List" on public.list_entries;
create policy "Anyone can add to The List"
  on public.list_entries for insert
  to anon, authenticated
  with check (true);

-- Only reading and adding are granted; no update or delete for the public key.
revoke all on public.list_entries from anon, authenticated;
grant select, insert on public.list_entries to anon, authenticated;

-- ── Version 2 (Nov. 2026): entries from the corpus audit ─────────────────────
-- Safe to run again. Adds a link to each report, whether a reader or the
-- corpus audit added it, how much of its publication date is known (most
-- firm reports print a month or a year), and its claim counts. The public key
-- may add only readers' entries; the audit's are loaded from the dashboard.

alter table public.list_entries add column if not exists source_url text
  check (source_url is null or (source_url ~ '^https?://' and char_length(source_url) <= 2000));
alter table public.list_entries add column if not exists origin text not null default 'reader'
  check (origin in ('reader', 'audit'));
alter table public.list_entries add column if not exists published_precision text not null default 'day'
  check (published_precision in ('day', 'month', 'year', 'unknown'));
alter table public.list_entries add column if not exists claims integer check (claims is null or claims >= 0);
alter table public.list_entries add column if not exists flagged integer check (flagged is null or flagged >= 0);

alter table public.list_entries alter column published_on drop not null;
alter table public.list_entries drop constraint if exists list_entries_published_known;
alter table public.list_entries add constraint list_entries_published_known
  check (published_precision = 'unknown' or published_on is not null);

drop policy if exists "Anyone can add to The List" on public.list_entries;
create policy "Anyone can add to The List"
  on public.list_entries for insert
  to anon, authenticated
  with check (origin = 'reader' and published_precision = 'day' and published_on is not null);

create index if not exists list_entries_origin on public.list_entries (origin);
create index if not exists list_entries_score on public.list_entries (score);


-- ── Version 3 (Nov. 2026): which flags ───────────────────────────────────────
-- Safe to run again. Adds how many of an entry's claims each flag marks, so
-- firms can be compared on what their reports lean toward (/list/compare):
--   unsupported    states something as fact and cites nothing
--   overconfident  cites a source but says more than it can show
--   overreach      claims more cause than its study shows
-- A claim has at most one of the first two flags, and either can come with
-- overreach, so unsupported + overconfident + overreach, less the claims with
-- two flags, is flagged. The checks below hold what that allows once all three
-- counts are present. Readers may send the counts with their entry, all three
-- or none; the corpus audit's are set from the dashboard.

alter table public.list_entries add column if not exists unsupported integer
  check (unsupported is null or unsupported >= 0);
alter table public.list_entries add column if not exists overconfident integer
  check (overconfident is null or overconfident >= 0);
alter table public.list_entries add column if not exists overreach integer
  check (overreach is null or overreach >= 0);

alter table public.list_entries drop constraint if exists list_entries_flag_counts;
alter table public.list_entries add constraint list_entries_flag_counts check (
  unsupported is null or overconfident is null or overreach is null or (
    claims is not null and flagged is not null
    and unsupported + overconfident <= flagged
    and overreach <= flagged
    and unsupported + overconfident + overreach >= flagged
    and claims >= flagged));

drop policy if exists "Anyone can add to The List" on public.list_entries;
create policy "Anyone can add to The List"
  on public.list_entries for insert
  to anon, authenticated
  with check (origin = 'reader' and published_precision = 'day' and published_on is not null
    and ((unsupported is null and overconfident is null and overreach is null)
      or (unsupported is not null and overconfident is not null and overreach is not null)));

-- ── Version 4 (Dec. 2026): the gap, replacing the score ──────────────────────
-- WRITTEN, NOT RUN. Rewritten Dec. 21, 2026 for Part G. The version written on
-- Dec. 19 for the argument was never run; the brief leads with the gap
-- instead (Kyle's decision, Dec. 21; docs/gap-score/SESSION_LOG.md, F3). Run
-- it with Part G's restamp (checks/data/list/, scripts/list-load.mjs --gap),
-- after version 3. Safe to run again.
--
-- The brief leads with the gap: how far a document's furthest key claim goes
-- past what its evidence could show, in steps (0 is within its evidence), on
-- the claim scale (up to 4) or the advice scale (up to 2), with the median key
-- claim beside it. Some documents can't be measured, and the brief says why;
-- The List shows the same words (src/engine/gapCopy.js). Under the gap the
-- brief counts the claims that stay within their evidence.
--   gap_status    scored | not-measured
--   gap_reason    when not measured: experience | few-claims | design-unread
--                 | no-key-claim | study-unread
--   gap_worst     the furthest key claim's steps past its evidence, 0 to 4
--   gap_axis      claim | advice: the scale gap_worst is on
--   gap_median    the median key claim's steps (quarter steps occur: the
--                 middle of an even count of half steps)
--   claims_hold   claims that stay within what their evidence shows, of
--   claims_of     all the claims the brief counts
-- score stays as a legacy column. The restamp empties it on the audit's
-- entries, and an entry added from the gap build leaves it empty. An entry
-- added before that keeps its score and has no gap.

alter table public.list_entries alter column score drop not null;
comment on column public.list_entries.score is
  'Legacy 0–10 score, before Dec. 2026. Empty on entries read with the gap.';

alter table public.list_entries add column if not exists gap_status text
  check (gap_status is null or gap_status in ('scored', 'not-measured'));
alter table public.list_entries add column if not exists gap_reason text
  check (gap_reason is null or gap_reason in ('experience', 'few-claims', 'design-unread', 'no-key-claim', 'study-unread'));
alter table public.list_entries add column if not exists gap_worst numeric(3,2)
  check (gap_worst is null or gap_worst between 0 and 4);
alter table public.list_entries add column if not exists gap_axis text
  check (gap_axis is null or gap_axis in ('claim', 'advice'));
alter table public.list_entries add column if not exists gap_median numeric(3,2)
  check (gap_median is null or gap_median between 0 and 4);
alter table public.list_entries add column if not exists claims_hold integer
  check (claims_hold is null or claims_hold >= 0);
alter table public.list_entries add column if not exists claims_of integer
  check (claims_of is null or claims_of >= 0);

-- A scored entry has its distance and scale and no reason; an entry not
-- measured has its reason and no distance; an entry from before has neither.
alter table public.list_entries drop constraint if exists list_entries_gap;
alter table public.list_entries add constraint list_entries_gap check (
  (gap_status is null and gap_reason is null and gap_worst is null and gap_axis is null and gap_median is null)
  or (gap_status = 'scored' and gap_reason is null and gap_worst is not null and gap_axis is not null
    and (gap_axis = 'claim' or gap_worst <= 2))
  or (gap_status = 'not-measured' and gap_reason is not null and gap_worst is null and gap_axis is null and gap_median is null));
alter table public.list_entries drop constraint if exists list_entries_claims_hold;
alter table public.list_entries add constraint list_entries_claims_hold check (
  (claims_hold is null and claims_of is null)
  or (claims_hold is not null and claims_of is not null and claims_hold <= claims_of));
-- Every entry carries one reading: the legacy score or the gap.
alter table public.list_entries drop constraint if exists list_entries_score_or_gap;
alter table public.list_entries add constraint list_entries_score_or_gap check (
  score is not null or gap_status is not null);

create index if not exists list_entries_gap_worst on public.list_entries (gap_worst);

-- Readers may add an entry with the gap, or with a score from a page loaded
-- before the gap build, while the two are both in browsers.
drop policy if exists "Anyone can add to The List" on public.list_entries;
create policy "Anyone can add to The List"
  on public.list_entries for insert
  to anon, authenticated
  with check (origin = 'reader' and published_precision = 'day' and published_on is not null
    and ((unsupported is null and overconfident is null and overreach is null)
      or (unsupported is not null and overconfident is not null and overreach is not null))
    and (score is not null or gap_status is not null));
