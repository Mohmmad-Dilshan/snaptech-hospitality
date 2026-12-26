-- SnapTech Digital — Hospitality & Business Management SaaS
-- Migration 0011: Quick Table / Room Service Alerts (Call Waiter, Request Bill, Water)
-- Notes:
--   * Keeps dining service pings separate from financial orders so revenue/AOV analytics stay clean.
--   * Supports QR token-verified public inserts via server API (service role) and tenant-scoped staff management.

create table if not exists public.table_service_requests (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations(id) on delete cascade,
  outlet_id uuid not null references public.outlets(id) on delete cascade,
  qr_code_id uuid references public.qr_codes(id) on delete set null,
  source_label text not null,
  request_type text not null check (request_type in ('waiter', 'bill', 'water')),
  status text not null default 'open' check (status in ('open', 'resolved')),
  note text,
  resolved_by uuid references auth.users(id) on delete set null,
  resolved_at timestamptz,
  created_at timestamptz not null default now()
);

create index if not exists idx_table_service_requests_org_status
  on public.table_service_requests (organization_id, status, created_at desc);

alter table public.table_service_requests enable row level security;

create policy "Org members view service requests"
  on public.table_service_requests for select
  using (public.has_org_role(organization_id, array['owner', 'admin', 'manager', 'staff', 'waiter', 'cashier', 'kitchen']));

create policy "Org staff resolve service requests"
  on public.table_service_requests for update
  using (public.has_org_role(organization_id, array['owner', 'admin', 'manager', 'staff', 'waiter', 'cashier']))
  with check (public.has_org_role(organization_id, array['owner', 'admin', 'manager', 'staff', 'waiter', 'cashier']));
