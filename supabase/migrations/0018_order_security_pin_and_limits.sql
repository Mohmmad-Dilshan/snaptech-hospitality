-- SnapTech Digital — Hospitality & Business Management SaaS
-- Migration 0018: Order Anti-Spam Rate Limits & Optional 4-Digit Table PIN Protection
-- Safe, additive, and idempotent.

alter table public.business_profiles
  add column if not exists table_pin_enabled boolean not null default false,
  add column if not exists table_pin_code text
    check (table_pin_code is null or table_pin_code ~ '^[0-9]{4}$'),
  add column if not exists order_rate_limit_per_min integer not null default 8
    check (order_rate_limit_per_min >= 2 and order_rate_limit_per_min <= 60);
