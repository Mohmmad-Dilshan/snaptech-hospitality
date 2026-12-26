import Link from "next/link";
import {
  BarChart3,
  Check,
  ChefHat,
  CreditCard,
  Hotel,
  QrCode,
  Sparkles,
  Users,
  UtensilsCrossed,
} from "lucide-react";
import { APP_CONFIG } from "@/config/app";
import { PortalHeader } from "@/components/shared/portal-header";
import { formatINR } from "@/lib/money";
import { DEFAULT_PLAN_DEFINITIONS } from "@/modules/subscriptions/entitlements";

const HOW_IT_WORKS = [
  {
    step: "01",
    title: "Create your workspace",
    description:
      "Sign up free, pick Cafe, Restaurant, or Hotel, and add your first outlet in under 2 minutes.",
  },
  {
    step: "02",
    title: "Add menu, tables & QRs",
    description:
      "Build your digital menu, add tables, and download ready-to-print QR codes in PNG or SVG.",
  },
  {
    step: "03",
    title: "Serve smarter every day",
    description:
      "Guests scan without installing any app. Your team handles orders, kitchen prep, and GST billing from one clean dashboard.",
  },
];

const FEATURES = [
  {
    icon: QrCode,
    title: "Smart QR Menus",
    description:
      "Secure, branded QR codes for every table, counter, or hotel room. Instant updates with zero reprints.",
  },
  {
    icon: UtensilsCrossed,
    title: "Digital Menu Builder",
    description:
      "Categories, veg/non-veg indicators, GST rates, and one-tap sold-out toggles that sync immediately.",
  },
  {
    icon: ChefHat,
    title: "Kitchen Display (KDS)",
    description:
      "Clear ticket queue for kitchen staff with zero access to sensitive revenue or billing screens.",
  },
  {
    icon: CreditCard,
    title: "GST Billing & Splits",
    description:
      "Accurate paise-safe totals, discounts, service charges, GST calculations, and even bill splitting.",
  },
  {
    icon: Users,
    title: "Team & Permissions",
    description:
      "Invite managers, cashiers, waiters, kitchen, and housekeeping with strict role-based access.",
  },
  {
    icon: Hotel,
    title: "Built to Scale to Hotels",
    description:
      "Manage rooms, guest service requests, and housekeeping workflows from the same platform.",
  },
];

export default function HomePage() {
  return (
    <div className="min-h-screen flex flex-col">
      <PortalHeader />

      <main className="flex-1">
        {/* Hero */}
        <section className="mx-auto max-w-5xl px-6 pt-20 pb-20 text-center sm:pt-28">
          <div className="inline-flex items-center gap-2 rounded-full border border-primary/20 bg-primary/8 px-3.5 py-1 text-xs font-semibold text-primary">
            <Sparkles className="h-3.5 w-3.5" />
            1 Month Free Trial · All Features Unlocked
          </div>

          <h1 className="mx-auto mt-6 max-w-3xl text-4xl font-semibold tracking-[-0.035em] text-foreground sm:text-6xl sm:leading-[1.08]">
            Run your cafe, restaurant, or hotel. Effortlessly.
          </h1>

          <p className="mx-auto mt-5 max-w-2xl text-lg leading-relaxed text-muted sm:text-xl">
            QR menus, table management, kitchen display, GST billing, staff roles, and guest
            services — unified in one calm, fast platform.
          </p>

          <div className="mt-9 flex flex-wrap items-center justify-center gap-3.5">
            <Link
              href="/register"
              className="rounded-full bg-primary px-7 py-3 text-sm font-medium text-white shadow-sm hover:bg-primary-dark transition-colors"
            >
              Start 30-day free trial
            </Link>
            <Link
              href="/login"
              className="rounded-full border border-border bg-white/80 px-7 py-3 text-sm font-medium text-foreground hover:bg-white transition-colors"
            >
              Sign in to workspace
            </Link>
          </div>

          <p className="mt-4 text-xs text-muted">
            No credit card required · Full access for 30 days · Cancel anytime
          </p>
        </section>

        {/* How it works */}
        <section id="how-it-works" className="mx-auto max-w-6xl px-6 py-16">
          <div className="text-center">
            <p className="text-xs font-semibold uppercase tracking-widest text-primary">
              Simple Setup
            </p>
            <h2 className="mt-2 text-3xl font-semibold tracking-[-0.025em] text-foreground sm:text-4xl">
              Live in three easy steps.
            </h2>
          </div>

          <div className="mt-12 grid gap-5 md:grid-cols-3">
            {HOW_IT_WORKS.map((item) => (
              <div key={item.step} className="glass-panel rounded-3xl p-7">
                <span className="text-xs font-semibold tracking-wider text-primary">
                  STEP {item.step}
                </span>
                <h3 className="mt-3 text-lg font-semibold tracking-tight text-foreground">
                  {item.title}
                </h3>
                <p className="mt-2 text-sm leading-relaxed text-muted">{item.description}</p>
              </div>
            ))}
          </div>
        </section>

        {/* Features */}
        <section id="features" className="mx-auto max-w-6xl px-6 py-16">
          <div className="flex flex-col items-center text-center">
            <p className="text-xs font-semibold uppercase tracking-widest text-primary">
              Everything You Need
            </p>
            <h2 className="mt-2 text-3xl font-semibold tracking-[-0.025em] text-foreground sm:text-4xl">
              Designed to feel effortless.
            </h2>
            <p className="mt-3 max-w-xl text-sm text-muted">
              Every module is unlocked during your first 30 days so your team can test real
              day-to-day operations with zero limits.
            </p>
          </div>

          <div className="mt-12 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {FEATURES.map((feature) => {
              const Icon = feature.icon;
              return (
                <div key={feature.title} className="glass-card rounded-3xl p-6">
                  <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-primary/10 text-primary">
                    <Icon className="h-5 w-5" />
                  </div>
                  <h3 className="mt-4 text-base font-semibold tracking-tight text-foreground">
                    {feature.title}
                  </h3>
                  <p className="mt-1.5 text-sm leading-relaxed text-muted">
                    {feature.description}
                  </p>
                </div>
              );
            })}
          </div>
        </section>

        {/* Pricing */}
        <section id="pricing" className="mx-auto max-w-6xl px-6 py-16">
          <div className="text-center">
            <p className="text-xs font-semibold uppercase tracking-widest text-primary">
              Transparent Pricing
            </p>
            <h2 className="mt-2 text-3xl font-semibold tracking-[-0.025em] text-foreground sm:text-4xl">
              First month is completely free.
            </h2>
            <p className="mt-3 text-sm text-muted">
              Try every feature for 30 days. Choose a simple plan only when you&apos;re ready.
            </p>
          </div>

          <div className="mt-12 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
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
                          Popular
                        </span>
                      )}
                    </div>

                    <p className="mt-4 text-3xl font-semibold tracking-tight">
                      {formatINR(plan.monthlyPriceMinorUnits).replace(".00", "")}
                      <span
                        className={`ml-1 text-xs font-normal ${
                          featured ? "text-white/70" : "text-muted"
                        }`}
                      >
                        /month
                      </span>
                    </p>

                    <p
                      className={`mt-1 text-xs ${
                        featured ? "text-white/75" : "text-primary font-medium"
                      }`}
                    >
                      30 days free · All features included
                    </p>

                    <ul
                      className={`mt-6 space-y-2.5 text-xs ${
                        featured ? "text-white/85" : "text-muted"
                      }`}
                    >
                      <li className="flex items-center gap-2">
                        <Check className="h-3.5 w-3.5 shrink-0" />
                        Up to {plan.maxOutlets} outlet(s)
                      </li>
                      <li className="flex items-center gap-2">
                        <Check className="h-3.5 w-3.5 shrink-0" />
                        Up to {plan.maxStaff} staff accounts
                      </li>
                      <li className="flex items-center gap-2">
                        <Check className="h-3.5 w-3.5 shrink-0" />
                        Up to {plan.maxQrCodes} QR codes
                      </li>
                      <li className="flex items-center gap-2">
                        <BarChart3 className="h-3.5 w-3.5 shrink-0" />
                        {plan.modules.length} modules after trial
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
                    Start free trial
                  </Link>
                </div>
              );
            })}
          </div>
        </section>
      </main>

      <footer className="border-t border-border/60 bg-white/40 py-8">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-4 px-6 text-xs text-muted">
          <span>© 2026 {APP_CONFIG.brand}. All rights reserved.</span>
          <div className="flex items-center gap-5">
            <Link href="/login" className="hover:text-foreground">
              Sign in
            </Link>
            <Link href="/dashboard" className="hover:text-foreground">
              Workspace
            </Link>
            <Link href="/admin" className="hover:text-foreground">
              Admin
            </Link>
          </div>
        </div>
      </footer>
    </div>
  );
}
