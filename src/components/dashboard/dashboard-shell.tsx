import Link from "next/link";
import { ArrowLeftRight, ArrowUpRight } from "lucide-react";
import type { NavIconKey } from "@/components/shared/nav-icon";
import { MobileSidebarDrawer } from "@/components/dashboard/mobile-sidebar-drawer";
import { SidebarContent } from "@/components/dashboard/sidebar-content";

export interface SidebarNavItem {
  label: string;
  href: string;
  group?: string;
  icon?: NavIconKey;
}

interface DashboardShellProps {
  readonly sectionLabel: string;
  readonly title: string;
  readonly subtitle: string;
  readonly navItems: readonly SidebarNavItem[];
  readonly activeHref: string;
  readonly variant?: "business" | "admin";
  readonly showTrialCard?: boolean;
  readonly headerActions?: React.ReactNode;
  readonly children: React.ReactNode;
}

export function DashboardShell({
  sectionLabel,
  title,
  subtitle,
  navItems,
  activeHref,
  variant,
  showTrialCard = true,
  headerActions,
  children,
}: DashboardShellProps) {
  const resolvedVariant =
    variant ?? (sectionLabel.toLowerCase().includes("admin") ? "admin" : "business");
  const isAdmin = resolvedVariant === "admin";
  const sidebarTheme = isAdmin
    ? "bg-admin-bg text-white border-r border-white/[0.08]"
    : "bg-surface text-foreground border-r border-border";

  return (
    <div className="min-h-screen flex bg-background overflow-x-clip">
      <aside className={`sticky top-0 hidden h-screen w-64 shrink-0 lg:flex lg:flex-col ${sidebarTheme}`}>
        <SidebarContent
          navItems={navItems}
          activeHref={activeHref}
          isAdmin={isAdmin}
          showTrialCard={showTrialCard}
        />
      </aside>

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="glass-nav sticky top-0 z-20 flex h-16 items-center justify-between gap-3 px-4 sm:px-6 lg:px-8">
          <div className="flex min-w-0 items-center gap-3">
            <MobileSidebarDrawer
              navItems={navItems}
              activeHref={activeHref}
              variant={resolvedVariant}
              showTrialCard={showTrialCard}
            />
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <span
                  className={`hidden rounded-md px-1.5 py-0.5 text-[10px] font-semibold uppercase tracking-wider sm:inline-flex ${
                    isAdmin ? "bg-amber-500/15 text-amber-800" : "bg-primary-soft text-primary"
                  }`}
                >
                  {isAdmin ? "Master Admin" : sectionLabel}
                </span>
                <h1 className="truncate text-[16px] font-bold tracking-tight text-foreground sm:text-[17px]">
                  {title}
                </h1>
              </div>
              <p className="hidden truncate text-xs text-muted sm:block">{subtitle}</p>
            </div>
          </div>

          <div className="flex shrink-0 items-center gap-2">
            {headerActions}
            {!isAdmin && (
              <Link
                href="/customer"
                target="_blank"
                rel="noreferrer"
                aria-label="Open customer QR menu"
                className="inline-flex h-9 items-center justify-center gap-1.5 rounded-xl border border-border bg-surface px-2.5 text-xs font-semibold text-foreground hover:bg-surface-subtle transition-colors sm:px-3.5"
              >
                <span className="hidden sm:inline">QR Menu</span>
                <ArrowUpRight className="h-4 w-4 text-muted sm:h-3.5 sm:w-3.5" />
              </Link>
            )}
            <Link
              href={isAdmin ? "/dashboard" : "/dashboard/orders"}
              className={`inline-flex h-9 items-center justify-center gap-1.5 whitespace-nowrap rounded-xl px-3.5 text-xs font-semibold transition-colors ${
                isAdmin
                  ? "bg-admin-bg text-white hover:bg-[#23272b]"
                  : "bg-primary text-white hover:bg-primary-dark"
              }`}
            >
              {isAdmin ? (
                <>
                  <ArrowLeftRight className="h-3.5 w-3.5" />
                  <span>Business App</span>
                </>
              ) : (
                <span>Live Orders</span>
              )}
            </Link>
          </div>
        </header>

        <main className="mx-auto w-full min-w-0 max-w-6xl flex-1 p-4 sm:p-6 lg:p-8">{children}</main>
      </div>
    </div>
  );
}
