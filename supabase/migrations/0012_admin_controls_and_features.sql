-- SnapTech Digital — Hospitality & Business Management SaaS
-- Migration 0012: Admin-Controlled Feature Flags, Plan Upgrades & Staff Invites
-- All optional features default to OFF (false) so Master Admin can turn them ON anytime.

-- 1. Global Master Admin Feature Flags (default OFF)
create table if not exists public.platform_feature_flags (
  key text primary key,
  is_enabled boolean not null default false,
  updated_by uuid references auth.users(id) on delete set null,
  updated_at timestamptz not null default now()
);

alter table public.platform_feature_flags enable row level security;

create policy "Authenticated users read feature flags"
  on public.platform_feature_flags for select
  using (true);

insert into public.platform_feature_flags (key, is_enabled) values
  ('staff_invites', false),
  ('venue_settings', false),
  ('online_payments', false),
  ('plan_upgrades', false)
on conflict (key) do nothing;

-- 2. Per-organization plan & online payment toggle controlled by Master Admin
alter table public.organizations
  add column if not exists plan_code text not null default 'free';

alter table public.organizations
  add column if not exists online_payments_enabled boolean not null default false;

-- 3. Staff invite metadata on existing staff_profiles table
alter table public.staff_profiles
  add column if not exists role_key text not null default 'waiter';

alter table public.staff_profiles
  add column if not exists status text not null default 'invited';

create policy "Owners and admins manage staff profiles"
  on public.staff_profiles for all
  using (public.has_org_role(organization_id, array['owner', 'admin']))
  with check (public.has_org_role(organization_id, array['owner', 'admin']));

-- 4. Plan upgrade requests (Business -> Master Admin approval queue)
create table if not exists public.plan_upgrade_requests (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations(id) on delete cascade,
  requested_by uuid references auth.users(id) on delete set null,
  requested_plan_code text not null check (
    requested_plan_code in ('free', 'starter', 'professional', 'business_hotel')
  ),
  status text not null default 'pending' check (
    status in ('pending', 'approved', 'rejected')
  ),
  note text,
  reviewed_by uuid references auth.users(id) on delete set null,
  reviewed_at timestamptz,
  created_at timestamptz not null default now()
);

create index if not exists idx_plan_upgrade_requests_status
  on public.plan_upgrade_requests (status, created_at desc);

alter table public.plan_upgrade_requests enable row level security;

create policy "Org members read own upgrade requests"
  on public.plan_upgrade_requests for select
  using (public.is_org_member(organization_id));

create policy "Owners and admins create upgrade requests"
  on public.plan_upgrade_requests for insert
  with check (public.has_org_role(organization_id, array['owner', 'admin']));
