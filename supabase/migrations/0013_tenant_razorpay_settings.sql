-- SnapTech Digital — Hospitality & Business Management SaaS
-- Migration 0013: Per-Tenant BYO Razorpay Gateway Configs (AES-256-GCM Encrypted)
-- Each business connects ITS OWN Razorpay account so customer payments settle
-- directly into the client's bank account (never through SnapTech's gateway).

create table if not exists public.organization_payment_configs (
  organization_id uuid primary key references public.organizations(id) on delete cascade,
  provider text not null default 'razorpay' check (provider in ('razorpay')),
  key_id text not null,
  encrypted_key_secret text not null,
  encrypted_webhook_secret text,
  is_configured boolean not null default true,
  updated_by uuid references auth.users(id) on delete set null,
  updated_at timestamptz not null default now()
);

alter table public.organization_payment_configs enable row level security;

-- Deliberately NO client SELECT policy on encrypted secret columns.
-- Server actions & API routes read/write via verified service_role calls only.
create policy "No direct client access to payment secrets"
  on public.organization_payment_configs for select
  using (false);
