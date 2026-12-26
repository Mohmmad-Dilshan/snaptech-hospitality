import Link from "next/link";
import { Sparkles } from "lucide-react";
import { APP_CONFIG } from "@/config/app";
import { MobileSidebarDrawer } from "@/components/dashboard/mobile-sidebar-drawer";

export interface SidebarNavItem {
  label: string;
  href: string;
  group?: string;
}

interface DashboardShellProps {
  sectionLabel: string;
  title: string;
  subtitle: string;
  navItems: readonly SidebarNavItem[];
  activeHref: string;
  showTrialCard?: boolean;
  children: React.ReactNode;
}

function groupNavItems(items: readonly SidebarNavItem[]) {
  const groups: { name: string; items: SidebarNavItem[] }[] = [];
  for (const item of items) {
    const groupName = item.group ?? "Menu";
    const existing = groups.find((g) => g.name === groupName);
    if (existing) {
      existing.items.push(item);
    } else {
      groups.push({ name: groupName, items: [item] });
    }
  }
  return groups;
}

export function DashboardShell({
  sectionLabel,
  title,
  subtitle,
  navItems,
  activeHref,
  showTrialCard = true,
  children,
}: DashboardShellProps) {
  const grouped = groupNavItems(navItems);

  return (
    <div className="min-h-screen flex">
      <aside className="glass-panel sticky top-0 hidden h-screen w-60 shrink-0 rounded-none border-y-0 border-l-0 lg:flex lg:flex-col">
        <div className="flex h-14 items-center gap-2.5 border-b border-border/60 px-5">
          <Link href="/" className="flex items-center gap-2 font-semibold text-foreground">
            <span className="inline-flex h-7 w-7 items-center justify-center rounded-lg bg-foreground text-xs font-bold text-white">
              S
            </span>
            <span className="text-[14px] tracking-tight">{APP_CONFIG.brand}</span>
          </Link>
        </div>

        <nav className="flex-1 space-y-5 overflow-y-auto px-3 py-4">
          {grouped.map((group) => (
            <div key={group.name}>
              <div className="px-3 pb-1.5 text-[11px] font-semibold uppercase tracking-wider text-muted/80">
                {group.name}
              </div>
              <div className="space-y-0.5">
                {group.items.map((item) => {
                  const isActive = item.href === activeHref;
                  return (
                    <Link
                      key={item.href + item.label}
                      href={item.href}
                      className={`block rounded-xl px-3 py-1.5 text-[13px] font-medium transition-colors ${
                        isActive
                          ? "bg-primary text-white shadow-sm"
                          : "text-foreground/80 hover:bg-black/[0.04] hover:text-foreground"
                      }`}
                    >
                      {item.label}
                    </Link>
                  );
                })}
              </div>
            </div>
          ))}
        </nav>

        {showTrialCard && (
          <div className="border-t border-border/60 p-3">
            <Link
              href="/dashboard/subscription"
              className="block rounded-2xl border border-primary/15 bg-primary/[0.06] p-3 hover:bg-primary/10 transition-colors"
            >
              <div className="flex items-center gap-1.5 text-[11px] font-semibold text-primary">
                <Sparkles className="h-3.5 w-3.5" />
                30-Day Free Trial
              </div>
              <p className="mt-1 text-[11px] leading-snug text-muted">
                All features unlocked for your first month.
              </p>
            </Link>
          </div>
        )}
      </aside>

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="glass-nav sticky top-0 z-20 flex h-14 items-center justify-between gap-3 px-4 sm:px-6">
          <div className="flex min-w-0 items-center gap-3">
            <MobileSidebarDrawer
              sectionLabel={sectionLabel}
              navItems={navItems}
              activeHref={activeHref}
            />
            <div className="min-w-0">
              <h1 className="truncate text-[15px] font-semibold tracking-tight text-foreground">
                {title}
              </h1>
              <p className="hidden truncate text-[11px] text-muted sm:block">{subtitle}</p>
            </div>
          </div>
          <div className="flex shrink-0 items-center gap-2.5">
            <Link
              href="/onboarding"
              className="hidden rounded-full border border-border bg-white/80 px-3.5 py-1.5 text-xs font-medium text-foreground hover:bg-white sm:inline-block"
            >
              Setup
            </Link>
            <Link
              href="/"
              className="rounded-full bg-foreground px-3.5 py-1.5 text-xs font-medium text-white hover:bg-foreground/90"
            >
              Website
            </Link>
          </div>
        </header>

        <main className="mx-auto w-full max-w-5xl flex-1 p-4 sm:p-8">{children}</main>
      </div>
    </div>
  );
}
