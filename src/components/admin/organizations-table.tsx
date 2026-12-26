"use client";

import { useMemo, useState, useTransition } from "react";
import { Search } from "lucide-react";
import { setOrganizationStatusAction } from "@/modules/admin/actions";

export interface AdminOrgRow {
  id: string;
  name: string;
  slug: string;
  businessType: string;
  status: string;
  createdAt: string;
}

export function OrganizationsTable({ rows }: { rows: AdminOrgRow[] }) {
  const [query, setQuery] = useState("");
  const [updating, startTransition] = useTransition();

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return rows;
    return rows.filter(
      (r) =>
        r.name.toLowerCase().includes(q) ||
        r.businessType.toLowerCase().includes(q) ||
        r.slug.toLowerCase().includes(q),
    );
  }, [rows, query]);

  return (
    <div className="glass-panel rounded-3xl p-6 space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="text-base font-semibold text-foreground">
          Registered Organizations ({rows.length})
        </h2>
        <div className="relative w-full sm:w-64">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" />
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search businesses..."
            className="w-full rounded-full border border-border bg-white/85 py-1.5 pl-9 pr-3 text-xs outline-none focus:border-primary"
          />
        </div>
      </div>

      {filtered.length === 0 ? (
        <p className="py-6 text-center text-sm text-muted">No matching organizations found.</p>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-border/70 text-xs uppercase text-muted">
              <tr>
                <th className="py-2.5 pr-4">Business</th>
                <th className="py-2.5 pr-4">Type</th>
                <th className="py-2.5 pr-4">Status</th>
                <th className="py-2.5 pr-4">Joined</th>
                <th className="py-2.5 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border/60">
              {filtered.map((org) => {
                const isSuspended = org.status === "suspended";
                return (
                  <tr key={org.id}>
                    <td className="py-3 pr-4">
                      <div className="font-semibold text-foreground">{org.name}</div>
                      <div className="text-xs text-muted">{org.slug}</div>
                    </td>
                    <td className="py-3 pr-4 capitalize text-muted">
                      {org.businessType.replace("_", " ")}
                    </td>
                    <td className="py-3 pr-4">
                      <span
                        className={`rounded-full border px-2.5 py-0.5 text-xs font-semibold capitalize ${
                          isSuspended
                            ? "border-danger/30 bg-danger/10 text-danger"
                            : "border-success/30 bg-success/10 text-success"
                        }`}
                      >
                        {org.status}
                      </span>
                    </td>
                    <td className="py-3 pr-4 text-xs text-muted">
                      {org.createdAt.slice(0, 10)}
                    </td>
                    <td className="py-3 text-right">
                      <button
                        type="button"
                        disabled={updating}
                        onClick={() =>
                          startTransition(async () => {
                            await setOrganizationStatusAction(
                              org.id,
                              isSuspended ? "active" : "suspended",
                            );
                          })
                        }
                        className={`rounded-full border px-3 py-1 text-xs font-semibold disabled:opacity-50 ${
                          isSuspended
                            ? "border-success/30 bg-success/10 text-success hover:bg-success/20"
                            : "border-danger/30 bg-danger/10 text-danger hover:bg-danger/20"
                        }`}
                      >
                        {isSuspended ? "Reactivate" : "Suspend"}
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
