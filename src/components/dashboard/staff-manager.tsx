"use client";

import { useState, useTransition } from "react";
import {
  Eye,
  EyeOff,
  KeyRound,
  Mail,
  RotateCw,
  Trash2,
  UserPlus,
} from "lucide-react";
import {
  createStaffAccountAction,
  inviteStaffAction,
  removeStaffInviteAction,
  resendStaffInviteAction,
  setMemberActiveAction,
  updateMemberRoleAction,
} from "@/modules/staff/actions";

export interface TeamMemberRow {
  id: string;
  userId: string;
  label: string;
  email?: string;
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

type AddMode = "instant" | "email";

function getMemberSubtitle(member: TeamMemberRow): string {
  if (member.isYou) return member.email ? `${member.email} · You` : "Signed in now (You)";
  const status = member.isActive ? "Active member" : "Paused";
  return member.email ? `${member.email} · ${status}` : status;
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
  const [mode, setMode] = useState<AddMode>("instant");
  const [showPassword, setShowPassword] = useState(false);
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
                    <p className="mt-0.5 truncate text-[11px] text-muted">
                      {getMemberSubtitle(member)}
                    </p>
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

      {canEdit && (
        <form
          className="space-y-3 rounded-2xl border border-border bg-background/50 p-4"
          action={(formData) => {
            startTransition(async () => {
              const res =
                mode === "instant"
                  ? await createStaffAccountAction(formData)
                  : await inviteStaffAction(formData);
              setFeedback({ ok: res.ok, text: res.message });
            });
          }}
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2 text-sm font-bold text-foreground">
              <UserPlus className="h-4 w-4 text-primary" />
              Add Team Member
            </div>
            <div className="inline-flex rounded-xl border border-border bg-surface p-0.5 text-[11px] font-semibold">
              <button
                type="button"
                onClick={() => setMode("instant")}
                className={`inline-flex items-center gap-1 rounded-lg px-2.5 py-1 transition-colors ${
                  mode === "instant"
                    ? "bg-primary text-white"
                    : "text-muted hover:text-foreground"
                }`}
              >
                <KeyRound className="h-3 w-3" />
                Instant Login
              </button>
              <button
                type="button"
                onClick={() => setMode("email")}
                className={`inline-flex items-center gap-1 rounded-lg px-2.5 py-1 transition-colors ${
                  mode === "email"
                    ? "bg-primary text-white"
                    : "text-muted hover:text-foreground"
                }`}
              >
                <Mail className="h-3 w-3" />
                Email Invite
              </button>
            </div>
          </div>

          <p className="text-[11px] text-muted">
            {mode === "instant"
              ? "Creates staff email & password immediately (works even without SMTP). Staff can sign in at /login right away."
              : "Sends a secure setup link to their email so they can choose their own password."}
          </p>

          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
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
            {mode === "instant" ? (
              <div className="relative">
                <input
                  name="password"
                  type={showPassword ? "text" : "password"}
                  placeholder="Password (8+, A-Z, 0-9)"
                  required
                  className="input-field pr-9 !text-xs"
                />
                <button
                  type="button"
                  aria-label={showPassword ? "Hide password" : "Show password"}
                  onClick={() => setShowPassword((prev) => !prev)}
                  className="absolute right-2 top-1/2 -translate-y-1/2 rounded p-1 text-muted hover:text-foreground"
                >
                  {showPassword ? (
                    <EyeOff className="h-3.5 w-3.5" />
                  ) : (
                    <Eye className="h-3.5 w-3.5" />
                  )}
                </button>
              </div>
            ) : (
              <input
                name="phone"
                type="tel"
                placeholder="Phone (optional)"
                className="input-field !text-xs"
              />
            )}
            <select name="roleKey" defaultValue="waiter" className="input-field !text-xs capitalize">
              {ASSIGNABLE_ROLE_OPTIONS.map((role) => (
                <option key={role} value={role}>
                  {role}
                </option>
              ))}
            </select>
          </div>
          <div className="flex flex-wrap items-center justify-between gap-2">
            {mode === "instant" ? (
              <input
                name="phone"
                type="tel"
                placeholder="Phone number (optional)"
                className="input-field max-w-[220px] !text-xs"
              />
            ) : (
              <span />
            )}
            <button type="submit" disabled={pending} className="btn-primary !h-9 !text-xs">
              {pending
                ? "Saving..."
                : mode === "instant"
                  ? "Create Staff Login"
                  : "Send Invite Email"}
            </button>
          </div>
        </form>
      )}

      {invitesEnabled && invites.length > 0 && (
        <div className="space-y-2 pt-2">
          <h3 className="text-xs font-bold uppercase tracking-wider text-muted">
            Pending Invites ({invites.length})
          </h3>
          <div className="grid gap-2 sm:grid-cols-2">
            {invites.map((inv) => (
              <div
                key={inv.id}
                className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-border bg-surface px-3.5 py-2.5 text-xs"
              >
                <div className="min-w-0">
                  <p className="truncate font-bold text-foreground">{inv.displayName}</p>
                  <p className="truncate text-[11px] text-muted">{inv.email}</p>
                </div>
                <div className="flex items-center gap-1.5">
                  <span className="shrink-0 rounded-full border border-amber-200 bg-amber-50 px-2 py-0.5 text-[10px] font-bold capitalize text-amber-800">
                    {inv.roleKey}
                  </span>
                  {canEdit && (
                    <>
                      <button
                        type="button"
                        disabled={pending}
                        title="Resend invite email"
                        aria-label={`Resend invite to ${inv.displayName}`}
                        onClick={() =>
                          startTransition(async () => {
                            const res = await resendStaffInviteAction(inv.id);
                            setFeedback({ ok: res.ok, text: res.message });
                          })
                        }
                        className="inline-flex h-7 w-7 items-center justify-center rounded-lg border border-border bg-background text-muted hover:border-primary/40 hover:text-primary disabled:opacity-50"
                      >
                        <RotateCw className="h-3.5 w-3.5" />
                      </button>
                      <button
                        type="button"
                        disabled={pending}
                        title="Remove pending invite"
                        aria-label={`Remove invite for ${inv.displayName}`}
                        onClick={() =>
                          startTransition(async () => {
                            const res = await removeStaffInviteAction(inv.id);
                            setFeedback({ ok: res.ok, text: res.message });
                          })
                        }
                        className="inline-flex h-7 w-7 items-center justify-center rounded-lg border border-danger/20 bg-danger/5 text-danger hover:bg-danger/15 disabled:opacity-50"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
