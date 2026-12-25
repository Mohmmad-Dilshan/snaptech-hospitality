# Product Requirements Document (PRD)

**Project:** SnapTech Digital — Hospitality & Business Management SaaS  
**Document Version:** 1.0  
**Status:** Product Direction Approved · Detailed Specification for Development  
**Product Name:** To Be Decided (Working Repo: `snaptech-hospitality`)  
**Brand Owner:** SnapTech Digital  
**Primary Market:** India  
**Initial Target:** Cafes, Restaurants  
**Expansion Target:** Hotels and Hospitality Businesses  
**Development Strategy:** Fast MVP → Real-world Pilot → Full Platform Expansion

---

## 1. Product Vision & Architecture

Build a cloud-based, multi-tenant SaaS platform that enables hospitality businesses to digitize daily operations through one centralized browser-based system (no customer app install required).

### Four-Layer Architecture

1. **Layer 1 — Core SaaS Engine:** Authentication, Organizations, Business Profiles, Multi-Outlet Management, RBAC Permissions, Subscriptions, Notifications, Analytics, QR Engine.
2. **Layer 2 — Business Modules:** Cafe Management, Restaurant Management, Hotel Management, Future Verticals.
3. **Layer 3 — Interfaces:** Super Admin Dashboard, Business Owner Dashboard, Staff Dashboard, Customer QR Portal.
4. **Layer 4 — Integrations:** Payment Gateways (Razorpay / Cashfree), WhatsApp (approved provider), Email, Maps, external accounting/POS where supported.

### Tech Stack (Modular Monolith)

| Layer | Technology |
|---|---|
| Frontend / API | Next.js (App Router) + React + TypeScript |
| Styling | Tailwind CSS + shadcn/ui |
| Database / Auth / Realtime / Storage | PostgreSQL + Supabase Auth, Realtime, Storage |
| Payments | Razorpay / Cashfree (signed webhooks + idempotency) |
| QR Engine | Opaque, non-guessable tokens (SHA-256 hashed in DB) |
| Charts | Recharts |
| Hosting / Monitoring | Vercel + Sentry + GitHub |

---

## 2. User Personas & RBAC Roles

| Role | Scope |
|---|---|
| Platform Admin (Super Admin) | Manage SaaS platform, tenants, plans, usage, audit logs |
| Owner | Full organization control |
| Admin | Business administration (no ownership transfer) |
| Manager | Daily operations management |
| Cashier | Billing and payments |
| Waiter | Tables and orders |
| Kitchen | Kitchen orders (KDS only; no financial/subscription access) |
| Receptionist | Hotel guests and rooms |
| Housekeeping | Assigned room cleaning/service tasks |
| Custom | Configurable granular permissions |

All permissions and subscription entitlements must be enforced **server-side** and backed by **PostgreSQL Row Level Security (RLS)**.

---

## 3. Core Product Modules

- **Module A — SaaS Core:** Auth, guided multi-step onboarding (resumable), multi-outlet management, granular RBAC.
- **Module B — QR Management Engine:** Single/bulk QR generation (PNG/SVG/PDF), logo branding, opaque non-guessable tokens, revocation/reassignment, scan analytics distinct from confirmed orders.
- **Module C — Digital Menu:** Multiple menus, categories, items, images, veg/non-veg, allergens, variants & add-ons, schedules, tax rules, no-login mobile-first customer menu.
- **Module D — Order Management:** Table QR, room QR, staff, counter, online orders. Lifecycle: `pending → confirmed → preparing → ready → served → completed / cancelled`. Idempotency required; payment recorded separately from order status.
- **Module E — Table Management:** Floors, sections, tables, capacity, QR mapping, visual layout, states (`available`, `occupied`, `reserved`, `cleaning`, `disabled`), merge/transfer/bill request.
- **Module F — Kitchen Display System (KDS):** Real-time updates, multiple stations, station-based routing, preparation timer, priority indicator, sound alerts, reconnection recovery.
- **Module G — Billing & Payments:** Itemized invoices, discounts, service charges, split/partial payments, refunds, Cash/UPI/Card/Gateway, GST-ready configuration, server-verified signed webhooks.
- **Module H — Staff Management:** Invitations, profiles, role & outlet assignment, activation/deactivation, tasks, activity logs.
- **Module I — Inventory Management:** Items, units, stock movements, purchases, suppliers, low-stock alerts, wastage, recipe/BOM mapping, transactional deductions.
- **Module J — Customer CRM:** Profiles, order history, spend, visit frequency, preferences, consent records, loyalty points, feedback.
- **Module K — Hotel Management (Post-MVP):** Rooms, room QR guest portal, guest requests (`submitted → assigned → in progress → completed`), housekeeping, future PMS expansion.
- **Module L — Analytics & Reporting:** Consistent KPIs distinguishing gross order value, discounts, taxes, refunds, and net sales.
- **Module M — Notifications:** In-app, Email, WhatsApp (approved provider), delivery tracking, retries, templates, rate limiting.
- **Module N — Subscriptions:** Free trial, monthly/annual plans, upgrades/downgrades, grace period, server-side plan limits & entitlements.

### Proposed Pricing Hypotheses (To Be Validated)

| Plan | Monthly Price |
|---|---:|
| Free | ₹0 |
| Starter | ₹499 |
| Professional | ₹999 |
| Business / Hotel | ₹1,999+ |

---

## 4. Development Roadmap

| Phase | Target Duration | Focus |
|---|---|---|
| Phase 0 — Foundation | 3–5 days | Repo, modular monolith layout, design tokens, Supabase client, RLS core migration, CI/build checks |
| Phase 1 — SaaS Core | 1–2 weeks | Auth, organizations, onboarding, multi-outlet, RBAC, Super Admin & Owner dashboard shell |
| Phase 2 — QR & Menu | 1–2 weeks | Menu builder, variants/add-ons, tables, QR engine, customer menu, scan analytics |
| Phase 3 — Ordering & KDS | 2 weeks | Cart, idempotent orders, order lifecycle, real-time KDS, basic billing |
| Phase 4 — Business Mgmt | 2 weeks | Staff, inventory basics, CRM, reports, discounts, Razorpay/Cashfree, subscriptions |
| Phase 5 — Pilot | 1–2 weeks | Real cafes/restaurants pilot, payment/KDS validation, bug fixes |
| Phase 6 — Hotel Module | 3–5 weeks | Rooms, room QR guest portal, guest requests, housekeeping |
| Phase 7 — Advanced | Ongoing | Multi-outlet analytics, custom domains, AI insights, PMS expansion |

---

## 5. Multi-Tenant Security & Non-Functional Targets

- Every tenant-owned entity must be scoped by `organization_id` (and `outlet_id` where applicable).
- PostgreSQL RLS + server-side authorization + least privilege.
- Integer minor currency units (paise) for all monetary calculations — never floating-point.
- Targets (to be verified via testing): 99.9% monthly dashboard availability, <2.5s dashboard load, <2s customer menu load, WCAG 2.2 AA accessibility.

---

## 6. Non-Negotiable Development Rules

1. No fabricated business data, fake orders, or fake production analytics.
2. No frontend-only permission or entitlement enforcement.
3. No hardcoded payment success; verify all webhooks server-side.
4. No unverified WhatsApp integrations.
5. No insecure or guessable QR identifiers.
6. No cross-tenant data access.
7. Every major feature requires testing (unit, integration, tenant isolation, E2E).
8. Every database change requires a numbered migration.
9. All development uses Git branches; no merging to `main` or production deploy without explicit approval.
10. Test all external integrations in sandbox before production.

---

## 7. MVP Acceptance Criteria Checklist

- [ ] Registration, organization creation, onboarding, tenant isolation, RBAC, Owner & Super Admin dashboards.
- [ ] Menu, categories, items, QR generation/download/mobile scan, unavailable item handling.
- [ ] Customer cart, idempotent order placement, Owner & KDS live display, status lifecycle, history.
- [ ] Tables + QR mapping, staff invites/permissions, basic billing, payment recording, sales reports.
- [ ] Mobile/desktop testing, tenant isolation tests, payment failure handling, backups, monitoring.

**Positioning:** *"One intelligent platform to simplify everyday business operations."*
