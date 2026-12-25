import Link from "next/link";
import { APP_CONFIG } from "@/config/app";
import { PortalHeader } from "@/components/shared/portal-header";

const PORTALS = [
  {
    href: "/dashboard",
    title: "Business Owner & Staff",
    description: "Manage outlets, digital menus, tables, live orders, KDS, staff, and billing.",
  },
  {
    href: "/customer",
    title: "Customer QR Portal",
    description: "Mobile-first, no-login experience for scanning table/room QRs and ordering.",
  },
  {
    href: "/admin",
    title: "Super Admin Control",
    description: "Manage organizations, subscription plans, usage limits, and audit logs.",
  },
];

export default function HomePage() {
  return (
    <div className="min-h-screen flex flex-col">
      <PortalHeader title="" />
      <main className="mx-auto flex w-full max-w-6xl flex-1 flex-col justify-center px-6 py-16">
        <div className="max-w-2xl">
          <p className="text-xs font-semibold uppercase tracking-wider text-primary">
            Phase 0 · Foundation Ready
          </p>
          <h1 className="mt-3 text-4xl font-semibold tracking-tight text-foreground sm:text-5xl">
            {APP_CONFIG.name}
          </h1>
          <p className="mt-4 text-lg leading-relaxed text-muted">
            {APP_CONFIG.tagline} Built as a secure, multi-tenant modular monolith for cafes,
            restaurants, and hotels.
          </p>
          <div className="mt-8 flex flex-wrap gap-3">
            <Link
              href="/register"
              className="rounded-lg bg-primary px-5 py-2.5 text-sm font-medium text-white hover:bg-primary-dark transition-colors"
            >
              Get started
            </Link>
            <Link
              href="/api/health"
              className="rounded-lg border border-border bg-surface px-5 py-2.5 text-sm font-medium text-foreground hover:bg-background transition-colors"
            >
              Check API health
            </Link>
          </div>
        </div>

        <section className="mt-14 grid gap-6 sm:grid-cols-3">
          {PORTALS.map((portal) => (
            <Link
              key={portal.href}
              href={portal.href}
              className="group rounded-xl border border-border bg-surface p-6 transition-colors hover:border-primary/40"
            >
              <h2 className="text-base font-semibold text-foreground group-hover:text-primary transition-colors">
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
