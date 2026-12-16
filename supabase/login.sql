-- Catalyst login fields. Run once in the Supabase SQL Editor, after schema.sql and before seed.sql.
-- Secrets are never stored as typed: only bcrypt hashes. pgcrypto lets seed.sql make those hashes.

create extension if not exists pgcrypto with schema extensions;

alter table people
  add column password_hash  text,          -- teachers: null until first login sets it (T2a)
  add column pin_hash       text,          -- parents (P3) and children (P5): 4-digit PIN
  add column secret_picture text,          -- children: the picture they tap before their PIN (S2)
  add column consent_at     timestamptz,   -- parents: when they ticked consent (P2)
  add column failed_tries   int not null default 0,  -- wrong password/PIN in a row
  add column locked_until   timestamptz;             -- "short wait" after too many wrong tries

-- Each field belongs to one role only.
alter table people
  add constraint password_only_teachers check (password_hash is null or role = 'teacher'),
  add constraint pin_not_teachers       check (pin_hash is null or role in ('parent', 'child')),
  add constraint picture_only_children  check (secret_picture is null or role = 'child'),
  add constraint consent_only_parents   check (consent_at is null or role = 'parent'),
  add constraint picture_choices        check (secret_picture in ('star', 'kite', 'fish', 'sun', 'leaf', 'ball')),
  add constraint picture_and_pin_together check (role <> 'child' or (secret_picture is null) = (pin_hash is null));

-- The shared login screen finds people by phone number, so a number can belong to one person only.
create unique index people_phone_unique on people (phone) where phone is not null;

-- One row per logged-in device. The browser keeps a random token in a cookie; we store only its hash.
create table sessions (
  id uuid primary key default gen_random_uuid(),
  token_hash text not null unique,
  person_id uuid not null references people(id) on delete cascade,
  expires_at timestamptz not null,
  created_at timestamptz not null default now()
);
create index sessions_person_idx on sessions (person_id);

alter table sessions enable row level security;
grant select, insert, update, delete on sessions to service_role;