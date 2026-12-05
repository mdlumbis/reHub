-- reHUB test accounts + realistic activity (appointments, referrals, messages).
-- Run AFTER all migrations (0001-0008) and demo_data.sql. Safe to re-run: it stops if the
-- accounts already exist.
--
-- Logins (all use the same password, given to the team separately; only the bcrypt hash is here):
--   dr.bea.santiago@rehub.test    provider, Physiatrist, verified
--   marco.delarosa@rehub.test     provider, Physical therapist, verified
--   lia.mercado@rehub.test        patient
--   jun.ramos@rehub.test          patient
-- Extra patients (no password, can't log in) fill the provider queues.

-- Creates a confirmed auth user (+ email identity). handle_new_user() makes the profile.
create or replace function pg_temp.rehub_user(p_email text, p_meta jsonb, p_hash text)
returns uuid language plpgsql as $$
declare v_id uuid := gen_random_uuid();
begin
  insert into auth.users (id, instance_id, email, aud, role, encrypted_password, email_confirmed_at,
                          raw_app_meta_data, raw_user_meta_data, created_at, updated_at,
                          confirmation_token, recovery_token, email_change_token_new, email_change)
  values (v_id, '00000000-0000-0000-0000-000000000000', p_email, 'authenticated', 'authenticated', p_hash,
          case when p_hash is null then null else now() end,
          '{"provider":"email","providers":["email"]}', p_meta, now() - interval '30 days', now(), '', '', '', '');
  if p_hash is not null then
    insert into auth.identities (id, user_id, provider_id, provider, identity_data, last_sign_in_at, created_at, updated_at)
    values (gen_random_uuid(), v_id, v_id::text, 'email',
            jsonb_build_object('sub', v_id::text, 'email', p_email, 'email_verified', true), now(), now(), now());
  end if;
  return v_id;
end $$;

-- Books a slot directly (bypasses book_appointment's "future only" rule so we can seed history).
create or replace function pg_temp.rehub_appt(
  p_patient uuid, p_provider uuid, p_clinic uuid, p_service text, p_at timestamptz, p_status appointment_status,
  p_coverage text, p_reason text, p_name text, p_mobile text
) returns uuid language plpgsql as $$
declare v_slot uuid; v_svc services; v_id uuid;
begin
  select * into v_svc from services where provider_id = p_provider and name = p_service;
  insert into availability_slots (provider_id, clinic_id, starts_at, duration_min, mode, is_booked)
  values (p_provider, p_clinic, p_at, v_svc.duration_min, 'in_person', p_status <> 'cancelled')
  on conflict (provider_id, starts_at) do update set is_booked = excluded.is_booked
  returning id into v_slot;
  insert into appointments (patient_id, provider_id, clinic_id, service_id, slot_id, starts_at, duration_min, mode,
                            coverage_id, quoted_fee, patient_full_name, patient_mobile, reason, status,
                            cancelled_at, cancelled_by, cancel_reason, cancel_note, created_at)
  values (p_patient, p_provider, p_clinic, v_svc.id, case when p_status = 'cancelled' then null else v_slot end,
          p_at, v_svc.duration_min, 'in_person',
          (select id from coverage_options where slug = p_coverage), v_svc.starting_fee, p_name, p_mobile, p_reason, p_status,
          case when p_status = 'cancelled' then p_at - interval '1 day' end,
          case when p_status = 'cancelled' then 'patient' end,
          case when p_status = 'cancelled' then 'schedule_conflict'::cancel_reason end,
          case when p_status = 'cancelled' then 'Work trip, will rebook next week.' end,
          least(p_at - interval '3 days', now()))
  returning id into v_id;
  return v_id;
end $$;

-- Message helper.
create or replace function pg_temp.rehub_msg(p_from uuid, p_to uuid, p_body text, p_at timestamptz, p_read boolean)
returns void language plpgsql as $$
declare v_conv uuid;
begin
  select id into v_conv from conversations where member_a = least(p_from, p_to) and member_b = greatest(p_from, p_to);
  if v_conv is null then
    insert into conversations (member_a, member_b, created_at) values (least(p_from, p_to), greatest(p_from, p_to), p_at)
    returning id into v_conv;
  end if;
  insert into messages (conversation_id, sender_id, body, created_at, read_at)
  values (v_conv, p_from, p_body, p_at, case when p_read then p_at + interval '5 minutes' end);
end $$;

do $seed$
declare
  hash constant text := '$2a$10$nhi32YQGm9ISplONC7rVjets4Qy2vC.ACgMrdjI2d556e3E3qq.8.';
  today date := (now() at time zone 'Asia/Manila')::date;
  bea uuid; marco uuid; lia uuid; jun uuid; tess uuid; nonoy uuid; grace uuid;
  ramon uuid; carla uuid;
  bea_clinic uuid; metro uuid;
  rec_nathan uuid; rec_lia uuid; rec_jun uuid; rec_tess uuid;
  r uuid;
  v_day date; v_hour int;
  at_ timestamptz;
begin
  if exists (select 1 from auth.users where email = 'dr.bea.santiago@rehub.test') then
    raise notice 'Test accounts already exist, nothing to do.';
    return;
  end if;

  -- ---------------------------------------------------------------- accounts
  bea := pg_temp.rehub_user('dr.bea.santiago@rehub.test', jsonb_build_object(
    'role', 'provider', 'first_name', 'Beatriz', 'last_name', 'Santiago', 'full_name', 'Beatriz Santiago',
    'profession', 'Physiatrist', 'contact_number', '+639171234501', 'location', 'Taguig City, Metro Manila',
    'specializations', jsonb_build_array('Stroke rehabilitation', 'Spinal cord injury', 'Neurorehabilitation', 'Pain management')), hash);
  marco := pg_temp.rehub_user('marco.delarosa@rehub.test', jsonb_build_object(
    'role', 'provider', 'first_name', 'Marco', 'last_name', 'dela Rosa', 'full_name', 'Marco dela Rosa',
    'profession', 'Physical therapist', 'contact_number', '+639171234502', 'location', 'Makati City, Metro Manila',
    'specializations', jsonb_build_array('Sports rehabilitation', 'Post-operative rehabilitation', 'Musculoskeletal rehabilitation')), hash);
  lia := pg_temp.rehub_user('lia.mercado@rehub.test', jsonb_build_object(
    'role', 'patient', 'first_name', 'Lia', 'last_name', 'Mercado', 'full_name', 'Lia Mercado',
    'contact_number', '+639181234503', 'location', 'Taguig City, Metro Manila',
    'valid_id_type', 'PhilSys National ID', 'valid_id_number', '0000-0000-0000-0001'), hash);
  jun := pg_temp.rehub_user('jun.ramos@rehub.test', jsonb_build_object(
    'role', 'patient', 'first_name', 'Jun', 'last_name', 'Ramos', 'full_name', 'Jun Ramos',
    'contact_number', '+639181234504', 'location', 'Makati City, Metro Manila',
    'valid_id_type', 'Driver''s license', 'valid_id_number', 'N00-00-000001'), hash);
  -- Patients without logins
  tess  := pg_temp.rehub_user('teresa.villanueva@demo.rehub.test',
    '{"role":"patient","first_name":"Teresa","last_name":"Villanueva","full_name":"Teresa Villanueva"}', null);
  nonoy := pg_temp.rehub_user('arnel.bautista@demo.rehub.test',
    '{"role":"patient","first_name":"Arnel","last_name":"Bautista","full_name":"Arnel Bautista"}', null);
  grace := pg_temp.rehub_user('grace.tan@demo.rehub.test',
    '{"role":"patient","first_name":"Grace","last_name":"Tan","full_name":"Grace Tan"}', null);

  select id into ramon from profiles where username = 'ramon.villaflor';
  select id into carla from profiles where username = 'carla.mendoza';

  -- ---------------------------------------------------------------- provider profiles
  update provider_details set
    credentials = 'MD, FPARM', years_experience = 11, visit_modes = '{in_person,online}',
    headline = 'Rehabilitation Medicine · stroke, spinal cord injury and spasticity management',
    about = 'I help adults regain function after stroke, spinal cord injury and orthopaedic surgery. '
         || 'Consultations in English, Filipino and Ilocano. I work closely with PTs, OTs and SLPs and send a full '
         || 'referral so your therapy team knows your goals from day one.',
    prc_license_number = '0112233', prc_registered_name = 'Beatriz Santiago', prc_expiry = today + 600,
    prc_status = 'verified', parm_status = 'verified', philhealth_status = 'verified', verification_status = 'verified',
    education = '[
      {"kind":"college","title":"BS Biology","school":"University of the Philippines Diliman","start":"2003-06","end":"2007-04"},
      {"kind":"medical","title":"Doctor of Medicine","school":"UP College of Medicine","start":"2007-06","end":"2011-04"},
      {"kind":"residency","title":"Residency in Rehabilitation Medicine","school":"Philippine General Hospital","start":"2012-07","end":"2015-06"},
      {"kind":"other","title":"Ultrasound-guided botulinum toxin injection course","school":"PARM","start":"2019-03","end":"2019-03"}
    ]'::jsonb
  where profile_id = bea;

  update provider_details set
    credentials = 'PTRP', years_experience = 7, visit_modes = '{in_person,home}',
    headline = 'Sports and post-operative physical therapy · ACL, shoulder and back pain',
    about = 'Licensed PT focused on getting athletes and weekend warriors back to sport after injury or surgery. '
         || 'Home visits within Makati and BGC.',
    prc_license_number = '0445566', prc_registered_name = 'Marco dela Rosa', prc_expiry = today + 420,
    prc_status = 'verified', philhealth_status = 'verified', verification_status = 'verified',
    education = '[
      {"kind":"college","title":"BS Physical Therapy","school":"University of Santo Tomas","start":"2013-06","end":"2018-04"},
      {"kind":"other","title":"Certified Kinesio Taping Practitioner","school":"Kinesio Taping Association","start":"2021-08","end":"2021-08"}
    ]'::jsonb
  where profile_id = marco;

  -- ---------------------------------------------------------------- clinics
  insert into clinics (name, street_address, location, lat, lng, phone, established_year, clinician_count, address_verified, created_by)
  values ('BGC Rehab & Wellness Clinic', '5th Ave. corner 26th St., Bonifacio Global City', 'Taguig City, Metro Manila',
          14.5509, 121.0503, '+63 2 8812 3401', 2016, 14, true, bea)
  returning id into bea_clinic;
  insert into provider_clinics (provider_id, clinic_id, schedule_text, visit_modes, is_primary)
  values (bea, bea_clinic, 'Mon to Fri · 9 AM to 5 PM', '{in_person,online}', true);

  select id into metro from clinics where name = 'Metro Rehab & Therapy Center';
  if metro is null then
    insert into clinics (name, street_address, location, lat, lng, address_verified, created_by)
    values ('Metro Rehab & Therapy Center', 'Chino Roces Ave.', 'Makati City, Metro Manila', 14.5490, 121.0170, true, marco)
    returning id into metro;
  end if;
  insert into provider_clinics (provider_id, clinic_id, schedule_text, visit_modes, is_primary)
  values (marco, metro, 'Mon to Sat · 8 AM to 4 PM', '{in_person,home}', true);

  -- ---------------------------------------------------------------- services + coverage
  insert into services (provider_id, name, duration_min, starting_fee, sort_order) values
    (bea, 'Initial physiatric consultation', 45, 1500, 0),
    (bea, 'Follow-up consultation', 20, 1000, 1),
    (bea, 'Online consultation', 30, 1200, 2),
    (bea, 'Botulinum toxin injection', 30, 3500, 3),
    (bea, 'Disability / PWD assessment', 40, 1500, 4),
    (marco, 'Physical therapy session', 60, 900, 0),
    (marco, 'Initial PT evaluation', 60, 1000, 1),
    (marco, 'Home physical therapy session', 60, 1600, 2),
    (marco, 'Sports injury screening', 45, 800, 3);
  update provider_details set fee_min = 1000, fee_max = 3500 where profile_id = bea;
  update provider_details set fee_min = 800, fee_max = 1600 where profile_id = marco;

  insert into provider_coverage (provider_id, coverage_id)
  select bea, id from coverage_options where slug in
    ('philhealth-cwd-mobility', 'philhealth-adult-z-morph', 'guarantee-letter', 'dswd', 'maxicare', 'intellicare', 'medicard', 'philcare');
  insert into provider_coverage (provider_id, coverage_id)
  select marco, id from coverage_options where slug in
    ('philhealth-cwd-mobility', 'guarantee-letter', 'maxicare', 'intellicare', 'valucare');

  -- ---------------------------------------------------------------- open slots (next 3 weeks, weekdays)
  for v_day in select generate_series(today, today + 20, interval '1 day')::date loop
    continue when extract(isodow from v_day) > 5;
    foreach v_hour in array array[9, 10, 11, 13, 14, 15, 16] loop
      continue when random() < 0.3;
      insert into availability_slots (provider_id, clinic_id, starts_at, duration_min, mode)
      values (bea, bea_clinic, (v_day + make_time(v_hour, 0, 0)) at time zone 'Asia/Manila', 60, 'in_person')
      on conflict do nothing;
      continue when random() < 0.2;
      insert into availability_slots (provider_id, clinic_id, starts_at, duration_min, mode)
      values (marco, metro, (v_day + make_time(v_hour, 0, 0)) at time zone 'Asia/Manila', 60, 'in_person')
      on conflict do nothing;
    end loop;
  end loop;

  -- ---------------------------------------------------------------- appointments
  -- Dr. Bea's day today: one done, one in the room, one waiting, two later.
  perform pg_temp.rehub_appt(tess, bea, bea_clinic, 'Follow-up consultation', (today + time '08:30') at time zone 'Asia/Manila',
    'completed', 'philhealth-adult-z-morph', 'Post-stroke follow-up, right-sided weakness', 'Teresa Villanueva', '+639191110001');
  perform pg_temp.rehub_appt(nonoy, bea, bea_clinic, 'Botulinum toxin injection', (today + time '09:30') at time zone 'Asia/Manila',
    'in_room', 'maxicare', 'Spasticity, left arm', 'Arnel Bautista', '+639191110002');
  perform pg_temp.rehub_appt(jun, bea, bea_clinic, 'Initial physiatric consultation', (today + time '10:30') at time zone 'Asia/Manila',
    'checked_in', 'intellicare', 'Low back pain radiating to left leg for 3 weeks', 'Jun Ramos', '+639181234504');
  perform pg_temp.rehub_appt(lia, bea, bea_clinic, 'Follow-up consultation', (today + time '14:00') at time zone 'Asia/Manila',
    'booked', 'maxicare', 'Review after 6 weeks of therapy', 'Lia Mercado', '+639181234503');
  perform pg_temp.rehub_appt(grace, bea, bea_clinic, 'Disability / PWD assessment', (today + time '15:30') at time zone 'Asia/Manila',
    'booked', null, 'PWD ID requirements', 'Grace Tan', '+639191110003');
  -- History and upcoming
  perform pg_temp.rehub_appt(lia, bea, bea_clinic, 'Initial physiatric consultation', (today - 42 + time '10:00') at time zone 'Asia/Manila',
    'completed', 'maxicare', 'Knee pain after ACL reconstruction', 'Lia Mercado', '+639181234503');
  perform pg_temp.rehub_appt(lia, bea, bea_clinic, 'Follow-up consultation', (today - 14 + time '11:00') at time zone 'Asia/Manila',
    'cancelled', 'maxicare', 'Progress check', 'Lia Mercado', '+639181234503');
  perform pg_temp.rehub_appt(tess, bea, bea_clinic, 'Follow-up consultation', (today + 9 + time '09:00') at time zone 'Asia/Manila',
    'booked', 'philhealth-adult-z-morph', 'Monthly review', 'Teresa Villanueva', '+639191110001');

  -- Marco: Lia's PT sessions (past + upcoming), Jun tomorrow-ish
  perform pg_temp.rehub_appt(lia, marco, metro, 'Initial PT evaluation', (today - 40 + time '15:00') at time zone 'Asia/Manila',
    'completed', 'maxicare', 'Referred by Dr. Santiago, post-ACL rehab', 'Lia Mercado', '+639181234503');
  perform pg_temp.rehub_appt(lia, marco, metro, 'Physical therapy session', (today - 7 + time '15:00') at time zone 'Asia/Manila',
    'completed', 'maxicare', 'Session 10 of 12', 'Lia Mercado', '+639181234503');
  perform pg_temp.rehub_appt(lia, marco, metro, 'Physical therapy session', (today + 2 + time '15:00') at time zone 'Asia/Manila',
    'booked', 'maxicare', 'Session 11 of 12', 'Lia Mercado', '+639181234503');
  perform pg_temp.rehub_appt(jun, marco, metro, 'Sports injury screening', (today + time '11:00') at time zone 'Asia/Manila',
    'booked', null, 'Running-related shin pain', 'Jun Ramos', '+639181234504');
  perform pg_temp.rehub_appt(grace, marco, metro, 'Physical therapy session', (today + time '09:00') at time zone 'Asia/Manila',
    'completed', 'guarantee-letter', 'Frozen shoulder', 'Grace Tan', '+639191110003');

  -- Fill in birthdays/sex on the auto-created patient records.
  update patient_records set birth_date = '1994-03-12', sex = 'F' where patient_profile_id = lia;
  update patient_records set birth_date = '1988-11-02', sex = 'M' where patient_profile_id = jun;
  update patient_records set birth_date = '1957-06-21', sex = 'F' where patient_profile_id = tess;
  update patient_records set birth_date = '1971-01-30', sex = 'M' where patient_profile_id = nonoy;
  update patient_records set birth_date = '1966-09-09', sex = 'F' where patient_profile_id = grace;

  -- A walk-in child patient of Dr. Bea, to refer to OT.
  insert into patient_records (provider_id, full_name, birth_date, sex, contact_number, notes)
  values (bea, 'Nathan Cruz', today - interval '7 years 4 months', 'M', '+639171112233', 'Spastic diplegic CP, GMFCS II. Mother: Carmela Cruz.')
  returning id into rec_nathan;

  select id into rec_lia  from patient_records where provider_id = bea and patient_profile_id = lia;
  select id into rec_jun  from patient_records where provider_id = marco and patient_profile_id = jun;
  select id into rec_tess from patient_records where provider_id = bea and patient_profile_id = tess;

  -- ---------------------------------------------------------------- referrals
  -- 1. Bea -> Marco (specific), accepted: Lia's post-ACL rehab
  insert into referrals (from_provider_id, patient_record_id, to_profession, to_provider_id, diagnosis, problem_list, goals,
                         precautions, recommended_program, validity, follow_up, coverage_ids, status, created_at)
  values (bea, rec_lia, 'Physical therapist', marco,
          'S/P arthroscopic ACL reconstruction, left knee (hamstring graft)',
          E'Quadriceps weakness, left\nLimited knee flexion (0-110°)\nAntalgic gait on stairs',
          'Full knee ROM and return to jogging by 12 weeks. Independent stair climbing in 4 weeks.',
          'No open-chain knee extension 90-45° for 12 weeks. Watch for effusion.',
          'PT 2-3x a week for 12 sessions: ROM, quad strengthening, gait and balance training, home exercises.',
          'Valid for 3 months from date of issue', 'Re-evaluation with referring physician after 12 sessions',
          array(select id from coverage_options where slug = 'maxicare'), 'sent', now() - interval '41 days')
  returning id into r;
  update referrals set status = 'accepted', responded_at = now() - interval '41 days' + interval '3 hours',
                       sent_at = now() - interval '41 days' where id = r;

  -- 2. Bea -> any OT, waiting: Nathan (Carla and other OTs see it)
  insert into referrals (from_provider_id, patient_record_id, to_profession, diagnosis, problem_list, goals,
                         precautions, recommended_program, validity, follow_up, coverage_ids, status)
  values (bea, rec_nathan, 'Occupational therapist',
          'Spastic diplegic cerebral palsy, GMFCS level II',
          E'Poor fine motor control\nDifficulty with buttons and utensils\nSensory seeking behaviour',
          'Independent feeding with adapted spoon and dressing upper body in 3 months.',
          'Seizure precautions (on levetiracetam). Fall risk.',
          'OT 2x a week for 12 weeks: fine motor, ADL training, sensory integration; caregiver training.',
          'Valid for 6 months from date of issue', 'Progress report after 1 month',
          array(select id from coverage_options where slug = 'philhealth-cwd-developmental'), 'sent');
  update referrals set sent_at = now() - interval '2 days' where from_provider_id = bea and patient_record_id = rec_nathan;

  -- 3. Marco -> Bea, waiting in Bea's inbox: Jun's back pain
  insert into referrals (from_provider_id, patient_record_id, to_profession, to_provider_id, diagnosis, problem_list, goals,
                         precautions, recommended_program, validity, follow_up, coverage_ids, status)
  values (marco, rec_jun, 'Physiatrist', bea,
          'Low back pain with left L5 radicular symptoms, not improving with 4 weeks of PT',
          E'Pain 7/10 on sitting > 30 min\nPositive straight leg raise, left\nNumbness over left dorsum of foot',
          'Medical evaluation, imaging if needed, and a plan to continue PT safely.',
          'Avoid heavy lifting. Refer to ER if bladder or bowel changes.',
          'Physiatry consult; continue PT 2x a week after clearance.',
          'Valid for 1 month from date of issue', 'Return to referring PT with recommendations',
          array(select id from coverage_options where slug = 'intellicare'), 'sent');
  update referrals set sent_at = now() - interval '5 hours' where from_provider_id = marco and patient_record_id = rec_jun;

  -- 4. Ramon (demo) -> Bea, waiting: Teresa second opinion (needs a record on Ramon's side)
  if ramon is not null then
    insert into patient_records (provider_id, patient_profile_id, full_name, birth_date, sex, contact_number)
    values (ramon, tess, 'Teresa Villanueva', '1957-06-21', 'F', '+639191110001')
    on conflict do nothing;
    insert into referrals (from_provider_id, patient_record_id, to_profession, to_provider_id, diagnosis, goals,
                           recommended_program, validity, follow_up, status)
    select ramon, id, 'Physiatrist', bea, 'Post-stroke spasticity, right upper limb (MAS 2)',
           'Evaluate for botulinum toxin injection to improve hand opening.',
           'Spasticity clinic evaluation; continue OT.', 'Valid for 3 months from date of issue', 'Send injection plan to referring physician', 'sent'
    from patient_records where provider_id = ramon and patient_profile_id = tess;
    update referrals set sent_at = now() - interval '1 day 2 hours' where from_provider_id = ramon and to_provider_id = bea;
  end if;

  -- 5. Bea draft: Teresa -> SLP
  insert into referrals (from_provider_id, patient_record_id, to_profession, diagnosis, validity, status)
  values (bea, rec_tess, 'Speech-language pathologist', 'Post-stroke dysphagia, mild', 'Valid for 3 months from date of issue', 'draft');

  -- ---------------------------------------------------------------- messages
  perform pg_temp.rehub_msg(lia, bea, 'Hi Dr. Santiago! My knee feels a lot better. Should I still bring my MRI to the follow-up?', now() - interval '1 day 3 hours', true);
  perform pg_temp.rehub_msg(bea, lia, 'Hi Lia, glad to hear that. Yes please bring the MRI CD and your PT progress notes from Marco.', now() - interval '1 day 2 hours', true);
  perform pg_temp.rehub_msg(lia, bea, 'Noted, thank you po! See you at 2 PM.', now() - interval '40 minutes', false);

  perform pg_temp.rehub_msg(marco, bea, 'Doc, I sent you a referral for Jun Ramos. SLR still positive after 4 weeks, I''d like your eval before progressing his program.', now() - interval '5 hours', false);

  perform pg_temp.rehub_msg(bea, marco, 'Thanks for taking Lia. She mentioned stairs are easier now. Can you send a progress note before session 12?', now() - interval '8 days', true);
  perform pg_temp.rehub_msg(marco, bea, 'Will do, Doc. Knee flexion is now 0-130, single-leg squat improving.', now() - interval '7 days 20 hours', true);

  perform pg_temp.rehub_msg(jun, marco, 'Hi Marco, is it okay to keep running 5k while waiting for the doctor''s consult?', now() - interval '3 hours', true);
  perform pg_temp.rehub_msg(marco, jun, 'Hi Jun, let''s hold off running for now. Walking is fine. See you on your next session.', now() - interval '2 hours 30 minutes', false);

  raise notice 'Test accounts created.';
end
$seed$;
