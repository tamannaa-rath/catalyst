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

  -- Neha (parent) is already set up: PIN 1234, consent given. Riya and Arjun are confirmed and have a secret
  -- picture + PIN (Riya star/1111, Arjun kite/2222). Meera was just added by the school: she shows as NEW
  -- in Neha's Children tab until Neha confirms her and passes her the phone to pick a picture + PIN.
  -- (Demo tools has "Replay first-time setup" to walk through all of it from the start.)
  insert into people (role, name, phone, pin_hash, consent_at)
    values ('parent', 'Neha Sharma', '+919876543210', extensions.crypt('1234', extensions.gen_salt('bf', 10)), now())
    returning id into parent;
  insert into people (role, name, class_id, parent_id, parent_confirmed, secret_picture, pin_hash) values
    ('child', 'Riya', c7, parent, true, 'star', extensions.crypt('1111', extensions.gen_salt('bf', 10))),
    ('child', 'Arjun', c4, parent, true, 'kite', extensions.crypt('2222', extensions.gen_salt('bf', 10)));
  insert into people (role, name, class_id, parent_id) values ('child', 'Meera', c3, parent);

  foreach kid in array classmates loop
    insert into people (role, name, class_id) values ('child', kid, c7);
  end loop;

  insert into settings (key, value) values ('demo_today', current_date::text);
end $$;