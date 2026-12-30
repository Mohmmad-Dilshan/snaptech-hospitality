"use client";

import { useEffect } from "react";
import { Loader2, Trash2, X } from "lucide-react";

type ModalWidth = "sm" | "md" | "lg" | "2xl";

const MAX_WIDTH_CLASS: Record<ModalWidth, string> = {
  sm: "max-w-sm",
  md: "max-w-md",
  lg: "max-w-lg",
  "2xl": "max-w-2xl",
};

export function AppModal({
  open,
  title,
  subtitle,
  onClose,
  maxWidth = "md",
  children,
}: Readonly<{
  open: boolean;
  title: string;
  subtitle?: string;
  onClose: () => void;
  maxWidth?: ModalWidth;
  children: React.ReactNode;
}>) {
  useEffect(() => {
    if (!open) return;
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        onClose();
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [open, onClose]);

  if (!open) return null;

  return (
    <dialog
      open
      aria-modal="true"
      aria-label={title}
      className="fixed inset-0 z-50 m-0 flex h-full w-full max-w-none items-end justify-center border-0 bg-black/50 p-0 backdrop-blur-[2px] sm:items-center sm:p-4"
    >
      <div
        className={`flex max-h-[92dvh] w-full flex-col overflow-hidden rounded-t-3xl border border-border bg-surface text-foreground shadow-2xl sm:rounded-2xl ${MAX_WIDTH_CLASS[maxWidth]}`}
      >
        <div className="flex shrink-0 items-start justify-between gap-3 border-b border-border px-5 py-4">
          <div className="min-w-0">
            <h2 className="truncate text-base font-bold text-foreground">{title}</h2>
            {subtitle && (
              <p className="mt-0.5 text-xs text-muted">{subtitle}</p>
            )}
          </div>
          <button
            type="button"
            aria-label={`Close ${title}`}
            onClick={onClose}
            className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-xl border border-border bg-surface text-muted transition-colors hover:bg-surface-subtle hover:text-foreground"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="overflow-y-auto px-5 py-4">{children}</div>
      </div>
    </dialog>
  );
}

export function ConfirmDeleteModal({
  open,
  title,
  itemName,
  description,
  confirmLabel = "Delete",
  busy = false,
  onCancel,
  onConfirm,
}: Readonly<{
  open: boolean;
  title: string;
  itemName: string;
  description: string;
  confirmLabel?: string;
  busy?: boolean;
  onCancel: () => void;
  onConfirm: () => void;
}>) {
  return (
    <AppModal open={open} title={title} onClose={onCancel} maxWidth="sm">
      <div className="space-y-4">
        <div className="flex items-start gap-3">
          <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-danger/10 text-danger">
            <Trash2 className="h-5 w-5" />
          </span>
          <div className="min-w-0 space-y-1">
            <p className="break-words text-sm font-bold text-foreground">{itemName}</p>
            <p className="text-xs leading-relaxed text-muted">{description}</p>
          </div>
        </div>

        <div className="flex items-center justify-end gap-2 border-t border-border pt-3.5">
          <button
            type="button"
            disabled={busy}
            onClick={onCancel}
            className="btn-secondary !h-9 !px-4 !text-xs disabled:opacity-50"
          >
            Cancel
          </button>
          <button
            type="button"
            disabled={busy}
            onClick={onConfirm}
            className="inline-flex h-9 items-center justify-center gap-1.5 rounded-xl bg-danger px-4 text-xs font-bold text-white transition-opacity hover:opacity-90 disabled:opacity-50"
          >
            {busy ? (
              <Loader2 className="h-3.5 w-3.5 animate-spin" />
            ) : (
              <Trash2 className="h-3.5 w-3.5" />
            )}
            <span>{confirmLabel}</span>
          </button>
        </div>
      </div>
    </AppModal>
  );
}
