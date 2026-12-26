"use client";

import { useState, useTransition } from "react";
import { UserPlus } from "lucide-react";
import {
  inviteStaffAction,
  setMemberActiveAction,
  updateMemberRoleAction,
} from "@/modules/staff/actions";

export interface TeamMemberRow {
  id: string;
  userId: string;
  label: string;
  roleKey: string;
  isActive: boolean;
  isYou: boolean;
}

export interface PendingInviteRow {
  id: string;
  displayName: string;
  email: string;
  roleKey: string;
  status: string;
}

const ASSIGNABLE_ROLE_OPTIONS = [
  "admin",
  "manager",
  "cashier",
  "waiter",
  "kitchen",
  "receptionist",
  "housekeeping",
] as const;

function getMemberSubtitle(member: TeamMemberRow): string {
  if (member.isYou) return "Signed in now (You)";
  return member.isActive ? "Active member" : "Paused";
}

export function StaffManager({
  members,
  invites,
  invitesEnabled,
  canManageRole,
}: Readonly<{
  members: readonly TeamMemberRow[];
  invites: readonly PendingInviteRow[];
  invitesEnabled: boolean;
  canManageRole: boolean;
}>) {
  const [feedback, setFeedback] = useState<{ ok: boolean; text: string } | null>(null);
  const [pending, startTransition] = useTransition();

  const canEdit = invitesEnabled && canManageRole;

  return (
    <div className="space-y-4">
      {feedback && (
        <output
          className={`block rounded-xl border px-4 py-2.5 text-xs font-semibold ${
            feedback.ok
              ? "border-success/25 bg-success/10 text-success"
              : "border-danger/25 bg-danger/10 text-danger"
          }`}
        >
          {feedback.text}
        </output>
      )}

      {/* Active team members with role & pause controls when flag ON */}
      {members.length === 0 ? (
        <p className="py-4 text-sm text-muted">No team members found yet.</p>
      ) : (
        <div className="grid gap-2.5 sm:grid-cols-2 lg:grid-cols-3">
          {members.map((member) => {
            const locked = !canEdit || member.isYou || member.roleKey === "owner";
            return (
              <div
                key={member.id}
                className="flex flex-col justify-between gap-3 rounded-xl border border-border bg-background/60 p-3.5"
              >
                <div className="flex items-center justify-between gap-2">
                  <div className="min-w-0">
                    <p className="truncate text-sm font-bold text-foreground">{member.label}</p>
                    <p className="mt-0.5 text-[11px] text-muted">{getMemberSubtitle(member)}</p>
                  </div>
                  <span className="shrink-0 rounded-full bg-primary-soft px-2.5 py-0.5 text-[11px] font-bold capitalize text-primary">
                    {member.roleKey.replaceAll("_", " ")}
                  </span>
                </div>

                {!locked && (
                  <div className="flex items-center justify-between gap-2 border-t border-border/70 pt-2.5">
                    <select
                      value={member.roleKey}
                      disabled={pending}
                      aria-label={`Role for ${member.label}`}
                      onChange={(e) => {
                        const role = e.target.value;
                        startTransition(async () => {
                          const res = await updateMemberRoleAction(member.id, role);
                          setFeedback({ ok: res.ok, text: res.message });
                        });
                      }}
                      className="rounded-lg border border-border bg-surface px-2 py-1 text-[11px] font-semibold capitalize text-foreground outline-none focus:border-primary"
                    >
                      {ASSIGNABLE_ROLE_OPTIONS.map((role) => (
                        <option key={role} value={role}>
                          {role}
                        </option>
                      ))}
                    </select>

                    <button
                      type="button"
                      disabled={pending}
                      onClick={() =>
                        startTransition(async () => {
                          const res = await setMemberActiveAction(member.id, !member.isActive);
                          setFeedback({ ok: res.ok, text: res.message });
                        })
                      }
                      className={`rounded-lg border px-2.5 py-1 text-[11px] font-semibold transition-colors disabled:opacity-50 ${
                        member.isActive
                          ? "border-danger/25 bg-danger/10 text-danger hover:bg-danger/20"
                          : "border-success/25 bg-success/10 text-success hover:bg-success/20"
                      }`}
                    >
                      {member.isActive ? "Pause" : "Activate"}
                    </button>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}

      {/* Invite form (only shown when Master Admin enables staff_invites) */}
      {canEdit && (
        <form
          className="space-y-3 rounded-2xl border border-border bg-background/50 p-4"
          action={(formData) => {
            startTransition(async () => {
              const res = await inviteStaffAction(formData);
              setFeedback({ ok: res.ok, text: res.message });
            });
          }}
        >
          <div className="flex items-center gap-2 text-sm font-bold text-foreground">
            <UserPlus className="h-4 w-4 text-primary" />
            Invite a Team Member
          </div>
          <div className="grid gap-3 sm:grid-cols-4">
            <input
              name="displayName"
              placeholder="Full name"
              required
              className="input-field !text-xs"
            />
            <input
              name="email"
              type="email"
              placeholder="staff@venue.com"
              required
              className="input-field !text-xs"
            />
            <input
              name="phone"
              type="tel"
              placeholder="Phone (optional)"
              className="input-field !text-xs"
            />
            <select name="roleKey" defaultValue="waiter" className="input-field !text-xs capitalize">
              {ASSIGNABLE_ROLE_OPTIONS.map((role) => (
                <option key={role} value={role}>
                  {role}
                </option>
              ))}
            </select>
          </div>
          <div className="flex justify-end">
            <button type="submit" disabled={pending} className="btn-primary !h-9 !text-xs">
              {pending ? "Saving..." : "Send Invite"}
            </button>
          </div>
        </form>
      )}

      {invitesEnabled && invites.length > 0 && (
        <div className="space-y-2 pt-2">
          <h3 className="text-xs font-bold uppercase tracking-wider text-muted">
            Invited Staff ({invites.length})
          </h3>
          <div className="grid gap-2 sm:grid-cols-2">
            {invites.map((inv) => (
              <div
                key={inv.id}
                className="flex items-center justify-between gap-2 rounded-xl border border-border bg-surface px-3.5 py-2.5 text-xs"
              >
                <div className="min-w-0">
                  <p className="truncate font-bold text-foreground">{inv.displayName}</p>
                  <p className="truncate text-[11px] text-muted">{inv.email}</p>
                </div>
                <span className="shrink-0 rounded-full border border-amber-200 bg-amber-50 px-2 py-0.5 text-[10px] font-bold capitalize text-amber-800">
                  {inv.roleKey} · {inv.status}
                </span>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
