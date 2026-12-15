-- Catalyst database. Run once in the Supabase SQL Editor.

create table classes (
  id uuid primary key default gen_random_uuid(),
  grade int not null check (grade between 3 and 7),
  name text not null unique,                 -- e.g. '7B'
  created_at timestamptz not null default now()
);

create table people (
  id uuid primary key default gen_random_uuid(),
  role text not null check (role in ('teacher', 'parent', 'child')),
  name text not null,
  phone text,
  class_id uuid references classes(id) on delete set null,   -- children only
  parent_id uuid references people(id) on delete set null,   -- children only
  created_at timestamptz not null default now()
);

alter table classes add column teacher_id uuid references people(id) on delete set null;

create table documents (
  id uuid primary key default gen_random_uuid(),
  class_id uuid not null references classes(id) on delete cascade,
  title text not null,
  storage_path text,
  pages jsonb not null default '[]',         -- [{ "page": 1, "text": "..." }]
  created_at timestamptz not null default now()
);

create table lessons (
  id uuid primary key default gen_random_uuid(),
  class_id uuid not null references classes(id) on delete cascade,
  teacher_id uuid references people(id) on delete set null,
  topic text not null,
  lesson_date date not null,
  document_id uuid references documents(id) on delete set null,
  question_count int not null default 5 check (question_count in (5, 10, 15)),
  difficulty text not null default 'medium' check (difficulty in ('easy', 'medium', 'hard')),
  share_code text unique,                    -- e.g. 'G7-B3NV' for the WhatsApp link
  created_at timestamptz not null default now()
);

create table questions (
  id uuid primary key default gen_random_uuid(),
  class_id uuid not null references classes(id) on delete cascade,
  lesson_id uuid references lessons(id) on delete cascade,
  concept text not null,
  stem text not null,
  options jsonb not null,                    -- ["A", "B", "C", "D"]
  answer_index int not null check (answer_index between 0 and 3),
  why text not null,
  source_page int,
  mistakes jsonb not null default '{}',      -- { "1": "what picking option 1 suggests" }
  origin text not null default 'lesson' check (origin in ('lesson', 'variant')),
  based_on_question_id uuid references questions(id) on delete set null,
  simpler boolean not null default false,
  created_at timestamptz not null default now()
);

create table quizzes (
  id uuid primary key default gen_random_uuid(),
  child_id uuid not null references people(id) on delete cascade,
  quiz_date date not null,
  question_ids uuid[] not null,
  finished_at timestamptz,
  unique (child_id, quiz_date)
);

create table attempts (
  id uuid primary key default gen_random_uuid(),
  child_id uuid not null references people(id) on delete cascade,
  quiz_id uuid references quizzes(id) on delete cascade,
  question_id uuid not null references questions(id) on delete cascade,
  chosen_index int not null check (chosen_index between 0 and 3),
  is_correct boolean not null,
  answered_on date not null,
  answered_at timestamptz not null default now()
);
create index attempts_question_idx on attempts (question_id);
create index attempts_child_day_idx on attempts (child_id, answered_on);

-- The agent's memory: one row per child per concept they got wrong.
create table review_items (
  child_id uuid not null references people(id) on delete cascade,
  concept text not null,
  class_id uuid not null references classes(id) on delete cascade,
  last_question_id uuid references questions(id) on delete set null,
  last_wrong_choice text,
  due_on date not null,
  right_streak int not null default 0,
  wrong_streak int not null default 1,
  status text not null default 'due' check (status in ('due', 'learned')),
  updated_at timestamptz not null default now(),
  primary key (child_id, concept)
);

create table insights (
  id uuid primary key default gen_random_uuid(),
  class_id uuid not null references classes(id) on delete cascade,
  for_date date not null,
  body jsonb not null,
  created_at timestamptz not null default now(),
  unique (class_id, for_date)
);

create table reports (
  id uuid primary key default gen_random_uuid(),
  child_id uuid not null references people(id) on delete cascade,
  week_start date not null,
  text_en text not null,
  text_hi text not null,
  created_at timestamptz not null default now(),
  unique (child_id, week_start)
);

-- The demo clock. Every agent reads "today" from here; the Next day button moves it.
create table settings (
  key text primary key,
  value text not null
);

-- Lock everything down: only the server (secret key) can read or write.
alter table classes enable row level security;
alter table people enable row level security;
alter table documents enable row level security;
alter table lessons enable row level security;
alter table questions enable row level security;
alter table quizzes enable row level security;
alter table attempts enable row level security;
alter table review_items enable row level security;
alter table insights enable row level security;
alter table reports enable row level security;
alter table settings enable row level security;

-- Let the server (secret key) read and write every Catalyst table.
-- The browser roles (anon, authenticated) get nothing.
grant usage on schema public to service_role;
grant select, insert, update, delete on all tables in schema public to service_role;

-- Tables created later get the same access automatically.
alter default privileges in schema public
  grant select, insert, update, delete on tables to service_role;