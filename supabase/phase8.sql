-- Phase 8: make quizzes in the background. Run once in the Supabase SQL Editor, after phase7.sql.
-- A lesson is saved straight away as 'writing'; the questions are written and checked after the page
-- has answered, so a slow AI or a dropped phone connection can't lose the teacher's work.
-- Only 'ready' lessons reach children, links and summaries.

alter table lessons
  add column status text not null default 'ready' check (status in ('writing', 'ready', 'failed'));

-- When the questions started being written. If a lesson is still 'writing' 6 minutes later, the server
-- stopped partway, and the teacher gets a "Try again" button.
alter table lessons add column writing_since timestamptz;
