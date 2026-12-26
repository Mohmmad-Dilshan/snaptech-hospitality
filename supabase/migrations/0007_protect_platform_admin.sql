-- SnapTech Digital — Hospitality & Business Management SaaS
-- Migration 0007: Block Self Privilege Escalation on user_profiles.is_platform_admin
-- Note: Even if an authenticated user tries to PATCH their own user_profiles row
-- via Supabase REST API, this trigger rejects changing is_platform_admin unless
-- executed by postgres / service_role (e.g., Supabase SQL Editor).

create or replace function public.prevent_platform_admin_self_escalation()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if new.is_platform_admin is distinct from old.is_platform_admin then
    if current_user not in ('postgres', 'supabase_admin')
       and coalesce(auth.role(), '') <> 'service_role' then
      raise exception 'Forbidden: is_platform_admin can only be changed by a database administrator.';
    end if;
  end if;
  return new;
end;
$$;

drop trigger if exists trg_prevent_admin_escalation on public.user_profiles;

create trigger trg_prevent_admin_escalation
  before update on public.user_profiles
  for each row
  execute function public.prevent_platform_admin_self_escalation();

-- Also ensure newly inserted profiles via client cannot start with is_platform_admin = true
create or replace function public.prevent_platform_admin_self_insert()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if new.is_platform_admin = true then
    if current_user not in ('postgres', 'supabase_admin')
       and coalesce(auth.role(), '') <> 'service_role' then
      raise exception 'Forbidden: cannot self-assign is_platform_admin.';
    end if;
  end if;
  return new;
end;
$$;

drop trigger if exists trg_prevent_admin_insert on public.user_profiles;

create trigger trg_prevent_admin_insert
  before insert on public.user_profiles
  for each row
  execute function public.prevent_platform_admin_self_insert();
