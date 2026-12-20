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

-- ── Version 4 (Dec. 2026): the argument, replacing the score ─────────────────
-- WRITTEN, NOT RUN. Written Dec. 19, 2026 for the claim-unit change set's
-- Part G, which re-reads every entry and restamps it; run it then, with the
-- restamp, and not before. Safe to run again.
--
-- The brief no longer shows a 0–10 score (claim-unit Part F). It reads a
-- document's argument, its three to twelve key claims, two ways: how many of
-- them hold (key_claims_hold of key_claims), and, after GRADE, how far its
-- weakest key claim falls short (argument_level, argument_steps). The other
-- claims are the background, shown as context. score stays as a legacy column:
-- the entries already on The List keep theirs until the restamp, and an entry
-- added after it may leave it empty. argument_version names the salience
-- config and argument version that read the entry (src/engine/claims/), since
-- key claims are only comparable within one. A document with fewer than three
-- claims has no argument: all five argument columns stay empty.

alter table public.list_entries alter column score drop not null;
comment on column public.list_entries.score is
  'Legacy 0–10 score, retired from the brief by claim-unit Part F (Dec. 2026); kept for entries read before the restamp.';

alter table public.list_entries add column if not exists key_claims integer
  check (key_claims is null or key_claims between 3 and 12);
alter table public.list_entries add column if not exists key_claims_hold integer
  check (key_claims_hold is null or key_claims_hold >= 0);
alter table public.list_entries add column if not exists argument_level text
  check (argument_level is null or argument_level in ('holds', 'one-step', 'two-or-more'));
alter table public.list_entries add column if not exists argument_steps integer
  check (argument_steps is null or argument_steps >= 0);
alter table public.list_entries add column if not exists argument_version text
  check (argument_version is null or argument_version ~ '^[0-9a-f]{12}/[0-9]+$');
alter table public.list_entries add column if not exists background_claims integer
  check (background_claims is null or background_claims >= 0);
alter table public.list_entries add column if not exists background_not_hold integer
  check (background_not_hold is null or background_not_hold >= 0);

-- All of the argument or none of it, and its parts consistent: the weakest key
-- claim holds exactly when every key claim does.
alter table public.list_entries drop constraint if exists list_entries_argument;
alter table public.list_entries add constraint list_entries_argument check (
  (key_claims is null and key_claims_hold is null and argument_level is null and argument_steps is null and argument_version is null
    and background_claims is null and background_not_hold is null)
  or (key_claims is not null and key_claims_hold is not null and argument_level is not null and argument_steps is not null and argument_version is not null
    and background_claims is not null and background_not_hold is not null
    and key_claims_hold <= key_claims
    and background_not_hold <= background_claims
    and (argument_level = 'holds') = (key_claims_hold = key_claims)
    and (argument_level = 'holds') = (argument_steps = 0)
    and (argument_level <> 'one-step' or argument_steps = 1)
    and (argument_level <> 'two-or-more' or argument_steps >= 2)));

-- An entry carries a score or an argument (or both, until the restamp).
alter table public.list_entries drop constraint if exists list_entries_score_or_argument;
alter table public.list_entries add constraint list_entries_score_or_argument check (
  score is not null or key_claims is not null or claims < 3);

drop policy if exists "Anyone can add to The List" on public.list_entries;
create policy "Anyone can add to The List"
  on public.list_entries for insert
  to anon, authenticated
  with check (origin = 'reader' and published_precision = 'day' and published_on is not null
    and ((unsupported is null and overconfident is null and overreach is null)
      or (unsupported is not null and overconfident is not null and overreach is not null)));
