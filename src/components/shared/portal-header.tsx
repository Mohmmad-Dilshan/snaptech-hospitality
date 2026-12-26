"use client";

import { useState } from "react";
import Link from "next/link";
import { Menu, X } from "lucide-react";
import { APP_CONFIG } from "@/config/app";
import { BrandMark } from "@/components/shared/brand-mark";

interface PortalHeaderProps {
  title?: string;
  subtitle?: string;
}

const NAV_LINKS = [
  { label: "Platform", href: "/#platform" },
  { label: "How it works", href: "/#how-it-works" },
  { label: "Security", href: "/#security" },
  { label: "Pricing", href: "/#pricing" },
];

export function PortalHeader({ title, subtitle }: PortalHeaderProps) {
  const [mobileOpen, setMobileOpen] = useState(false);

  return (
    <header className="glass-nav sticky top-0 z-30">
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-4 px-4 sm:px-6">
        <Link href="/" className="flex items-center gap-2.5 font-bold tracking-tight text-foreground">
          <BrandMark size="sm" />
          <span className="text-[15px]">{APP_CONFIG.brand}</span>
        </Link>

        <nav className="hidden items-center gap-7 text-[13px] font-medium text-muted md:flex">
          {NAV_LINKS.map((link) => (
            <Link
              key={link.href}
              href={link.href}
              className="hover:text-foreground transition-colors"
            >
              {link.label}
            </Link>
          ))}
        </nav>

        <div className="hidden items-center gap-2.5 md:flex">
          <Link
            href="/login"
            className="rounded-xl px-3.5 py-2 text-[13px] font-semibold text-foreground/80 hover:bg-surface-subtle hover:text-foreground transition-colors"
          >
            Sign in
          </Link>
          <Link
            href="/register"
            className="btn-primary !py-2 !px-4 !text-[13px]"
          >
            Start free trial
          </Link>
        </div>

        <button
          type="button"
          aria-label="Toggle menu"
          aria-expanded={mobileOpen}
          onClick={() => setMobileOpen((prev) => !prev)}
          className="inline-flex h-9 w-9 items-center justify-center rounded-xl border border-border bg-surface text-foreground md:hidden"
        >
          {mobileOpen ? <X className="h-4 w-4" /> : <Menu className="h-4 w-4" />}
        </button>
      </div>

      {mobileOpen && (
        <div className="border-t border-border bg-surface px-4 py-4 md:hidden">
          <nav className="space-y-1">
            {NAV_LINKS.map((link) => (
              <Link
                key={link.href}
                href={link.href}
                onClick={() => setMobileOpen(false)}
                className="block rounded-xl px-3 py-2 text-sm font-medium text-foreground/80 hover:bg-surface-subtle"
              >
                {link.label}
              </Link>
            ))}
          </nav>
          <div className="mt-4 grid grid-cols-2 gap-2 border-t border-border pt-4">
            <Link
              href="/login"
              onClick={() => setMobileOpen(false)}
              className="btn-secondary !py-2 !text-xs"
            >
              Sign in
            </Link>
            <Link
              href="/register"
              onClick={() => setMobileOpen(false)}
              className="btn-primary !py-2 !text-xs"
            >
              Start free trial
            </Link>
          </div>
        </div>
      )}

      {(title || subtitle) && (
        <div className="border-t border-border bg-background/70">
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
