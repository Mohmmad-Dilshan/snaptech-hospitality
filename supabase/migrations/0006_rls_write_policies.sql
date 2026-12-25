-- SnapTech Digital — Hospitality & Business Management SaaS
-- Migration 0006: Least-Privilege RLS Write Policies
-- Notes:
--   * Enforces role-scoped INSERT/UPDATE/DELETE directly in PostgreSQL.
--   * Mirrors src/lib/permissions/rbac.ts as defense-in-depth alongside server guards.

create or replace function public.has_org_role(
  target_org_id uuid,
  allowed_roles text[]
)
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
      and m.role_key = any(allowed_roles)
  );
$$;

-- Organizations & Business Profiles
create policy "Owners and admins update organization"
  on public.organizations for update
  using (public.has_org_role(id, array['owner', 'admin']));

create policy "Owners and admins manage business profile"
  on public.business_profiles for all
  using (public.has_org_role(organization_id, array['owner', 'admin']))
  with check (public.has_org_role(organization_id, array['owner', 'admin']));

-- Outlets
create policy "Owners and admins manage outlets"
  on public.outlets for all
  using (public.has_org_role(organization_id, array['owner', 'admin']))
  with check (public.has_org_role(organization_id, array['owner', 'admin']));

-- Organization memberships (only owner/admin can invite or modify roles)
create policy "Owners and admins manage org members"
  on public.organization_members for all
  using (public.has_org_role(organization_id, array['owner', 'admin']))
  with check (public.has_org_role(organization_id, array['owner', 'admin']));

-- Menus, Categories, Items
create policy "Managers+ manage menus"
  on public.menus for all
  using (public.has_org_role(organization_id, array['owner', 'admin', 'manager']))
  with check (public.has_org_role(organization_id, array['owner', 'admin', 'manager']));

create policy "Managers+ manage menu categories"
  on public.menu_categories for all
  using (public.has_org_role(organization_id, array['owner', 'admin', 'manager']))
  with check (public.has_org_role(organization_id, array['owner', 'admin', 'manager']));

create policy "Managers+ manage menu items"
  on public.menu_items for all
  using (public.has_org_role(organization_id, array['owner', 'admin', 'manager']))
  with check (public.has_org_role(organization_id, array['owner', 'admin', 'manager']));

-- Tables & QR codes
create policy "Managers+ manage dining tables"
  on public.dining_tables for all
  using (public.has_org_role(organization_id, array['owner', 'admin', 'manager']))
  with check (public.has_org_role(organization_id, array['owner', 'admin', 'manager']));

create policy "Managers+ manage qr codes"
  on public.qr_codes for all
  using (public.has_org_role(organization_id, array['owner', 'admin', 'manager']))
  with check (public.has_org_role(organization_id, array['owner', 'admin', 'manager']));

-- Orders & KDS
create policy "Operational staff create orders"
  on public.orders for insert
  with check (public.has_org_role(organization_id, array['owner', 'admin', 'manager', 'cashier', 'waiter', 'receptionist']));

create policy "Operational staff update orders"
  on public.orders for update
  using (public.has_org_role(organization_id, array['owner', 'admin', 'manager', 'waiter']));

create policy "Kitchen staff update KDS items"
  on public.kitchen_order_items for update
  using (public.has_org_role(organization_id, array['owner', 'admin', 'manager', 'kitchen']));

-- Billing & Payments (kitchen/waiter blocked)
create policy "Cashiers+ manage invoices"
  on public.invoices for insert
  with check (public.has_org_role(organization_id, array['owner', 'admin', 'manager', 'cashier']));

create policy "Cashiers+ record payments"
  on public.payments for insert
  with check (public.has_org_role(organization_id, array['owner', 'admin', 'manager', 'cashier']));

-- Inventory
create policy "Managers+ manage inventory items"
  on public.inventory_items for all
  using (public.has_org_role(organization_id, array['owner', 'admin', 'manager']))
  with check (public.has_org_role(organization_id, array['owner', 'admin', 'manager']));

-- Hotel rooms & guest requests
create policy "Reception and managers manage rooms"
  on public.rooms for all
  using (public.has_org_role(organization_id, array['owner', 'admin', 'manager', 'receptionist']))
  with check (public.has_org_role(organization_id, array['owner', 'admin', 'manager', 'receptionist']));

create policy "Hotel staff update housekeeping tasks"
  on public.housekeeping_tasks for update
  using (public.has_org_role(organization_id, array['owner', 'admin', 'manager', 'receptionist', 'housekeeping']));

-- Audit logs remain append-only (no client UPDATE/DELETE policies)
create policy "Org members append audit logs"
  on public.audit_logs for insert
  with check (organization_id is not null and public.is_org_member(organization_id));
