-- SnapTech Digital — Hospitality & Business Management SaaS
-- Migration 0014: Dynamic Plan Pricing, Modules & Optional Limit Enforcement
-- Additive & idempotent. Safe to run multiple times in Supabase SQL Editor.

-- 1. Add editable modules list to existing subscription_plans table
alter table public.subscription_plans
  add column if not exists modules text[] not null default '{}';

-- 2. Seed the 4 default monthly plans (only inserts if code does not already exist)
insert into public.subscription_plans (
  code,
  name,
  billing_interval,
  price_minor_units,
  currency,
  max_outlets,
  max_staff,
  max_qr_codes,
  is_active,
  modules
) values
  ('free', 'Free', 'monthly', 0, 'INR', 1, 3, 10, true, array['menu', 'qr']),
  ('starter', 'Starter', 'monthly', 49900, 'INR', 1, 8, 30, true, array['menu', 'qr', 'tables', 'orders']),
  ('professional', 'Professional', 'monthly', 99900, 'INR', 3, 25, 150, true, array['menu', 'qr', 'tables', 'orders', 'kitchen', 'billing', 'staff', 'analytics']),
  ('business_hotel', 'Business / Hotel', 'monthly', 199900, 'INR', 10, 100, 500, true, array['menu', 'qr', 'tables', 'orders', 'kitchen', 'billing', 'staff', 'inventory', 'crm', 'hotel', 'analytics'])
on conflict (code) do nothing;

-- 3. Optional Master Admin switch for server-side plan limit enforcement (OFF by default for 30-day free trial)
insert into public.platform_feature_flags (key, is_enabled) values
  ('enforce_plan_limits', false)
on conflict (key) do nothing;
