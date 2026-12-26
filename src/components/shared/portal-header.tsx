import Link from "next/link";
import { APP_CONFIG } from "@/config/app";

interface PortalHeaderProps {
  title?: string;
  subtitle?: string;
}

export function PortalHeader({ title, subtitle }: PortalHeaderProps) {
  return (
    <header className="glass-nav sticky top-0 z-30">
      <div className="mx-auto flex h-14 max-w-6xl items-center justify-between px-6">
        <Link href="/" className="flex items-center gap-2 font-semibold tracking-tight text-foreground">
          <span className="inline-flex h-7 w-7 items-center justify-center rounded-lg bg-foreground text-xs font-bold text-white">
            S
          </span>
          <span className="text-[15px]">{APP_CONFIG.brand}</span>
        </Link>

        <nav className="hidden items-center gap-7 text-[13px] font-medium text-muted md:flex">
          <Link href="/#how-it-works" className="hover:text-foreground transition-colors">
            How it works
          </Link>
          <Link href="/#features" className="hover:text-foreground transition-colors">
            Features
          </Link>
          <Link href="/#pricing" className="hover:text-foreground transition-colors">
            Pricing
          </Link>
        </nav>

        <div className="flex items-center gap-3">
          <Link
            href="/login"
            className="text-[13px] font-medium text-muted hover:text-foreground transition-colors"
          >
            Sign in
          </Link>
          <Link
            href="/register"
            className="rounded-full bg-primary px-4 py-1.5 text-[13px] font-medium text-white hover:bg-primary-dark transition-colors"
          >
            Start free trial
          </Link>
        </div>
      </div>

      {(title || subtitle) && (
        <div className="border-t border-border/60 bg-white/50">
          <div className="mx-auto max-w-6xl px-6 py-4">
            {title && (
              <h1 className="text-xl font-semibold tracking-[-0.02em] text-foreground">
                {title}
              </h1>
            )}
            {subtitle && <p className="mt-0.5 text-sm text-muted">{subtitle}</p>}
          </div>
        </div>
      )}
    </header>
  );
}
