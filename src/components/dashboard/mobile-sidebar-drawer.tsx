"use client";

import { useState } from "react";
import Link from "next/link";
import { LogOut, Menu, ShieldCheck, Sparkles, X } from "lucide-react";
import { APP_CONFIG } from "@/config/app";
import { BrandMark } from "@/components/shared/brand-mark";
import { NavIcon } from "@/components/shared/nav-icon";
import type { SidebarNavItem } from "@/components/dashboard/dashboard-shell";
import { logoutAction } from "@/modules/auth/actions";

interface MobileSidebarDrawerProps {
  sectionLabel: string;
  navItems: readonly SidebarNavItem[];
  activeHref: string;
  variant?: "business" | "admin";
  showTrialCard?: boolean;
}

function groupItems(items: readonly SidebarNavItem[]) {
  const groups: { name: string; items: SidebarNavItem[] }[] = [];
  for (const item of items) {
    const groupName = item.group ?? "Menu";
    const existing = groups.find((g) => g.name === groupName);
    if (existing) existing.items.push(item);
    else groups.push({ name: groupName, items: [item] });
  }
  return groups;
}

export function MobileSidebarDrawer({
  sectionLabel,
  navItems,
  activeHref,
  variant = "business",
  showTrialCard = true,
}: MobileSidebarDrawerProps) {
  const [open, setOpen] = useState(false);
  const isAdmin = variant === "admin";
  const grouped = groupItems(navItems);

  return (
    <div className="lg:hidden">
      <button
        type="button"
        aria-label="Open navigation menu"
        aria-expanded={open}
        onClick={() => setOpen(true)}
        className="inline-flex h-9 w-9 items-center justify-center rounded-xl border border-border bg-surface text-foreground hover:bg-surface-subtle transition-colors"
      >
        <Menu className="h-4 w-4" />
      </button>

      {open && (
        <div className="fixed inset-0 z-50 flex">
          <div
            aria-hidden="true"
            onClick={() => setOpen(false)}
            className="fixed inset-0 bg-black/40 backdrop-blur-[2px]"
          />

          <aside
            className={`relative z-10 flex h-full w-72 max-w-[84vw] flex-col shadow-2xl ${
              isAdmin
                ? "bg-admin-bg text-white border-r border-white/10"
                : "bg-surface text-foreground border-r border-border"
            }`}
          >
            <div
              className={`flex h-16 items-center justify-between px-4 border-b ${
                isAdmin ? "border-white/10" : "border-border"
              }`}
            >
              <Link
                href={isAdmin ? "/admin" : "/dashboard"}
                onClick={() => setOpen(false)}
                className="flex items-center gap-2.5"
              >
                <BrandMark variant={isAdmin ? "admin" : "default"} size="sm" />
                <div className="leading-tight">
                  <div className={`text-sm font-bold tracking-tight ${isAdmin ? "text-white" : "text-foreground"}`}>
                    {APP_CONFIG.brand}
                  </div>
                  <div
                    className={`text-[10px] font-semibold uppercase tracking-wider ${
                      isAdmin ? "text-amber-400" : "text-primary"
                    }`}
                  >
                    {sectionLabel}
                  </div>
                </div>
              </Link>
              <button
                type="button"
                aria-label="Close navigation menu"
                onClick={() => setOpen(false)}
                className={`inline-flex h-8 w-8 items-center justify-center rounded-lg border transition-colors ${
                  isAdmin
                    ? "border-white/15 bg-white/5 text-white hover:bg-white/10"
                    : "border-border bg-surface text-foreground hover:bg-surface-subtle"
                }`}
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <nav className="flex-1 space-y-5 overflow-y-auto px-3 py-4">
              {grouped.map((group) => (
                <div key={group.name}>
                  <div
                    className={`px-3 pb-1.5 text-[10px] font-semibold uppercase tracking-widest ${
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
                          onClick={() => setOpen(false)}
                          className={`flex items-center gap-2.5 rounded-xl px-3 py-2 text-sm font-medium transition-colors ${
                            isAdmin
                              ? isActive
                                ? "bg-amber-400/15 text-amber-300 ring-1 ring-amber-400/25"
                                : "text-white/75 hover:bg-white/[0.06] hover:text-white"
                              : isActive
                                ? "bg-primary-soft text-primary font-semibold"
                                : "text-foreground/75 hover:bg-surface-subtle hover:text-foreground"
                          }`}
                        >
                          <NavIcon name={item.icon} />
                          <span>{item.label}</span>
                        </Link>
                      );
                    })}
                  </div>
                </div>
              ))}
            </nav>

            <div className={`space-y-3 border-t p-3 ${isAdmin ? "border-white/10" : "border-border"}`}>
              {!isAdmin && showTrialCard && (
                <Link
                  href="/dashboard/subscription"
                  onClick={() => setOpen(false)}
                  className="block rounded-xl border border-primary/20 bg-primary-soft p-3 transition-colors hover:bg-primary/15"
                >
                  <div className="flex items-center gap-1.5 text-xs font-semibold text-primary">
                    <Sparkles className="h-3.5 w-3.5" />
                    30-Day Free Trial
                  </div>
                  <p className="mt-0.5 text-[11px] leading-snug text-muted">
                    All modules unlocked for your first month.
                  </p>
                </Link>
              )}

              {isAdmin && (
                <div className="flex items-center gap-2 rounded-xl border border-white/10 bg-white/[0.04] px-3 py-2 text-[11px] text-white/70">
                  <ShieldCheck className="h-3.5 w-3.5 text-amber-400 shrink-0" />
                  <span>AAL2 Protected Console</span>
                </div>
              )}

              <form action={logoutAction}>
                <button
                  type="submit"
                  className={`flex w-full items-center justify-center gap-2 rounded-xl border px-3 py-2 text-xs font-semibold transition-colors ${
                    isAdmin
                      ? "border-white/15 text-white/80 hover:bg-white/10 hover:text-white"
                      : "border-border text-muted hover:bg-surface-subtle hover:text-foreground"
                  }`}
                >
                  <LogOut className="h-3.5 w-3.5" />
                  Sign out
                </button>
              </form>
            </div>
          </aside>
        </div>
      )}
    </div>
  );
}
