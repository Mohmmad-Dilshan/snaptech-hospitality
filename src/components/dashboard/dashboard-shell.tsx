import Link from "next/link";
import { APP_CONFIG } from "@/config/app";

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
    <div className="min-h-screen flex bg-background">
      <aside className="hidden w-64 shrink-0 border-r border-border bg-surface lg:flex lg:flex-col">
        <div className="flex h-16 items-center gap-2 border-b border-border px-5">
          <Link href="/" className="flex items-center gap-2 font-semibold text-foreground">
            <span className="inline-flex h-8 w-8 items-center justify-center rounded-lg bg-primary text-sm font-bold text-white">
              S
            </span>
            <span className="text-sm">{APP_CONFIG.brand}</span>
          </Link>
        </div>

        <div className="px-4 pt-5 pb-2 text-xs font-semibold uppercase tracking-wider text-muted">
          {sectionLabel}
        </div>
        <nav className="flex-1 space-y-0.5 overflow-y-auto px-3 pb-4">
          {navItems.map((item) => {
            const isActive = item.href === activeHref;
            return (
              <Link
                key={item.label}
                href={item.href}
                className={`flex items-center justify-between rounded-lg px-3 py-2 text-sm font-medium transition-colors ${
                  isActive
                    ? "bg-primary/10 text-primary"
                    : "text-muted hover:bg-background hover:text-foreground"
                }`}
              >
                <span>{item.label}</span>
                {item.badge && (
                  <span className="rounded bg-background px-1.5 py-0.5 text-[10px] font-semibold uppercase text-muted border border-border">
                    {item.badge}
                  </span>
                )}
              </Link>
            );
          })}
        </nav>

        <div className="border-t border-border p-4 text-xs text-muted">
          <Link href="/onboarding" className="font-medium text-primary hover:underline">
            Resume onboarding →
          </Link>
        </div>
      </aside>

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="flex h-16 items-center justify-between border-b border-border bg-surface px-6">
          <div className="min-w-0">
            <h1 className="truncate text-base font-semibold text-foreground">{title}</h1>
            <p className="truncate text-xs text-muted">{subtitle}</p>
          </div>
          <div className="flex items-center gap-3 text-sm">
            <Link
              href="/customer"
              className="hidden rounded-lg border border-border bg-background px-3 py-1.5 text-xs font-medium text-foreground hover:bg-surface sm:inline-block"
            >
              Customer Portal
            </Link>
            <Link
              href="/login"
              className="rounded-lg bg-primary px-3 py-1.5 text-xs font-medium text-white hover:bg-primary-dark"
            >
              Sign in
            </Link>
          </div>
        </header>

        <main className="mx-auto w-full max-w-6xl flex-1 p-6">{children}</main>
      </div>
    </div>
  );
}
