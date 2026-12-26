import Link from "next/link";
import { Check, ShieldCheck } from "lucide-react";
import { APP_CONFIG } from "@/config/app";
import { BrandMark } from "@/components/shared/brand-mark";

interface AuthShellProps {
  heading: string;
  subheading: string;
  footer: React.ReactNode;
  children: React.ReactNode;
}

const HIGHLIGHTS = [
  "QR digital menus with zero customer app install",
  "Live kitchen queue separated from billing data",
  "Strict PostgreSQL tenant isolation & GST-safe math",
  "30-day free trial with all features unlocked",
];

export function AuthShell({ heading, subheading, footer, children }: AuthShellProps) {
  return (
    <div className="min-h-screen grid lg:grid-cols-12 bg-background">
      {/* Left Brand Panel */}
      <div className="relative hidden flex-col justify-between bg-admin-bg p-10 text-white lg:col-span-5 lg:flex xl:p-12">
        <Link href="/" className="flex items-center gap-2.5">
          <BrandMark variant="light" size="md" />
          <div className="leading-tight">
            <div className="text-sm font-bold tracking-tight">{APP_CONFIG.brand}</div>
            <div className="text-[11px] text-white/55">Hospitality OS</div>
          </div>
        </Link>

        <div className="space-y-6">
          <h2 className="text-3xl font-bold leading-tight tracking-tight">
            One calm workspace for your entire venue.
          </h2>
          <p className="text-sm leading-relaxed text-white/70">
            Manage tables, digital menus, incoming QR orders, kitchen display tickets, and billing
            from a single fast browser app.
          </p>
          <ul className="space-y-3 pt-2">
            {HIGHLIGHTS.map((item) => (
              <li key={item} className="flex items-start gap-2.5 text-sm text-white/85">
                <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-emerald-500/20 text-emerald-300">
                  <Check className="h-3 w-3" />
                </span>
                <span>{item}</span>
              </li>
            ))}
          </ul>
        </div>

        <div className="flex items-center gap-2 text-xs text-white/50">
          <ShieldCheck className="h-4 w-4 text-emerald-400 shrink-0" />
          <span>Protected by Row Level Security &amp; encrypted opaque QR tokens</span>
        </div>
      </div>

      {/* Right Form Panel */}
      <div className="flex flex-col lg:col-span-7">
        <div className="flex h-16 items-center justify-between px-6 lg:justify-end">
          <Link href="/" className="flex items-center gap-2 lg:hidden">
            <BrandMark size="sm" />
            <span className="text-sm font-bold text-foreground">{APP_CONFIG.brand}</span>
          </Link>
          <Link
            href="/"
            className="text-xs font-semibold text-muted hover:text-foreground transition-colors"
          >
            Back to website
          </Link>
        </div>

        <main className="flex flex-1 items-center justify-center px-6 py-8">
          <div className="w-full max-w-[420px]">
            <div className="mb-7">
              <h1 className="text-2xl font-bold tracking-tight text-foreground">{heading}</h1>
              <p className="mt-1.5 text-sm text-muted">{subheading}</p>
            </div>

            <div className="surface-panel rounded-2xl p-6 sm:p-7">{children}</div>

            <div className="mt-6 text-center text-sm text-muted">{footer}</div>
          </div>
        </main>
      </div>
    </div>
  );
}
