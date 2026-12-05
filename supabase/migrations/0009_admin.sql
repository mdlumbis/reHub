-- reHUB: admin role and tools. Run AFTER 0008.
--   * profiles.is_admin / is_active; users can no longer edit these (or any column but their own details)
--   * provider verification note + who/when
--   * admin_* functions: the only way admins read across users and change verification
--   * admins can view PRC ID photos
--   * admin_actions: audit log of every admin change
-- Make someone an admin (by hand, in the SQL editor):
--   update profiles set is_admin = true where email = 'someone@example.com';

alter table public.profiles
  add column is_admin   boolean not null default false,
  add column is_active  boolean not null default true;

-- Users edit only their own details, never role / is_admin / is_active / username.
revoke update on public.profiles from authenticated, anon;
grant update (first_name, middle_name, last_name, full_name, contact_number, location, updated_at)
  on public.profiles to authenticated;

alter table public.provider_details
  add column verification_note  text,          -- reason shown to the provider when rejected
  add column verified_at        timestamptz,
  add column verified_by        uuid references public.profiles (id) on delete set null;

create or replace function public.is_admin()
returns boolean
language sql stable
security definer set search_path = public
as $$
  select coalesce((select is_admin and is_active from profiles where id = auth.uid()), false);
$$;
grant execute on function public.is_admin() to authenticated, anon;

-- Deactivated accounts disappear from search.
create or replace view public.public_providers as
select
  p.id, p.username, p.first_name, p.last_name,
  pd.profession, pd.specializations, pd.credentials, pd.headline, pd.about, pd.years_experience,
  pd.visit_modes, pd.photo_url, pd.prc_status, pd.parm_status, pd.philhealth_status
from public.profiles p
join public.provider_details pd on pd.profile_id = p.id
where pd.verification_status = 'verified' and p.is_active;

-- ===========================================================================
-- Audit log
-- ===========================================================================
create table public.admin_actions (
  id          bigserial primary key,
  admin_id    uuid references public.profiles (id) on delete set null,
  action      text not null,
  target_id   uuid,
  detail      jsonb,
  created_at  timestamptz not null default now()
);
alter table public.admin_actions enable row level security;
create policy "Admins read the audit log" on public.admin_actions for select using (public.is_admin());

create or replace function public.require_admin()
returns void language plpgsql stable security definer set search_path = public as $$
begin
  if not is_admin() then
    raise exception 'Admins only.' using errcode = '42501';
  end if;
end $$;

-- ===========================================================================
-- Overview
-- ===========================================================================
create or replace function public.admin_stats()
returns jsonb
language plpgsql stable
security definer set search_path = public
as $$
begin
  perform require_admin();
  return jsonb_build_object(
    'patients',           (select count(*) from profiles where role = 'patient'),
    'providers',          (select count(*) from profiles where role = 'provider'),
    'inactive',           (select count(*) from profiles where not is_active),
    'pending_providers',  (select count(*) from provider_details where verification_status = 'pending'),
    'verified_providers', (select count(*) from provider_details where verification_status = 'verified'),
    'pending_clinics',    (select count(*) from clinics where not address_verified),
    'appointments_today', (select count(*) from appointments
                           where (starts_at at time zone 'Asia/Manila')::date = (now() at time zone 'Asia/Manila')::date
                             and status <> 'cancelled'),
    'appointments_week',  (select count(*) from appointments where created_at > now() - interval '7 days'),
    'referrals_open',     (select count(*) from referrals where status = 'sent'),
    'messages_week',      (select count(*) from messages where created_at > now() - interval '7 days')
  );
end $$;

-- ===========================================================================
-- Provider verification
-- ===========================================================================
create or replace function public.admin_providers(p_status text default 'pending')
returns table (
  id uuid, username text, email text, first_name text, last_name text, contact_number text, location text,
  is_active boolean, created_at timestamptz,
  profession text, credentials text, specializations text[], headline text, years_experience smallint,
  prc_license_number text, prc_expiry date, prc_id_path text,
  verification_status verification_status, prc_status verification_status, parm_status verification_status,
  philhealth_status verification_status, verification_note text, verified_at timestamptz,
  education jsonb, clinics jsonb, services int, coverage int
)
language plpgsql stable
security definer set search_path = public
as $$
begin
  perform require_admin();
  return query
  select p.id, p.username, p.email, p.first_name, p.last_name, p.contact_number, p.location, p.is_active, p.created_at,
         pd.profession, pd.credentials, pd.specializations, pd.headline, pd.years_experience,
         pd.prc_license_number, pd.prc_expiry, pd.prc_id_path,
         pd.verification_status, pd.prc_status, pd.parm_status, pd.philhealth_status, pd.verification_note, pd.verified_at,
         pd.education,
         coalesce((select jsonb_agg(jsonb_build_object('id', c.id, 'name', c.name, 'address',
                     concat_ws(', ', c.street_address, c.location), 'verified', c.address_verified) order by pc.is_primary desc)
                   from provider_clinics pc join clinics c on c.id = pc.clinic_id where pc.provider_id = p.id), '[]'::jsonb),
         (select count(*)::int from services s where s.provider_id = p.id and s.is_active),
         (select count(*)::int from provider_coverage pc where pc.provider_id = p.id)
  from profiles p
  join provider_details pd on pd.profile_id = p.id
  where p_status = 'all' or pd.verification_status::text = p_status
  order by p.created_at desc;
end $$;

-- p_decision: 'verified' | 'rejected' | 'pending'
create or replace function public.admin_set_verification(p_provider uuid, p_decision text, p_note text default null)
returns void
language plpgsql
security definer set search_path = public
as $$
declare v_status verification_status;
begin
  perform require_admin();
  if p_decision not in ('verified', 'rejected', 'pending') then
    raise exception 'Unknown decision.' using errcode = 'P0001';
  end if;
  if p_decision = 'rejected' and coalesce(trim(p_note), '') = '' then
    raise exception 'Give the provider a reason.' using errcode = 'P0001';
  end if;
  v_status := p_decision::verification_status;

  update provider_details set
    verification_status = v_status,
    prc_status = v_status,
    parm_status = case when profession = 'Physiatrist' and v_status = 'verified' then coalesce(parm_status, 'verified') else parm_status end,
    verification_note = case when v_status = 'rejected' then trim(p_note) else nullif(trim(p_note), '') end,
    verified_at = case when v_status = 'verified' then now() end,
    verified_by = auth.uid(),
    updated_at = now()
  where profile_id = p_provider;
  if not found then
    raise exception 'Provider not found.' using errcode = 'P0002';
  end if;

  insert into admin_actions (admin_id, action, target_id, detail)
  values (auth.uid(), 'verification:' || p_decision, p_provider, jsonb_build_object('note', p_note));
end $$;

-- ===========================================================================
-- Clinics
-- ===========================================================================
create or replace function public.admin_clinics(p_filter text default 'pending')
returns table (
  id uuid, name text, street_address text, location text, phone text, lat double precision, lng double precision,
  address_verified boolean, created_at timestamptz, created_by_name text, providers jsonb
)
language plpgsql stable
security definer set search_path = public
as $$
begin
  perform require_admin();
  return query
  select c.id, c.name, c.street_address, c.location, c.phone, c.lat, c.lng, c.address_verified, c.created_at,
         display_name(c.created_by),
         coalesce((select jsonb_agg(display_name(pc.provider_id)) from provider_clinics pc where pc.clinic_id = c.id), '[]'::jsonb)
  from clinics c
  where p_filter = 'all' or (p_filter = 'pending' and not c.address_verified) or (p_filter = 'verified' and c.address_verified)
  order by c.address_verified, c.created_at desc;
end $$;

create or replace function public.admin_set_clinic_verified(p_clinic uuid, p_verified boolean)
returns void
language plpgsql
security definer set search_path = public
as $$
begin
  perform require_admin();
  update clinics set address_verified = p_verified where id = p_clinic;
  if not found then
    raise exception 'Clinic not found.' using errcode = 'P0002';
  end if;
  insert into admin_actions (admin_id, action, target_id) values (auth.uid(), 'clinic:' || case when p_verified then 'verify' else 'unverify' end, p_clinic);
end $$;

-- ===========================================================================
-- Users
-- ===========================================================================
create or replace function public.admin_users(p_query text default null, p_role text default null, p_limit int default 50, p_offset int default 0)
returns table (
  id uuid, username text, email text, full_name text, role user_role, is_admin boolean, is_active boolean,
  contact_number text, location text, created_at timestamptz, last_sign_in_at timestamptz,
  verification_status verification_status, total bigint
)
language plpgsql stable
security definer set search_path = public
as $$
begin
  perform require_admin();
  return query
  select p.id, p.username, p.email, display_name(p.id), p.role, p.is_admin, p.is_active,
         p.contact_number, p.location, p.created_at, u.last_sign_in_at, pd.verification_status,
         count(*) over ()
  from profiles p
  left join auth.users u on u.id = p.id
  left join provider_details pd on pd.profile_id = p.id
  where (p_role is null or p_role = '' or p.role::text = p_role or (p_role = 'admin' and p.is_admin))
    and (p_query is null or p_query = ''
         or concat_ws(' ', p.first_name, p.last_name, p.email, p.username) ilike '%' || p_query || '%')
  order by p.created_at desc
  limit least(greatest(p_limit, 1), 200) offset greatest(p_offset, 0);
end $$;

-- Deactivating blocks log in (auth ban) and hides the user from search. Can't target yourself.
create or replace function public.admin_set_user_active(p_user uuid, p_active boolean, p_note text default null)
returns void
language plpgsql
security definer set search_path = public
as $$
begin
  perform require_admin();
  if p_user = auth.uid() then
    raise exception 'You can''t deactivate your own account.' using errcode = 'P0001';
  end if;
  update profiles set is_active = p_active, updated_at = now() where id = p_user;
  if not found then
    raise exception 'User not found.' using errcode = 'P0002';
  end if;
  update auth.users set banned_until = case when p_active then null else 'infinity'::timestamptz end where id = p_user;
  insert into admin_actions (admin_id, action, target_id, detail)
  values (auth.uid(), case when p_active then 'user:reactivate' else 'user:deactivate' end, p_user, jsonb_build_object('note', p_note));
end $$;

create or replace function public.admin_set_admin(p_user uuid, p_admin boolean)
returns void
language plpgsql
security definer set search_path = public
as $$
begin
  perform require_admin();
  if p_user = auth.uid() and not p_admin then
    raise exception 'You can''t remove your own admin access.' using errcode = 'P0001';
  end if;
  update profiles set is_admin = p_admin, updated_at = now() where id = p_user;
  insert into admin_actions (admin_id, action, target_id) values (auth.uid(), case when p_admin then 'admin:grant' else 'admin:revoke' end, p_user);
end $$;

-- ===========================================================================
-- Activity
-- ===========================================================================
create or replace function public.admin_appointments(p_limit int default 100)
returns table (
  id uuid, starts_at timestamptz, status appointment_status, mode visit_mode, patient_name text, provider_name text,
  service text, coverage text, quoted_fee numeric, created_at timestamptz, cancelled_by text, cancel_reason cancel_reason
)
language plpgsql stable
security definer set search_path = public
as $$
begin
  perform require_admin();
  return query
  select a.id, a.starts_at, a.status, a.mode, a.patient_full_name, display_name(a.provider_id),
         s.name, co.short_name, a.quoted_fee, a.created_at, a.cancelled_by, a.cancel_reason
  from appointments a
  left join services s on s.id = a.service_id
  left join coverage_options co on co.id = a.coverage_id
  order by a.starts_at desc
  limit least(greatest(p_limit, 1), 500);
end $$;

create or replace function public.admin_referrals(p_limit int default 100)
returns table (
  id uuid, status referral_status, from_name text, to_name text, to_profession text, patient_name text,
  diagnosis text, created_at timestamptz, sent_at timestamptz, responded_at timestamptz
)
language plpgsql stable
security definer set search_path = public
as $$
begin
  perform require_admin();
  return query
  select r.id, r.status, display_name(r.from_provider_id),
         case when r.to_provider_id is not null then display_name(r.to_provider_id) end,
         r.to_profession, pr.full_name, r.diagnosis, r.created_at, r.sent_at, r.responded_at
  from referrals r
  join patient_records pr on pr.id = r.patient_record_id
  where r.status <> 'draft'
  order by coalesce(r.sent_at, r.created_at) desc
  limit least(greatest(p_limit, 1), 500);
end $$;

create or replace function public.admin_log(p_limit int default 100)
returns table (id bigint, admin_name text, action text, target_name text, detail jsonb, created_at timestamptz)
language plpgsql stable
security definer set search_path = public
as $$
begin
  perform require_admin();
  return query
  select l.id, display_name(l.admin_id), l.action,
         coalesce(display_name(l.target_id), (select c.name from clinics c where c.id = l.target_id)),
         l.detail, l.created_at
  from admin_actions l
  order by l.created_at desc
  limit least(greatest(p_limit, 1), 500);
end $$;

revoke execute on function public.require_admin() from public;
grant execute on function
  public.admin_stats(), public.admin_providers(text), public.admin_set_verification(uuid, text, text),
  public.admin_clinics(text), public.admin_set_clinic_verified(uuid, boolean),
  public.admin_users(text, text, int, int), public.admin_set_user_active(uuid, boolean, text),
  public.admin_set_admin(uuid, boolean), public.admin_appointments(int), public.admin_referrals(int), public.admin_log(int)
to authenticated;

-- A rejected provider who updates their profile goes back into the review queue.
create or replace function public.request_verification_review()
returns void
language sql
security definer set search_path = public
as $$
  update provider_details set verification_status = 'pending', prc_status = 'pending', updated_at = now()
  where profile_id = auth.uid() and verification_status = 'rejected';
$$;
grant execute on function public.request_verification_review() to authenticated;
