"use client";

import { useMemo, useState, useTransition } from "react";
import {
  Download,
  KeyRound,
  Pencil,
  Search,
  ShieldCheck,
  ShieldOff,
  Trash2,
  Users,
} from "lucide-react";
import { downloadCsv } from "@/lib/export/csv";
import {
  DeleteUserModal,
  EditUserModal,
  ResetPasswordModal,
} from "@/components/admin/admin-user-modals";
import {
  addPlatformAdminByEmailAction,
  removePlatformAdminAction,
} from "@/modules/admin/controls";
import {
  deletePlatformUserAction,
  resetPlatformUserPasswordAction,
  updatePlatformUserAction,
} from "@/modules/admin/user-actions";

export interface AdminUserRow {
  id: string;
  email: string;
  fullName: string | null;
  isPlatformAdmin: boolean;
  organizations: string[];
  createdAt: string;
  isYou: boolean;
}

const ROLE_TABS = ["all", "admin", "member"] as const;

type ActiveModal =
  | { type: "edit"; user: AdminUserRow }
  | { type: "password"; user: AdminUserRow }
  | { type: "delete"; user: AdminUserRow }
  | null;

function getInitials(name: string | null, email: string): string {
  const source = (name || email).trim();
  const parts = source.split(/[\s.@_-]+/).filter(Boolean);
  if (parts.length >= 2) {
    return (parts[0][0] + parts[1][0]).toUpperCase();
  }
  return source.slice(0, 2).toUpperCase();
}

export function AdminUsersView({
  initialRows,
}: Readonly<{ initialRows: readonly AdminUserRow[] }>) {
  const [rows, setRows] = useState<AdminUserRow[]>([...initialRows]);
  const [query, setQuery] = useState("");
  const [roleFilter, setRoleFilter] = useState<(typeof ROLE_TABS)[number]>("all");
  const [feedback, setFeedback] = useState<{ ok: boolean; text: string } | null>(null);
  const [modalError, setModalError] = useState<string | null>(null);
  const [activeModal, setActiveModal] = useState<ActiveModal>(null);
  const [pendingId, setPendingId] = useState<string | null>(null);
  const [updating, startTransition] = useTransition();

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return rows.filter((u) => {
      if (roleFilter === "admin" && !u.isPlatformAdmin) return false;
      if (roleFilter === "member" && u.isPlatformAdmin) return false;
      if (
        q &&
        !u.email.toLowerCase().includes(q) &&
        !(u.fullName ?? "").toLowerCase().includes(q) &&
        !u.organizations.some((org) => org.toLowerCase().includes(q))
      ) {
        return false;
      }
      return true;
    });
  }, [rows, query, roleFilter]);

  const adminCount = rows.filter((r) => r.isPlatformAdmin).length;

  const openModal = (next: ActiveModal) => {
    setModalError(null);
    setActiveModal(next);
  };

  const closeModal = () => {
    setModalError(null);
    setActiveModal(null);
  };

  const toggleAdmin = (user: AdminUserRow) => {
    setPendingId(user.id);
    startTransition(async () => {
      const res = user.isPlatformAdmin
        ? await removePlatformAdminAction(user.id)
        : await addPlatformAdminByEmailAction(user.email);
      if (res.ok) {
        setRows((prev) =>
          prev.map((row) =>
            row.id === user.id ? { ...row, isPlatformAdmin: !user.isPlatformAdmin } : row,
          ),
        );
      }
      setFeedback({ ok: res.ok, text: res.message });
      setPendingId(null);
    });
  };

  const handleEditSave = (user: AdminUserRow, values: { fullName: string; email: string }) => {
    setModalError(null);
    setPendingId(user.id);
    startTransition(async () => {
      const res = await updatePlatformUserAction(user.id, values);
      setPendingId(null);
      if (!res.ok) {
        setModalError(res.message);
        return;
      }
      setRows((prev) =>
        prev.map((row) =>
          row.id === user.id
            ? { ...row, fullName: values.fullName, email: values.email }
            : row,
        ),
      );
      setFeedback({ ok: true, text: res.message });
      closeModal();
    });
  };

  const handlePasswordSave = (user: AdminUserRow, newPassword: string) => {
    setModalError(null);
    setPendingId(user.id);
    startTransition(async () => {
      const res = await resetPlatformUserPasswordAction(user.id, newPassword);
      setPendingId(null);
      if (!res.ok) {
        setModalError(res.message);
        return;
      }
      setFeedback({ ok: true, text: res.message });
      closeModal();
    });
  };

  const handleDeleteConfirm = (user: AdminUserRow) => {
    setModalError(null);
    setPendingId(user.id);
    startTransition(async () => {
      const res = await deletePlatformUserAction(user.id);
      setPendingId(null);
      if (!res.ok) {
        setModalError(res.message);
        return;
      }
      setRows((prev) => prev.filter((row) => row.id !== user.id));
      setFeedback({ ok: true, text: res.message });
      closeModal();
    });
  };

  const handleExport = () => {
    downloadCsv(
      "snaptech-users.csv",
      ["Name", "Email", "Role", "Businesses", "Joined"],
      filtered.map((u) => [
        u.fullName ?? "",
        u.email,
        u.isPlatformAdmin ? "Master Admin" : "Business User",
        u.organizations.join(" | "),
        u.createdAt.slice(0, 10),
      ]),
    );
  };

  return (
    <div className="surface-panel space-y-4 rounded-2xl p-4 sm:p-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-base font-bold text-foreground">
            Registered Users ({filtered.length})
          </h2>
          <p className="text-xs text-muted">
            Full client support controls: edit details, reset password, promote admin, or remove accounts ·{" "}
            <strong className="text-foreground">{adminCount}</strong> Master{" "}
            {adminCount === 1 ? "Admin" : "Admins"}
          </p>
        </div>
        <button
          type="button"
          disabled={filtered.length === 0}
          onClick={handleExport}
          className="btn-secondary !h-9 !px-3.5 !text-xs disabled:opacity-50"
        >
          <Download className="h-3.5 w-3.5" />
          <span>Export CSV</span>
        </button>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-1.5">
          {ROLE_TABS.map((tab) => {
            let count = rows.length;
            if (tab === "admin") count = adminCount;
            if (tab === "member") count = rows.length - adminCount;
            let label = "All Users";
            if (tab === "admin") label = "Master Admins";
            if (tab === "member") label = "Business Users";
            return (
              <button
                key={tab}
                type="button"
                onClick={() => setRoleFilter(tab)}
                className={`rounded-full px-3 py-1.5 text-xs font-semibold transition-colors ${
                  roleFilter === tab
                    ? "bg-primary text-white"
                    : "bg-background text-muted hover:text-foreground"
                }`}
              >
                {label} <span className="ml-1 tabular-nums opacity-80">{count}</span>
              </button>
            );
          })}
        </div>

        <div className="relative w-full sm:w-64">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-muted" />
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search name, email, business..."
            className="input-field !py-1.5 !pl-8 !text-xs"
          />
        </div>
      </div>

      {feedback && (
        <output
          className={`flex items-center justify-between gap-2 rounded-xl border px-3.5 py-2 text-xs font-semibold ${
            feedback.ok
              ? "border-success/25 bg-success/10 text-success"
              : "border-danger/25 bg-danger/10 text-danger"
          }`}
        >
          <span>{feedback.text}</span>
          <button
            type="button"
            onClick={() => setFeedback(null)}
            className="text-[11px] font-bold underline underline-offset-2"
          >
            Dismiss
          </button>
        </output>
      )}

      {filtered.length === 0 ? (
        <div className="py-10 text-center">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-surface-subtle text-muted">
            <Users className="h-5 w-5" />
          </div>
          <p className="mt-3 text-sm font-semibold text-foreground">No matching users</p>
        </div>
      ) : (
        <div className="divide-y divide-border overflow-hidden rounded-xl border border-border">
          {filtered.map((user) => {
            const busy = updating && pendingId === user.id;
            return (
              <div
                key={user.id}
                className="flex flex-wrap items-center justify-between gap-3 bg-surface p-4 transition-colors hover:bg-background/50"
              >
                <div className="flex min-w-0 items-center gap-3">
                  <span
                    className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl text-xs font-extrabold ${
                      user.isPlatformAdmin
                        ? "border border-primary/20 bg-primary-soft text-primary"
                        : "border border-border bg-surface-subtle text-foreground"
                    }`}
                  >
                    {getInitials(user.fullName, user.email)}
                  </span>
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <p className="truncate text-sm font-bold text-foreground">
                        {user.fullName || user.email}
                      </p>
                      {user.isYou && (
                        <span className="rounded-full bg-primary-soft px-2 py-0.5 text-[10px] font-bold text-primary">
                          You
                        </span>
                      )}
                      {user.isPlatformAdmin && (
                        <span className="rounded-full border border-success/25 bg-success/10 px-2 py-0.5 text-[10px] font-bold text-success">
                          Master Admin
                        </span>
                      )}
                    </div>
                    <p className="truncate text-xs text-muted">
                      {user.email} · Joined{" "}
                      <span className="font-mono">{user.createdAt.slice(0, 10)}</span>
                    </p>
                    {user.organizations.length > 0 && (
                      <p className="mt-0.5 truncate text-[11px] font-medium text-foreground/80">
                        {user.organizations.join(", ")}
                      </p>
                    )}
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-1.5">
                  <button
                    type="button"
                    disabled={updating}
                    aria-label={`Edit ${user.email}`}
                    onClick={() => openModal({ type: "edit", user })}
                    className="inline-flex h-8 items-center gap-1 rounded-xl border border-border bg-surface px-2.5 text-xs font-semibold text-foreground transition-colors hover:bg-surface-subtle disabled:opacity-50"
                  >
                    <Pencil className="h-3 w-3" />
                    <span>Edit</span>
                  </button>

                  <button
                    type="button"
                    disabled={updating}
                    aria-label={`Change password for ${user.email}`}
                    onClick={() => openModal({ type: "password", user })}
                    className="inline-flex h-8 items-center gap-1 rounded-xl border border-border bg-surface px-2.5 text-xs font-semibold text-foreground transition-colors hover:border-primary/35 hover:text-primary disabled:opacity-50"
                  >
                    <KeyRound className="h-3 w-3" />
                    <span>Password</span>
                  </button>

                  {!user.isYou && (
                    <>
                      <button
                        type="button"
                        disabled={busy || updating}
                        onClick={() => toggleAdmin(user)}
                        className={`inline-flex h-8 shrink-0 items-center gap-1 rounded-xl border px-2.5 text-xs font-semibold transition-colors disabled:opacity-50 ${
                          user.isPlatformAdmin
                            ? "border-warning/35 bg-warning/10 text-foreground hover:bg-warning/20"
                            : "border-primary/25 bg-primary-soft text-primary hover:bg-primary/15"
                        }`}
                      >
                        {user.isPlatformAdmin ? (
                          <>
                            <ShieldOff className="h-3.5 w-3.5" />
                            <span>Remove Admin</span>
                          </>
                        ) : (
                          <>
                            <ShieldCheck className="h-3.5 w-3.5" />
                            <span>Make Admin</span>
                          </>
                        )}
                      </button>

                      <button
                        type="button"
                        disabled={busy || updating}
                        aria-label={`Delete ${user.email}`}
                        onClick={() => openModal({ type: "delete", user })}
                        className="inline-flex h-8 w-8 items-center justify-center rounded-xl border border-border bg-surface text-muted transition-colors hover:border-danger/35 hover:bg-danger/10 hover:text-danger disabled:opacity-50"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {activeModal?.type === "edit" && (
        <EditUserModal
          user={activeModal.user}
          saving={updating && pendingId === activeModal.user.id}
          error={modalError}
          onClose={closeModal}
          onSave={(values) => handleEditSave(activeModal.user, values)}
        />
      )}

      {activeModal?.type === "password" && (
        <ResetPasswordModal
          user={activeModal.user}
          saving={updating && pendingId === activeModal.user.id}
          error={modalError}
          onClose={closeModal}
          onSave={(pwd) => handlePasswordSave(activeModal.user, pwd)}
        />
      )}

      {activeModal?.type === "delete" && (
        <DeleteUserModal
          user={activeModal.user}
          saving={updating && pendingId === activeModal.user.id}
          error={modalError}
          onClose={closeModal}
          onConfirm={() => handleDeleteConfirm(activeModal.user)}
        />
      )}
    </div>
  );
}
