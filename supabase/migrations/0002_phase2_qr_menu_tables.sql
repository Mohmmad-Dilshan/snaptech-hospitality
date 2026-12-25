-- SnapTech Digital — Hospitality & Business Management SaaS
-- Migration 0002: Phase 2 — Digital Menu, Tables, and Secure QR Engine
-- Notes:
--   * All prices/deltas are stored in BIGINT minor units (paise). Never FLOAT.
--   * QR tokens are persisted ONLY as SHA-256 hashes (token_hash).
--   * All tables enforce Row Level Security scoped to organization_id.

-- 1. Menus
create table if not exists public.menus (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations(id) on delete cascade,
  outlet_id uuid not null references public.outlets(id) on delete cascade,
  name text not null,
  description text,
  is_active boolean not null default true,
  sort_order integer not null default 0,
  created_by uuid references auth.users(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- 2. Menu categories
create table if not exists public.menu_categories (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations(id) on delete cascade,
  menu_id uuid not null references public.menus(id) on delete cascade,
  name text not null,
  description text,
  sort_order integer not null default 0,
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- 3. Menu items (prices in paise)
create table if not exists public.menu_items (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations(id) on delete cascade,
  outlet_id uuid not null references public.outlets(id) on delete cascade,
  category_id uuid not null references public.menu_categories(id) on delete cascade,
  name text not null,
  description text,
  image_url text,
  sku text,
  base_price_minor_units bigint not null check (base_price_minor_units >= 0),
  tax_rate_basis_points integer not null default 500 check (tax_rate_basis_points >= 0),
  dietary_type text not null default 'veg' check (dietary_type in ('veg', 'non_veg', 'egg', 'vegan')),
  allergens text[] not null default '{}',
  prep_time_minutes integer not null default 10 check (prep_time_minutes >= 0),
  is_available boolean not null default true,
  is_featured boolean not null default false,
  sort_order integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- 4. Variants & Modifier Groups (add-ons)
create table if not exists public.item_variants (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations(id) on delete cascade,
  menu_item_id uuid not null references public.menu_items(id) on delete cascade,
  name text not null,
  price_minor_units bigint not null check (price_minor_units >= 0),
  is_default boolean not null default false,
  is_available boolean not null default true,
  sort_order integer not null default 0
);

create table if not exists public.modifier_groups (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations(id) on delete cascade,
  outlet_id uuid not null references public.outlets(id) on delete cascade,
  name text not null,
  is_required boolean not null default false,
  min_selections integer not null default 0,
  max_selections integer not null default 1,
  created_at timestamptz not null default now()
);

create table if not exists public.modifiers (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations(id) on delete cascade,
  modifier_group_id uuid not null references public.modifier_groups(id) on delete cascade,
  name text not null,
  price_delta_minor_units bigint not null default 0 check (price_delta_minor_units >= 0),
  is_available boolean not null default true,
  sort_order integer not null default 0
);

-- 5. Floors & Dining Tables
create table if not exists public.floors (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations(id) on delete cascade,
  outlet_id uuid not null references public.outlets(id) on delete cascade,
  name text not null,
  sort_order integer not null default 0,
  created_at timestamptz not null default now()
);

create table if not exists public.dining_tables (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations(id) on delete cascade,
  outlet_id uuid not null references public.outlets(id) on delete cascade,
  floor_id uuid references public.floors(id) on delete set null,
  table_number text not null,
  label text,
  capacity integer not null default 4 check (capacity > 0),
  state text not null default 'available' check (
    state in ('available', 'occupied', 'reserved', 'cleaning', 'disabled')
  ),
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (outlet_id, table_number)
);

-- 6. Secure QR Codes (token_hash ONLY, never raw secret in DB)
create table if not exists public.qr_codes (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations(id) on delete cascade,
  outlet_id uuid not null references public.outlets(id) on delete cascade,
  resource_type text not null check (
    resource_type in ('table', 'room', 'reception', 'counter', 'menu', 'wifi', 'feedback', 'custom')
  ),
  resource_id uuid,
  label text not null,
  token_hash text not null unique,
  status text not null default 'active' check (status in ('active', 'inactive', 'revoked')),
  revoked_at timestamptz,
  created_by uuid references auth.users(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- 7. QR Scan Events (distinct from confirmed customer orders)
create table if not exists public.qr_scan_events (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations(id) on delete cascade,
  outlet_id uuid not null references public.outlets(id) on delete cascade,
  qr_code_id uuid not null references public.qr_codes(id) on delete cascade,
  session_key text not null,
  user_agent text,
  scanned_at timestamptz not null default now()
);

-- Updated_at triggers
create trigger trg_menus_updated_at before update on public.menus
  for each row execute function public.set_updated_at();
create trigger trg_menu_categories_updated_at before update on public.menu_categories
  for each row execute function public.set_updated_at();
create trigger trg_menu_items_updated_at before update on public.menu_items
  for each row execute function public.set_updated_at();
create trigger trg_dining_tables_updated_at before update on public.dining_tables
  for each row execute function public.set_updated_at();
create trigger trg_qr_codes_updated_at before update on public.qr_codes
  for each row execute function public.set_updated_at();

-- Enable RLS on all Phase 2 tables
alter table public.menus enable row level security;
alter table public.menu_categories enable row level security;
alter table public.menu_items enable row level security;
alter table public.item_variants enable row level security;
alter table public.modifier_groups enable row level security;
alter table public.modifiers enable row level security;
alter table public.floors enable row level security;
alter table public.dining_tables enable row level security;
alter table public.qr_codes enable row level security;
alter table public.qr_scan_events enable row level security;

-- Tenant-scoped SELECT policies
create policy "Members read menus" on public.menus for select using (public.is_org_member(organization_id));
create policy "Members read categories" on public.menu_categories for select using (public.is_org_member(organization_id));
create policy "Members read items" on public.menu_items for select using (public.is_org_member(organization_id));
create policy "Members read variants" on public.item_variants for select using (public.is_org_member(organization_id));
create policy "Members read modifier groups" on public.modifier_groups for select using (public.is_org_member(organization_id));
create policy "Members read modifiers" on public.modifiers for select using (public.is_org_member(organization_id));
create policy "Members read floors" on public.floors for select using (public.is_org_member(organization_id));
create policy "Members read tables" on public.dining_tables for select using (public.is_org_member(organization_id));
create policy "Members read qr codes" on public.qr_codes for select using (public.is_org_member(organization_id));
create policy "Members read qr scans" on public.qr_scan_events for select using (public.is_org_member(organization_id));
