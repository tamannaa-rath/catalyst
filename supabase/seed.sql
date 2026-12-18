-- Catalyst demo data. Defines reset_demo() and runs it. Safe to re-run: it clears every table first.
-- The app's Demo tools page calls reset_demo() too ("Reset the demo").

create or replace function reset_demo() returns void
language plpgsql
security definer
set search_path = public, extensions
as $$
declare
  rao uuid; parent uuid; riya uuid;
  c3 uuid; c4 uuid; c5 uuid; c6 uuid; c7 uuid;
  kid text;
  classmates text[] := array[
    'Aarav','Aditi','Ananya','Arnav','Avni','Dev','Diya','Farhan','Gauri','Harsh',
    'Ishaan','Ishita','Kabir','Kavya','Krish','Mehak','Mohit','Naina','Neel','Pari',
    'Pranav','Rohan','Saanvi','Sahil','Sara','Tanvi','Uday','Vihaan','Yash','Zoya','Aisha'
  ];
  -- History: the three school days before today, oldest first.
  days date[] := array[]::date[];
  d date := current_date;
  lesson_ids uuid[] := array[]::uuid[];
  q_ids uuid[];          -- the 9 questions, 3 per lesson
  l uuid; i int; n int; qn int; k record; quiz uuid; chosen int; correct int; t timestamptz;
begin
  truncate ai_usage, sessions, settings, reports, insights, review_items, attempts, quizzes,
           questions, lessons, documents, people, classes cascade;

  insert into classes (grade, name) values (3, '3A') returning id into c3;
  insert into classes (grade, name) values (4, '4A') returning id into c4;
  insert into classes (grade, name) values (5, '5A') returning id into c5;
  insert into classes (grade, name) values (6, '6A') returning id into c6;
  insert into classes (grade, name) values (7, '7B') returning id into c7;

  -- Ms. Rao is a returning teacher (password chalk2026). Mr. Khan is new: he sets his password on first login.
  insert into people (role, name, phone, password_hash)
    values ('teacher', 'Ms. Rao', '+919988776655', crypt('chalk2026', gen_salt('bf', 10)))
    returning id into rao;
  insert into people (role, name, phone) values ('teacher', 'Mr. Khan', '+919123456789');
  update classes set teacher_id = rao where true;

  -- Neha (parent) is set up: PIN 1234, consent given. Riya and Arjun have a secret picture + PIN
  -- (Riya star/1111, Arjun kite/2222). Meera was just added by the school: NEW in Neha's Children tab.
  insert into people (role, name, phone, pin_hash, consent_at)
    values ('parent', 'Neha Sharma', '+919876543210', crypt('1234', gen_salt('bf', 10)), now())
    returning id into parent;
  insert into people (role, name, class_id, parent_id, parent_confirmed, secret_picture, pin_hash)
    values ('child', 'Riya', c7, parent, true, 'star', crypt('1111', gen_salt('bf', 10))) returning id into riya;
  insert into people (role, name, class_id, parent_id, parent_confirmed, secret_picture, pin_hash)
    values ('child', 'Arjun', c4, parent, true, 'kite', crypt('2222', gen_salt('bf', 10)));
  insert into people (role, name, class_id, parent_id) values ('child', 'Meera', c3, parent);

  foreach kid in array classmates loop
    insert into people (role, name, class_id) values ('child', kid, c7);
  end loop;

  insert into settings (key, value) values ('demo_today', current_date::text);

  /* ---------- Three days of 7B history, so the demo has something to show on day one ---------- */

  while coalesce(array_length(days, 1), 0) < 3 loop
    d := d - 1;
    if extract(isodow from d) < 6 then days := d || days; end if;  -- skip Saturday and Sunday
  end loop;

  insert into lessons (class_id, teacher_id, topic, lesson_date, question_count, difficulty, share_code)
    values (c7, rao, 'Nutrition in plants: leaves make food using sunlight, water and carbon dioxide', days[1], 5, 'medium', 'G7-DEM1')
    returning id into l;
  lesson_ids := lesson_ids || l;
  insert into lessons (class_id, teacher_id, topic, lesson_date, question_count, difficulty, share_code)
    values (c7, rao, 'Chlorophyll, stomata, and how plants store food', days[2], 5, 'medium', 'G7-DEM2')
    returning id into l;
  lesson_ids := lesson_ids || l;
  insert into lessons (class_id, teacher_id, topic, lesson_date, question_count, difficulty, share_code)
    values (c7, rao, 'Testing a leaf for starch: the iodine test and the covered-leaf experiment', days[3], 5, 'medium', 'G7-DEM3')
    returning id into l;
  lesson_ids := lesson_ids || l;

  -- Hand-written questions (NCERT Class 7 Science, "Nutrition in Plants"). Right answer first; 
  -- the app doesn't care about order, and the screens show options as stored.
  with qs(lesson_no, ord, concept, stem, options, answer_index, why, mistakes) as (values
    (1, 1, 'Where plants make food', 'In which part of a plant is most of its food made?',
      '["Roots","Leaves","Flowers","Seeds"]'::jsonb, 1,
      'Leaves have chlorophyll and catch sunlight, so most food is made in the leaves.',
      '{"0":"Thinks roots make food because they take in water.","2":"Mixes up flowers, which make seeds, with food making.","3":"Thinks seeds make food because they store it."}'::jsonb),
    (1, 2, 'What photosynthesis needs', 'Which of these do plants need to make their food?',
      '["Moonlight","Salt","Sunlight","Soil only"]'::jsonb, 2,
      'Plants use the energy of sunlight to turn water and carbon dioxide into food.',
      '{"0":"Thinks any light works, even at night.","1":"Confuses minerals from soil with what makes food.","3":"Thinks plants get their food ready-made from the soil."}'::jsonb),
    (1, 3, 'Gas taken in for food', 'Which gas do leaves take in to make food?',
      '["Oxygen","Carbon dioxide","Nitrogen","Hydrogen"]'::jsonb, 1,
      'Leaves take in carbon dioxide from the air through tiny pores, and use it to make food.',
      '{"0":"Mixes up the gas plants take in with the gas they give out.","2":"Knows air has nitrogen but not which gas is used.","3":"Guessing: hydrogen is not taken from the air."}'::jsonb),
    (2, 1, 'What makes leaves green', 'What gives leaves their green colour?',
      '["Chlorophyll","Starch","Iodine","Glucose"]'::jsonb, 0,
      'Chlorophyll is the green pigment in leaves. It catches sunlight for making food.',
      '{"1":"Mixes up the stored food with the green pigment.","2":"Confuses the test chemical with the pigment.","3":"Mixes up the food made with what makes the leaf green."}'::jsonb),
    (2, 2, 'Tiny pores on leaves', 'What are the tiny pores on the surface of a leaf called?',
      '["Veins","Stomata","Roots","Petals"]'::jsonb, 1,
      'Stomata are tiny pores on leaves. Air goes in and out through them.',
      '{"0":"Thinks the lines on a leaf are where air goes in.","2":"Mixes up leaf parts with root parts.","3":"Mixes up leaf parts with flower parts."}'::jsonb),
    (2, 3, 'How plants store food', 'Plants store their extra food in the form of…',
      '["Starch","Cellulose","Salt","Water"]'::jsonb, 0,
      'Plants turn extra food into starch and store it in leaves, stems, roots and seeds.',
      '{"1":"Mixes up cellulose, which builds cell walls, with stored food.","2":"Thinks salt from the soil is the plant''s food.","3":"Thinks water is the plant''s stored food."}'::jsonb),
    (3, 1, 'Iodine test for starch', 'What colour does iodine turn when it touches starch?',
      '["Red","Blue-black","Yellow","White"]'::jsonb, 1,
      'Iodine turns blue-black when there is starch. That is how we test a leaf for starch.',
      '{"0":"Guessing the colour of the test.","2":"Thinks iodine stays its own brown-yellow colour.","3":"Thinks the colour disappears."}'::jsonb),
    (3, 2, 'Light is needed to make starch', 'Half of a leaf is covered with black paper for two days. Then it is tested with iodine. Which part turns blue-black?',
      '["The uncovered part","The covered part","Both parts","Neither part"]'::jsonb, 0,
      'Only the part that got sunlight made starch. The covered part got no light, so it made no starch.',
      '{"1":"Thinks covering protects or stores the food, missing that light is needed to make starch.","2":"Doesn''t link sunlight to making starch.","3":"Thinks no starch can be made in two days."}'::jsonb),
    (3, 3, 'Gas given out by plants', 'Which gas do plants give out while making food?',
      '["Carbon dioxide","Oxygen","Smoke","Nitrogen"]'::jsonb, 1,
      'While making food, plants give out oxygen, the gas we breathe in.',
      '{"0":"Mixes up the gas taken in with the gas given out.","2":"Thinks plants give out smoke.","3":"Knows air has nitrogen but not which gas is made."}'::jsonb)
  )
  insert into questions (class_id, lesson_id, concept, stem, options, answer_index, why, mistakes, origin, checked, created_at)
  select c7, lesson_ids[lesson_no], concept, stem, options, answer_index, why, mistakes, 'lesson', true,
         now() - interval '4 days' + (lesson_no * 10 + ord) * interval '1 second'
  from qs order by lesson_no, ord;

  select array_agg(id order by created_at) into q_ids from questions where class_id = c7;

  -- Who practised: Riya every day; most classmates on most days; Aarav (and a few others) not at all.
  for n in 1..3 loop
    i := 0;
    for k in select id, name from people where role = 'child' and class_id = c7 order by name loop
      i := i + 1;
      continue when k.name in ('Aarav', 'Mehak', 'Uday');                      -- not practised for 3 days
      continue when k.id <> riya and (i * 7 + n * 3) % 10 >= 8;                 -- about 1 in 5 miss a day

      insert into quizzes (child_id, quiz_date, question_ids, finished_at)
        values (k.id, days[n], q_ids[(n - 1) * 3 + 1 : (n - 1) * 3 + 3], null)
        returning id into quiz;
      t := days[n] + time '16:30' + (i % 50) * interval '3 minutes';

      for qn in 1..3 loop
        select answer_index into correct from questions where id = q_ids[(n - 1) * 3 + qn];
        chosen := correct;
        if k.id = riya then
          if n = 2 and qn = 3 then chosen := 1; end if;                         -- Riya picked cellulose, not starch
        elsif n = 3 and qn = 2 then
          if (i % 5) < 3 then chosen := 1; end if;                              -- most mixed up the covered leaf
        elsif (i * 3 + n * 5 + qn) % 9 = 0 then
          chosen := (correct + 1) % 4;                                          -- the odd slip
        end if;
        t := t + interval '40 seconds' + (i % 4) * interval '15 seconds';
        insert into attempts (child_id, quiz_id, question_id, chosen_index, is_correct, answered_on, answered_at)
          values (k.id, quiz, q_ids[(n - 1) * 3 + qn], chosen, chosen = correct, days[n], t);
      end loop;
      update quizzes set finished_at = t + interval '5 seconds' where id = quiz;
    end loop;
  end loop;

  -- Riya's revision memory: cellulose vs starch comes back today, two school days later.
  insert into review_items (child_id, concept, class_id, last_question_id, last_wrong_choice, due_on, right_streak, wrong_streak, status)
    values (riya, 'How plants store food', c7, q_ids[6], 'Cellulose', current_date, 0, 1, 'due');
end $$;

-- Only the server may run it (not the browser's keys).
revoke execute on function reset_demo() from public, anon, authenticated;
grant execute on function reset_demo() to service_role;

select reset_demo();
