"use client";

import { useState, useTransition } from "react";
import { Trash2, UserPlus, Users } from "lucide-react";
import {
  addPlatformAdminByEmailAction,
  removePlatformAdminAction,
} from "@/modules/admin/controls";

export interface PlatformAdminMember {
  id: string;
  email: string;
  fullName: string | null;
  isYou: boolean;
}

export function AdminTeamManager({
  admins,
}: Readonly<{ admins: readonly PlatformAdminMember[] }>) {
  const [email, setEmail] = useState("");
  const [feedback, setFeedback] = useState<{ ok: boolean; text: string } | null>(null);
  const [pending, startTransition] = useTransition();

  const handleAdd = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const targetEmail = email.trim();
    if (!targetEmail) return;
    startTransition(async () => {
      const res = await addPlatformAdminByEmailAction(targetEmail);
      setFeedback({ ok: res.ok, text: res.message });
      if (res.ok) setEmail("");
    });
  };

  const handleRemove = (id: string) => {
    startTransition(async () => {
      const res = await removePlatformAdminAction(id);
      setFeedback({ ok: res.ok, text: res.message });
    });
  };

  return (
    <div className="surface-panel rounded-2xl p-6 space-y-5">
      <div className="flex items-center gap-3">
        <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-primary/15 bg-primary-soft text-primary">
          <Users className="h-5 w-5" />
        </div>
        <div>
          <h2 className="text-base font-bold text-foreground">
            Manage Master Admins ({admins.length})
          </h2>
          <p className="text-xs text-muted">
            Add trusted team emails after they sign up at <span className="font-mono">/register</span>.
          </p>
        </div>
      </div>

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

      <form onSubmit={handleAdd} className="flex flex-col gap-2 sm:flex-row">
        <input
          type="email"
          required
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          placeholder="new-admin@yourcompany.com"
          className="input-field !h-10 !text-xs flex-1"
        />
        <button
          type="submit"
          disabled={pending}
          className="btn-primary !h-10 !px-4 !text-xs shrink-0"
        >
          <UserPlus className="h-3.5 w-3.5" />
          <span>{pending ? "Adding..." : "Add Admin"}</span>
        </button>
      </form>

      <ul className="divide-y divide-border overflow-hidden rounded-xl border border-border">
        {admins.map((member) => (
          <li
            key={member.id}
            className="flex items-center justify-between gap-3 bg-surface px-4 py-3 text-sm"
          >
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <p className="truncate font-bold text-foreground">
                  {member.fullName || member.email}
                </p>
                {member.isYou && (
                  <span className="shrink-0 rounded-full bg-primary-soft px-2 py-0.5 text-[10px] font-bold text-primary">
                    You
                  </span>
                )}
              </div>
              <p className="truncate text-[11px] text-muted">{member.email}</p>
            </div>

            {!member.isYou && (
              <button
                type="button"
                disabled={pending || admins.length <= 1}
                onClick={() => handleRemove(member.id)}
                className="inline-flex shrink-0 items-center gap-1 rounded-lg border border-danger/25 bg-danger/10 px-2.5 py-1 text-[11px] font-semibold text-danger transition-colors hover:bg-danger/20 disabled:opacity-40"
              >
                <Trash2 className="h-3 w-3" />
                <span>Remove</span>
              </button>
            )}
          </li>
        ))}
      </ul>
    </div>
  );
}
