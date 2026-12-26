"use client";

import { useActionState, useMemo, useTransition } from "react";
import { Grid2x2, Plus, Users } from "lucide-react";
import { TABLE_STATES, type TableState } from "@/config/app";
import {
  createTableAction,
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

export function TablesManager({ tables }: { tables: LiveTableRow[] }) {
  const [state, formAction, pending] = useActionState(createTableAction, initialState);
  const [updating, startTransition] = useTransition();

  const summary = useMemo(() => {
    const map: Record<TableState, number> = {
      available: 0,
      occupied: 0,
      reserved: 0,
      cleaning: 0,
      disabled: 0,
    };
    for (const t of tables) {
      map[t.state] = (map[t.state] ?? 0) + 1;
    }
    return map;
  }, [tables]);

  return (
    <div className="space-y-6">
      {/* Status strip */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        {(["available", "occupied", "reserved", "cleaning"] as const).map((s) => (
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
      </div>

      {/* Add table form */}
      <form action={formAction} className="surface-panel rounded-2xl p-6 space-y-4">
        <div className="flex items-center gap-2.5">
          <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-primary-soft text-primary">
            <Plus className="h-4 w-4" />
          </span>
          <div>
            <h2 className="text-base font-bold text-foreground">Add Dining Table</h2>
            <p className="text-xs text-muted">Create tables for your active dining floor.</p>
          </div>
        </div>

        {state?.message && (
          <div
            role="alert"
            className={`rounded-xl border px-3.5 py-2.5 text-sm font-medium ${
              state.ok
                ? "border-success/25 bg-success/10 text-success"
                : "border-warning/30 bg-warning/10 text-foreground"
            }`}
          >
            {state.message}
          </div>
        )}

        <div className="grid gap-4 sm:grid-cols-4">
          <div>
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
          <div>
            <label htmlFor="tbl-label" className="block text-xs font-semibold text-foreground">
              Label <span className="font-normal text-muted">(optional)</span>
            </label>
            <input
              id="tbl-label"
              name="label"
              placeholder="Window Seat"
              className="input-field mt-1.5"
            />
          </div>
          <div>
            <label htmlFor="tbl-cap" className="block text-xs font-semibold text-foreground">
              Seats
            </label>
            <input
              id="tbl-cap"
              name="capacity"
              type="number"
              min="1"
              max="50"
              defaultValue="4"
              className="input-field mt-1.5 tabular-nums"
            />
          </div>
          <div className="flex items-end">
            <button type="submit" disabled={pending} className="btn-primary w-full">
              <Plus className="h-4 w-4" />
              {pending ? "Adding..." : "Add table"}
            </button>
          </div>
        </div>
      </form>

      {/* Floor grid */}
      <div className="surface-panel rounded-2xl p-6">
        <div className="flex items-center justify-between">
          <h2 className="text-base font-bold text-foreground">
            Floor Plan ({tables.length})
          </h2>
        </div>

        {tables.length === 0 ? (
          <div className="py-10 text-center">
            <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-surface-subtle text-muted">
              <Grid2x2 className="h-5 w-5" />
            </div>
            <p className="mt-3 text-sm font-semibold text-foreground">No tables added yet</p>
            <p className="mt-1 text-xs text-muted">Add your first dining table above.</p>
          </div>
        ) : (
          <div className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {tables.map((table) => {
              const meta = TABLE_STATE_META[table.state] ?? TABLE_STATE_META.available;
              return (
                <div
                  key={table.id}
                  className="overflow-hidden rounded-2xl border border-border bg-surface shadow-xs"
                >
                  <div className={`h-1 w-full ${STATE_BAR[table.state]}`} />
                  <div className="p-4 space-y-4">
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <h3 className="font-mono text-lg font-bold text-foreground">
                          {table.tableNumber}
                        </h3>
                        <p className="mt-0.5 flex items-center gap-1.5 text-xs text-muted">
                          <span>{table.label || "Standard table"}</span>
                          <span>·</span>
                          <span className="inline-flex items-center gap-1 tabular-nums">
                            <Users className="h-3 w-3" />
                            {table.capacity}
                          </span>
                        </p>
                      </div>
                      <span
                        className={`rounded-full border px-2.5 py-0.5 text-[11px] font-semibold ${meta.badgeClass}`}
                      >
                        {meta.label}
                      </span>
                    </div>

                    <select
                      aria-label={`Change state for ${table.tableNumber}`}
                      disabled={updating}
                      value={table.state}
                      onChange={(e) =>
                        startTransition(async () => {
                          await updateTableStateAction(table.id, e.target.value as TableState);
                        })
                      }
                      className="input-field !py-1.5 !text-xs font-medium"
                    >
                      {TABLE_STATES.map((s) => (
                        <option key={s} value={s}>
                          Set to {TABLE_STATE_META[s].label}
                        </option>
                      ))}
                    </select>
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
