import Link from "next/link";
import { APP_CONFIG } from "@/config/app";
import { MobileSidebarDrawer } from "@/components/dashboard/mobile-sidebar-drawer";

export interface SidebarNavItem {
  label: string;
  href: string;
  badge?: string;
}

interface DashboardShellProps {
  sectionLabel: string;
  title: string;
  subtitle: string;
  navItems: readonly SidebarNavItem[];
  activeHref: string;
  children: React.ReactNode;
}

export function DashboardShell({
  sectionLabel,
  title,
  subtitle,
  navItems,
  activeHref,
  children,
}: DashboardShellProps) {
  return (
    <div className="min-h-screen flex">
      <aside className="glass-panel sticky top-0 hidden h-screen w-64 shrink-0 border-y-0 border-l-0 rounded-none lg:flex lg:flex-col">
        <div className="flex h-16 items-center gap-2.5 border-b border-border/60 px-5">
          <Link href="/" className="flex items-center gap-2.5 font-semibold text-foreground">
            <span className="inline-flex h-8 w-8 items-center justify-center rounded-xl bg-gradient-to-br from-primary to-indigo-600 text-sm font-bold text-white shadow-sm">
              S
            </span>
            <span className="text-sm tracking-tight">{APP_CONFIG.brand}</span>
          </Link>
        </div>

        <div className="px-4 pt-5 pb-2 text-[11px] font-semibold uppercase tracking-wider text-muted">
          {sectionLabel}
        </div>
        <nav className="flex-1 space-y-1 overflow-y-auto px-3 pb-4">
          {navItems.map((item) => {
            const isActive = item.href === activeHref;
            return (
              <Link
                key={item.label}
                href={item.href}
                className={`flex items-center justify-between rounded-xl px-3 py-2 text-sm font-medium transition-all ${
                  isActive
                    ? "bg-primary/12 text-primary shadow-sm ring-1 ring-primary/20"
                    : "text-muted hover:bg-white/60 hover:text-foreground"
                }`}
              >
                <span>{item.label}</span>
                {item.badge && (
                  <span className="rounded-md border border-border/70 bg-white/70 px-1.5 py-0.5 text-[10px] font-semibold uppercase text-muted">
                    {item.badge}
                  </span>
                )}
              </Link>
            );
          })}
        </nav>

        <div className="border-t border-border/60 p-4 text-xs text-muted">
          <Link href="/onboarding" className="font-medium text-primary hover:underline">
            Resume onboarding →
          </Link>
        </div>
      </aside>

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="glass-nav sticky top-0 z-20 flex h-16 items-center justify-between gap-3 px-4 sm:px-6">
          <div className="flex min-w-0 items-center gap-3">
            <MobileSidebarDrawer
              sectionLabel={sectionLabel}
              navItems={navItems}
              activeHref={activeHref}
            />
            <div className="min-w-0">
              <h1 className="truncate text-base font-semibold tracking-tight text-foreground">
                {title}
              </h1>
              <p className="hidden truncate text-xs text-muted sm:block">{subtitle}</p>
            </div>
          </div>
          <div className="flex shrink-0 items-center gap-2.5 text-sm">
            <Link
              href="/customer"
              className="hidden rounded-xl border border-border bg-white/70 px-3.5 py-1.5 text-xs font-medium text-foreground backdrop-blur hover:bg-white sm:inline-block"
            >
              Customer Portal
            </Link>
            <Link
              href="/login"
              className="rounded-xl bg-primary px-3.5 py-1.5 text-xs font-semibold text-white shadow-sm hover:bg-primary-dark"
            >
              Sign in
            </Link>
          </div>
        </header>

        <main className="mx-auto w-full max-w-6xl flex-1 p-4 sm:p-6">{children}</main>
      </div>
    </div>
  );
}
