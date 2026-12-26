"use client";

import { useMemo, useState, useTransition } from "react";
import {
  BedDouble,
  BookOpen,
  Check,
  ConciergeBell,
  MessageSquare,
  Pencil,
  QrCode,
  Search,
  Store,
  Trash2,
  UtensilsCrossed,
  Wifi,
  X,
} from "lucide-react";
import {
  deleteQrAction,
  renameQrAction,
  setQrStatusAction,
} from "@/modules/qr/actions";

export interface SavedQrRow {
  id: string;
  label: string;
  resourceType: string;
  status: string;
  createdAt?: string;
}

const TYPE_ICON: Record<string, typeof QrCode> = {
  table: UtensilsCrossed,
  room: BedDouble,
  counter: Store,
  reception: ConciergeBell,
  menu: BookOpen,
  wifi: Wifi,
  feedback: MessageSquare,
};

const FILTER_TABS = ["all", "active", "revoked"] as const;

export function SavedQrTable({ rows }: Readonly<{ rows: SavedQrRow[] }>) {
  const [query, setQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState<(typeof FILTER_TABS)[number]>("all");
  const [editingId, setEditingId] = useState<string | null>(null);
  const [draftLabel, setDraftLabel] = useState("");
  const [feedback, setFeedback] = useState<{ ok: boolean; text: string } | null>(null);
  const [updating, startTransition] = useTransition();

  const counts = useMemo(() => {
    const active = rows.filter((r) => r.status === "active").length;
    const revoked = rows.length - active;
    return { all: rows.length, active, revoked };
  }, [rows]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return rows.filter((r) => {
      if (statusFilter !== "all" && r.status !== statusFilter) return false;
      if (
        q &&
        !r.label.toLowerCase().includes(q) &&
        !r.resourceType.toLowerCase().includes(q)
      ) {
        return false;
      }
      return true;
    });
  }, [rows, query, statusFilter]);

  const saveRename = (id: string) => {
    startTransition(async () => {
      const res = await renameQrAction(id, draftLabel);
      setFeedback({ ok: res.ok, text: res.message });
      if (res.ok) setEditingId(null);
    });
  };

  return (
    <div className="space-y-4">
      {/* KPI strip */}
      <div className="grid grid-cols-3 gap-3 sm:gap-4">
        <div className="surface-card rounded-2xl p-4">
          <p className="text-[11px] font-semibold uppercase tracking-wider text-muted">Total QRs</p>
          <p className="mt-1 text-2xl font-extrabold text-foreground tabular-nums">{counts.all}</p>
        </div>
        <div className="surface-card rounded-2xl p-4">
          <p className="text-[11px] font-semibold uppercase tracking-wider text-success">Active</p>
          <p className="mt-1 text-2xl font-extrabold text-foreground tabular-nums">{counts.active}</p>
        </div>
        <div className="surface-card rounded-2xl p-4">
          <p className="text-[11px] font-semibold uppercase tracking-wider text-danger">Revoked</p>
          <p className="mt-1 text-2xl font-extrabold text-foreground tabular-nums">{counts.revoked}</p>
        </div>
      </div>

      <div className="surface-panel rounded-2xl p-5 sm:p-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-1.5">
            {FILTER_TABS.map((tab) => {
              const active = statusFilter === tab;
              return (
                <button
                  key={tab}
                  type="button"
                  onClick={() => setStatusFilter(tab)}
                  className={`rounded-full px-3.5 py-1.5 text-xs font-semibold capitalize transition-colors ${
                    active
                      ? "bg-primary text-white"
                      : "bg-background text-muted hover:text-foreground"
                  }`}
                >
                  {tab} <span className="ml-1 tabular-nums opacity-75">{counts[tab]}</span>
                </button>
              );
            })}
          </div>

          <div className="relative w-full sm:w-56">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-muted" />
            <input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search QR codes..."
              className="input-field !py-1.5 !pl-8 !text-xs"
            />
          </div>
        </div>

        {feedback && (
          <output
            className={`block rounded-xl border px-3.5 py-2 text-xs font-semibold ${
              feedback.ok
                ? "border-success/25 bg-success/10 text-success"
                : "border-danger/25 bg-danger/10 text-danger"
            }`}
          >
            {feedback.text}
          </output>
        )}

        {filtered.length === 0 ? (
          <p className="py-8 text-center text-sm text-muted">No matching QR codes found.</p>
        ) : (
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {filtered.map((qr) => {
              const isActive = qr.status === "active";
              const isEditing = editingId === qr.id;
              const Icon = TYPE_ICON[qr.resourceType] ?? QrCode;

              return (
                <div
                  key={qr.id}
                  className="flex flex-col justify-between gap-3 rounded-2xl border border-border bg-background/50 p-4 transition-colors hover:border-border-strong hover:bg-surface"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex min-w-0 items-center gap-3">
                      <span
                        className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${
                          isActive ? "bg-primary-soft text-primary" : "bg-surface-subtle text-muted"
                        }`}
                      >
                        <Icon className="h-4 w-4" />
                      </span>
                      <div className="min-w-0">
                        {isEditing ? (
                          <div className="flex items-center gap-1.5">
                            <input
                              value={draftLabel}
                              onChange={(e) => setDraftLabel(e.target.value)}
                              className="input-field !py-1 !px-2 !text-xs"
                              autoFocus
                            />
                            <button
                              type="button"
                              disabled={updating}
                              onClick={() => saveRename(qr.id)}
                              aria-label="Save name"
                              className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-primary text-white"
                            >
                              <Check className="h-3.5 w-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() => setEditingId(null)}
                              aria-label="Cancel rename"
                              className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-lg border border-border bg-surface text-muted"
                            >
                              <X className="h-3.5 w-3.5" />
                            </button>
                          </div>
                        ) : (
                          <h3 className="truncate text-sm font-bold text-foreground">{qr.label}</h3>
                        )}
                        <p className="mt-0.5 text-[11px] capitalize text-muted">
                          {qr.resourceType}
                          {qr.createdAt ? ` · ${qr.createdAt.slice(0, 10)}` : ""}
                        </p>
                      </div>
                    </div>

                    <span
                      className={`shrink-0 rounded-full border px-2 py-0.5 text-[10px] font-bold capitalize ${
                        isActive
                          ? "border-success/25 bg-success/10 text-success"
                          : "border-danger/25 bg-danger/10 text-danger"
                      }`}
                    >
                      {qr.status}
                    </span>
                  </div>

                  <div className="flex items-center gap-2 border-t border-border/70 pt-3">
                    <button
                      type="button"
                      disabled={updating}
                      onClick={() =>
                        startTransition(async () => {
                          const res = await setQrStatusAction(qr.id, isActive ? "revoked" : "active");
                          setFeedback({ ok: res.ok, text: res.message });
                        })
                      }
                      className={`flex-1 rounded-xl border py-1.5 text-xs font-semibold transition-colors disabled:opacity-50 ${
                        isActive
                          ? "border-danger/25 bg-danger/10 text-danger hover:bg-danger/20"
                          : "border-success/25 bg-success/10 text-success hover:bg-success/20"
                      }`}
                    >
                      {isActive ? "Revoke" : "Reactivate"}
                    </button>
                    <button
                      type="button"
                      aria-label={`Rename ${qr.label}`}
                      onClick={() => {
                        setEditingId(qr.id);
                        setDraftLabel(qr.label);
                      }}
                      className="inline-flex h-8 w-8 items-center justify-center rounded-xl border border-border bg-surface text-muted hover:text-foreground transition-colors"
                    >
                      <Pencil className="h-3.5 w-3.5" />
                    </button>
                    <button
                      type="button"
                      aria-label={`Delete ${qr.label}`}
                      disabled={updating}
                      onClick={() =>
                        startTransition(async () => {
                          const res = await deleteQrAction(qr.id);
                          setFeedback({ ok: res.ok, text: res.message });
                        })
                      }
                      className="inline-flex h-8 w-8 items-center justify-center rounded-xl border border-border bg-surface text-muted hover:border-danger/35 hover:text-danger transition-colors"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
