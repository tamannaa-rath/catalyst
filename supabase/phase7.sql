-- Phase 7: before going public. Run once in the Supabase SQL Editor, after phase6.sql. Then run seed.sql.

-- Daily limits on the AI, so a public demo can't use up your Gemini quota.
-- One row per AI-backed action (make a quiz, replace a question, read a board photo, add a chapter).
create table ai_usage (
  id bigint generated always as identity primary key,
  person_id uuid not null references people(id) on delete cascade,
  kind text not null,
  created_at timestamptz not null default now()
);
create index ai_usage_recent_idx on ai_usage (person_id, kind, created_at desc);

alter table ai_usage enable row level security;
grant select, insert, delete on ai_usage to service_role;
grant usage on sequence ai_usage_id_seq to service_role;
