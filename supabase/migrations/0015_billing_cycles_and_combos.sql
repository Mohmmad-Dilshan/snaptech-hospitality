-- Migration 0015: Multi-cycle subscription bundle pricing & configurable free trial days
-- Safe, additive, and idempotent.

alter table public.subscription_plans
  add column if not exists trial_days integer not null default 30,
  add column if not exists price_3m_minor_units bigint,
  add column if not exists price_6m_minor_units bigint,
  add column if not exists price_12m_minor_units bigint;

-- Seed attractive default bundle prices (fully editable anytime from /admin/plans)
-- Uses local PL/SQL constants to avoid repeated string literals.
do $$
declare
  c_starter constant text := 'starter';
  c_pro     constant text := 'professional';
  c_hotel   constant text := 'business_hotel';
  c_free    constant text := 'free';
begin
  update public.subscription_plans
    set trial_days = 30,
        price_3m_minor_units = 0,
        price_6m_minor_units = 0,
        price_12m_minor_units = 0
    where code = c_free;

  update public.subscription_plans
    set price_minor_units = case when price_minor_units = 49900 then 69900 else price_minor_units end,
        trial_days = 30,
        price_3m_minor_units = coalesce(price_3m_minor_units, 150000),
        price_6m_minor_units = coalesce(price_6m_minor_units, 279900),
        price_12m_minor_units = coalesce(price_12m_minor_units, 499900)
    where code = c_starter;

  update public.subscription_plans
    set trial_days = 30,
        price_3m_minor_units = coalesce(price_3m_minor_units, 249900),
        price_6m_minor_units = coalesce(price_6m_minor_units, 449900),
        price_12m_minor_units = coalesce(price_12m_minor_units, 799900)
    where code = c_pro;

  update public.subscription_plans
    set trial_days = 30,
        price_3m_minor_units = coalesce(price_3m_minor_units, 499900),
        price_6m_minor_units = coalesce(price_6m_minor_units, 899900),
        price_12m_minor_units = coalesce(price_12m_minor_units, 1599900)
    where code = c_hotel;
end $$;

-- Track selected billing cycle (1m / 3m / 6m / 12m) on plan upgrade requests
alter table if exists public.plan_upgrade_requests
  add column if not exists billing_cycle text not null default '1m';
