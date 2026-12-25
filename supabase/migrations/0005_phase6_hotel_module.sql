-- SnapTech Digital — Hospitality & Business Management SaaS
-- Migration 0005: Phase 6 — Hotel Rooms, Guest QR Requests & Housekeeping
-- Note: Full PMS (reservations, check-in/out, folios) is reserved for Phase 7 expansion.

create table if not exists public.room_categories (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations(id) on delete cascade,
  outlet_id uuid not null references public.outlets(id) on delete cascade,
  name text not null,
  description text,
  base_rate_minor_units bigint not null default 0 check (base_rate_minor_units >= 0),
  created_at timestamptz not null default now()
);

create table if not exists public.rooms (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations(id) on delete cascade,
  outlet_id uuid not null references public.outlets(id) on delete cascade,
  category_id uuid references public.room_categories(id) on delete set null,
  room_number text not null,
  floor_label text,
  status text not null default 'available' check (
    status in ('available', 'occupied', 'dirty', 'cleaning', 'maintenance', 'disabled')
  ),
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (outlet_id, room_number)
);

create table if not exists public.guest_requests (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations(id) on delete cascade,
  outlet_id uuid not null references public.outlets(id) on delete cascade,
  room_id uuid not null references public.rooms(id) on delete cascade,
  category text not null check (
    category in (
      'food_order',
      'housekeeping',
      'extra_towel',
      'water',
      'laundry',
      'maintenance',
      'reception_callback',
      'feedback'
    )
  ),
  status text not null default 'submitted' check (
    status in ('submitted', 'assigned', 'in_progress', 'completed')
  ),
  priority text not null default 'normal' check (priority in ('normal', 'high', 'urgent')),
  notes text,
  assigned_to uuid references auth.users(id) on delete set null,
  completed_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.housekeeping_tasks (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations(id) on delete cascade,
  outlet_id uuid not null references public.outlets(id) on delete cascade,
  room_id uuid not null references public.rooms(id) on delete cascade,
  assigned_to uuid references auth.users(id) on delete set null,
  task_type text not null default 'standard_cleaning',
  status text not null default 'pending' check (status in ('pending', 'in_progress', 'completed')),
  notes text,
  completed_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create trigger trg_rooms_updated_at before update on public.rooms
  for each row execute function public.set_updated_at();
create trigger trg_guest_requests_updated_at before update on public.guest_requests
  for each row execute function public.set_updated_at();
create trigger trg_housekeeping_tasks_updated_at before update on public.housekeeping_tasks
  for each row execute function public.set_updated_at();

alter table public.room_categories enable row level security;
alter table public.rooms enable row level security;
alter table public.guest_requests enable row level security;
alter table public.housekeeping_tasks enable row level security;

create policy "Members read room categories" on public.room_categories for select using (public.is_org_member(organization_id));
create policy "Members read rooms" on public.rooms for select using (public.is_org_member(organization_id));
create policy "Members read guest requests" on public.guest_requests for select using (public.is_org_member(organization_id));
create policy "Members read housekeeping tasks" on public.housekeeping_tasks for select using (public.is_org_member(organization_id));
