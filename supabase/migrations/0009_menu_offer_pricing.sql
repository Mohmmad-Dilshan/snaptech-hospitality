-- SnapTech Digital — Hospitality & Business Management SaaS
-- Migration 0009: Offer / Compare-At (Cut Price) & Highlight Badges on menu_items

alter table public.menu_items
  add column if not exists compare_at_price_minor_units bigint
    check (compare_at_price_minor_units is null or compare_at_price_minor_units >= 0),
  add column if not exists badge_label text
    check (badge_label is null or char_length(badge_label) <= 30);

comment on column public.menu_items.compare_at_price_minor_units is
  'Optional original/MRP cut price in paise. When greater than base_price_minor_units, UI displays strikethrough price and % OFF badge.';
comment on column public.menu_items.badge_label is
  'Optional short highlight badge displayed on QR menus (e.g. Bestseller, Chef Special, New, Spicy).';
