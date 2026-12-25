import Link from "next/link";
import { APP_CONFIG } from "@/config/app";
import { PortalHeader } from "@/components/shared/portal-header";

const PORTALS = [
  {
    href: "/dashboard",
    title: "Business Owner & Staff",
    tag: "Operations",
    description: "Manage outlets, digital menus, tables, live orders, KDS, staff, and billing.",
  },
  {
    href: "/customer",
    title: "Customer QR Portal",
    tag: "No-Login Mobile",
    description: "Mobile-first experience for scanning table/room QRs, browsing menus, and ordering.",
  },
  {
    href: "/admin",
    title: "Super Admin Control",
    tag: "Platform",
    description: "Manage organizations, subscription plans, usage limits, and audit logs.",
  },
];

export default function HomePage() {
  return (
    <div className="min-h-screen flex flex-col">
      <PortalHeader title="" />
      <main className="mx-auto flex w-full max-w-6xl flex-1 flex-col justify-center px-6 py-16">
        <div className="glass-panel rounded-3xl p-8 sm:p-12">
          <span className="inline-flex items-center gap-2 rounded-full border border-primary/20 bg-primary/10 px-3 py-1 text-xs font-semibold text-primary">
            Phase 2 · QR, Menu &amp; Tables Active
          </span>
          <h1 className="mt-5 max-w-3xl text-4xl font-semibold tracking-tight text-foreground sm:text-5xl">
            {APP_CONFIG.name}
          </h1>
          <p className="mt-4 max-w-2xl text-lg leading-relaxed text-muted">
            {APP_CONFIG.tagline} A clean, multi-tenant modular monolith built for cafes,
            restaurants, and hotels.
          </p>
          <div className="mt-8 flex flex-wrap gap-3">
            <Link
              href="/dashboard"
              className="rounded-xl bg-primary px-5 py-2.5 text-sm font-semibold text-white shadow-sm hover:bg-primary-dark transition-colors"
            >
              Open dashboard
            </Link>
            <Link
              href="/onboarding"
              className="rounded-xl border border-border bg-white/75 px-5 py-2.5 text-sm font-medium text-foreground hover:bg-white transition-colors"
            >
              Start onboarding
            </Link>
            <Link
              href="/api/health"
              className="rounded-xl border border-border bg-white/50 px-5 py-2.5 text-sm font-medium text-muted hover:text-foreground transition-colors"
            >
              API health
            </Link>
          </div>
        </div>

        <section className="mt-8 grid gap-5 sm:grid-cols-3">
          {PORTALS.map((portal) => (
            <Link key={portal.href} href={portal.href} className="glass-card group rounded-2xl p-6">
              <span className="text-[11px] font-semibold uppercase tracking-wider text-primary">
                {portal.tag}
              </span>
              <h2 className="mt-2 text-base font-semibold text-foreground group-hover:text-primary transition-colors">
                {portal.title}
              </h2>
              <p className="mt-2 text-sm leading-relaxed text-muted">{portal.description}</p>
            </Link>
          ))}
        </section>
      </main>
    </div>
  );
}
