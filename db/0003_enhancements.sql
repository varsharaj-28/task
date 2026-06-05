-- Run this AFTER 0002_full_schema.sql in Supabase SQL editor.
-- Adds: verification_codes, completed_at tracking, admin policies, email triggers.

-- ============ 1. verification_codes table ============
create table if not exists public.verification_codes (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references auth.users(id) on delete cascade not null,
  verification_code text not null,
  type text not null default 'email_verification',
  expires_at timestamptz not null,
  created_at timestamptz not null default now()
);

create index if not exists verification_codes_user_id_idx on public.verification_codes(user_id);
create index if not exists verification_codes_code_idx on public.verification_codes(verification_code);

grant select, insert, update, delete on public.verification_codes to authenticated;
grant all on public.verification_codes to service_role;

alter table public.verification_codes enable row level security;

create policy "verification_codes_manage_own" on public.verification_codes
  for all to authenticated using (auth.uid() = user_id) with check (auth.uid() = user_id);

-- ============ 2. Add completed_at to tasks ============
alter table public.tasks
  add column if not exists completed_at timestamptz;

-- Update completed_at when status changes to completed
create or replace function public.set_completed_at()
returns trigger language plpgsql as $$
begin
  if new.status = 'completed' and (old.status is distinct from 'completed') then
    new.completed_at = now();
  elsif new.status is distinct from 'completed' then
    new.completed_at = null;
  end if;
  return new;
end $$;

drop trigger if exists tasks_set_completed_at on public.tasks;
create trigger tasks_set_completed_at
  before update on public.tasks
  for each row execute function public.set_completed_at();

-- ============ 3. Admin view policies ============
-- Admins can view all tasks
create policy "tasks_select_admin" on public.tasks
  for select to authenticated using (
    exists (select 1 from public.user_roles where user_id = auth.uid() and role = 'admin')
  );

-- Admins can view all notifications
create policy "notifs_select_admin" on public.notifications
  for select to authenticated using (
    exists (select 1 from public.user_roles where user_id = auth.uid() and role = 'admin')
  );

-- Admins can view all user_roles
create policy "roles_select_admin" on public.user_roles
  for select to authenticated using (
    exists (select 1 from public.user_roles where user_id = auth.uid() and role = 'admin')
  );

-- ============ 4. Admin users view (for listing all users) ============
create or replace view public.all_users as
select
  au.id,
  au.email,
  au.created_at,
  au.last_sign_in_at,
  coalesce(ur.role, 'user'::public.app_role) as role,
  exists (select 1 from public.tasks t where t.user_id = au.id) as has_tasks,
  (select count(*) from public.tasks t where t.user_id = au.id) as task_count
from auth.users au
left join public.user_roles ur on ur.user_id = au.id;

grant select on public.all_users to authenticated;

-- ============ 5. Notification email tracking ============
alter table public.notifications
  add column if not exists type text not null default 'in_app',
  add column if not exists title text,
  add column if not exists email_sent boolean not null default false;

-- ============ 6. Update handle_new_user to store full_name ============
-- Drop and recreate to include full_name from user_metadata
create or replace function public.handle_new_user()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  insert into public.user_roles(user_id, role) values (new.id, 'user') on conflict do nothing;
  return new;
end $$;

-- ============ 7. Helper function: get user role ============
create or replace function public.get_user_role(_user_id uuid)
returns public.app_role language sql stable security definer set search_path = public as $$
  select role from public.user_roles where user_id = _user_id limit 1;
$$;

-- ============ 8. Function to create verification code ============
create or replace function public.create_verification_code(_user_id uuid, _type text default 'email_verification')
returns text language plpgsql security definer set search_path = public as $$
declare
  code text;
  _expires_at timestamptz;
begin
  -- Generate 6-digit code
  code := lpad(floor(random() * 1000000)::int::text, 6, '0');
  _expires_at := now() + interval '5 minutes';

  insert into public.verification_codes(user_id, verification_code, type, expires_at)
  values (_user_id, code, _type, _expires_at);

  return code;
end $$;

-- ============ 9. Function to verify code ============
create or replace function public.verify_verification_code(_user_id uuid, _code text)
returns boolean language plpgsql security definer set search_path = public as $$
declare
  _record record;
begin
  select * into _record from public.verification_codes
  where user_id = _user_id
    and verification_code = _code
    and type = 'email_verification'
    and expires_at > now()
  order by created_at desc
  limit 1;

  if _record.id is null then
    return false;
  end if;

  -- Clean up used code
  delete from public.verification_codes where id = _record.id;

  return true;
end $$;
