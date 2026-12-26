"use client";

import { useMemo, useState, useTransition } from "react";
import { Building2, Search } from "lucide-react";
import { setOrganizationStatusAction } from "@/modules/admin/actions";

export interface AdminOrgRow {
  id: string;
  name: string;
  slug: string;
  businessType: string;
  status: string;
  createdAt: string;
}

const STATUS_TABS = ["all", "active", "suspended"] as const;

export function OrganizationsTable({ rows }: { rows: AdminOrgRow[] }) {
  const [query, setQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState<(typeof STATUS_TABS)[number]>("all");
  const [updating, startTransition] = useTransition();

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return rows.filter((r) => {
      if (statusFilter !== "all" && r.status !== statusFilter) return false;
      if (
        q &&
        !r.name.toLowerCase().includes(q) &&
        !r.businessType.toLowerCase().includes(q) &&
        !r.slug.toLowerCase().includes(q)
      ) {
        return false;
      }
      return true;
    });
  }, [rows, query, statusFilter]);

  return (
    <div className="surface-panel rounded-2xl p-6 space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-1.5">
          {STATUS_TABS.map((tab) => {
            const active = statusFilter === tab;
            const count =
              tab === "all" ? rows.length : rows.filter((r) => r.status === tab).length;
            return (
              <button
                key={tab}
                type="button"
                onClick={() => setStatusFilter(tab)}
                className={`rounded-full px-3.5 py-1.5 text-xs font-semibold capitalize transition-colors ${
                  active
                    ? "bg-admin-bg text-white"
                    : "bg-background text-muted hover:text-foreground"
                }`}
              >
                {tab} <span className="ml-1 tabular-nums opacity-75">{count}</span>
              </button>
            );
          })}
        </div>

        <div className="relative w-full sm:w-64">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-muted" />
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search businesses..."
            className="input-field !py-1.5 !pl-8 !text-xs"
          />
        </div>
      </div>

      {filtered.length === 0 ? (
        <div className="py-10 text-center">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-surface-subtle text-muted">
            <Building2 className="h-5 w-5" />
          </div>
          <p className="mt-3 text-sm font-semibold text-foreground">No matching organizations</p>
        </div>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-border text-[11px] font-semibold uppercase tracking-wider text-muted">
              <tr>
                <th className="py-2.5 pr-4">Business</th>
                <th className="py-2.5 pr-4">Type</th>
                <th className="py-2.5 pr-4">Status</th>
                <th className="py-2.5 pr-4">Joined</th>
                <th className="py-2.5 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {filtered.map((org) => {
                const isSuspended = org.status === "suspended";
                return (
                  <tr key={org.id} className="hover:bg-background/60 transition-colors">
                    <td className="py-3.5 pr-4">
                      <div className="font-bold text-foreground">{org.name}</div>
                      <div className="font-mono text-[11px] text-muted">{org.slug}</div>
                    </td>
                    <td className="py-3.5 pr-4 capitalize text-muted">
                      {org.businessType.replace("_", " ")}
                    </td>
                    <td className="py-3.5 pr-4">
                      <span
                        className={`rounded-full border px-2.5 py-0.5 text-[11px] font-semibold capitalize ${
                          isSuspended
                            ? "border-danger/25 bg-danger/10 text-danger"
                            : "border-success/25 bg-success/10 text-success"
                        }`}
                      >
                        {org.status}
                      </span>
                    </td>
                    <td className="py-3.5 pr-4 font-mono text-xs text-muted">
                      {org.createdAt.slice(0, 10)}
                    </td>
                    <td className="py-3.5 text-right">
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
                        className={`rounded-xl border px-3 py-1 text-xs font-semibold transition-colors disabled:opacity-50 ${
                          isSuspended
                            ? "border-success/25 bg-success/10 text-success hover:bg-success/20"
                            : "border-danger/25 bg-danger/10 text-danger hover:bg-danger/20"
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
