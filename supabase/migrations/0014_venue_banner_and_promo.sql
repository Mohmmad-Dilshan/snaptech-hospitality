-- SnapTech Digital — Hospitality & Business Management SaaS
-- Migration 0014: Customer Menu Cover Banner, Promo Strip & Social Links on business_profiles
-- Note: business_profiles.logo_url already exists since migration 0001.

alter table public.business_profiles
  add column if not exists banner_url text,
  add column if not exists promo_banner_text text
    check (promo_banner_text is null or char_length(promo_banner_text) <= 120),
  add column if not exists instagram_url text,
  add column if not exists facebook_url text,
  add column if not exists whatsapp_number text,
  add column if not exists maps_url text;

comment on column public.business_profiles.banner_url is
  'Optional wide cover photo displayed at the top of the public QR customer menu.';
comment on column public.business_profiles.promo_banner_text is
  'Optional short announcement or offer strip displayed under the customer menu hero banner (max 120 chars).';
