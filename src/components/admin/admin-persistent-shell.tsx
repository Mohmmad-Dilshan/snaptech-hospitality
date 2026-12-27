"use client";

import { Suspense } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { ArrowLeftRight } from "lucide-react";
import { MobileSidebarDrawer } from "@/components/dashboard/mobile-sidebar-drawer";
import { SidebarContent } from "@/components/dashboard/sidebar-content";
import { SUPER_ADMIN_NAV } from "@/config/admin-nav";

interface AdminRouteMeta {
  title: string;
  subtitle: string;
  activeHref: string;
}

const DEFAULT_META: AdminRouteMeta = {
  title: "Platform Overview",
  subtitle: "Master SnapTech Digital control console.",
  activeHref: "/admin",
};

const ROUTE_META_MAP: Record<string, AdminRouteMeta> = {
  "/admin": DEFAULT_META,
  "/admin/organizations": {
    title: "Organizations",
    subtitle: "Manage tenant plans, online payments, usage, and workspace status.",
    activeHref: "/admin/organizations",
  },
  "/admin/users": {
    title: "Users",
    subtitle: "View all registered users, their linked businesses, and Master Admin access.",
    activeHref: "/admin/users",
  },
  "/admin/plans": {
    title: "Plans & Pricing",
    subtitle: "Edit plan prices, quotas, included modules, and server-side limit enforcement live.",
    activeHref: "/admin/plans",
  },
  "/admin/features": {
    title: "Feature Controls",
    subtitle: "Master ON/OFF switches for optional SaaS modules and plan upgrade approvals.",
    activeHref: "/admin/features",
  },
  "/admin/audit-logs": {
    title: "Audit Logs",
    subtitle: "Search, filter, and export immutable platform audit events.",
    activeHref: "/admin/audit-logs",
  },
  "/admin/security": {
    title: "Admins & 2FA Security",
    subtitle: "Add or remove Master Admins and toggle optional two-factor authentication.",
    activeHref: "/admin/security",
  },
};

function resolveAdminRouteMeta(pathname: string | null): AdminRouteMeta {
  if (!pathname) return DEFAULT_META;
  const exact = ROUTE_META_MAP[pathname];
  if (exact) return exact;
  if (pathname.startsWith("/admin/organizations/")) {
    return {
      title: "Business 360° Inspector",
      subtitle:
        "Full live visibility into menu, QR codes, orders, team, ratings, and payment readiness.",
      activeHref: "/admin/organizations",
    };
  }
  return DEFAULT_META;
}

function AdminSidebarInner({ activeHref }: Readonly<{ activeHref: string }>) {
  return (
    <SidebarContent
      navItems={SUPER_ADMIN_NAV}
      activeHref={activeHref}
      isAdmin
      showTrialCard={false}
    />
  );
}

function AdminSidebarDynamic() {
  const meta = resolveAdminRouteMeta(usePathname());
  return <AdminSidebarInner activeHref={meta.activeHref} />;
}

function AdminHeaderInner({ meta }: Readonly<{ meta: AdminRouteMeta }>) {
  return (
    <>
      <MobileSidebarDrawer
        navItems={SUPER_ADMIN_NAV}
        activeHref={meta.activeHref}
        variant="admin"
        showTrialCard={false}
      />
      <div className="min-w-0">
        <div className="flex items-center gap-2">
          <span className="hidden rounded-md bg-primary-soft px-1.5 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-primary sm:inline-flex">
            Master Admin
          </span>
          <h1 className="truncate text-[16px] font-bold tracking-tight text-foreground sm:text-[17px]">
            {meta.title}
          </h1>
        </div>
        <p className="hidden truncate text-xs text-muted sm:block">{meta.subtitle}</p>
      </div>
    </>
  );
}

function AdminHeaderDynamic() {
  const meta = resolveAdminRouteMeta(usePathname());
  return <AdminHeaderInner meta={meta} />;
}

export function AdminPersistentShell({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <div className="min-h-screen flex bg-background overflow-x-clip">
      <aside className="sticky top-0 hidden h-screen w-64 shrink-0 border-r border-border bg-surface text-foreground lg:flex lg:flex-col">
        <Suspense fallback={<AdminSidebarInner activeHref={DEFAULT_META.activeHref} />}>
          <AdminSidebarDynamic />
        </Suspense>
      </aside>

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="glass-nav sticky top-0 z-20 flex h-16 items-center justify-between gap-3 px-4 sm:px-6 lg:px-8">
          <div className="flex min-w-0 items-center gap-3">
            <Suspense fallback={<AdminHeaderInner meta={DEFAULT_META} />}>
              <AdminHeaderDynamic />
            </Suspense>
          </div>

          <div className="flex shrink-0 items-center gap-2">
            <Link
              href="/dashboard"
              className="inline-flex h-9 items-center justify-center gap-1.5 whitespace-nowrap rounded-xl bg-primary px-3.5 text-xs font-semibold text-white transition-colors hover:bg-primary-dark"
            >
              <ArrowLeftRight className="h-3.5 w-3.5" />
              <span>Business App</span>
            </Link>
          </div>
        </header>

        <main className="mx-auto w-full min-w-0 max-w-6xl flex-1 p-4 sm:p-6 lg:p-8">
          {children}
        </main>
      </div>
    </div>
  );
}
