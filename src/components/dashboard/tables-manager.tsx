"use client";

import { useActionState, useMemo, useRef, useState, useTransition } from "react";
import Link from "next/link";
import {
  Grid2x2,
  Pencil,
  Plus,
  QrCode,
  Search,
  Trash2,
  Users,
  X,
} from "lucide-react";
import type { TableState } from "@/config/app";
import {
  createTableAction,
  deleteTableAction,
  updateTableAction,
  updateTableStateAction,
  type TableActionResult,
} from "@/modules/tables/actions";
import { TABLE_STATE_META } from "@/modules/tables/types";

export interface LiveTableRow {
  id: string;
  tableNumber: string;
  label: string | null;
  capacity: number;
  state: TableState;
}

const initialState: TableActionResult | null = null;

const STATE_BAR: Record<TableState, string> = {
  available: "bg-emerald-600",
  occupied: "bg-amber-500",
  reserved: "bg-blue-600",
  cleaning: "bg-slate-400",
  disabled: "bg-red-500",
};

const QUICK_STATES = ["available", "occupied", "reserved", "cleaning"] as const;
const SEAT_PRESETS = [2, 4, 6, 8] as const;

export function TablesManager({ tables }: Readonly<{ tables: LiveTableRow[] }>) {
  const formRef = useRef<HTMLFormElement | null>(null);
  const [capacity, setCapacity] = useState("4");
  const [filter, setFilter] = useState<"all" | TableState>("all");
  const [query, setQuery] = useState("");
  const [editing, setEditing] = useState<LiveTableRow | null>(null);
  const [editError, setEditError] = useState<string | null>(null);
  const [savingEdit, setSavingEdit] = useState(false);
  const [feedback, setFeedback] = useState<{ ok: boolean; text: string } | null>(null);
  const [updating, startTransition] = useTransition();

  const [state, formAction, pending] = useActionState(
    async (prev: TableActionResult | null, formData: FormData) => {
      const res = await createTableAction(prev, formData);
      if (res.ok) {
        formRef.current?.reset();
        setCapacity("4");
      }
      return res;
    },
    initialState,
  );

  const summary = useMemo(() => {
    const map: Record<TableState, number> = {
      available: 0,
      occupied: 0,
      reserved: 0,
      cleaning: 0,
      disabled: 0,
    };
    let totalSeats = 0;
    for (const t of tables) {
      map[t.state] = (map[t.state] ?? 0) + 1;
      totalSeats += t.capacity;
    }
    return { ...map, totalSeats };
  }, [tables]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return tables.filter((t) => {
      if (filter !== "all" && t.state !== filter) return false;
      if (
        q &&
        !t.tableNumber.toLowerCase().includes(q) &&
        !(t.label ?? "").toLowerCase().includes(q)
      ) {
        return false;
      }
      return true;
    });
  }, [tables, filter, query]);

  const handleEditSave = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!editing) return;
    setSavingEdit(true);
    setEditError(null);
    try {
      const res = await updateTableAction(editing.id, new FormData(event.currentTarget));
      if (!res.ok) {
        setEditError(res.message);
        return;
      }
      setFeedback({ ok: true, text: res.message });
      setEditing(null);
    } finally {
      setSavingEdit(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* KPI strip */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-5">
        {QUICK_STATES.map((s) => (
          <div key={s} className="surface-card flex items-center justify-between rounded-2xl p-4">
            <div>
              <p className="text-[11px] font-semibold uppercase tracking-wider text-muted">
                {TABLE_STATE_META[s].label}
              </p>
              <p className="mt-1 text-2xl font-extrabold text-foreground tabular-nums">
                {summary[s]}
              </p>
            </div>
            <span className={`h-3 w-3 rounded-full ${STATE_BAR[s]}`} />
          </div>
        ))}
        <div className="surface-card col-span-2 flex items-center justify-between rounded-2xl p-4 sm:col-span-1">
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-wider text-primary">
              Total Seats
            </p>
            <p className="mt-1 text-2xl font-extrabold text-foreground tabular-nums">
              {summary.totalSeats}
            </p>
          </div>
          <Users className="h-4 w-4 text-primary" />
        </div>
      </div>

      {/* Add table form */}
      <form ref={formRef} action={formAction} className="surface-panel rounded-2xl p-5 sm:p-6 space-y-4">
        <div className="flex items-center gap-2.5">
          <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-primary-soft text-primary">
            <Plus className="h-4 w-4" />
          </span>
          <div>
            <h2 className="text-base font-bold text-foreground">Add Dining Table</h2>
            <p className="text-xs text-muted">Create tables and generate matching QR cards in one tap.</p>
          </div>
        </div>

        {state?.message && (
          <output
            className={`block rounded-xl border px-3.5 py-2.5 text-sm font-medium ${
              state.ok
                ? "border-success/25 bg-success/10 text-success"
                : "border-warning/30 bg-warning/10 text-foreground"
            }`}
          >
            {state.message}
          </output>
        )}

        <div className="grid gap-4 sm:grid-cols-12">
          <div className="sm:col-span-3">
            <label htmlFor="tbl-num" className="block text-xs font-semibold text-foreground">
              Table number
            </label>
            <input
              id="tbl-num"
              name="tableNumber"
              required
              placeholder="T-01"
              className="input-field mt-1.5 font-mono"
            />
          </div>
          <div className="sm:col-span-4">
            <label htmlFor="tbl-label" className="block text-xs font-semibold text-foreground">
              Area / label <span className="font-normal text-muted">(optional)</span>
            </label>
            <input
              id="tbl-label"
              name="label"
              placeholder="Window, Rooftop, AC Hall"
              className="input-field mt-1.5"
            />
          </div>
          <div className="sm:col-span-3">
            <label htmlFor="tbl-cap" className="block text-xs font-semibold text-foreground">
              Seats
            </label>
            <div className="mt-1.5 flex items-center gap-1.5">
              <div className="flex gap-1">
                {SEAT_PRESETS.map((n) => (
                  <button
                    key={n}
                    type="button"
                    onClick={() => setCapacity(String(n))}
                    className={`h-10 rounded-xl border px-2.5 text-xs font-semibold tabular-nums transition-colors ${
                      Number(capacity) === n
                        ? "border-foreground bg-foreground text-white"
                        : "border-border bg-surface text-muted hover:text-foreground"
                    }`}
                  >
                    {n}
                  </button>
                ))}
              </div>
              <input
                id="tbl-cap"
                name="capacity"
                type="number"
                min="1"
                max="50"
                value={capacity}
                onChange={(e) => setCapacity(e.target.value)}
                className="input-field !h-10 min-w-0 flex-1 text-center tabular-nums"
              />
            </div>
          </div>
          <div className="flex items-end sm:col-span-2">
            <button type="submit" disabled={pending} className="btn-primary h-10 w-full">
              <Plus className="h-4 w-4" />
              {pending ? "Adding..." : "Add"}
            </button>
          </div>
        </div>
      </form>

      {/* Floor grid */}
      <div className="surface-panel rounded-2xl p-5 sm:p-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-1.5">
            {(["all", ...QUICK_STATES] as const).map((tab) => {
              const active = filter === tab;
              const label = tab === "all" ? "All" : TABLE_STATE_META[tab].label;
              return (
                <button
                  key={tab}
                  type="button"
                  onClick={() => setFilter(tab)}
                  className={`rounded-full px-3.5 py-1.5 text-xs font-semibold transition-colors ${
                    active
                      ? "bg-primary text-white"
                      : "bg-background text-muted hover:text-foreground"
                  }`}
                >
                  {label}
                </button>
              );
            })}
          </div>
          <div className="relative w-full sm:w-56">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-muted" />
            <input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search tables..."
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
          <div className="py-10 text-center">
            <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-surface-subtle text-muted">
              <Grid2x2 className="h-5 w-5" />
            </div>
            <p className="mt-3 text-sm font-semibold text-foreground">
              {tables.length === 0 ? "No tables added yet" : "No matching tables"}
            </p>
            <p className="mt-1 text-xs text-muted">Add your first dining table above.</p>
          </div>
        ) : (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {filtered.map((table) => {
              const meta = TABLE_STATE_META[table.state] ?? TABLE_STATE_META.available;
              const qrHref = `/dashboard/qr?type=table&label=${encodeURIComponent(
                table.label ? `${table.tableNumber} · ${table.label}` : `Table ${table.tableNumber}`,
              )}`;
              return (
                <div
                  key={table.id}
                  className="overflow-hidden rounded-2xl border border-border bg-surface shadow-xs"
                >
                  <div className={`h-1.5 w-full ${STATE_BAR[table.state]}`} />
                  <div className="p-4 space-y-3.5">
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <h3 className="font-mono text-lg font-extrabold text-foreground">
                          {table.tableNumber}
                        </h3>
                        <p className="mt-0.5 flex items-center gap-1.5 text-xs text-muted">
                          <span className="truncate">{table.label || "Standard table"}</span>
                          <span>·</span>
                          <span className="inline-flex shrink-0 items-center gap-1 tabular-nums">
                            <Users className="h-3 w-3" />
                            {table.capacity}
                          </span>
                        </p>
                      </div>
                      <span
                        className={`shrink-0 rounded-full border px-2.5 py-0.5 text-[11px] font-semibold ${meta.badgeClass}`}
                      >
                        {meta.label}
                      </span>
                    </div>

                    {/* One-tap status buttons */}
                    <div className="grid grid-cols-2 gap-1.5">
                      {QUICK_STATES.map((s) => {
                        const isCurr = table.state === s;
                        return (
                          <button
                            key={s}
                            type="button"
                            disabled={updating || isCurr}
                            onClick={() =>
                              startTransition(async () => {
                                const res = await updateTableStateAction(table.id, s);
                                setFeedback({ ok: res.ok, text: res.message });
                              })
                            }
                            className={`rounded-lg border px-2 py-1.5 text-[11px] font-semibold transition-colors ${
                              isCurr
                                ? "border-foreground bg-foreground text-white"
                                : "border-border bg-background/60 text-muted hover:text-foreground"
                            }`}
                          >
                            {TABLE_STATE_META[s].label}
                          </button>
                        );
                      })}
                    </div>

                    <div className="flex items-center gap-2 border-t border-border/70 pt-3">
                      <Link
                        href={qrHref}
                        className="flex flex-1 items-center justify-center gap-1.5 rounded-xl border border-primary/25 bg-primary-soft py-1.5 text-xs font-semibold text-primary hover:bg-primary hover:text-white transition-colors"
                      >
                        <QrCode className="h-3.5 w-3.5" />
                        Create QR
                      </Link>
                      <button
                        type="button"
                        aria-label={`Edit ${table.tableNumber}`}
                        onClick={() => {
                          setEditError(null);
                          setEditing(table);
                        }}
                        className="inline-flex h-8 w-8 items-center justify-center rounded-xl border border-border bg-surface text-muted hover:text-foreground transition-colors"
                      >
                        <Pencil className="h-3.5 w-3.5" />
                      </button>
                      <button
                        type="button"
                        aria-label={`Delete ${table.tableNumber}`}
                        disabled={updating}
                        onClick={() =>
                          startTransition(async () => {
                            const res = await deleteTableAction(table.id);
                            setFeedback({ ok: res.ok, text: res.message });
                          })
                        }
                        className="inline-flex h-8 w-8 items-center justify-center rounded-xl border border-border bg-surface text-muted hover:border-danger/35 hover:text-danger transition-colors"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Edit Table Modal */}
      {editing && (
        <dialog
          open
          aria-modal="true"
          aria-label={`Edit ${editing.tableNumber}`}
          className="fixed inset-0 z-50 m-0 flex h-full w-full max-w-none items-center justify-center border-0 bg-black/45 p-4 backdrop-blur-[2px]"
        >
          <form
            onSubmit={handleEditSave}
            className="w-full max-w-md rounded-2xl border border-border bg-surface p-5 shadow-2xl space-y-4"
          >
            <div className="flex items-center justify-between border-b border-border pb-3">
              <h2 className="text-base font-bold text-foreground">Edit {editing.tableNumber}</h2>
              <button
                type="button"
                aria-label="Close edit dialog"
                onClick={() => setEditing(null)}
                className="inline-flex h-9 w-9 items-center justify-center rounded-xl border border-border text-foreground"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {editError && (
              <p role="alert" className="rounded-xl border border-danger/25 bg-danger/10 px-3 py-2 text-xs font-semibold text-danger">
                {editError}
              </p>
            )}

            <div>
              <label htmlFor="edit-tbl-num" className="block text-xs font-semibold text-foreground">
                Table number
              </label>
              <input
                id="edit-tbl-num"
                name="tableNumber"
                required
                defaultValue={editing.tableNumber}
                className="input-field mt-1.5 font-mono"
              />
            </div>
            <div>
              <label htmlFor="edit-tbl-label" className="block text-xs font-semibold text-foreground">
                Area / label
              </label>
              <input
                id="edit-tbl-label"
                name="label"
                defaultValue={editing.label ?? ""}
                className="input-field mt-1.5"
              />
            </div>
            <div>
              <label htmlFor="edit-tbl-cap" className="block text-xs font-semibold text-foreground">
                Seats
              </label>
              <input
                id="edit-tbl-cap"
                name="capacity"
                type="number"
                min="1"
                max="50"
                required
                defaultValue={editing.capacity}
                className="input-field mt-1.5 tabular-nums"
              />
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <button type="button" onClick={() => setEditing(null)} className="btn-secondary">
                Cancel
              </button>
              <button type="submit" disabled={savingEdit} className="btn-primary">
                {savingEdit ? "Saving..." : "Save changes"}
              </button>
            </div>
          </form>
        </dialog>
      )}
    </div>
  );
}
