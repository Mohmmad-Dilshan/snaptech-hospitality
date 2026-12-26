"use client";

import { useState } from "react";
import Link from "next/link";
import { Menu, Sparkles, X } from "lucide-react";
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
        className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-border bg-white/80 text-foreground hover:bg-white transition-colors"
      >
        <Menu className="h-4 w-4" />
      </button>

      {open && (
        <div className="fixed inset-0 z-50 flex">
          <div
            aria-hidden="true"
            onClick={() => setOpen(false)}
            className="fixed inset-0 bg-black/25 backdrop-blur-xs"
          />

          <aside className="glass-panel relative z-10 flex h-full w-72 max-w-[82vw] flex-col rounded-r-2xl border-l-0">
            <div className="flex h-14 items-center justify-between border-b border-border/60 px-5">
              <Link
                href="/"
                onClick={() => setOpen(false)}
                className="flex items-center gap-2 font-semibold text-foreground"
              >
                <span className="inline-flex h-7 w-7 items-center justify-center rounded-lg bg-foreground text-xs font-bold text-white">
                  S
                </span>
                <span className="text-[14px] tracking-tight">{APP_CONFIG.brand}</span>
              </Link>
              <button
                type="button"
                aria-label="Close navigation menu"
                onClick={() => setOpen(false)}
                className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-border bg-white/80 text-foreground"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="px-4 pt-4 pb-1 text-[11px] font-semibold uppercase tracking-wider text-muted">
              {sectionLabel}
            </div>
            <nav className="flex-1 space-y-0.5 overflow-y-auto px-3 pb-4">
              {navItems.map((item) => {
                const isActive = item.href === activeHref;
                return (
                  <Link
                    key={item.href + item.label}
                    href={item.href}
                    onClick={() => setOpen(false)}
                    className={`block rounded-xl px-3 py-2 text-sm font-medium transition-colors ${
                      isActive
                        ? "bg-primary text-white shadow-sm"
                        : "text-foreground/80 hover:bg-black/[0.04]"
                    }`}
                  >
                    {item.label}
                  </Link>
                );
              })}
            </nav>

            <div className="border-t border-border/60 p-3">
              <div className="rounded-2xl border border-primary/15 bg-primary/[0.06] p-3">
                <div className="flex items-center gap-1.5 text-[11px] font-semibold text-primary">
                  <Sparkles className="h-3.5 w-3.5" />
                  30-Day Free Trial
                </div>
                <p className="mt-1 text-[11px] text-muted">
                  All features unlocked for your first month.
                </p>
              </div>
            </div>
          </aside>
        </div>
      )}
    </div>
  );
}
