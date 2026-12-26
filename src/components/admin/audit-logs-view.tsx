"use client";

import { useMemo, useState } from "react";
import { Download, RotateCcw, ScrollText, Search } from "lucide-react";
import { downloadCsv } from "@/lib/export/csv";

export interface AdminAuditLogRow {
  id: string;
  action: string;
  entityType: string;
  actorEmail: string | null;
  createdAt: string;
}

const DATE_RANGES = [
  { key: "all", label: "All time", days: 0 },
  { key: "today", label: "Today", days: 1 },
  { key: "7d", label: "7 Days", days: 7 },
  { key: "30d", label: "30 Days", days: 30 },
] as const;

type DateRangeKey = (typeof DATE_RANGES)[number]["key"];

function getActionBadgeClass(action: string): string {
  const lower = action.toLowerCase();
  if (
    lower.includes("suspend") ||
    lower.includes("removed") ||
    lower.includes("disabled") ||
    lower.includes("rejected")
  ) {
    return "border-danger/20 bg-danger/10 text-danger";
  }
  if (
    lower.includes("enabled") ||
    lower.includes("added") ||
    lower.includes("approved") ||
    lower.includes("reactivated") ||
    lower.includes("created")
  ) {
    return "border-success/20 bg-success/10 text-success";
  }
  return "border-primary/20 bg-primary-soft text-primary";
}

function getCutoffMs(rangeKey: DateRangeKey): number {
  const meta = DATE_RANGES.find((r) => r.key === rangeKey);
  if (!meta || meta.days === 0) return 0;
  return Date.now() - meta.days * 86400000;
}

export function AuditLogsView({
  logs,
}: Readonly<{
  logs: AdminAuditLogRow[];
}>) {
  const [query, setQuery] = useState("");
  const [entityFilter, setEntityFilter] = useState("all");
  const [range, setRange] = useState<DateRangeKey>("all");
  const [nowCutoff, setNowCutoff] = useState(0);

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
      if (nowCutoff > 0 && new Date(log.createdAt).getTime() < nowCutoff) return false;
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
  }, [logs, query, entityFilter, nowCutoff]);

  const hasFilters = Boolean(query.trim()) || entityFilter !== "all" || range !== "all";

  const resetFilters = () => {
    setQuery("");
    setEntityFilter("all");
    setRange("all");
    setNowCutoff(0);
  };

  const handleExport = () => {
    downloadCsv(
      "snaptech-audit-logs.csv",
      ["Timestamp (UTC)", "Action", "Entity", "Actor Email"],
      filtered.map((l) => [
        l.createdAt.slice(0, 19).replace("T", " "),
        l.action,
        l.entityType,
        l.actorEmail ?? "System",
      ]),
    );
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
        <div className="flex flex-wrap items-center gap-2">
          <div className="flex items-center gap-1 rounded-xl border border-border bg-background p-1">
            {DATE_RANGES.map((item) => (
              <button
                key={item.key}
                type="button"
                onClick={() => {
                  setRange(item.key);
                  setNowCutoff(getCutoffMs(item.key));
                }}
                className={`rounded-lg px-2.5 py-1 text-[11px] font-semibold transition-colors ${
                  range === item.key
                    ? "bg-surface text-foreground shadow-2xs"
                    : "text-muted hover:text-foreground"
                }`}
              >
                {item.label}
              </button>
            ))}
          </div>
          <button
            type="button"
            disabled={filtered.length === 0}
            onClick={handleExport}
            className="btn-secondary !h-9 !px-3.5 !text-xs disabled:opacity-50"
          >
            <Download className="h-3.5 w-3.5" />
            <span>Export CSV</span>
          </button>
        </div>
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
                  ? "bg-primary text-white"
                  : "bg-background text-muted hover:text-foreground"
              }`}
            >
              {type.replaceAll("_", " ")}
            </button>
          ))}
          {hasFilters && (
            <button
              type="button"
              onClick={resetFilters}
              className="ml-1 inline-flex items-center gap-1 text-[11px] font-semibold text-primary hover:underline"
            >
              <RotateCcw className="h-3 w-3" />
              <span>Reset</span>
            </button>
          )}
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
        <>
          {/* Mobile card list */}
          <div className="space-y-2.5 sm:hidden">
            {filtered.map((log) => (
              <div
                key={log.id}
                className="rounded-xl border border-border bg-background/50 p-3.5 space-y-1.5"
              >
                <span
                  className={`inline-flex rounded-md border px-2 py-0.5 font-mono text-[11px] font-semibold ${getActionBadgeClass(log.action)}`}
                >
                  {log.action}
                </span>
                <p className="text-xs text-muted capitalize">
                  {log.entityType.replaceAll("_", " ")} · {log.actorEmail ?? "System"}
                </p>
                <p className="font-mono text-[10px] text-muted">
                  {log.createdAt.slice(0, 19).replace("T", " ")} UTC
                </p>
              </div>
            ))}
          </div>

          {/* Desktop table */}
          <div className="hidden overflow-x-auto sm:block">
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
                      <code
                        className={`inline-flex rounded-md border px-2 py-0.5 font-mono text-xs font-semibold ${getActionBadgeClass(log.action)}`}
                      >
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
        </>
      )}
    </div>
  );
}
