-- Phase 1. Run once in the Supabase SQL Editor, after login.sql. (seed.sql can be re-run any time.)

-- Shows "EDITED BY YOU" on T7 after a teacher changes a question.
alter table questions add column edited boolean not null default false;

-- Questions are always listed in the order they were written.
create index questions_lesson_idx on questions (lesson_id, created_at);
