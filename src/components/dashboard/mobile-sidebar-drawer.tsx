"use client";

import { useState } from "react";
import Link from "next/link";
import { Menu, X } from "lucide-react";
import { APP_CONFIG } from "@/config/app";
import type { SidebarNavItem } from "@/components/dashboard/dashboard-shell";

interface MobileSidebarDrawerProps {
  sectionLabel: string;
  navItems: readonly SidebarNavItem[];
  activeHref: string;
}

export function MobileSidebarDrawer({
  sectionLabel,
  navItems,
  activeHref,
}: MobileSidebarDrawerProps) {
  const [open, setOpen] = useState(false);

  return (
    <div className="lg:hidden">
      <button
        type="button"
        aria-label="Open navigation menu"
        aria-expanded={open}
        onClick={() => setOpen(true)}
        className="inline-flex h-9 w-9 items-center justify-center rounded-xl border border-border bg-white/75 text-foreground hover:bg-white transition-colors"
      >
        <Menu className="h-5 w-5" />
      </button>

      {open && (
        <div className="fixed inset-0 z-50 flex">
          <div
            aria-hidden="true"
            onClick={() => setOpen(false)}
            className="fixed inset-0 bg-slate-900/30 backdrop-blur-xs"
          />

          <aside className="glass-panel relative z-10 flex h-full w-72 max-w-[82vw] flex-col rounded-r-2xl border-l-0">
            <div className="flex h-16 items-center justify-between border-b border-border/60 px-5">
              <Link
                href="/"
                onClick={() => setOpen(false)}
                className="flex items-center gap-2.5 font-semibold text-foreground"
              >
                <span className="inline-flex h-8 w-8 items-center justify-center rounded-xl bg-gradient-to-br from-primary to-indigo-600 text-sm font-bold text-white shadow-sm">
                  S
                </span>
                <span className="text-sm tracking-tight">{APP_CONFIG.brand}</span>
              </Link>
              <button
                type="button"
                aria-label="Close navigation menu"
                onClick={() => setOpen(false)}
                className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-border bg-white/75 text-foreground"
              >
                <X className="h-4 w-4" />
              </button>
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
                    onClick={() => setOpen(false)}
                    className={`flex items-center justify-between rounded-xl px-3 py-2.5 text-sm font-medium transition-all ${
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
              <Link
                href="/onboarding"
                onClick={() => setOpen(false)}
                className="font-medium text-primary hover:underline"
              >
                Resume onboarding →
              </Link>
            </div>
          </aside>
        </div>
      )}
    </div>
  );
}
