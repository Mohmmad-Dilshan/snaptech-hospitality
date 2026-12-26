import Link from "next/link";
import {
  Check,
  KeyRound,
  Lock,
  QrCode,
  ShieldCheck,
  Sparkles,
} from "lucide-react";
import { APP_CONFIG } from "@/config/app";
import { PortalHeader } from "@/components/shared/portal-header";
import { InteractiveProductPreview } from "@/components/marketing/interactive-preview";
import { FaqAccordion, FormatSelector } from "@/components/marketing/faq-accordion";
import { formatINR } from "@/lib/money";
import { DEFAULT_PLAN_DEFINITIONS } from "@/modules/subscriptions/entitlements";

const SECURITY_PILLARS = [
  {
    icon: Lock,
    title: "Strict Tenant Isolation",
    description: "Every row is scoped by organization ID and enforced by PostgreSQL RLS.",
  },
  {
    icon: QrCode,
    title: "Encrypted QR Tokens",
    description: "No sensitive business IDs inside QR codes — only SHA-256 hashed opaque tokens.",
  },
  {
    icon: KeyRound,
    title: "Least-Privilege Roles",
    description: "Kitchen, waiter, cashier, and admin permissions are enforced on the server.",
  },
  {
    icon: ShieldCheck,
    title: "Paise-Safe GST Math",
    description: "All bills and taxes use integer minor units to prevent rounding discrepancies.",
  },
];

export default function HomePage() {
  return (
    <div className="min-h-screen flex flex-col">
      <PortalHeader />

      <main className="flex-1">
        {/* Hero with interactive product preview */}
        <section className="mx-auto max-w-6xl px-6 pt-16 pb-20 text-center sm:pt-24">
          <div className="inline-flex items-center gap-2 rounded-full border border-primary/20 bg-primary/8 px-3.5 py-1 text-xs font-semibold text-primary">
            <Sparkles className="h-3.5 w-3.5" />
            30-Day Free Trial · All Features Unlocked
          </div>

          <h1 className="mx-auto mt-6 max-w-3xl text-4xl font-semibold tracking-[-0.035em] text-foreground sm:text-6xl sm:leading-[1.06]">
            The calmer way to run your cafe, restaurant, or hotel.
          </h1>

          <p className="mx-auto mt-5 max-w-2xl text-base leading-relaxed text-muted sm:text-lg">
            One fast, browser-based system for QR menus, dining tables, kitchen tickets, GST
            billing, staff permissions, and hotel guest services.
          </p>

          <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
            <Link
              href="/register"
              className="rounded-full bg-primary px-7 py-3 text-sm font-semibold text-white shadow-sm hover:bg-primary-dark transition-colors"
            >
              Start free trial
            </Link>
            <Link
              href="/#how-it-works"
              className="rounded-full border border-border bg-white/85 px-7 py-3 text-sm font-medium text-foreground hover:bg-white transition-colors"
            >
              See how it works
            </Link>
          </div>
          <p className="mt-3 text-xs text-muted">
            No credit card required · Works on any phone, tablet, or laptop
          </p>

          <InteractiveProductPreview />
        </section>

        {/* Choose your format */}
        <section id="how-it-works" className="mx-auto max-w-5xl px-6 py-16">
          <div className="mb-10 text-center">
            <p className="text-xs font-semibold uppercase tracking-widest text-primary">
              Built for Hospitality
            </p>
            <h2 className="mt-2 text-3xl font-semibold tracking-[-0.025em] text-foreground sm:text-4xl">
              Pick your format. Start in minutes.
            </h2>
          </div>
          <FormatSelector />
        </section>

        {/* Security & reliability */}
        <section id="features" className="mx-auto max-w-6xl px-6 py-16">
          <div className="mb-10 text-center">
            <p className="text-xs font-semibold uppercase tracking-widest text-primary">
              Security First
            </p>
            <h2 className="mt-2 text-3xl font-semibold tracking-[-0.025em] text-foreground sm:text-4xl">
              Engineered to protect your business data.
            </h2>
          </div>

          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {SECURITY_PILLARS.map((pillar) => {
              const Icon = pillar.icon;
              return (
                <div key={pillar.title} className="glass-card rounded-3xl p-6">
                  <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-foreground text-white">
                    <Icon className="h-4 w-4" />
                  </div>
                  <h3 className="mt-4 text-sm font-semibold text-foreground">{pillar.title}</h3>
                  <p className="mt-1.5 text-xs leading-relaxed text-muted">
                    {pillar.description}
                  </p>
                </div>
              );
            })}
          </div>
        </section>

        {/* Pricing */}
        <section id="pricing" className="mx-auto max-w-6xl px-6 py-16">
          <div className="mb-10 text-center">
            <p className="text-xs font-semibold uppercase tracking-widest text-primary">
              Simple Pricing
            </p>
            <h2 className="mt-2 text-3xl font-semibold tracking-[-0.025em] text-foreground sm:text-4xl">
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
                  className={`flex flex-col justify-between rounded-3xl p-6 ${
                    featured
                      ? "bg-foreground text-white shadow-xl"
                      : "glass-panel text-foreground"
                  }`}
                >
                  <div>
                    <div className="flex items-center justify-between">
                      <h3 className="text-base font-semibold">{plan.name}</h3>
                      {featured && (
                        <span className="rounded-full bg-white/15 px-2.5 py-0.5 text-[10px] font-semibold uppercase">
                          Recommended
                        </span>
                      )}
                    </div>
                    <p className="mt-4 text-3xl font-semibold tracking-tight">
                      {formatINR(plan.monthlyPriceMinorUnits).replace(".00", "")}
                      <span className={`ml-1 text-xs font-normal ${featured ? "text-white/70" : "text-muted"}`}>
                        /mo
                      </span>
                    </p>
                    <p className={`mt-1 text-xs ${featured ? "text-white/75" : "text-primary font-medium"}`}>
                      First month free · All features
                    </p>
                    <ul className={`mt-6 space-y-2 text-xs ${featured ? "text-white/85" : "text-muted"}`}>
                      <li className="flex items-center gap-2">
                        <Check className="h-3.5 w-3.5 shrink-0" />
                        Up to {plan.maxOutlets} {plan.maxOutlets === 1 ? "outlet" : "outlets"}
                      </li>
                      <li className="flex items-center gap-2">
                        <Check className="h-3.5 w-3.5 shrink-0" />
                        Up to {plan.maxStaff} staff accounts
                      </li>
                      <li className="flex items-center gap-2">
                        <Check className="h-3.5 w-3.5 shrink-0" />
                        Up to {plan.maxQrCodes} QR codes
                      </li>
                    </ul>
                  </div>

                  <Link
                    href="/register"
                    className={`mt-7 block rounded-full py-2.5 text-center text-xs font-semibold transition-colors ${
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
        </section>

        {/* FAQ */}
        <section className="mx-auto max-w-5xl px-6 py-16">
          <div className="mb-10 text-center">
            <h2 className="text-3xl font-semibold tracking-[-0.025em] text-foreground">
              Frequently asked questions
            </h2>
          </div>
          <FaqAccordion />
        </section>

        {/* Final CTA */}
        <section className="mx-auto max-w-5xl px-6 pb-20">
          <div className="rounded-3xl bg-foreground px-8 py-14 text-center text-white shadow-xl">
            <h2 className="text-3xl font-semibold tracking-[-0.025em] sm:text-4xl">
              Ready to simplify daily operations?
            </h2>
            <p className="mx-auto mt-3 max-w-xl text-sm text-white/75">
              Create your workspace in under two minutes and try every feature free for 30 days.
            </p>
            <div className="mt-8 flex flex-wrap justify-center gap-3">
              <Link
                href="/register"
                className="rounded-full bg-white px-7 py-3 text-sm font-semibold text-foreground hover:bg-white/90 transition-colors"
              >
                Start free trial
              </Link>
              <Link
                href="/login"
                className="rounded-full border border-white/25 px-7 py-3 text-sm font-medium text-white hover:bg-white/10 transition-colors"
              >
                Sign in
              </Link>
            </div>
          </div>
        </section>
      </main>

      <footer className="border-t border-border/60 bg-white/50 py-8">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-4 px-6 text-xs text-muted">
          <span>© 2026 {APP_CONFIG.brand}. Built for cafes, restaurants, and hotels in India.</span>
          <div className="flex items-center gap-5">
            <Link href="/login" className="hover:text-foreground">
              Business sign in
            </Link>
            <Link href="/register" className="hover:text-foreground">
              Start free trial
            </Link>
            <Link href="/admin" className="hover:text-foreground">
              Platform admin
            </Link>
          </div>
        </div>
      </footer>
    </div>
  );
}
