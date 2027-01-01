import { Suspense } from "react";
import {
  ChefHat,
  Crown,
  ReceiptText,
  ShieldCheck,
  UserCheck,
  Users,
  UtensilsCrossed,
} from "lucide-react";
import { DashboardShell } from "@/components/dashboard/dashboard-shell";
import {
  StaffManager,
  type PendingInviteRow,
  type TeamMemberRow,
} from "@/components/dashboard/staff-manager";
import { BUSINESS_DASHBOARD_NAV } from "@/config/navigation";
import { createSupabaseAdminClient } from "@/lib/database/supabase/admin";
import { createSupabaseServerClient } from "@/lib/database/supabase/server";
import { getAuthenticatedContext } from "@/modules/auth/session";
import { getPlatformFeatureFlags } from "@/modules/features/flags";

interface RoleGuide {
  key: string;
  title: string;
  badge: string;
  summary: string;
  allowed: readonly string[];
  icon: typeof Crown;
  tone: string;
}

const ROLE_GUIDES: readonly RoleGuide[] = [
  {
    key: "owner",
    title: "Owner",
    badge: "Full Access",
    summary: "Complete control over your business, plan, billing, outlets, and team.",
    allowed: ["Everything unlocked", "Plans & Billing", "All Outlets", "Staff & Roles"],
    icon: Crown,
    tone: "bg-amber-50 text-amber-800 border-amber-200",
  },
  {
    key: "admin",
    title: "Admin",
    badge: "Full Operations",
    summary: "Runs the whole business except transferring ownership of the account.",
    allowed: ["Menu & Offers", "QR Codes", "Live Orders", "Reports", "Staff"],
    icon: ShieldCheck,
    tone: "bg-primary-soft text-primary border-primary/20",
  },
  {
    key: "manager",
    title: "Manager",
    badge: "Daily Ops",
    summary: "Manages day-to-day restaurant service, menu updates, tables, and stock.",
    allowed: ["Menu & Offers", "QR Codes", "Tables", "Live Orders", "Inventory"],
    icon: UserCheck,
    tone: "bg-emerald-50 text-emerald-700 border-emerald-200",
  },
  {
    key: "cashier",
    title: "Cashier",
    badge: "Billing Desk",
    summary: "Takes counter orders, prints GST bills, and marks Cash / UPI / Card payments.",
    allowed: ["Live Orders", "Billing & GST", "Menu View", "Tables View"],
    icon: ReceiptText,
    tone: "bg-sky-50 text-sky-800 border-sky-200",
  },
  {
    key: "waiter",
    title: "Waiter",
    badge: "Floor Staff",
    summary: "Handles dining tables, takes guest orders, and attends Call Waiter alerts.",
    allowed: ["Tables", "Live Orders", "Guest Alerts", "Menu View"],
    icon: UtensilsCrossed,
    tone: "bg-slate-100 text-slate-700 border-slate-200",
  },
  {
    key: "kitchen",
    title: "Kitchen",
    badge: "Kitchen Only",
    summary: "Only sees the Kitchen Display screen to mark food Preparing & Ready.",
    allowed: ["Kitchen Display", "Order Status Updates"],
    icon: ChefHat,
    tone: "bg-orange-50 text-orange-800 border-orange-200",
  },
];

async function TeamMembersCard() {
  const [ctx, flags] = await Promise.all([
    getAuthenticatedContext(),
    getPlatformFeatureFlags(),
  ]);
  if (!ctx?.organizationId) return null;

  const supabase = await createSupabaseServerClient();
  const [membersRes, invitesRes] = await Promise.all([
    supabase
      .from("organization_members")
      .select("id, user_id, role_key, is_active, created_at")
      .eq("organization_id", ctx.organizationId)
      .order("created_at", { ascending: true })
      .limit(50),
    flags.staff_invites
      ? supabase
          .from("staff_profiles")
          .select("id, display_name, email, role_key, status")
          .eq("organization_id", ctx.organizationId)
          .eq("status", "invited")
          .order("created_at", { ascending: false })
          .limit(50)
      : Promise.resolve({ data: null, error: null }),
  ]);

  const rawMembers = membersRes.data ?? [];
  const memberIds = rawMembers.map((m) => m.user_id);
  const profileMap = new Map<string, { fullName: string | null; email: string | null }>();

  if (memberIds.length > 0) {
    const admin = createSupabaseAdminClient();
    const { data: profiles } = await admin
      .from("user_profiles")
      .select("id, full_name, email")
      .in("id", memberIds);
    for (const p of profiles ?? []) {
      profileMap.set(p.id, { fullName: p.full_name ?? null, email: p.email ?? null });
    }
  }

  const members: TeamMemberRow[] = rawMembers.map((member) => {
    const isYou = member.user_id === ctx.userId;
    const prof = profileMap.get(member.user_id);
    const displayLabel = isYou
      ? prof?.fullName || ctx.email
      : prof?.fullName || prof?.email || "Team member";
    return {
      id: member.id,
      userId: member.user_id,
      label: displayLabel,
      email: isYou ? ctx.email : prof?.email ?? undefined,
      roleKey: member.role_key ?? "waiter",
      isActive: member.is_active !== false,
      isYou,
    };
  });

  const invites: PendingInviteRow[] = (invitesRes.data ?? []).map((inv) => ({
    id: inv.id,
    displayName: inv.display_name,
    email: inv.email,
    roleKey: inv.role_key ?? "waiter",
    status: inv.status ?? "invited",
  }));

  const canManageRole = ctx.roleKey === "owner" || ctx.roleKey === "admin";

  return (
    <section className="surface-panel space-y-4 rounded-2xl p-4 sm:p-6">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h2 className="flex items-center gap-2 text-base font-bold text-foreground">
            <Users className="h-4 w-4 text-primary" />
            Your Team ({members.length})
          </h2>
          <p className="mt-0.5 text-xs text-muted">
            People currently assigned to {ctx.organizationName ?? "your workspace"}.
          </p>
        </div>
        {!flags.staff_invites && (
          <span className="rounded-full border border-border bg-background px-2.5 py-1 text-[11px] font-semibold text-muted">
            Invites turned off by admin
          </span>
        )}
      </div>

      <StaffManager
        members={members}
        invites={invites}
        invitesEnabled={flags.staff_invites}
        canManageRole={canManageRole}
      />
    </section>
  );
}

export default function StaffPage() {
  return (
    <DashboardShell
      sectionLabel="Team"
      title="Staff & Roles"
      subtitle="Simple role access so every staff member only sees the screens they need."
      navItems={BUSINESS_DASHBOARD_NAV}
      activeHref="/dashboard/staff"
    >
      <div className="space-y-5">
        <Suspense
          fallback={
            <div className="surface-panel rounded-2xl p-5 text-sm text-muted">
              Loading your team...
            </div>
          }
        >
          <TeamMembersCard />
        </Suspense>

        <section className="surface-panel space-y-4 rounded-2xl p-4 sm:p-6">
          <div>
            <h2 className="text-base font-bold text-foreground">What Each Role Can Do</h2>
            <p className="mt-0.5 text-xs text-muted">
              Your revenue, bills, and settings stay protected automatically.
            </p>
          </div>

          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {ROLE_GUIDES.map((role) => {
              const Icon = role.icon;
              return (
                <div
                  key={role.key}
                  className="flex flex-col justify-between gap-3 rounded-2xl border border-border bg-background/50 p-4"
                >
                  <div className="space-y-2.5">
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex items-center gap-2.5">
                        <span
                          className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border ${role.tone}`}
                        >
                          <Icon className="h-4 w-4" />
                        </span>
                        <div>
                          <h3 className="text-sm font-bold text-foreground">{role.title}</h3>
                          <span className="text-[11px] font-semibold text-muted">{role.badge}</span>
                        </div>
                      </div>
                    </div>

                    <p className="text-xs leading-relaxed text-muted">{role.summary}</p>
                  </div>

                  <div className="flex flex-wrap gap-1.5 border-t border-border/70 pt-3">
                    {role.allowed.map((item) => (
                      <span
                        key={item}
                        className="rounded-full border border-border bg-surface px-2.5 py-0.5 text-[10px] font-semibold text-foreground"
                      >
                        {item}
                      </span>
                    ))}
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      </div>
    </DashboardShell>
  );
}
