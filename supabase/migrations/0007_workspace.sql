-- reHUB: provider workspace and messaging.
--   * provider_details: education history, PRC ID photo path
--   * referrals: coverage to apply
--   * patient_records: auto-created when a patient books; copied to the recipient
--     when a referral is accepted
--   * referral list/detail functions (names of the other provider are not readable
--     through RLS, so these run as the owner and check access themselves)
--   * messaging: conversations + messages, patient <-> provider and provider <-> provider
-- Run AFTER 0006. Storage buckets are in 0008_storage.sql.

-- ===========================================================================
-- Provider profile additions
-- ===========================================================================
alter table public.provider_details
  add column education    jsonb not null default '[]'::jsonb,   -- [{kind, title, school, start, end}]
  add column prc_id_path  text;                                   -- object path in the private 'prc-ids' bucket

grant update (education, prc_id_path) on public.provider_details to authenticated;

-- Display name used in referrals and messages, e.g. 'Dr. Ramon Villaflor' or 'Katrina Bonifacio'.
create or replace function public.display_name(p_id uuid)
returns text
language sql stable
security definer set search_path = public
as $$
  select trim(
    case when pd.profession = 'Physiatrist' then 'Dr. ' else '' end
    || coalesce(p.first_name, '') || ' ' || coalesce(p.last_name, '')
  )
  from profiles p
  left join provider_details pd on pd.profile_id = p.id
  where p.id = p_id;
$$;

grant execute on function public.display_name(uuid) to authenticated;

-- ===========================================================================
-- Referrals: coverage the sender expects the sessions to be paid with
-- ===========================================================================
alter table public.referrals
  add column coverage_ids smallint[] not null default '{}';

-- ===========================================================================
-- Patient records follow bookings
-- ===========================================================================
create unique index patient_records_provider_patient_uq
  on public.patient_records (provider_id, patient_profile_id)
  where patient_profile_id is not null;

create or replace function public.appointments_after_insert()
returns trigger
language plpgsql
security definer set search_path = public
as $$
begin
  insert into patient_records (provider_id, patient_profile_id, full_name, contact_number)
  values (new.provider_id, new.patient_id, new.patient_full_name, new.patient_mobile)
  on conflict (provider_id, patient_profile_id) where patient_profile_id is not null do nothing;
  return new;
end;
$$;

create trigger appointments_after_insert
  after insert on public.appointments
  for each row execute function public.appointments_after_insert();

-- Accepting a referral also adds the patient to the recipient's patient list.
create or replace function public.respond_to_referral(p_referral_id uuid, p_accept boolean)
returns void
language plpgsql
security definer set search_path = public
as $$
declare
  v_ref        referrals;
  v_rec        patient_records;
  v_profession text;
begin
  select profession into v_profession from provider_details where profile_id = auth.uid();
  select * into v_ref from referrals where id = p_referral_id for update;

  -- coalesce: a NULL here must count as "no access" (0004's version let NULL through).
  if not found or v_ref.status <> 'sent' or not coalesce(
       v_ref.to_provider_id = auth.uid()
       or (v_ref.to_provider_id is null and v_ref.to_profession = v_profession), false) then
    raise exception 'Referral not found or already handled.' using errcode = 'P0002';
  end if;

  update referrals
  set status = case when p_accept then 'accepted'::referral_status else 'declined'::referral_status end,
      to_provider_id = coalesce(to_provider_id, auth.uid()),
      responded_at = now(),
      updated_at = now()
  where id = v_ref.id;

  if p_accept then
    select * into v_rec from patient_records where id = v_ref.patient_record_id;
    if v_rec.patient_profile_id is not null then
      insert into patient_records (provider_id, patient_profile_id, full_name, birth_date, sex, contact_number, notes)
      values (auth.uid(), v_rec.patient_profile_id, v_rec.full_name, v_rec.birth_date, v_rec.sex, v_rec.contact_number,
              'Referred by ' || display_name(v_ref.from_provider_id))
      on conflict (provider_id, patient_profile_id) where patient_profile_id is not null do nothing;
    elsif not exists (
      select 1 from patient_records
      where provider_id = auth.uid() and lower(full_name) = lower(v_rec.full_name)
        and birth_date is not distinct from v_rec.birth_date
    ) then
      insert into patient_records (provider_id, full_name, birth_date, sex, contact_number, notes)
      values (auth.uid(), v_rec.full_name, v_rec.birth_date, v_rec.sex, v_rec.contact_number,
              'Referred by ' || display_name(v_ref.from_provider_id));
    end if;
  end if;
end;
$$;

-- ===========================================================================
-- Referral lists and detail
-- ===========================================================================
-- True if the signed-in provider may read this referral (sender, or recipient once sent).
create or replace function public.can_read_referral(r public.referrals)
returns boolean
language sql stable
security definer set search_path = public
as $$
  select coalesce(
    r.from_provider_id = auth.uid()
    or (r.status <> 'draft' and (
          r.to_provider_id = auth.uid()
          or (r.to_provider_id is null
              and r.to_profession = (select profession from provider_details where profile_id = auth.uid())))),
    false);
$$;

-- p_box: 'received' | 'sent' | 'drafts'
create or replace function public.referral_list(p_box text)
returns table (
  id              uuid,
  status          public.referral_status,
  to_profession   text,
  to_provider_id  uuid,
  to_name         text,
  from_provider_id uuid,
  from_name       text,
  from_profession text,
  patient_name    text,
  patient_mrn     text,
  diagnosis       text,
  created_at      timestamptz,
  sent_at         timestamptz,
  responded_at    timestamptz
)
language sql stable
security definer set search_path = public
as $$
  select r.id, r.status, r.to_profession, r.to_provider_id,
         case when r.to_provider_id is not null then display_name(r.to_provider_id) end,
         r.from_provider_id, display_name(r.from_provider_id),
         (select profession from provider_details where profile_id = r.from_provider_id),
         pr.full_name, pr.mrn, r.diagnosis, r.created_at, r.sent_at, r.responded_at
  from referrals r
  join patient_records pr on pr.id = r.patient_record_id
  where case p_box
          when 'sent'   then r.from_provider_id = auth.uid() and r.status <> 'draft'
          when 'drafts' then r.from_provider_id = auth.uid() and r.status = 'draft'
          else r.from_provider_id <> auth.uid() and can_read_referral(r)
        end
  order by coalesce(r.sent_at, r.created_at) desc;
$$;

create or replace function public.referral_detail(p_id uuid)
returns jsonb
language plpgsql stable
security definer set search_path = public
as $$
declare
  r   referrals;
  pr  patient_records;
begin
  select * into r from referrals where id = p_id;
  if not found or not can_read_referral(r) then
    return null;
  end if;
  select * into pr from patient_records where id = r.patient_record_id;

  return to_jsonb(r) || jsonb_build_object(
    'from_name', display_name(r.from_provider_id),
    'from_profession', (select profession from provider_details where profile_id = r.from_provider_id),
    'from_prc', (select prc_license_number from provider_details where profile_id = r.from_provider_id),
    'from_username', (select username from profiles where id = r.from_provider_id),
    'to_name', case when r.to_provider_id is not null then display_name(r.to_provider_id) end,
    'is_sender', r.from_provider_id = auth.uid(),
    'patient', jsonb_build_object(
      'full_name', pr.full_name, 'mrn', pr.mrn, 'birth_date', pr.birth_date,
      'sex', pr.sex, 'contact_number', pr.contact_number),
    'coverage', coalesce((
      select jsonb_agg(co.name order by co.sort_order)
      from coverage_options co where co.id = any (r.coverage_ids)), '[]'::jsonb)
  );
end;
$$;

grant execute on function public.can_read_referral(public.referrals) to authenticated;
grant execute on function public.referral_list(text) to authenticated;
grant execute on function public.referral_detail(uuid) to authenticated;

-- ===========================================================================
-- Messaging
-- ===========================================================================
create table public.conversations (
  id               uuid primary key default gen_random_uuid(),
  member_a         uuid not null references public.profiles (id) on delete cascade,
  member_b         uuid not null references public.profiles (id) on delete cascade,
  last_message_at  timestamptz,
  created_at       timestamptz not null default now(),
  check (member_a < member_b),
  unique (member_a, member_b)
);

create table public.messages (
  id               uuid primary key default gen_random_uuid(),
  conversation_id  uuid not null references public.conversations (id) on delete cascade,
  sender_id        uuid not null references public.profiles (id) on delete cascade,
  body             text not null check (length(trim(body)) between 1 and 4000),
  created_at       timestamptz not null default now(),
  read_at          timestamptz
);

create index messages_conversation_idx on public.messages (conversation_id, created_at);

alter table public.conversations enable row level security;
alter table public.messages      enable row level security;

create policy "Members read conversations" on public.conversations for select
  using (auth.uid() in (member_a, member_b));

create policy "Members read messages" on public.messages for select using (
  exists (select 1 from public.conversations c
          where c.id = conversation_id and auth.uid() in (c.member_a, c.member_b)));

create policy "Members send messages" on public.messages for insert with check (
  sender_id = auth.uid()
  and exists (select 1 from public.conversations c
              where c.id = conversation_id and auth.uid() in (c.member_a, c.member_b)));

-- Recipients mark messages read; nothing else is editable.
create policy "Recipients mark read" on public.messages for update using (
  sender_id <> auth.uid()
  and exists (select 1 from public.conversations c
              where c.id = conversation_id and auth.uid() in (c.member_a, c.member_b)));

revoke insert, update, delete on public.conversations from authenticated, anon;
revoke update, delete on public.messages from authenticated, anon;
grant update (read_at) on public.messages to authenticated;

create or replace function public.messages_after_insert()
returns trigger
language plpgsql
security definer set search_path = public
as $$
begin
  update conversations set last_message_at = new.created_at where id = new.conversation_id;
  return new;
end;
$$;

create trigger messages_after_insert
  after insert on public.messages
  for each row execute function public.messages_after_insert();

-- Find or start a conversation. At least one side must be a provider (no patient-to-patient).
create or replace function public.start_conversation(p_other uuid)
returns uuid
language plpgsql
security definer set search_path = public
as $$
declare
  v_a  uuid := least(auth.uid(), p_other);
  v_b  uuid := greatest(auth.uid(), p_other);
  v_id uuid;
begin
  if auth.uid() is null then
    raise exception 'You need to be logged in.' using errcode = '28000';
  end if;
  if p_other is null or p_other = auth.uid() or not exists (select 1 from profiles where id = p_other) then
    raise exception 'That person can''t be messaged.' using errcode = 'P0001';
  end if;
  if not exists (select 1 from profiles where id in (auth.uid(), p_other) and role = 'provider') then
    raise exception 'Messages are between patients and providers.' using errcode = 'P0001';
  end if;

  select id into v_id from conversations where member_a = v_a and member_b = v_b;
  if v_id is null then
    insert into conversations (member_a, member_b) values (v_a, v_b)
    on conflict (member_a, member_b) do nothing
    returning id into v_id;
    if v_id is null then
      select id into v_id from conversations where member_a = v_a and member_b = v_b;
    end if;
  end if;
  return v_id;
end;
$$;

create or replace function public.my_conversations()
returns table (
  id              uuid,
  other_id        uuid,
  other_name      text,
  other_role      public.user_role,
  other_username  text,
  other_photo     text,
  last_body       text,
  last_sender_id  uuid,
  last_message_at timestamptz,
  unread          integer
)
language sql stable
security definer set search_path = public
as $$
  select c.id, o.id, display_name(o.id), o.role, o.username,
         (select photo_url from provider_details where profile_id = o.id),
         m.body, m.sender_id, c.last_message_at,
         (select count(*)::int from messages x
          where x.conversation_id = c.id and x.sender_id <> auth.uid() and x.read_at is null)
  from conversations c
  join profiles o on o.id = case when c.member_a = auth.uid() then c.member_b else c.member_a end
  left join lateral (
    select body, sender_id from messages where conversation_id = c.id order by created_at desc limit 1
  ) m on true
  where auth.uid() in (c.member_a, c.member_b)
  order by c.last_message_at desc nulls last, c.created_at desc;
$$;

create or replace function public.unread_message_count()
returns integer
language sql stable
security definer set search_path = public
as $$
  select count(*)::int
  from messages m join conversations c on c.id = m.conversation_id
  where auth.uid() in (c.member_a, c.member_b) and m.sender_id <> auth.uid() and m.read_at is null;
$$;

grant execute on function public.start_conversation(uuid) to authenticated;
grant execute on function public.my_conversations() to authenticated;
grant execute on function public.unread_message_count() to authenticated;
