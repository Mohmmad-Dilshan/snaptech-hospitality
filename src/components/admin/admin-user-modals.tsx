"use client";

import { useState } from "react";
import { Check, Copy, Eye, EyeOff, KeyRound, Loader2, Trash2, X } from "lucide-react";
import type { AdminUserRow } from "@/components/admin/admin-users-view";

function generateStrongPassword(): string {
  const alphabet = "ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnpqrstuvwxyz23456789!@#$%&*";
  const bytes = new Uint8Array(12);
  globalThis.crypto.getRandomValues(bytes);
  return Array.from(bytes, (b) => alphabet[b % alphabet.length]).join("");
}

function ModalShell({
  title,
  subtitle,
  onClose,
  children,
}: Readonly<{
  title: string;
  subtitle: string;
  onClose: () => void;
  children: React.ReactNode;
}>) {
  return (
    <dialog
      open
      aria-modal="true"
      aria-label={title}
      className="fixed inset-0 z-50 m-0 flex h-full w-full max-w-none items-center justify-center border-0 bg-black/45 p-4 backdrop-blur-[2px]"
    >
      <div className="w-full max-w-md space-y-4 rounded-2xl border border-border bg-surface p-5 sm:p-6 shadow-2xl">
        <div className="flex items-start justify-between gap-3 border-b border-border pb-3">
          <div className="min-w-0">
            <h3 className="text-base font-bold text-foreground">{title}</h3>
            <p className="truncate text-xs text-muted">{subtitle}</p>
          </div>
          <button
            type="button"
            aria-label="Close modal"
            onClick={onClose}
            className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-xl border border-border text-muted hover:bg-surface-subtle hover:text-foreground"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
        {children}
      </div>
    </dialog>
  );
}

export function EditUserModal({
  user,
  saving,
  error,
  onClose,
  onSave,
}: Readonly<{
  user: AdminUserRow;
  saving: boolean;
  error: string | null;
  onClose: () => void;
  onSave: (values: { fullName: string; email: string }) => void;
}>) {
  const [fullName, setFullName] = useState(user.fullName ?? "");
  const [email, setEmail] = useState(user.email);

  const handleSubmit = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    onSave({ fullName: fullName.trim(), email: email.trim().toLowerCase() });
  };

  return (
    <ModalShell
      title="Edit User Account"
      subtitle={user.email}
      onClose={onClose}
    >
      {error && (
        <output className="block rounded-xl border border-danger/25 bg-danger/10 px-3.5 py-2 text-xs font-semibold text-danger">
          {error}
        </output>
      )}
      <form onSubmit={handleSubmit} className="space-y-4">
        <label className="block space-y-1.5 text-xs font-semibold text-foreground">
          <span>Full Name</span>
          <input
            required
            minLength={2}
            maxLength={80}
            value={fullName}
            onChange={(e) => setFullName(e.target.value)}
            placeholder="Client full name"
            className="input-field"
          />
        </label>
        <label className="block space-y-1.5 text-xs font-semibold text-foreground">
          <span>Login Email</span>
          <input
            required
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="name@example.com"
            className="input-field"
          />
          <span className="block text-[11px] font-normal text-muted">
            Email updates immediately in Auth and auto-confirms so the client can sign in.
          </span>
        </label>
        <div className="flex justify-end gap-2 pt-1">
          <button type="button" onClick={onClose} className="btn-secondary !h-9 !px-4 !text-xs">
            Cancel
          </button>
          <button type="submit" disabled={saving} className="btn-primary !h-9 !px-4 !text-xs">
            {saving && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
            Save Changes
          </button>
        </div>
      </form>
    </ModalShell>
  );
}

export function ResetPasswordModal({
  user,
  saving,
  error,
  onClose,
  onSave,
}: Readonly<{
  user: AdminUserRow;
  saving: boolean;
  error: string | null;
  onClose: () => void;
  onSave: (newPassword: string) => void;
}>) {
  const [password, setPassword] = useState("");
  const [visible, setVisible] = useState(true);
  const [copied, setCopied] = useState(false);

  const handleGenerate = () => {
    setPassword(generateStrongPassword());
    setVisible(true);
    setCopied(false);
  };

  const handleCopy = async () => {
    if (!password) return;
    try {
      await navigator.clipboard.writeText(password);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      // Ignore clipboard permission errors
    }
  };

  const handleSubmit = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    onSave(password);
  };

  return (
    <ModalShell
      title="Set New Password"
      subtitle={`${user.fullName || user.email} · ${user.email}`}
      onClose={onClose}
    >
      {error && (
        <output className="block rounded-xl border border-danger/25 bg-danger/10 px-3.5 py-2 text-xs font-semibold text-danger">
          {error}
        </output>
      )}
      <form onSubmit={handleSubmit} className="space-y-4">
        <div className="space-y-1.5">
          <div className="flex items-center justify-between gap-2">
            <label
              htmlFor="admin-new-password"
              className="text-xs font-semibold text-foreground"
            >
              New Password (min 8 characters)
            </label>
            <button
              type="button"
              onClick={handleGenerate}
              className="text-[11px] font-bold text-primary hover:underline"
            >
              Generate Strong
            </button>
          </div>
          <div className="flex items-center gap-1.5">
            <input
              id="admin-new-password"
              required
              minLength={8}
              maxLength={128}
              type={visible ? "text" : "password"}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Enter or generate password"
              className="input-field min-w-0 flex-1 font-mono !text-xs"
            />
            <button
              type="button"
              aria-label={visible ? "Hide password" : "Show password"}
              onClick={() => setVisible((v) => !v)}
              className="inline-flex h-[42px] w-10 shrink-0 items-center justify-center rounded-xl border border-border bg-surface text-muted hover:text-foreground"
            >
              {visible ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
            </button>
            <button
              type="button"
              disabled={!password}
              aria-label="Copy password"
              onClick={() => void handleCopy()}
              className="inline-flex h-[42px] w-10 shrink-0 items-center justify-center rounded-xl border border-border bg-surface text-muted hover:text-foreground disabled:opacity-40"
            >
              {copied ? <Check className="h-4 w-4 text-success" /> : <Copy className="h-4 w-4" />}
            </button>
          </div>
          <p className="text-[11px] text-muted">
            Password updates instantly. We never store or log the password in Audit Logs.
          </p>
        </div>

        <div className="flex justify-end gap-2 pt-1">
          <button type="button" onClick={onClose} className="btn-secondary !h-9 !px-4 !text-xs">
            Cancel
          </button>
          <button type="submit" disabled={saving} className="btn-primary !h-9 !px-4 !text-xs">
            {saving ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <KeyRound className="h-3.5 w-3.5" />}
            Update Password
          </button>
        </div>
      </form>
    </ModalShell>
  );
}

export function DeleteUserModal({
  user,
  saving,
  error,
  onClose,
  onConfirm,
}: Readonly<{
  user: AdminUserRow;
  saving: boolean;
  error: string | null;
  onClose: () => void;
  onConfirm: () => void;
}>) {
  return (
    <ModalShell
      title="Delete User Account?"
      subtitle={user.email}
      onClose={onClose}
    >
      {error && (
        <output className="block rounded-xl border border-danger/25 bg-danger/10 px-3.5 py-2 text-xs font-semibold text-danger">
          {error}
        </output>
      )}
      <div className="space-y-2 rounded-xl border border-danger/20 bg-danger/[0.04] p-3.5 text-xs text-foreground">
        <p className="font-bold text-danger">
          This permanently removes login access for {user.fullName || user.email}.
        </p>
        <p className="text-muted">
          Business menus, QR codes, and historical orders are safely preserved. Only their user
          account and organization membership are removed.
        </p>
      </div>
      <div className="flex justify-end gap-2 pt-1">
        <button type="button" onClick={onClose} className="btn-secondary !h-9 !px-4 !text-xs">
          Cancel
        </button>
        <button
          type="button"
          disabled={saving}
          onClick={onConfirm}
          className="inline-flex h-9 items-center gap-1.5 rounded-xl bg-danger px-4 text-xs font-bold text-white hover:opacity-90 disabled:opacity-50"
        >
          {saving ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Trash2 className="h-3.5 w-3.5" />}
          Delete Permanently
        </button>
      </div>
    </ModalShell>
  );
}
