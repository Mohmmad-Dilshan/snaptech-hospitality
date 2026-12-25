import Link from "next/link";
import { APP_CONFIG } from "@/config/app";

interface PortalHeaderProps {
  title: string;
  subtitle?: string;
}

export function PortalHeader({ title, subtitle }: PortalHeaderProps) {
  return (
    <header className="border-b border-border bg-surface">
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-6">
        <Link href="/" className="flex items-center gap-2 font-semibold text-foreground">
          <span className="inline-flex h-8 w-8 items-center justify-center rounded-lg bg-primary text-sm font-bold text-white">
            S
          </span>
          <span>{APP_CONFIG.brand}</span>
        </Link>

        <nav className="flex items-center gap-4 text-sm text-muted">
          <Link href="/dashboard" className="hover:text-foreground transition-colors">
            Dashboard
          </Link>
          <Link href="/admin" className="hover:text-foreground transition-colors">
            Super Admin
          </Link>
          <Link href="/customer" className="hover:text-foreground transition-colors">
            Customer Portal
          </Link>
          <Link
            href="/login"
            className="rounded-lg bg-primary px-3.5 py-2 font-medium text-white hover:bg-primary-dark transition-colors"
          >
            Sign in
          </Link>
        </nav>
      </div>
      {(title || subtitle) && (
        <div className="border-t border-border/70 bg-background">
          <div className="mx-auto max-w-6xl px-6 py-4">
            <h1 className="text-xl font-semibold tracking-tight text-foreground">{title}</h1>
            {subtitle && <p className="mt-1 text-sm text-muted">{subtitle}</p>}
          </div>
        </div>
      )}
    </header>
  );
}
