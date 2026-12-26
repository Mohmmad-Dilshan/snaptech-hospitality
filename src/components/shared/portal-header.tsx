"use client";

import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import Link from "next/link";
import { ArrowRight, Menu, X } from "lucide-react";
import { APP_CONFIG } from "@/config/app";
import { BrandMark } from "@/components/shared/brand-mark";

interface PortalHeaderProps {
  readonly title?: string;
  readonly subtitle?: string;
}

const NAV_LINKS = [
  { label: "Platform", href: "/#platform" },
  { label: "How it works", href: "/#how-it-works" },
  { label: "Security", href: "/#security" },
  { label: "Pricing", href: "/#pricing" },
];

export function PortalHeader({ title, subtitle }: PortalHeaderProps) {
  const [mobileOpen, setMobileOpen] = useState(false);

  useEffect(() => {
    if (!mobileOpen) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") setMobileOpen(false);
    };
    window.addEventListener("keydown", onKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener("keydown", onKeyDown);
    };
  }, [mobileOpen]);

  const mobileDrawer =
    mobileOpen && typeof document !== "undefined"
      ? createPortal(
          <dialog
            open
            aria-modal="true"
            aria-label="Navigation menu"
            className="fixed inset-0 z-50 m-0 flex h-full w-full max-w-none justify-end border-0 bg-transparent p-0 md:hidden"
          >
            <button
              type="button"
              aria-label="Close navigation backdrop"
              onClick={() => setMobileOpen(false)}
              className="fixed inset-0 bg-black/45 backdrop-blur-[2px]"
            />

            <aside className="relative z-10 flex h-dvh w-80 max-w-[85vw] flex-col bg-surface shadow-2xl">
              <div className="flex h-16 items-center justify-between border-b border-border px-5">
                <Link
                  href="/"
                  onClick={() => setMobileOpen(false)}
                  className="flex items-center gap-2.5 font-bold tracking-tight text-foreground"
                >
                  <BrandMark size="sm" />
                  <span className="text-[15px]">{APP_CONFIG.brand}</span>
                </Link>
                <button
                  type="button"
                  aria-label="Close navigation menu"
                  onClick={() => setMobileOpen(false)}
                  className="inline-flex h-11 w-11 items-center justify-center rounded-xl border border-border bg-surface text-foreground hover:bg-surface-subtle transition-colors"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>

              <nav className="flex-1 overflow-y-auto px-4 py-5" aria-label="Mobile navigation">
                <p className="px-3 pb-2 text-[11px] font-semibold uppercase tracking-widest text-muted">
                  Explore
                </p>
                <div className="space-y-1">
                  {NAV_LINKS.map((link) => (
                    <Link
                      key={link.href}
                      href={link.href}
                      onClick={() => setMobileOpen(false)}
                      className="flex h-11 items-center justify-between rounded-xl px-3 text-[15px] font-semibold text-foreground hover:bg-surface-subtle transition-colors"
                    >
                      <span>{link.label}</span>
                      <ArrowRight className="h-4 w-4 text-muted/60" />
                    </Link>
                  ))}
                </div>

                <div className="mt-6 border-t border-border pt-5">
                  <p className="px-3 pb-2 text-[11px] font-semibold uppercase tracking-widest text-muted">
                    Portals
                  </p>
                  <div className="space-y-1">
                    <Link
                      href="/dashboard"
                      prefetch={false}
                      onClick={() => setMobileOpen(false)}
                      className="flex h-11 items-center rounded-xl px-3 text-sm font-medium text-muted hover:bg-surface-subtle hover:text-foreground transition-colors"
                    >
                      Business OS
                    </Link>
                    <Link
                      href="/customer"
                      prefetch={false}
                      onClick={() => setMobileOpen(false)}
                      className="flex h-11 items-center rounded-xl px-3 text-sm font-medium text-muted hover:bg-surface-subtle hover:text-foreground transition-colors"
                    >
                      Customer QR Menu
                    </Link>
                    <Link
                      href="/admin"
                      prefetch={false}
                      onClick={() => setMobileOpen(false)}
                      className="flex h-11 items-center rounded-xl px-3 text-sm font-medium text-muted hover:bg-surface-subtle hover:text-foreground transition-colors"
                    >
                      Master Admin
                    </Link>
                  </div>
                </div>
              </nav>

              <div className="space-y-2.5 border-t border-border p-4">
                <Link
                  href="/register"
                  onClick={() => setMobileOpen(false)}
                  className="btn-primary flex h-11 w-full"
                >
                  Start free trial
                </Link>
                <Link
                  href="/login"
                  onClick={() => setMobileOpen(false)}
                  className="btn-secondary flex h-11 w-full"
                >
                  Sign in
                </Link>
              </div>
            </aside>
          </dialog>,
          document.body,
        )
      : null;

  return (
    <header className="glass-nav sticky top-0 z-30">
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-4 px-4 sm:px-6 md:grid md:grid-cols-[1fr_auto_1fr]">
        {/* Brand (Left) */}
        <Link
          href="/"
          className="inline-flex w-fit items-center gap-2.5 font-bold tracking-tight text-foreground"
        >
          <BrandMark size="sm" />
          <span className="whitespace-nowrap text-[15px]">{APP_CONFIG.brand}</span>
        </Link>

        {/* Centered Desktop Navigation */}
        <nav
          className="hidden items-center justify-center gap-1 md:flex"
          aria-label="Primary navigation"
        >
          {NAV_LINKS.map((link) => (
            <Link
              key={link.href}
              href={link.href}
              className="whitespace-nowrap rounded-lg px-3.5 py-2 text-[13px] font-medium text-muted hover:bg-surface-subtle hover:text-foreground transition-colors"
            >
              {link.label}
            </Link>
          ))}
        </nav>

        {/* Desktop CTAs (Right) */}
        <div className="hidden items-center justify-end gap-2 md:flex">
          <Link
            href="/login"
            className="inline-flex h-9 items-center justify-center whitespace-nowrap rounded-xl px-3.5 text-[13px] font-semibold text-foreground/85 hover:bg-surface-subtle hover:text-foreground transition-colors"
          >
            Sign in
          </Link>
          <Link
            href="/register"
            className="btn-primary !h-9 !py-0 !px-4 whitespace-nowrap !text-[13px]"
          >
            Start free trial
          </Link>
        </div>

        {/* Mobile Hamburger */}
        <button
          type="button"
          aria-label="Open navigation menu"
          aria-expanded={mobileOpen}
          onClick={() => setMobileOpen(true)}
          className="inline-flex h-11 w-11 items-center justify-center rounded-xl border border-border bg-surface text-foreground hover:bg-surface-subtle transition-colors md:hidden"
        >
          <Menu className="h-5 w-5" />
        </button>
      </div>

      {mobileDrawer}

      {(title || subtitle) && (
        <div className="border-t border-border bg-background/80">
          <div className="mx-auto max-w-6xl px-4 py-4 sm:px-6">
            {title && (
              <h1 className="text-xl font-bold tracking-tight text-foreground">{title}</h1>
            )}
            {subtitle && <p className="mt-0.5 text-sm text-muted">{subtitle}</p>}
          </div>
        </div>
      )}
    </header>
  );
}
