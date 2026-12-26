"use client";

import { useMemo, useState, useTransition } from "react";
import { Search } from "lucide-react";
import { setQrStatusAction } from "@/modules/qr/actions";

export interface SavedQrRow {
  id: string;
  label: string;
  resourceType: string;
  status: string;
}

export function SavedQrTable({ rows }: { rows: SavedQrRow[] }) {
  const [query, setQuery] = useState("");
  const [updating, startTransition] = useTransition();

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return rows;
    return rows.filter(
      (r) =>
        r.label.toLowerCase().includes(q) ||
        r.resourceType.toLowerCase().includes(q) ||
        r.status.toLowerCase().includes(q),
    );
  }, [rows, query]);

  return (
    <div className="surface-panel rounded-2xl p-6 space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="text-base font-bold text-foreground">
          Saved QR Codes ({rows.length})
        </h2>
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

      {filtered.length === 0 ? (
        <p className="py-6 text-center text-sm text-muted">No matching QR codes.</p>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-border text-[11px] font-semibold uppercase tracking-wider text-muted">
              <tr>
                <th className="py-2.5 pr-4">Label</th>
                <th className="py-2.5 pr-4">Type</th>
                <th className="py-2.5 pr-4">Status</th>
                <th className="py-2.5 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {filtered.map((qr) => {
                const isActive = qr.status === "active";
                return (
                  <tr key={qr.id} className="hover:bg-background/60 transition-colors">
                    <td className="py-3 pr-4 font-semibold text-foreground">{qr.label}</td>
                    <td className="py-3 pr-4 capitalize text-muted">{qr.resourceType}</td>
                    <td className="py-3 pr-4">
                      <span
                        className={`rounded-full border px-2.5 py-0.5 text-[11px] font-semibold capitalize ${
                          isActive
                            ? "border-success/25 bg-success/10 text-success"
                            : "border-danger/25 bg-danger/10 text-danger"
                        }`}
                      >
                        {qr.status}
                      </span>
                    </td>
                    <td className="py-3 text-right">
                      <button
                        type="button"
                        disabled={updating}
                        onClick={() =>
                          startTransition(async () => {
                            await setQrStatusAction(qr.id, isActive ? "revoked" : "active");
                          })
                        }
                        className={`rounded-xl border px-3 py-1 text-xs font-semibold transition-colors disabled:opacity-50 ${
                          isActive
                            ? "border-danger/25 bg-danger/10 text-danger hover:bg-danger/20"
                            : "border-success/25 bg-success/10 text-success hover:bg-success/20"
                        }`}
                      >
                        {isActive ? "Revoke" : "Reactivate"}
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
