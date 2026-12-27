-- SnapTech Digital — Hospitality & Business Management SaaS
-- Migration 0014: Dynamic Plan Pricing, Modules & Optional Limit Enforcement
-- Additive & idempotent. Safe to run multiple times in Supabase SQL Editor.

-- 1. Add editable modules list to existing subscription_plans table
alter table public.subscription_plans
  add column if not exists modules text[] not null default '{}';

-- 2. Seed the 4 default monthly plans (only inserts if code does not already exist)
do $$
declare
  c_interval constant text := 'monthly';
  c_currency constant text := 'INR';
  c_base_modules constant text := 'menu,qr';
  c_starter_extra constant text := ',tables,orders';
  c_pro_extra constant text := ',kitchen,billing,staff,analytics';
  c_hotel_extra constant text := ',inventory,crm,hotel';
begin
  insert into public.subscription_plans (
    code, name, billing_interval, price_minor_units, currency,
    max_outlets, max_staff, max_qr_codes, is_active, modules
  ) values
    ('free', 'Free', c_interval, 0, c_currency, 1, 3, 10, true, string_to_array(c_base_modules, ',')),
    ('starter', 'Starter', c_interval, 49900, c_currency, 1, 8, 30, true, string_to_array(c_base_modules || c_starter_extra, ',')),
    ('professional', 'Professional', c_interval, 99900, c_currency, 3, 25, 150, true, string_to_array(c_base_modules || c_starter_extra || c_pro_extra, ',')),
    ('business_hotel', 'Business / Hotel', c_interval, 199900, c_currency, 10, 100, 500, true, string_to_array(c_base_modules || c_starter_extra || c_pro_extra || c_hotel_extra, ','))
  on conflict (code) do nothing;
end $$;

-- 3. Optional Master Admin switch for server-side plan limit enforcement (OFF by default for 30-day free trial)
insert into public.platform_feature_flags (key, is_enabled) values
  ('enforce_plan_limits', false)
on conflict (key) do nothing;
