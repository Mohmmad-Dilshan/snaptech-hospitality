-- Migration 0019: Configurable Water Service Settings (Free RO / Both / Paid Bottle)
-- Additive and safe to re-run.

alter table public.business_profiles
  add column if not exists water_service_mode text not null default 'both'
    check (water_service_mode in ('free_only', 'both', 'paid_only')),
  add column if not exists water_bottle_price_minor_units integer not null default 0
    check (water_bottle_price_minor_units between 0 and 100000),
  add column if not exists water_bottle_label text not null default 'Packaged Water Bottle';
