"use client";

import { useActionState, useTransition } from "react";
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

export function TablesManager({ tables }: { tables: LiveTableRow[] }) {
  const [state, formAction, pending] = useActionState(createTableAction, initialState);
  const [updating, startTransition] = useTransition();

  return (
    <div className="space-y-6">
      <form action={formAction} className="glass-panel rounded-2xl p-6 space-y-4">
        <div>
          <h2 className="text-base font-semibold text-foreground">Add Dining Table</h2>
          <p className="mt-1 text-xs text-muted">
            Create real tables for your active outlet.
          </p>
        </div>

        {state?.message && (
          <div
            role="alert"
            className={`rounded-xl border px-3.5 py-2.5 text-sm ${
              state.ok
                ? "border-success/30 bg-success/10 text-success"
                : "border-warning/40 bg-warning/10 text-foreground"
            }`}
          >
            {state.message}
          </div>
        )}

        <div className="grid gap-4 sm:grid-cols-4">
          <div>
            <label htmlFor="tbl-num" className="block text-sm font-medium text-foreground">
              Table number
            </label>
            <input
              id="tbl-num"
              name="tableNumber"
              required
              placeholder="T-01"
              className="mt-1.5 w-full rounded-xl border border-border bg-white/80 px-3.5 py-2 text-sm outline-none focus:border-primary"
            />
          </div>
          <div>
            <label htmlFor="tbl-label" className="block text-sm font-medium text-foreground">
              Label (optional)
            </label>
            <input
              id="tbl-label"
              name="label"
              placeholder="Window Seat"
              className="mt-1.5 w-full rounded-xl border border-border bg-white/80 px-3.5 py-2 text-sm outline-none focus:border-primary"
            />
          </div>
          <div>
            <label htmlFor="tbl-cap" className="block text-sm font-medium text-foreground">
              Seats
            </label>
            <input
              id="tbl-cap"
              name="capacity"
              type="number"
              min="1"
              max="50"
              defaultValue="4"
              className="mt-1.5 w-full rounded-xl border border-border bg-white/80 px-3.5 py-2 text-sm outline-none focus:border-primary"
            />
          </div>
          <div className="flex items-end">
            <button
              type="submit"
              disabled={pending}
              className="w-full rounded-xl bg-primary px-5 py-2.5 text-sm font-semibold text-white hover:bg-primary-dark disabled:opacity-60 transition-colors"
            >
              {pending ? "Adding..." : "Add table"}
            </button>
          </div>
        </div>
      </form>

      <div className="glass-panel rounded-2xl p-6">
        <h2 className="text-base font-semibold text-foreground">Live Tables ({tables.length})</h2>
        {tables.length === 0 ? (
          <p className="mt-4 text-sm text-muted">No tables added yet.</p>
        ) : (
          <div className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {tables.map((table) => {
              const meta = TABLE_STATE_META[table.state] ?? TABLE_STATE_META.available;
              return (
                <div key={table.id} className="glass-card rounded-2xl p-4 space-y-3">
                  <div className="flex items-start justify-between">
                    <div>
                      <h3 className="text-base font-semibold text-foreground">
                        {table.tableNumber}
                      </h3>
                      <p className="text-xs text-muted">
                        {table.label || "Standard table"} · {table.capacity} seats
                      </p>
                    </div>
                    <span className={`rounded-full border px-2.5 py-0.5 text-[11px] font-semibold ${meta.badgeClass}`}>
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
                    className="w-full rounded-lg border border-border bg-white/80 px-2.5 py-1.5 text-xs font-medium text-foreground outline-none focus:border-primary"
                  >
                    {TABLE_STATES.map((s) => (
                      <option key={s} value={s}>
                        {TABLE_STATE_META[s].label}
                      </option>
                    ))}
                  </select>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
