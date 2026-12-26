"use client";

import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { Menu } from "lucide-react";
import type { SidebarNavItem } from "@/components/dashboard/dashboard-shell";
import { SidebarContent } from "@/components/dashboard/sidebar-content";

interface MobileSidebarDrawerProps {
  readonly navItems: readonly SidebarNavItem[];
  readonly activeHref: string;
  readonly variant?: "business" | "admin";
  readonly showTrialCard?: boolean;
}

export function MobileSidebarDrawer({
  navItems,
  activeHref,
  variant = "business",
  showTrialCard = true,
}: MobileSidebarDrawerProps) {
  const [open, setOpen] = useState(false);
  const isAdmin = variant === "admin";
  const close = () => setOpen(false);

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

  const asideTheme = isAdmin
    ? "bg-admin-bg text-white border-r border-white/10"
    : "bg-surface text-foreground border-r border-border";

  const drawer =
    open && typeof document !== "undefined"
      ? createPortal(
          <dialog
            open
            aria-modal="true"
            aria-label="Workspace navigation"
            className="fixed inset-0 z-50 m-0 flex h-full w-full max-w-none border-0 bg-transparent p-0 lg:hidden"
          >
            <button
              type="button"
              aria-label="Close navigation backdrop"
              onClick={close}
              className="fixed inset-0 bg-black/45 backdrop-blur-[2px]"
            />
            <aside className={`relative z-10 flex h-dvh w-76 max-w-[85vw] flex-col shadow-2xl ${asideTheme}`}>
              <SidebarContent
                navItems={navItems}
                activeHref={activeHref}
                isAdmin={isAdmin}
                showTrialCard={showTrialCard}
                onClose={close}
                isMobile
              />
            </aside>
          </dialog>,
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
