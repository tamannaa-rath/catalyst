-- Phase 4: real logins. Run once in the Supabase SQL Editor, after phase3.sql. Then re-run seed.sql.

-- A session moves through steps before it's a full login:
--   password      → a returning teacher still has to type their password
--   code          → waiting for the one-time code (parents, new teachers, "forgot password")
--   new_password  → code was right; teacher must choose a password
--   ready         → logged in
-- On a family phone the session belongs to the parent; acting_child_id is the child using it right now.
alter table sessions
  add column stage text not null default 'ready' check (stage in ('password', 'code', 'new_password', 'ready')),
  add column resetting boolean not null default false,
  add column acting_child_id uuid references people(id) on delete set null;
