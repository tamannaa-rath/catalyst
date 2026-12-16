-- Catalyst demo data. Safe to re-run: it clears all tables first.

truncate sessions, settings, reports, insights, review_items, attempts, quizzes,
         questions, lessons, documents, people, classes cascade;

do $$
declare
  rao uuid; parent uuid;
  c3 uuid; c4 uuid; c5 uuid; c6 uuid; c7 uuid;
  kid text;
  classmates text[] := array[
    'Aarav','Aditi','Ananya','Arnav','Avni','Dev','Diya','Farhan','Gauri','Harsh',
    'Ishaan','Ishita','Kabir','Kavya','Krish','Mehak','Mohit','Naina','Neel','Pari',
    'Pranav','Rohan','Saanvi','Sahil','Sara','Tanvi','Uday','Vihaan','Yash','Zoya','Aisha'
  ];
begin
  insert into classes (grade, name) values (3, '3A') returning id into c3;
  insert into classes (grade, name) values (4, '4A') returning id into c4;
  insert into classes (grade, name) values (5, '5A') returning id into c5;
  insert into classes (grade, name) values (6, '6A') returning id into c6;
  insert into classes (grade, name) values (7, '7B') returning id into c7;

  -- Ms. Rao is a returning teacher (password chalk2026). Mr. Khan is new: he sets his password on first login.
  insert into people (role, name, phone, password_hash)
    values ('teacher', 'Ms. Rao', '+919988776655', extensions.crypt('chalk2026', extensions.gen_salt('bf', 10)))
    returning id into rao;
  insert into people (role, name, phone) values ('teacher', 'Mr. Khan', '+919123456789');
  update classes set teacher_id = rao;

  -- The parent starts with no PIN and no consent, and the children have no picture or PIN yet:
  -- the demo walks through setting them (parent PIN 1234; Riya star/1111, Arjun kite/2222, Meera fish/3333).
  insert into people (role, name, phone) values ('parent', 'Neha Sharma', '+919876543210') returning id into parent;
  insert into people (role, name, class_id, parent_id) values
    ('child', 'Riya', c7, parent),
    ('child', 'Arjun', c4, parent),
    ('child', 'Meera', c3, parent);

  foreach kid in array classmates loop
    insert into people (role, name, class_id) values ('child', kid, c7);
  end loop;

  insert into settings (key, value) values ('demo_today', current_date::text);
end $$;