-- Phase 3. Run once in the Supabase SQL Editor, after phase2.sql. (seed.sql can be re-run any time.)

-- The verifier agent: "checked" once a second AI pass has looked at a question,
-- and a note when it had to fix something (shown to the teacher on T7).
alter table questions
  add column checked boolean not null default false,
  add column verifier_note text;

-- Finding a ready-made reworded version of a question for revision.
create index questions_based_on_idx on questions (based_on_question_id) where based_on_question_id is not null;

-- Finding a child's revision items that are due.
create index review_items_due_idx on review_items (child_id, status, due_on);
