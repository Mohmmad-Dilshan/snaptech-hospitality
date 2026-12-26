"use client";

import { useMemo, useState } from "react";
import { Download, ScrollText, Search } from "lucide-react";

export interface AdminAuditLogRow {
  id: string;
  action: string;
  entityType: string;
  actorEmail: string | null;
  createdAt: string;
}

export function AuditLogsView({
  logs,
}: Readonly<{
  logs: AdminAuditLogRow[];
}>) {
  const [query, setQuery] = useState("");
  const [entityFilter, setEntityFilter] = useState("all");

  const entityTypes = useMemo(() => {
    const unique = Array.from(new Set(logs.map((l) => l.entityType))).sort((a, b) =>
      a.localeCompare(b),
    );
    return ["all", ...unique];
  }, [logs]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return logs.filter((log) => {
      if (entityFilter !== "all" && log.entityType !== entityFilter) return false;
      if (
        q &&
        !log.action.toLowerCase().includes(q) &&
        !log.entityType.toLowerCase().includes(q) &&
        !(log.actorEmail ?? "").toLowerCase().includes(q)
      ) {
        return false;
      }
      return true;
    });
  }, [logs, query, entityFilter]);

  const exportCsv = () => {
    const header = "Timestamp (UTC),Action,Entity,Actor Email";
    const rows = filtered.map((l) =>
      [
        l.createdAt.slice(0, 19).replace("T", " "),
        l.action,
        l.entityType,
        l.actorEmail ?? "",
      ].join(","),
    );
    const blob = new Blob([[header, ...rows].join("\n")], {
      type: "text/csv;charset=utf-8",
    });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = "snaptech-audit-logs.csv";
    link.click();
    URL.revokeObjectURL(url);
  };

  if (logs.length === 0) {
    return (
      <div className="surface-panel rounded-2xl p-10 text-center">
        <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-surface-subtle text-muted">
          <ScrollText className="h-5 w-5" />
        </div>
        <h2 className="mt-3 text-base font-bold text-foreground">No audit events recorded yet</h2>
        <p className="mt-1 text-xs text-muted">
          Administrative and onboarding actions will appear here automatically.
        </p>
      </div>
    );
  }

  return (
    <div className="surface-panel space-y-4 rounded-2xl p-4 sm:p-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-base font-bold text-foreground">
            Audit Logs ({filtered.length})
          </h2>
          <p className="text-xs text-muted">Immutable trail of admin &amp; tenant events.</p>
        </div>
        <button
          type="button"
          disabled={filtered.length === 0}
          onClick={exportCsv}
          className="btn-secondary !h-9 !px-3.5 !text-xs disabled:opacity-50"
        >
          <Download className="h-3.5 w-3.5" />
          Export CSV
        </button>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-1.5">
          {entityTypes.map((type) => (
            <button
              key={type}
              type="button"
              onClick={() => setEntityFilter(type)}
              className={`rounded-full px-3 py-1.5 text-[11px] font-semibold capitalize transition-colors ${
                entityFilter === type
                  ? "bg-admin-bg text-white"
                  : "bg-background text-muted hover:text-foreground"
              }`}
            >
              {type.replaceAll("_", " ")}
            </button>
          ))}
        </div>

        <div className="relative w-full sm:w-64">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-muted" />
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search action or actor..."
            className="input-field !py-1.5 !pl-8 !text-xs"
          />
        </div>
      </div>

      {filtered.length === 0 ? (
        <p className="py-8 text-center text-sm text-muted">No matching audit logs found.</p>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-border text-[11px] font-semibold uppercase tracking-wider text-muted">
              <tr>
                <th className="py-2.5 pr-4">Action</th>
                <th className="py-2.5 pr-4">Entity</th>
                <th className="py-2.5 pr-4">Actor</th>
                <th className="py-2.5">Timestamp (UTC)</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {filtered.map((log) => (
                <tr key={log.id} className="transition-colors hover:bg-background/60">
                  <td className="py-3 pr-4">
                    <code className="rounded-md bg-surface-subtle px-2 py-0.5 font-mono text-xs font-semibold text-foreground">
                      {log.action}
                    </code>
                  </td>
                  <td className="py-3 pr-4 capitalize text-muted">
                    {log.entityType.replaceAll("_", " ")}
                  </td>
                  <td className="py-3 pr-4 text-xs text-muted">
                    {log.actorEmail ?? "System"}
                  </td>
                  <td className="py-3 font-mono text-xs text-muted whitespace-nowrap">
                    {log.createdAt.slice(0, 19).replace("T", " ")}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
