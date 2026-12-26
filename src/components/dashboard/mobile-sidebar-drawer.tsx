"use client";

import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import Link from "next/link";
import {
  ArrowLeftRight,
  ArrowUpRight,
  LogOut,
  Menu,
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

interface MobileSidebarDrawerProps {
  readonly navItems: readonly SidebarNavItem[];
  readonly activeHref: string;
  readonly variant?: "business" | "admin";
  readonly showTrialCard?: boolean;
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

function getNavItemClass(isAdmin: boolean, isActive: boolean): string {
  if (isAdmin) {
    if (isActive) {
      return "bg-amber-400/15 text-amber-300 ring-1 ring-amber-400/25 font-semibold";
    }
    return "text-white/75 hover:bg-white/[0.06] hover:text-white";
  }
  if (isActive) {
    return "bg-primary-soft text-primary font-semibold";
  }
  return "text-foreground/80 hover:bg-surface-subtle hover:text-foreground";
}

function getNavIconClass(isAdmin: boolean, isActive: boolean): string {
  if (isAdmin) return isActive ? "text-amber-400" : "text-white/50";
  return isActive ? "text-primary" : "text-muted/80";
}

export function MobileSidebarDrawer({
  navItems,
  activeHref,
  variant = "business",
  showTrialCard = true,
}: MobileSidebarDrawerProps) {
  const [open, setOpen] = useState(false);
  const isAdmin = variant === "admin";
  const grouped = groupItems(navItems);

  useEffect(() => {
    if (!open) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") setOpen(false);
    };
    window.addEventListener("keydown", onKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener("keydown", onKeyDown);
    };
  }, [open]);

  const drawer =
    open && typeof document !== "undefined"
      ? createPortal(
          <div className="fixed inset-0 z-50 flex lg:hidden" role="dialog" aria-modal="true" aria-label="Workspace navigation">
            <button
              type="button"
              aria-label="Close navigation backdrop"
              onClick={() => setOpen(false)}
              className="fixed inset-0 bg-black/45 backdrop-blur-[2px]"
            />

            <aside
              className={`relative z-10 flex h-dvh w-76 max-w-[85vw] flex-col shadow-2xl ${
                isAdmin
                  ? "bg-admin-bg text-white border-r border-white/10"
                  : "bg-surface text-foreground border-r border-border"
              }`}
            >
              <div
                className={`flex h-16 shrink-0 items-center justify-between px-4 border-b ${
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
                    <div
                      className={`text-sm font-bold tracking-tight ${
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
                <button
                  type="button"
                  aria-label="Close navigation menu"
                  onClick={() => setOpen(false)}
                  className={`inline-flex h-11 w-11 items-center justify-center rounded-xl border transition-colors ${
                    isAdmin
                      ? "border-white/15 bg-white/5 text-white hover:bg-white/10"
                      : "border-border bg-surface text-foreground hover:bg-surface-subtle"
                  }`}
                >
                  <X className="h-5 w-5" />
                </button>
              </div>

              <nav className="flex-1 space-y-3 overflow-y-auto px-3 py-3 no-scrollbar">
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
                            onClick={() => setOpen(false)}
                            className={`flex h-10 items-center gap-2.5 rounded-xl px-3 text-[13.5px] font-medium transition-colors ${getNavItemClass(isAdmin, isActive)}`}
                          >
                            <NavIcon
                              name={item.icon}
                              className={`h-4 w-4 shrink-0 ${getNavIconClass(isAdmin, isActive)}`}
                            />
                            <span className="truncate">{item.label}</span>
                          </Link>
                        );
                      })}
                    </div>
                  </div>
                ))}
              </nav>

              <div
                className={`shrink-0 space-y-2.5 border-t p-3 ${
                  isAdmin ? "border-white/10" : "border-border"
                }`}
              >
                {!isAdmin && showTrialCard && (
                  <Link
                    href="/dashboard/subscription"
                    onClick={() => setOpen(false)}
                    className={`block rounded-xl border p-3 transition-colors ${
                      activeHref === "/dashboard/subscription"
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
                    onClick={() => setOpen(false)}
                    className={`flex h-10 items-center justify-center gap-1.5 rounded-xl border px-2 text-xs font-semibold transition-colors ${
                      isAdmin
                        ? "border-white/15 text-white/80 hover:bg-white/10 hover:text-white"
                        : "border-border text-muted hover:bg-surface-subtle hover:text-foreground"
                    }`}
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
                      className={`flex h-10 w-full items-center justify-center gap-1.5 rounded-xl border px-2 text-xs font-semibold transition-colors ${
                        isAdmin
                          ? "border-white/15 text-white/80 hover:bg-white/10 hover:text-white"
                          : "border-border text-muted hover:bg-surface-subtle hover:text-foreground"
                      }`}
                    >
                      <LogOut className="h-3.5 w-3.5 shrink-0" />
                      <span>Sign out</span>
                    </button>
                  </form>
                </div>
              </div>
            </aside>
          </div>,
          document.body,
        )
      : null;

  return (
    <div className="lg:hidden">
      <button
        type="button"
        aria-label="Open navigation menu"
        aria-expanded={open}
        onClick={() => setOpen(true)}
        className="inline-flex h-11 w-11 items-center justify-center rounded-xl border border-border bg-surface text-foreground hover:bg-surface-subtle transition-colors"
      >
        <Menu className="h-5 w-5" />
      </button>
      {drawer}
    </div>
  );
}
