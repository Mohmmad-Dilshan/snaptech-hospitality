# Architecture Overview — SnapTech Hospitality SaaS

This project follows a **modular monolith** architecture built on Next.js (App Router), TypeScript, Tailwind CSS, and PostgreSQL (Supabase).

## Layers

1. **App Routes (`src/app/`)**
   - `(marketing)/` — Public product landing page.
   - `(auth)/` — Login, registration, password reset.
   - `dashboard/` — Business owner & staff operations portal.
   - `admin/` — SnapTech Digital Super Admin control panel.
   - `customer/` — Mobile-first, no-login QR customer ordering & guest portal.
   - `api/` — Route handlers (webhooks, health checks, server APIs).

2. **Domain Modules (`src/modules/`)**
   - Each business domain lives in its own folder: `auth`, `organizations`, `outlets`, `subscriptions`, `qr`, `menu`, `orders`, `tables`, `kitchen`, `billing`, `staff`, `inventory`, `crm`, `hotel`, `analytics`, `notifications`.
   - Organize domain logic, validation schemas, types, and repository functions inside each module rather than inside page components.

3. **Shared Libraries (`src/lib/`)**
   - `money.ts` — Strict integer minor-unit (paise) currency helpers. Never use floats.
   - `permissions/rbac.ts` — Roles, granular permissions, and server-side assertion helpers.
   - `qr/token.ts` — Cryptographically random opaque QR tokens + SHA-256 hashing.
   - `database/supabase/` — Browser and server Supabase clients.

4. **Database (`supabase/migrations/`)**
   - Every schema change is committed as a numbered SQL migration.
   - Every tenant-owned table carries `organization_id` and enforces PostgreSQL Row Level Security (RLS).

## Non-Negotiable Rules

- Never fabricate business data, orders, or analytics.
- Never enforce permissions or plan limits solely in the frontend.
- Never trust client-calculated totals, taxes, or payment statuses.
- Never store sensitive identifiers directly in QR codes.
- All development happens on feature branches; `main` stays protected.
