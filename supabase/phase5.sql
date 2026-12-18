-- Phase 5: the parent's side. Run once in the Supabase SQL Editor, after phase4.sql. Then re-run seed.sql.

-- Schools link children to a parent's phone; the parent confirms each one ("Are these your children?").
-- Until then the child shows as NEW in the Children tab and can't use the family phone.
alter table people add column parent_confirmed boolean not null default false;

-- The weekly report keeps what the AI wrote (tip in English + Hindi, Hindi topic names) and what it was
-- based on, so it's only rewritten when the week's picture changes.
alter table reports add column body jsonb not null default '{}';
