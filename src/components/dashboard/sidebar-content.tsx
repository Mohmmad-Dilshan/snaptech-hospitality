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
import { APP_CONFIG } from "@/config/app";
import { BrandMark } from "@/components/shared/brand-mark";
import { NavIcon } from "@/components/shared/nav-icon";
import type { SidebarNavItem } from "@/components/dashboard/dashboard-shell";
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

function getItemClass(isAdmin: boolean, isActive: boolean): string {
  if (isAdmin) {
    return isActive
      ? "bg-amber-400/15 text-amber-300 ring-1 ring-amber-400/25 font-semibold"
      : "text-white/75 hover:bg-white/[0.06] hover:text-white";
  }
  return isActive
    ? "bg-primary-soft text-primary font-semibold"
    : "text-foreground/80 hover:bg-surface-subtle hover:text-foreground";
}

function getIconClass(isAdmin: boolean, isActive: boolean): string {
  if (isAdmin) {
    return isActive ? "text-amber-400" : "text-white/45 group-hover:text-white/80";
  }
  return isActive ? "text-primary" : "text-muted/80 group-hover:text-foreground";
}

function getFooterButtonClass(isAdmin: boolean): string {
  return isAdmin
    ? "border-white/15 text-white/80 hover:bg-white/10 hover:text-white"
    : "border-border text-muted hover:bg-surface-subtle hover:text-foreground";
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
  const borderClass = isAdmin ? "border-white/[0.08]" : "border-border";
  const labelClass = isAdmin ? "text-white/40" : "text-muted/80";
  const rowHeight = isMobile ? "h-10 text-[13.5px]" : "h-9 text-[13px]";
  const footerHeight = isMobile ? "h-10 text-xs" : "h-9 text-[11px]";
  const footerBtnClass = getFooterButtonClass(isAdmin);
  const trialActive = activeHref === "/dashboard/subscription";

  return (
    <>
      <div className={`flex h-16 shrink-0 items-center justify-between border-b px-4 ${borderClass}`}>
        <Link
          href={isAdmin ? "/admin" : "/dashboard"}
          onClick={onClose}
          className="flex min-w-0 items-center gap-2.5"
        >
          <BrandMark variant={isAdmin ? "admin" : "default"} size={isMobile ? "sm" : "md"} />
          <div className="min-w-0 leading-tight">
            <div className={`truncate text-[14px] font-bold tracking-tight ${isAdmin ? "text-white" : "text-foreground"}`}>
              {APP_CONFIG.brand}
            </div>
            <div className={`mt-0.5 inline-flex items-center gap-1 text-[10px] font-semibold uppercase tracking-wider ${isAdmin ? "text-amber-400" : "text-primary"}`}>
              <span className={`h-1.5 w-1.5 rounded-full ${isAdmin ? "bg-amber-400" : "bg-primary"}`} />
              {isAdmin ? "Master Admin" : "Business OS"}
            </div>
          </div>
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
            <div className={`px-3 pb-1 text-[10px] font-semibold uppercase tracking-widest ${labelClass}`}>
              {group.name}
            </div>
            <div className="space-y-0.5">
              {group.items.map((item) => {
                const isActive = item.href === activeHref;
                return (
                  <Link
                    key={item.href + item.label}
                    href={item.href}
                    onClick={onClose}
                    className={`group flex items-center gap-2.5 rounded-xl px-3 font-medium transition-colors ${rowHeight} ${getItemClass(isAdmin, isActive)}`}
                  >
                    <NavIcon name={item.icon} className={`h-4 w-4 shrink-0 ${getIconClass(isAdmin, isActive)}`} />
                    <span className="truncate">{item.label}</span>
                  </Link>
                );
              })}
            </div>
          </div>
        ))}
      </nav>

      <div className={`shrink-0 space-y-2.5 border-t p-3 ${borderClass}`}>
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
              First month free — all modules unlocked.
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
              Platform admin + 2FA required.
            </p>
          </div>
        )}

        <div className="grid grid-cols-2 gap-2">
          <Link
            href={isAdmin ? "/dashboard" : "/onboarding"}
            onClick={onClose}
            className={`flex items-center justify-center gap-1.5 rounded-xl border px-2 font-semibold transition-colors ${footerHeight} ${footerBtnClass}`}
          >
            {isAdmin ? (
              <ArrowLeftRight className="h-3.5 w-3.5 shrink-0" />
            ) : (
              <Settings2 className="h-3.5 w-3.5 shrink-0" />
            )}
            <span className="truncate">{isAdmin ? "Business App" : "Setup"}</span>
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
