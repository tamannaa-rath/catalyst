-- Phase 2. Run once in the Supabase SQL Editor, after phase1.sql. (seed.sql can be re-run any time.)

-- A child answers each question in a quiz once. This also stops a double-tap saving two answers.
create unique index attempts_once_per_quiz on attempts (quiz_id, question_id);

-- Finding a class's lesson for a day, and a child's quizzes, quickly.
create index lessons_class_day_idx on lessons (class_id, lesson_date);
create index quizzes_child_day_idx on quizzes (child_id, quiz_date);
