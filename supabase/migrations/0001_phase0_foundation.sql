-- SnapTech Digital — Hospitality & Business Management SaaS
-- Migration 0001: Phase 0 Multi-Tenant Core Foundation
-- Notes:
--   * All tenant-owned tables include organization_id and Row Level Security (RLS).
--   * All monetary amounts use BIGINT minor units (paise for INR). Never use FLOAT.
--   * Raw QR tokens are not stored; only SHA-256 hashes (token_hash) are persisted.

create extension if not exists "pgcrypto";

-- Helper trigger for updated_at timestamps
create or replace function public.set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

-- 1. User profiles (extends auth.users)
create table if not exists public.user_profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  email text not null unique,
  full_name text,
  phone text,
  is_platform_admin boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- 2. Organizations (tenants)
create table if not exists public.organizations (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  slug text not null unique,
  business_type text not null check (
    business_type in ('cafe', 'restaurant', 'hotel', 'cloud_kitchen', 'bakery', 'resort')
  ),
  status text not null default 'onboarding' check (
    status in ('onboarding', 'active', 'suspended', 'archived')
  ),
  onboarding_step integer not null default 1,
  currency text not null default 'INR',
  timezone text not null default 'Asia/Kolkata',
  locale text not null default 'en-IN',
  created_by uuid references auth.users(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- 3. Business profiles
create table if not exists public.business_profiles (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null unique references public.organizations(id) on delete cascade,
  business_email text,
  contact_phone text,
  address_line_1 text,
  address_line_2 text,
  city text,
  state text,
  postal_code text,
  country text not null default 'IN',
  gstin text,
  logo_url text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- 4. Outlets (multi-outlet support under one organization)
create table if not exists public.outlets (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations(id) on delete cascade,
  name text not null,
  code text not null,
  address text,
  city text,
  state text,
  phone text,
  timezone text not null default 'Asia/Kolkata',
  is_active boolean not null default true,
  created_by uuid references auth.users(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (organization_id, code)
);

-- 5. Roles & permissions
create table if not exists public.roles (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid references public.organizations(id) on delete cascade,
  key text not null,
  name text not null,
  is_system boolean not null default false,
  created_at timestamptz not null default now(),
  unique (organization_id, key)
);

create table if not exists public.permissions (
  key text primary key,
  description text not null
);

create table if not exists public.role_permissions (
  role_id uuid not null references public.roles(id) on delete cascade,
  permission_key text not null references public.permissions(key) on delete cascade,
  primary key (role_id, permission_key)
);

-- 6. Organization memberships (tenant isolation anchor)
create table if not exists public.organization_members (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  role_key text not null check (
    role_key in ('owner', 'admin', 'manager', 'cashier', 'waiter', 'kitchen', 'receptionist', 'housekeeping', 'custom')
  ),
  is_active boolean not null default true,
  invited_by uuid references auth.users(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (organization_id, user_id)
);

-- 7. Subscription plans & tenant subscriptions (amounts in paise)
create table if not exists public.subscription_plans (
  id uuid primary key default gen_random_uuid(),
  code text not null unique,
  name text not null,
  billing_interval text not null check (billing_interval in ('monthly', 'annual')),
  price_minor_units bigint not null check (price_minor_units >= 0),
  currency text not null default 'INR',
  max_outlets integer not null default 1,
  max_staff integer not null default 5,
  max_qr_codes integer not null default 25,
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.subscriptions (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations(id) on delete cascade,
  plan_id uuid not null references public.subscription_plans(id),
  status text not null check (
    status in ('trialing', 'active', 'past_due', 'cancelled', 'expired')
  ),
  current_period_start timestamptz not null default now(),
  current_period_end timestamptz,
  trial_ends_at timestamptz,
  cancelled_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- 8. Immutable audit logs
create table if not exists public.audit_logs (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid references public.organizations(id) on delete set null,
  outlet_id uuid references public.outlets(id) on delete set null,
  actor_user_id uuid references auth.users(id) on delete set null,
  action text not null,
  entity_type text not null,
  entity_id uuid,
  metadata jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

-- Helper function: checks active membership in an organization
create or replace function public.is_org_member(target_org_id uuid)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1
    from public.organization_members m
    where m.organization_id = target_org_id
      and m.user_id = auth.uid()
      and m.is_active = true
  );
$$;

-- Updated_at triggers
create trigger trg_user_profiles_updated_at before update on public.user_profiles
  for each row execute function public.set_updated_at();
create trigger trg_organizations_updated_at before update on public.organizations
  for each row execute function public.set_updated_at();
create trigger trg_business_profiles_updated_at before update on public.business_profiles
  for each row execute function public.set_updated_at();
create trigger trg_outlets_updated_at before update on public.outlets
  for each row execute function public.set_updated_at();
create trigger trg_org_members_updated_at before update on public.organization_members
  for each row execute function public.set_updated_at();
create trigger trg_subscription_plans_updated_at before update on public.subscription_plans
  for each row execute function public.set_updated_at();
create trigger trg_subscriptions_updated_at before update on public.subscriptions
  for each row execute function public.set_updated_at();

-- Enable Row Level Security on all tables
alter table public.user_profiles enable row level security;
alter table public.organizations enable row level security;
alter table public.business_profiles enable row level security;
alter table public.outlets enable row level security;
alter table public.roles enable row level security;
alter table public.permissions enable row level security;
alter table public.role_permissions enable row level security;
alter table public.organization_members enable row level security;
alter table public.subscription_plans enable row level security;
alter table public.subscriptions enable row level security;
alter table public.audit_logs enable row level security;

-- Baseline RLS policies (strict least-privilege; expanded per phase)
create policy "Users read own profile"
  on public.user_profiles for select
  using (auth.uid() = id);

create policy "Users update own profile"
  on public.user_profiles for update
  using (auth.uid() = id);

create policy "Members read their organizations"
  on public.organizations for select
  using (public.is_org_member(id));

create policy "Members read business profile"
  on public.business_profiles for select
  using (public.is_org_member(organization_id));

create policy "Members read outlets"
  on public.outlets for select
  using (public.is_org_member(organization_id));

create policy "Members read own org memberships"
  on public.organization_members for select
  using (public.is_org_member(organization_id));

create policy "Authenticated users read active plans"
  on public.subscription_plans for select
  using (is_active = true);

create policy "Members read org subscriptions"
  on public.subscriptions for select
  using (public.is_org_member(organization_id));

create policy "Members read org audit logs"
  on public.audit_logs for select
  using (organization_id is not null and public.is_org_member(organization_id));
