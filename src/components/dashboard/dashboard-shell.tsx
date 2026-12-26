import Link from "next/link";
import { ArrowUpRight, LogOut, Settings2, ShieldCheck, Sparkles } from "lucide-react";
import { APP_CONFIG } from "@/config/app";
import { BrandMark } from "@/components/shared/brand-mark";
import { NavIcon, type NavIconKey } from "@/components/shared/nav-icon";
import { MobileSidebarDrawer } from "@/components/dashboard/mobile-sidebar-drawer";
import { logoutAction } from "@/modules/auth/actions";

export interface SidebarNavItem {
  label: string;
  href: string;
  group?: string;
  icon?: NavIconKey;
}

interface DashboardShellProps {
  sectionLabel: string;
  title: string;
  subtitle: string;
  navItems: readonly SidebarNavItem[];
  activeHref: string;
  variant?: "business" | "admin";
  showTrialCard?: boolean;
  headerActions?: React.ReactNode;
  children: React.ReactNode;
}

function groupNavItems(items: readonly SidebarNavItem[]) {
  const groups: { name: string; items: SidebarNavItem[] }[] = [];
  for (const item of items) {
    const groupName = item.group ?? "Menu";
    const existing = groups.find((g) => g.name === groupName);
    if (existing) {
      existing.items.push(item);
    } else {
      groups.push({ name: groupName, items: [item] });
    }
  }
  return groups;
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
  const grouped = groupNavItems(navItems);

  return (
    <div className="min-h-screen flex bg-background">
      {/* Desktop Sidebar */}
      <aside
        className={`sticky top-0 hidden h-screen w-64 shrink-0 lg:flex lg:flex-col ${
          isAdmin
            ? "bg-admin-bg text-white border-r border-white/[0.08]"
            : "bg-surface text-foreground border-r border-border"
        }`}
      >
        <div
          className={`flex h-16 items-center gap-2.5 px-5 border-b ${
            isAdmin ? "border-white/[0.08]" : "border-border"
          }`}
        >
          <Link
            href={isAdmin ? "/admin" : "/dashboard"}
            className="flex min-w-0 items-center gap-2.5"
          >
            <BrandMark variant={isAdmin ? "admin" : "default"} size="md" />
            <div className="min-w-0 leading-tight">
              <div
                className={`truncate text-[14px] font-bold tracking-tight ${
                  isAdmin ? "text-white" : "text-foreground"
                }`}
              >
                {APP_CONFIG.brand}
              </div>
              <div
                className={`mt-0.5 inline-flex items-center gap-1 text-[10px] font-semibold uppercase tracking-wider ${
                  isAdmin ? "text-amber-400" : "text-primary"
                }`}
              >
                <span
                  className={`h-1.5 w-1.5 rounded-full ${
                    isAdmin ? "bg-amber-400" : "bg-primary"
                  }`}
                />
                {isAdmin ? "Master Admin" : "Business OS"}
              </div>
            </div>
          </Link>
        </div>

        <nav className="flex-1 space-y-3.5 overflow-y-auto px-3 py-3.5 no-scrollbar">
          {grouped.map((group) => (
            <div key={group.name}>
              <div
                className={`px-3 pb-1 text-[10px] font-semibold uppercase tracking-widest ${
                  isAdmin ? "text-white/40" : "text-muted/80"
                }`}
              >
                {group.name}
              </div>
              <div className="space-y-0.5">
                {group.items.map((item) => {
                  const isActive = item.href === activeHref;
                  return (
                    <Link
                      key={item.href + item.label}
                      href={item.href}
                      className={`group flex items-center gap-2.5 rounded-xl px-3 py-1.5 text-[13px] font-medium transition-all ${
                        isAdmin
                          ? isActive
                            ? "bg-amber-400/15 text-amber-300 ring-1 ring-amber-400/25 font-semibold"
                            : "text-white/70 hover:bg-white/[0.06] hover:text-white"
                          : isActive
                            ? "bg-primary-soft text-primary font-semibold"
                            : "text-foreground/75 hover:bg-surface-subtle hover:text-foreground"
                      }`}
                    >
                      <NavIcon
                        name={item.icon}
                        className={`h-4 w-4 shrink-0 transition-colors ${
                          isAdmin
                            ? isActive
                              ? "text-amber-400"
                              : "text-white/45 group-hover:text-white/80"
                            : isActive
                              ? "text-primary"
                              : "text-muted/80 group-hover:text-foreground"
                        }`}
                      />
                      <span className="truncate">{item.label}</span>
                    </Link>
                  );
                })}
              </div>
            </div>
          ))}
        </nav>

        <div className={`space-y-3 border-t p-3 ${isAdmin ? "border-white/[0.08]" : "border-border"}`}>
          {!isAdmin && showTrialCard && (
            <Link
              href="/dashboard/subscription"
              className="block rounded-xl border border-primary/15 bg-primary-soft p-3 transition-colors hover:border-primary/30"
            >
              <div className="flex items-center justify-between gap-2 text-xs font-semibold text-primary">
                <span className="flex items-center gap-1.5">
                  <Sparkles className="h-3.5 w-3.5" />
                  30-Day Free Trial
                </span>
                <ArrowUpRight className="h-3.5 w-3.5" />
              </div>
              <p className="mt-1 text-[11px] leading-snug text-muted">
                All features unlocked for your first month.
              </p>
            </Link>
          )}

          {isAdmin && (
            <div className="rounded-xl border border-white/10 bg-white/[0.04] p-3">
              <div className="flex items-center gap-1.5 text-[11px] font-semibold text-amber-300">
                <ShieldCheck className="h-3.5 w-3.5 shrink-0" />
                Protected Console
              </div>
              <p className="mt-1 text-[11px] leading-snug text-white/55">
                Platform-admin role + TOTP 2FA required.
              </p>
            </div>
          )}

          <div className="flex items-center gap-2">
            <Link
              href={isAdmin ? "/dashboard" : "/onboarding"}
              className={`flex flex-1 items-center justify-center gap-1.5 rounded-xl border px-2.5 py-2 text-[11px] font-semibold transition-colors ${
                isAdmin
                  ? "border-white/12 text-white/75 hover:bg-white/[0.07] hover:text-white"
                  : "border-border text-muted hover:bg-surface-subtle hover:text-foreground"
              }`}
            >
              <Settings2 className="h-3.5 w-3.5" />
              {isAdmin ? "Business App" : "Setup"}
            </Link>
            <form action={logoutAction} className="flex-1">
              <button
                type="submit"
                className={`flex w-full items-center justify-center gap-1.5 rounded-xl border px-2.5 py-2 text-[11px] font-semibold transition-colors ${
                  isAdmin
                    ? "border-white/12 text-white/75 hover:bg-white/[0.07] hover:text-white"
                    : "border-border text-muted hover:bg-surface-subtle hover:text-foreground"
                }`}
              >
                <LogOut className="h-3.5 w-3.5" />
                Sign out
              </button>
            </form>
          </div>
        </div>
      </aside>

      {/* Main Content Area */}
      <div className="flex min-w-0 flex-1 flex-col">
        <header className="glass-nav sticky top-0 z-20 flex h-16 items-center justify-between gap-4 px-4 sm:px-6 lg:px-8">
          <div className="flex min-w-0 items-center gap-3">
            <MobileSidebarDrawer
              sectionLabel={sectionLabel}
              navItems={navItems}
              activeHref={activeHref}
              variant={resolvedVariant}
              showTrialCard={showTrialCard}
            />
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <span
                  className={`hidden rounded-md px-1.5 py-0.5 text-[10px] font-semibold uppercase tracking-wider sm:inline-flex ${
                    isAdmin
                      ? "bg-amber-500/15 text-amber-800"
                      : "bg-primary-soft text-primary"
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
                className="hidden items-center gap-1.5 rounded-xl border border-border bg-surface px-3 py-1.5 text-xs font-semibold text-foreground hover:bg-surface-subtle transition-colors sm:inline-flex"
              >
                QR Menu
                <ArrowUpRight className="h-3.5 w-3.5 text-muted" />
              </Link>
            )}
            <Link
              href={isAdmin ? "/admin/security" : "/dashboard/orders"}
              className={`inline-flex items-center gap-1.5 rounded-xl px-3.5 py-1.5 text-xs font-semibold transition-colors ${
                isAdmin
                  ? "bg-admin-bg text-white hover:bg-[#23272b]"
                  : "bg-primary text-white hover:bg-primary-dark"
              }`}
            >
              {isAdmin ? "Security" : "Live Orders"}
            </Link>
          </div>
        </header>

        <main className="mx-auto w-full max-w-6xl flex-1 p-4 sm:p-6 lg:p-8">{children}</main>
      </div>
    </div>
  );
}
