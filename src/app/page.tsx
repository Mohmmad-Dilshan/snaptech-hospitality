import Link from "next/link";
import {
  ArrowRight,
  Check,
  KeyRound,
  LayoutDashboard,
  Lock,
  QrCode,
  ShieldCheck,
  Smartphone,
} from "lucide-react";
import { APP_CONFIG } from "@/config/app";
import { BrandMark } from "@/components/shared/brand-mark";
import { PortalHeader } from "@/components/shared/portal-header";
import { InteractiveProductPreview } from "@/components/marketing/interactive-preview";
import { FaqAccordion, FormatSelector } from "@/components/marketing/faq-accordion";
import { formatINR } from "@/lib/money";
import { DEFAULT_PLAN_DEFINITIONS } from "@/modules/subscriptions/entitlements";

const THREE_PORTALS = [
  {
    icon: LayoutDashboard,
    label: "Business OS",
    href: "/dashboard",
    cta: "Open workspace",
    description:
      "Clean light workspace for owners & staff to manage menus, dining tables, QR codes, live orders, KDS tickets, and analytics.",
    tone: "bg-primary-soft text-primary",
  },
  {
    icon: Smartphone,
    label: "Customer QR Storefront",
    href: "/customer",
    cta: "Preview guest view",
    description:
      "Frictionless mobile-first menu with category chips, veg/non-veg indicators, instant cart stepper, and direct kitchen ordering.",
    tone: "bg-amber-50 text-amber-800",
  },
  {
    icon: ShieldCheck,
    label: "Master Admin Console",
    href: "/admin",
    cta: "Admin sign in",
    description:
      "Dedicated obsidian control tower for platform administrators with tenant management, immutable audit logs, and TOTP 2FA.",
    tone: "bg-admin-bg text-amber-300",
  },
];

const SECURITY_PILLARS = [
  {
    icon: Lock,
    title: "Strict Tenant Isolation",
    description: "Every row is scoped by organization ID and enforced by PostgreSQL RLS.",
  },
  {
    icon: QrCode,
    title: "Opaque QR Tokens",
    description: "No sensitive business IDs inside QR codes — only SHA-256 hashed tokens.",
  },
  {
    icon: KeyRound,
    title: "Least-Privilege Roles",
    description: "Kitchen, waiter, cashier, and admin permissions are checked server-side.",
  },
  {
    icon: ShieldCheck,
    title: "Paise-Safe GST Math",
    description: "All bills and taxes use integer minor units to prevent rounding drift.",
  },
];

export default function HomePage() {
  return (
    <div className="min-h-screen flex flex-col bg-background">
      <PortalHeader />

      <main className="flex-1">
        {/* Hero */}
        <section className="mx-auto max-w-6xl px-4 pt-16 pb-20 text-center sm:px-6 sm:pt-22">
          <p className="text-xs font-semibold uppercase tracking-[0.14em] text-primary">
            SnapTech Hospitality OS · India
          </p>

          <h1 className="mx-auto mt-4 max-w-3xl text-4xl font-extrabold tracking-[-0.035em] text-foreground sm:text-6xl sm:leading-[1.06]">
            The calmer way to run your cafe, restaurant, or hotel.
          </h1>

          <p className="mx-auto mt-5 max-w-2xl text-base leading-relaxed text-muted sm:text-lg">
            One unified cloud platform with dedicated experiences for business owners, kitchen
            teams, QR-ordering guests, and platform administrators.
          </p>

          <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
            <Link href="/register" className="btn-primary !px-6 !py-3">
              Start 30-day free trial
              <ArrowRight className="h-4 w-4" />
            </Link>
            <Link href="/#platform" className="btn-secondary !px-6 !py-3">
              Explore the 3 portals
            </Link>
          </div>
          <p className="mt-3 text-xs text-muted">
            No credit card required · All features unlocked for 30 days · Works in any browser
          </p>

          <InteractiveProductPreview />
        </section>

        {/* Three tailored experiences */}
        <section id="platform" className="scroll-mt-20 border-y border-border bg-surface py-18">
          <div className="mx-auto max-w-6xl px-4 sm:px-6">
            <div className="max-w-2xl">
              <p className="text-xs font-semibold uppercase tracking-[0.14em] text-primary">
                Three Tailored Experiences
              </p>
              <h2 className="mt-2 text-3xl font-bold tracking-tight text-foreground sm:text-4xl">
                Every role gets an interface built for its job.
              </h2>
              <p className="mt-3 text-sm leading-relaxed text-muted sm:text-base">
                No cluttered all-in-one dashboards. Owners, guests, and platform admins each work in
                a clear, purpose-built interface.
              </p>
            </div>

            <div className="mt-10 grid gap-5 md:grid-cols-3">
              {THREE_PORTALS.map((portal) => {
                const Icon = portal.icon;
                return (
                  <div
                    key={portal.label}
                    className="surface-card flex flex-col justify-between rounded-2xl p-6"
                  >
                    <div>
                      <span
                        className={`inline-flex h-10 w-10 items-center justify-center rounded-xl ${portal.tone}`}
                      >
                        <Icon className="h-5 w-5" />
                      </span>
                      <h3 className="mt-4 text-base font-bold text-foreground">{portal.label}</h3>
                      <p className="mt-2 text-sm leading-relaxed text-muted">
                        {portal.description}
                      </p>
                    </div>
                    <Link
                      href={portal.href}
                      prefetch={false}
                      className="mt-6 inline-flex items-center gap-1.5 text-xs font-semibold text-primary hover:underline"
                    >
                      {portal.cta}
                      <ArrowRight className="h-3.5 w-3.5" />
                    </Link>
                  </div>
                );
              })}
            </div>
          </div>
        </section>

        {/* Format Selector */}
        <section id="how-it-works" className="scroll-mt-20 mx-auto max-w-6xl px-4 py-18 sm:px-6">
          <div className="mb-10 text-center">
            <p className="text-xs font-semibold uppercase tracking-[0.14em] text-primary">
              Built for Hospitality
            </p>
            <h2 className="mt-2 text-3xl font-bold tracking-tight text-foreground sm:text-4xl">
              Pick your format. Start in minutes.
            </h2>
          </div>
          <FormatSelector />
        </section>

        {/* Security */}
        <section id="security" className="scroll-mt-20 mx-auto max-w-6xl px-4 py-16 sm:px-6">
          <div className="mb-10 text-center">
            <p className="text-xs font-semibold uppercase tracking-[0.14em] text-primary">
              Security First
            </p>
            <h2 className="mt-2 text-3xl font-bold tracking-tight text-foreground sm:text-4xl">
              Engineered to protect your business data.
            </h2>
          </div>

          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {SECURITY_PILLARS.map((pillar) => {
              const Icon = pillar.icon;
              return (
                <div key={pillar.title} className="surface-card rounded-2xl p-6">
                  <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-foreground text-white">
                    <Icon className="h-4 w-4" />
                  </div>
                  <h3 className="mt-4 text-sm font-bold text-foreground">{pillar.title}</h3>
                  <p className="mt-1.5 text-xs leading-relaxed text-muted">
                    {pillar.description}
                  </p>
                </div>
              );
            })}
          </div>
        </section>

        {/* Pricing */}
        <section id="pricing" className="scroll-mt-20 border-t border-border bg-surface py-18">
          <div className="mx-auto max-w-6xl px-4 sm:px-6">
            <div className="mb-12 text-center">
              <p className="text-xs font-semibold uppercase tracking-[0.14em] text-primary">
                Transparent Pricing
              </p>
              <h2 className="mt-2 text-3xl font-bold tracking-tight text-foreground sm:text-4xl">
                Free for your first 30 days.
              </h2>
              <p className="mt-2 text-sm text-muted">
                Full access to every module during your trial. Upgrade only when it earns its keep.
              </p>
            </div>

            <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
              {DEFAULT_PLAN_DEFINITIONS.map((plan) => {
                const featured = plan.code === "professional";
                return (
                  <div
                    key={plan.code}
                    className={`flex flex-col justify-between rounded-2xl p-6 border ${
                      featured
                        ? "border-primary bg-admin-bg text-white shadow-xl"
                        : "border-border bg-background text-foreground"
                    }`}
                  >
                    <div>
                      <div className="flex items-center justify-between gap-2">
                        <h3 className="text-base font-bold">{plan.name}</h3>
                        {featured && (
                          <span className="rounded-full bg-emerald-500/20 px-2.5 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-emerald-300">
                            Popular
                          </span>
                        )}
                      </div>
                      <p className="mt-4 text-3xl font-extrabold tracking-tight tabular-nums">
                        {formatINR(plan.monthlyPriceMinorUnits).replace(".00", "")}
                        <span
                          className={`ml-1 text-xs font-medium ${
                            featured ? "text-white/60" : "text-muted"
                          }`}
                        >
                          /mo
                        </span>
                      </p>
                      <p
                        className={`mt-1 text-xs font-medium ${
                          featured ? "text-emerald-300" : "text-primary"
                        }`}
                      >
                        First 30 days free
                      </p>
                      <ul
                        className={`mt-6 space-y-2.5 text-xs ${
                          featured ? "text-white/80" : "text-muted"
                        }`}
                      >
                        <li className="flex items-center gap-2">
                          <Check className={`h-3.5 w-3.5 shrink-0 ${featured ? "text-emerald-400" : "text-primary"}`} />
                          Up to {plan.maxOutlets} {plan.maxOutlets === 1 ? "outlet" : "outlets"}
                        </li>
                        <li className="flex items-center gap-2">
                          <Check className={`h-3.5 w-3.5 shrink-0 ${featured ? "text-emerald-400" : "text-primary"}`} />
                          Up to {plan.maxStaff} staff accounts
                        </li>
                        <li className="flex items-center gap-2">
                          <Check className={`h-3.5 w-3.5 shrink-0 ${featured ? "text-emerald-400" : "text-primary"}`} />
                          Up to {plan.maxQrCodes} QR codes
                        </li>
                      </ul>
                    </div>

                    <Link
                      href="/register"
                      className={`mt-7 block rounded-xl py-2.5 text-center text-xs font-semibold transition-colors ${
                        featured
                          ? "bg-white text-foreground hover:bg-white/90"
                          : "bg-primary text-white hover:bg-primary-dark"
                      }`}
                    >
                      Start 30-day trial
                    </Link>
                  </div>
                );
              })}
            </div>
          </div>
        </section>

        {/* FAQ */}
        <section className="mx-auto max-w-5xl px-4 py-18 sm:px-6">
          <div className="mb-10 text-center">
            <h2 className="text-3xl font-bold tracking-tight text-foreground">
              Frequently asked questions
            </h2>
          </div>
          <FaqAccordion />
        </section>

        {/* Final CTA */}
        <section className="mx-auto max-w-6xl px-4 pb-20 sm:px-6">
          <div className="rounded-3xl bg-admin-bg px-6 py-14 text-center text-white sm:px-10">
            <h2 className="text-3xl font-bold tracking-tight sm:text-4xl">
              Ready to upgrade how your venue runs?
            </h2>
            <p className="mx-auto mt-3 max-w-xl text-sm text-white/70 sm:text-base">
              Launch your workspace in under two minutes and explore every module free for 30 days.
            </p>
            <div className="mt-8 flex flex-wrap justify-center gap-3">
              <Link
                href="/register"
                className="inline-flex items-center gap-2 rounded-xl bg-white px-6 py-3 text-sm font-semibold text-foreground hover:bg-white/90 transition-colors"
              >
                Start free trial
                <ArrowRight className="h-4 w-4" />
              </Link>
              <Link
                href="/login"
                className="rounded-xl border border-white/20 px-6 py-3 text-sm font-semibold text-white hover:bg-white/10 transition-colors"
              >
                Sign in
              </Link>
            </div>
          </div>
        </section>
      </main>

      <footer className="border-t border-border bg-surface py-10">
        <div className="mx-auto grid max-w-6xl gap-8 px-4 sm:grid-cols-4 sm:px-6">
          <div className="sm:col-span-2">
            <Link href="/" className="flex items-center gap-2.5">
              <BrandMark size="sm" />
              <span className="text-sm font-bold text-foreground">{APP_CONFIG.brand}</span>
            </Link>
            <p className="mt-3 max-w-xs text-xs leading-relaxed text-muted">
              Cloud hospitality operating system for cafes, restaurants, and hotels across India.
            </p>
          </div>
          <div>
            <div className="text-xs font-bold uppercase tracking-wider text-foreground">Product</div>
            <ul className="mt-3 space-y-2 text-xs text-muted">
              <li><Link href="/#platform" className="hover:text-foreground">Three Portals</Link></li>
              <li><Link href="/#how-it-works" className="hover:text-foreground">How it works</Link></li>
              <li><Link href="/#pricing" className="hover:text-foreground">Pricing</Link></li>
              <li><Link href="/customer" prefetch={false} className="hover:text-foreground">QR Storefront</Link></li>
            </ul>
          </div>
          <div>
            <div className="text-xs font-bold uppercase tracking-wider text-foreground">Access</div>
            <ul className="mt-3 space-y-2 text-xs text-muted">
              <li><Link href="/login" className="hover:text-foreground">Business Sign In</Link></li>
              <li><Link href="/register" className="hover:text-foreground">Start Free Trial</Link></li>
              <li><Link href="/onboarding" prefetch={false} className="hover:text-foreground">Setup Wizard</Link></li>
              <li><Link href="/admin" prefetch={false} className="hover:text-foreground">Master Admin</Link></li>
            </ul>
          </div>
        </div>
        <div className="mx-auto mt-8 max-w-6xl border-t border-border px-4 pt-6 text-xs text-muted sm:px-6">
          © 2026 {APP_CONFIG.brand}. All rights reserved.
        </div>
      </footer>
    </div>
  );
}
