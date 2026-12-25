import Link from "next/link";
import { APP_CONFIG } from "@/config/app";

interface PortalHeaderProps {
  title: string;
  subtitle?: string;
}

export function PortalHeader({ title, subtitle }: PortalHeaderProps) {
  return (
    <header className="glass-nav sticky top-0 z-30">
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-6">
        <Link href="/" className="flex items-center gap-2.5 font-semibold text-foreground">
          <span className="inline-flex h-8 w-8 items-center justify-center rounded-xl bg-gradient-to-br from-primary to-indigo-600 text-sm font-bold text-white shadow-sm">
            S
          </span>
          <span className="tracking-tight">{APP_CONFIG.brand}</span>
        </Link>

        <nav className="flex items-center gap-5 text-sm font-medium text-muted">
          <Link href="/dashboard" className="hidden hover:text-foreground transition-colors sm:inline">
            Dashboard
          </Link>
          <Link href="/admin" className="hidden hover:text-foreground transition-colors sm:inline">
            Super Admin
          </Link>
          <Link href="/customer" className="hidden hover:text-foreground transition-colors md:inline">
            Customer Portal
          </Link>
          <Link
            href="/login"
            className="rounded-xl bg-primary px-4 py-2 text-xs font-semibold text-white shadow-sm hover:bg-primary-dark transition-colors"
          >
            Sign in
          </Link>
        </nav>
      </div>
      {(title || subtitle) && (
        <div className="border-t border-border/60 bg-white/40 backdrop-blur-md">
          <div className="mx-auto max-w-6xl px-6 py-4">
            <h1 className="text-xl font-semibold tracking-tight text-foreground">{title}</h1>
            {subtitle && <p className="mt-1 text-sm text-muted">{subtitle}</p>}
          </div>
        </div>
      )}
    </header>
  );
}
