-- SnapTech Digital — Hospitality & Business Management SaaS
-- Migration 0010: AES-256-GCM encrypted QR token for re-viewing/re-printing saved QR codes

alter table public.qr_codes
  add column if not exists encrypted_token text;

comment on column public.qr_codes.encrypted_token is
  'AES-256-GCM encrypted opaque QR token (iv.tag.ciphertext). Decrypted only server-side for authenticated org members so saved QRs can be re-viewed and re-printed.';
