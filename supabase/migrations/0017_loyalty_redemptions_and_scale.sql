-- SnapTech Digital — Hospitality & Business Management SaaS
-- Migration 0017: Loyalty Reward Redemptions & Scalable Master Admin Org Counts
-- Safe, additive, and idempotent.

-- 1. Loyalty reward redemption audit trail (prevents double-claiming free rewards)
create table if not exists public.loyalty_redemptions (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations(id) on delete cascade,
  phone_key text not null check (length(phone_key) >= 10),
  guest_name text,
  reward_label text not null,
  orders_at_redemption integer not null check (orders_at_redemption >= 2),
  redeemed_by uuid references auth.users(id) on delete set null,
  redeemed_at timestamptz not null default now()
);

create index if not exists idx_loyalty_redemptions_org_phone
  on public.loyalty_redemptions (organization_id, phone_key, redeemed_at desc);

alter table public.loyalty_redemptions enable row level security;

drop policy if exists "Org members view loyalty redemptions" on public.loyalty_redemptions;
create policy "Org members view loyalty redemptions"
  on public.loyalty_redemptions for select
  using (public.has_org_role(organization_id, array['owner', 'admin', 'manager', 'staff', 'waiter', 'cashier']));

drop policy if exists "Org staff record loyalty redemptions" on public.loyalty_redemptions;
create policy "Org staff record loyalty redemptions"
  on public.loyalty_redemptions for insert
  with check (public.has_org_role(organization_id, array['owner', 'admin', 'manager', 'cashier']));

-- 2. Helpful composite index for fast tenant CRM & live order lookups at scale
create index if not exists idx_orders_org_created_at
  on public.orders (organization_id, created_at desc);

-- 3. Accurate SQL-aggregated counts for Master Admin (avoids PostgREST 1,000-row cap)
create or replace function public.get_admin_org_counts()
returns table (
  organization_id uuid,
  menu_count bigint,
  order_count bigint,
  qr_count bigint
)
language sql
security definer
set search_path = public
as $$
  select
    o.id as organization_id,
    coalesce(m.cnt, 0) as menu_count,
    coalesce(ord.cnt, 0) as order_count,
    coalesce(q.cnt, 0) as qr_count
  from public.organizations o
  left join (
    select organization_id, count(*)::bigint as cnt
    from public.menu_items
    group by organization_id
  ) m on m.organization_id = o.id
  left join (
    select organization_id, count(*)::bigint as cnt
    from public.orders
    group by organization_id
  ) ord on ord.organization_id = o.id
  left join (
    select organization_id, count(*)::bigint as cnt
    from public.qr_codes
    where status = 'active'
    group by organization_id
  ) q on q.organization_id = o.id;
$$;

revoke all on function public.get_admin_org_counts() from public, anon, authenticated;
grant execute on function public.get_admin_org_counts() to service_role;
