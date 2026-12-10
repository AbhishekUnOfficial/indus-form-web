-- Approved 2026-12-10 for project begwwgoxsgyyytladlqe.
--
-- NOT applied by the web app and NOT applied automatically. Run it in the
-- Supabase SQL editor (or psql against the database) once, during low
-- activity. Every statement is reversible; the rollback is at the bottom.
--
-- Query patterns these serve, taken from the current code:
--   engineer list  where not deleted and owner_employee_id = auth.uid()
--                  order by k_date desc, updated_at desc, id
--   admin list     where not deleted
--                  order by k_date desc, updated_at desc, id
--   search         k_indus ilike '%term%' or k_ref ilike '%term%'
--
-- The two btree indexes match the ORDER BY exactly (k_date, updated_at, id),
-- so a page no longer sorts its whole visible set. The owner-first one serves
-- an engineer's list and the records_select RLS predicate; the other serves
-- an Admin's list.

create index if not exists records_owner_date_idx
  on public.records (owner_employee_id, k_date desc, updated_at desc, id)
  where not deleted;

create index if not exists records_date_idx
  on public.records (k_date desc, updated_at desc, id)
  where not deleted;

-- Contains-search cannot use a btree. pg_trgm is usually already installed in
-- the extensions schema on Supabase; check before creating it:
--   select extnamespace::regnamespace from pg_extension where extname = 'pg_trgm';
-- If that returns nothing, run:  create extension pg_trgm with schema extensions;
-- If it returns a different schema, use that schema in the two operator
-- classes below instead of extensions.gin_trgm_ops.

create index if not exists records_k_indus_trgm_idx
  on public.records using gin (k_indus extensions.gin_trgm_ops)
  where not deleted;

create index if not exists records_k_ref_trgm_idx
  on public.records using gin (k_ref extensions.gin_trgm_ops)
  where not deleted;

-- Note: a trigram index is not used for patterns shorter than three
-- characters. Searching "AB" still scans; "AB-" and longer uses the index.

-- ---------------------------------------------------------------------------
-- Verify (as the table owner, RLS does not apply, so this shows the plan):
-- ---------------------------------------------------------------------------
-- explain (analyze, buffers)
-- select id, k_indus, k_ref, k_stage, k_date,
--        doc -> 'stage_details' ->> 'site_name' as site_name
--   from public.records
--  where not deleted
--    and owner_employee_id = (select id from public.profiles order by created_at limit 1)
--  order by k_date desc, updated_at desc, id
--  limit 26;
--
-- Expect: Index Scan / Index Only Scan using records_owner_date_idx, no
-- "Sort" node above it.

-- ---------------------------------------------------------------------------
-- Rollback
-- ---------------------------------------------------------------------------
-- drop index if exists public.records_owner_date_idx;
-- drop index if exists public.records_date_idx;
-- drop index if exists public.records_k_indus_trgm_idx;
-- drop index if exists public.records_k_ref_trgm_idx;
