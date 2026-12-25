-- SnapTech Digital — Hospitality & Business Management SaaS
-- Migration 0004: Phase 4 — Staff, Inventory, CRM, Feedback & Webhook Ledger
-- Notes:
--   * Inventory changes are recorded as immutable ledger movements.
--   * Customer data tracks explicit consent timestamps (PRD Section 12).
--   * webhook_events provides idempotency for signed payment gateway webhooks.

-- 1. Staff profiles, tasks & activity logs
create table if not exists public.staff_profiles (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations(id) on delete cascade,
  outlet_id uuid references public.outlets(id) on delete set null,
  user_id uuid references auth.users(id) on delete set null,
  display_name text not null,
  email text not null,
  phone text,
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.staff_tasks (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations(id) on delete cascade,
  outlet_id uuid references public.outlets(id) on delete set null,
  assigned_to uuid references auth.users(id) on delete set null,
  title text not null,
  notes text,
  status text not null default 'pending' check (status in ('pending', 'in_progress', 'completed')),
  due_at timestamptz,
  completed_at timestamptz,
  created_at timestamptz not null default now()
);

-- 2. Suppliers, Inventory items & transactional Stock Movements
create table if not exists public.suppliers (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations(id) on delete cascade,
  name text not null,
  contact_name text,
  phone text,
  email text,
  created_at timestamptz not null default now()
);

create table if not exists public.inventory_items (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations(id) on delete cascade,
  outlet_id uuid not null references public.outlets(id) on delete cascade,
  supplier_id uuid references public.suppliers(id) on delete set null,
  name text not null,
  sku text,
  unit text not null default 'unit',
  quantity_on_hand bigint not null default 0 check (quantity_on_hand >= 0),
  reorder_threshold bigint not null default 0 check (reorder_threshold >= 0),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.inventory_movements (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations(id) on delete cascade,
  outlet_id uuid not null references public.outlets(id) on delete cascade,
  inventory_item_id uuid not null references public.inventory_items(id) on delete restrict,
  movement_type text not null check (
    movement_type in ('purchase', 'order_consumption', 'wastage', 'adjustment', 'reversal')
  ),
  quantity_delta bigint not null,
  reference_id uuid,
  reason text,
  created_by uuid references auth.users(id) on delete set null,
  created_at timestamptz not null default now()
);

-- 3. CRM: Customers, Consents, Loyalty & Feedback
create table if not exists public.customers (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations(id) on delete cascade,
  full_name text,
  phone text,
  email text,
  notes text,
  visit_count integer not null default 0 check (visit_count >= 0),
  lifetime_spend_minor_units bigint not null default 0 check (lifetime_spend_minor_units >= 0),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.customer_consents (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations(id) on delete cascade,
  customer_id uuid not null references public.customers(id) on delete cascade,
  channel text not null check (channel in ('whatsapp', 'email', 'sms', 'loyalty')),
  granted boolean not null,
  source text not null,
  recorded_at timestamptz not null default now()
);

create table if not exists public.feedback (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations(id) on delete cascade,
  outlet_id uuid not null references public.outlets(id) on delete cascade,
  order_id uuid references public.orders(id) on delete set null,
  customer_id uuid references public.customers(id) on delete set null,
  rating integer not null check (rating between 1 and 5),
  comment text,
  created_at timestamptz not null default now()
);

-- 4. Webhook event idempotency ledger
create table if not exists public.webhook_events (
  id uuid primary key default gen_random_uuid(),
  provider text not null,
  event_id text not null,
  event_type text not null,
  signature_verified boolean not null default false,
  processed boolean not null default false,
  payload jsonb not null default '{}'::jsonb,
  received_at timestamptz not null default now(),
  unique (provider, event_id)
);

-- Updated_at triggers
create trigger trg_staff_profiles_updated_at before update on public.staff_profiles
  for each row execute function public.set_updated_at();
create trigger trg_inventory_items_updated_at before update on public.inventory_items
  for each row execute function public.set_updated_at();
create trigger trg_customers_updated_at before update on public.customers
  for each row execute function public.set_updated_at();

-- Enable RLS
alter table public.staff_profiles enable row level security;
alter table public.staff_tasks enable row level security;
alter table public.suppliers enable row level security;
alter table public.inventory_items enable row level security;
alter table public.inventory_movements enable row level security;
alter table public.customers enable row level security;
alter table public.customer_consents enable row level security;
alter table public.feedback enable row level security;
alter table public.webhook_events enable row level security;

-- Tenant-scoped SELECT policies (webhook_events intentionally has no client read policy)
create policy "Members read staff profiles" on public.staff_profiles for select using (public.is_org_member(organization_id));
create policy "Members read staff tasks" on public.staff_tasks for select using (public.is_org_member(organization_id));
create policy "Members read suppliers" on public.suppliers for select using (public.is_org_member(organization_id));
create policy "Members read inventory items" on public.inventory_items for select using (public.is_org_member(organization_id));
create policy "Members read inventory movements" on public.inventory_movements for select using (public.is_org_member(organization_id));
create policy "Members read customers" on public.customers for select using (public.is_org_member(organization_id));
create policy "Members read customer consents" on public.customer_consents for select using (public.is_org_member(organization_id));
create policy "Members read feedback" on public.feedback for select using (public.is_org_member(organization_id));
