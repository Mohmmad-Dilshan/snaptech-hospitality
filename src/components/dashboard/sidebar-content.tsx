import Link from "next/link";
import {
  ArrowLeftRight,
  ArrowUpRight,
  LogOut,
  Settings2,
  ShieldCheck,
  Sparkles,
  X,
} from "lucide-react";
import { BrandLogo } from "@/components/shared/brand-mark";
import { NavIcon } from "@/components/shared/nav-icon";
import type { SidebarNavItem } from "@/components/dashboard/dashboard-shell";
import { PwaInstallButton } from "@/components/shared/pwa-install-button";
import { logoutAction } from "@/modules/auth/actions";

interface SidebarContentProps {
  readonly navItems: readonly SidebarNavItem[];
  readonly activeHref: string;
  readonly isAdmin: boolean;
  readonly showTrialCard: boolean;
  readonly onClose?: () => void;
  readonly isMobile?: boolean;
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

function getItemClass(isActive: boolean): string {
  return isActive
    ? "bg-primary-soft text-primary ring-1 ring-primary/15 font-semibold"
    : "text-foreground/80 hover:bg-surface-subtle hover:text-foreground";
}

function getIconClass(isActive: boolean): string {
  return isActive ? "text-primary" : "text-muted/80 group-hover:text-foreground";
}

export function SidebarContent({
  navItems,
  activeHref,
  isAdmin,
  showTrialCard,
  onClose,
  isMobile = false,
}: SidebarContentProps) {
  const grouped = groupNavItems(navItems);
  const rowHeight = isMobile ? "h-10 text-[13.5px]" : "h-9 text-[13px]";
  const footerHeight = isMobile ? "h-10 text-xs" : "h-9 text-[11px]";
  const footerBtnClass =
    "border-border bg-surface text-foreground/80 hover:bg-surface-subtle hover:text-foreground";
  const trialActive = activeHref === "/dashboard/subscription";

  return (
    <>
      <div className="flex h-16 shrink-0 items-center justify-between border-b border-border px-4">
        <Link
          href={isAdmin ? "/admin" : "/dashboard"}
          onClick={onClose}
          className="flex min-w-0 flex-col items-start gap-1"
          aria-label={isAdmin ? "Snaptech Master Admin" : "Snaptech Business OS"}
        >
          <BrandLogo variant="default" size="sm" />
          <span className="pl-1 inline-flex items-center gap-1.5 text-[9px] font-bold uppercase tracking-wider text-primary">
            <span className="h-1.5 w-1.5 rounded-full bg-primary" />
            {isAdmin ? "Master Admin" : "Business OS"}
          </span>
        </Link>

        {onClose && (
          <button
            type="button"
            aria-label="Close navigation menu"
            onClick={onClose}
            className={`inline-flex h-11 w-11 items-center justify-center rounded-xl border transition-colors ${footerBtnClass}`}
          >
            <X className="h-5 w-5" />
          </button>
        )}
      </div>

      <nav className="flex-1 space-y-3 overflow-y-auto px-3 py-3 no-scrollbar">
        {grouped.map((group) => (
          <div key={group.name}>
            <div className="px-3 pb-1 text-[10px] font-semibold uppercase tracking-widest text-muted/80">
              {group.name}
            </div>
            <div className="space-y-0.5">
              {group.items.map((item) => {
                const isActive = item.href === activeHref;
                return (
                  <Link
                    key={item.href + item.label}
                    href={item.href}
                    prefetch
                    onClick={onClose}
                    className={`group flex items-center gap-2.5 rounded-xl px-3 font-medium transition-all active:scale-[0.985] ${rowHeight} ${getItemClass(isActive)}`}
                  >
                    <NavIcon name={item.icon} className={`h-4 w-4 shrink-0 ${getIconClass(isActive)}`} />
                    <span className="truncate">{item.label}</span>
                  </Link>
                );
              })}
            </div>
          </div>
        ))}
      </nav>

      <div className="shrink-0 space-y-2.5 border-t border-border p-3">
        {!isAdmin && showTrialCard && (
          <Link
            href="/dashboard/subscription"
            onClick={onClose}
            className={`block rounded-xl border p-3 transition-colors ${
              trialActive
                ? "border-primary bg-primary-soft ring-1 ring-primary/20"
                : "border-primary/15 bg-primary-soft hover:border-primary/30"
            }`}
          >
            <div className="flex items-center justify-between gap-2 text-xs font-semibold text-primary">
              <span className="flex items-center gap-1.5">
                <Sparkles className="h-3.5 w-3.5" />
                30-Day Free Trial
              </span>
              <ArrowUpRight className="h-3.5 w-3.5" />
            </div>
            <p className="mt-1 text-[11px] leading-snug text-muted">
              First month free — save on 3M/6M/1Y plans.
            </p>
          </Link>
        )}

        {isAdmin && (
          <Link
            href="/admin/security"
            onClick={onClose}
            className="block rounded-xl border border-primary/15 bg-primary-soft/70 p-3 transition-colors hover:border-primary/30"
          >
            <div className="flex items-center justify-between gap-1.5 text-[11px] font-bold text-primary">
              <span className="flex items-center gap-1.5">
                <ShieldCheck className="h-3.5 w-3.5 shrink-0" />
                Protected Console
              </span>
              <ArrowUpRight className="h-3.5 w-3.5" />
            </div>
            <p className="mt-1 text-[11px] leading-snug text-muted">
              Platform admin + 2FA ready.
            </p>
          </Link>
        )}

        <PwaInstallButton variant={isAdmin ? "admin" : "business"} />

        <div className="grid grid-cols-2 gap-2">
          <Link
            href={isAdmin ? "/dashboard" : "/dashboard/settings"}
            onClick={onClose}
            className={`flex items-center justify-center gap-1.5 rounded-xl border px-2 font-semibold transition-colors ${footerHeight} ${footerBtnClass}`}
          >
            {isAdmin ? (
              <ArrowLeftRight className="h-3.5 w-3.5 shrink-0" />
            ) : (
              <Settings2 className="h-3.5 w-3.5 shrink-0" />
            )}
            <span className="truncate">{isAdmin ? "Business App" : "Settings"}</span>
          </Link>
          <form action={logoutAction}>
            <button
              type="submit"
              className={`flex w-full items-center justify-center gap-1.5 rounded-xl border px-2 font-semibold transition-colors ${footerHeight} ${footerBtnClass}`}
            >
              <LogOut className="h-3.5 w-3.5 shrink-0" />
              <span>Sign out</span>
            </button>
          </form>
        </div>
      </div>
    </>
  );
}
