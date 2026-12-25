-- SnapTech Digital — Hospitality & Business Management SaaS
-- Migration 0003: Phase 3 — Orders, Kitchen Display (KDS), Billing & Payments
-- Notes:
--   * Payment status is strictly separated from order status.
--   * idempotency_key prevents duplicate order submissions on retries.
--   * All financial columns use BIGINT minor units (paise). Never FLOAT.

-- 1. Orders
create table if not exists public.orders (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations(id) on delete cascade,
  outlet_id uuid not null references public.outlets(id) on delete cascade,
  table_id uuid references public.dining_tables(id) on delete set null,
  order_number text not null,
  idempotency_key text not null,
  order_source text not null check (
    order_source in ('table_qr', 'room_qr', 'staff', 'counter', 'online')
  ),
  status text not null default 'pending' check (
    status in ('pending', 'confirmed', 'preparing', 'ready', 'served', 'completed', 'cancelled')
  ),
  payment_status text not null default 'unpaid' check (
    payment_status in ('unpaid', 'partially_paid', 'paid', 'refunded', 'failed')
  ),
  subtotal_minor_units bigint not null default 0 check (subtotal_minor_units >= 0),
  discount_minor_units bigint not null default 0 check (discount_minor_units >= 0),
  service_charge_minor_units bigint not null default 0 check (service_charge_minor_units >= 0),
  tax_minor_units bigint not null default 0 check (tax_minor_units >= 0),
  total_minor_units bigint not null default 0 check (total_minor_units >= 0),
  customer_notes text,
  assigned_staff_id uuid references auth.users(id) on delete set null,
  created_by uuid references auth.users(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (organization_id, idempotency_key),
  unique (outlet_id, order_number)
);

-- 2. Order items & modifiers
create table if not exists public.order_items (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations(id) on delete cascade,
  order_id uuid not null references public.orders(id) on delete cascade,
  menu_item_id uuid references public.menu_items(id) on delete set null,
  item_name text not null,
  variant_name text,
  unit_price_minor_units bigint not null check (unit_price_minor_units >= 0),
  quantity integer not null check (quantity > 0),
  tax_rate_basis_points integer not null default 500 check (tax_rate_basis_points >= 0),
  line_subtotal_minor_units bigint not null check (line_subtotal_minor_units >= 0),
  line_tax_minor_units bigint not null check (line_tax_minor_units >= 0),
  line_total_minor_units bigint not null check (line_total_minor_units >= 0),
  notes text,
  created_at timestamptz not null default now()
);

create table if not exists public.order_item_modifiers (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations(id) on delete cascade,
  order_item_id uuid not null references public.order_items(id) on delete cascade,
  modifier_name text not null,
  price_delta_minor_units bigint not null default 0 check (price_delta_minor_units >= 0)
);

-- 3. Immutable order status history (audit trail)
create table if not exists public.order_status_history (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations(id) on delete cascade,
  order_id uuid not null references public.orders(id) on delete cascade,
  from_status text,
  to_status text not null,
  changed_by uuid references auth.users(id) on delete set null,
  reason text,
  changed_at timestamptz not null default now()
);

-- 4. Kitchen stations & KDS items
create table if not exists public.kitchen_stations (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations(id) on delete cascade,
  outlet_id uuid not null references public.outlets(id) on delete cascade,
  name text not null,
  is_active boolean not null default true,
  created_at timestamptz not null default now()
);

create table if not exists public.kitchen_order_items (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations(id) on delete cascade,
  order_id uuid not null references public.orders(id) on delete cascade,
  order_item_id uuid not null references public.order_items(id) on delete cascade,
  station_id uuid references public.kitchen_stations(id) on delete set null,
  kds_status text not null default 'new' check (
    kds_status in ('new', 'accepted', 'preparing', 'ready')
  ),
  priority text not null default 'normal' check (priority in ('normal', 'high')),
  started_at timestamptz,
  ready_at timestamptz,
  updated_at timestamptz not null default now()
);

-- 5. Invoices, Payments & Refunds
create table if not exists public.invoices (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations(id) on delete cascade,
  outlet_id uuid not null references public.outlets(id) on delete cascade,
  order_id uuid not null references public.orders(id) on delete restrict,
  invoice_number text not null,
  gstin text,
  subtotal_minor_units bigint not null check (subtotal_minor_units >= 0),
  discount_minor_units bigint not null default 0 check (discount_minor_units >= 0),
  service_charge_minor_units bigint not null default 0 check (service_charge_minor_units >= 0),
  tax_minor_units bigint not null check (tax_minor_units >= 0),
  total_minor_units bigint not null check (total_minor_units >= 0),
  issued_at timestamptz not null default now(),
  unique (outlet_id, invoice_number)
);

create table if not exists public.payments (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations(id) on delete cascade,
  outlet_id uuid not null references public.outlets(id) on delete cascade,
  order_id uuid not null references public.orders(id) on delete restrict,
  invoice_id uuid references public.invoices(id) on delete set null,
  method text not null check (method in ('cash', 'upi', 'card', 'online', 'other')),
  status text not null default 'pending' check (
    status in ('pending', 'verified', 'failed', 'refunded')
  ),
  amount_minor_units bigint not null check (amount_minor_units > 0),
  provider_reference text,
  webhook_verified boolean not null default false,
  idempotency_key text not null,
  recorded_by uuid references auth.users(id) on delete set null,
  created_at timestamptz not null default now(),
  unique (organization_id, idempotency_key)
);

create table if not exists public.refunds (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations(id) on delete cascade,
  payment_id uuid not null references public.payments(id) on delete restrict,
  amount_minor_units bigint not null check (amount_minor_units > 0),
  reason text not null,
  status text not null default 'pending' check (status in ('pending', 'completed', 'failed')),
  created_by uuid references auth.users(id) on delete set null,
  created_at timestamptz not null default now()
);

-- Updated_at triggers
create trigger trg_orders_updated_at before update on public.orders
  for each row execute function public.set_updated_at();
create trigger trg_kitchen_order_items_updated_at before update on public.kitchen_order_items
  for each row execute function public.set_updated_at();

-- Enable RLS
alter table public.orders enable row level security;
alter table public.order_items enable row level security;
alter table public.order_item_modifiers enable row level security;
alter table public.order_status_history enable row level security;
alter table public.kitchen_stations enable row level security;
alter table public.kitchen_order_items enable row level security;
alter table public.invoices enable row level security;
alter table public.payments enable row level security;
alter table public.refunds enable row level security;

-- Tenant-scoped SELECT policies
create policy "Members read orders" on public.orders for select using (public.is_org_member(organization_id));
create policy "Members read order items" on public.order_items for select using (public.is_org_member(organization_id));
create policy "Members read order modifiers" on public.order_item_modifiers for select using (public.is_org_member(organization_id));
create policy "Members read order history" on public.order_status_history for select using (public.is_org_member(organization_id));
create policy "Members read kitchen stations" on public.kitchen_stations for select using (public.is_org_member(organization_id));
create policy "Members read kitchen items" on public.kitchen_order_items for select using (public.is_org_member(organization_id));
create policy "Members read invoices" on public.invoices for select using (public.is_org_member(organization_id));
create policy "Members read payments" on public.payments for select using (public.is_org_member(organization_id));
create policy "Members read refunds" on public.refunds for select using (public.is_org_member(organization_id));
