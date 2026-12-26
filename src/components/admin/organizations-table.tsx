"use client";

import { useMemo, useState, useTransition } from "react";
import { Building2, Check, Copy, Search } from "lucide-react";
import { setOrganizationStatusAction } from "@/modules/admin/actions";

export interface AdminOrgRow {
  id: string;
  name: string;
  slug: string;
  businessType: string;
  status: string;
  createdAt: string;
  menuCount?: number;
  qrCount?: number;
  orderCount?: number;
}

const STATUS_TABS = ["all", "active", "onboarding", "suspended"] as const;

function getStatusBadgeClass(status: string): string {
  if (status === "suspended") return "border-danger/25 bg-danger/10 text-danger";
  if (status === "onboarding") return "border-amber-200 bg-amber-50 text-amber-800";
  return "border-success/25 bg-success/10 text-success";
}

export function OrganizationsTable({ rows }: Readonly<{ rows: AdminOrgRow[] }>) {
  const [query, setQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState<(typeof STATUS_TABS)[number]>("all");
  const [typeFilter, setTypeFilter] = useState("all");
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<{ ok: boolean; text: string } | null>(null);
  const [updating, startTransition] = useTransition();

  const businessTypes = useMemo(() => {
    const unique = Array.from(new Set(rows.map((r) => r.businessType))).sort((a, b) =>
      a.localeCompare(b),
    );
    return ["all", ...unique];
  }, [rows]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return rows.filter((r) => {
      if (statusFilter !== "all" && r.status !== statusFilter) return false;
      if (typeFilter !== "all" && r.businessType !== typeFilter) return false;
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
  }, [rows, query, statusFilter, typeFilter]);

  const copyId = async (id: string) => {
    try {
      await navigator.clipboard.writeText(id);
      setCopiedId(id);
      setTimeout(() => setCopiedId(null), 1500);
    } catch {
      setCopiedId(null);
    }
  };

  return (
    <div className="surface-panel space-y-4 rounded-2xl p-4 sm:p-6">
      {/* Status tabs & search */}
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
                className={`rounded-full px-3 py-1.5 text-xs font-semibold capitalize transition-colors ${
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

      {/* Business type filter pills */}
      {businessTypes.length > 2 && (
        <div className="flex flex-wrap items-center gap-1.5">
          <span className="mr-1 text-[11px] font-semibold text-muted">Type:</span>
          {businessTypes.map((type) => (
            <button
              key={type}
              type="button"
              onClick={() => setTypeFilter(type)}
              className={`rounded-full border px-2.5 py-1 text-[11px] font-semibold capitalize transition-colors ${
                typeFilter === type
                  ? "border-amber-400 bg-amber-50 text-amber-900"
                  : "border-border bg-surface text-muted hover:text-foreground"
              }`}
            >
              {type.replaceAll("_", " ")}
            </button>
          ))}
        </div>
      )}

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
            <Building2 className="h-5 w-5" />
          </div>
          <p className="mt-3 text-sm font-semibold text-foreground">No matching organizations</p>
        </div>
      ) : (
        <div className="grid gap-3 md:grid-cols-2">
          {filtered.map((org) => {
            const isSuspended = org.status === "suspended";
            return (
              <div
                key={org.id}
                className="flex flex-col justify-between gap-3 rounded-2xl border border-border bg-background/50 p-4 transition-colors hover:border-border-strong hover:bg-surface"
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <h3 className="truncate text-sm font-bold text-foreground">{org.name}</h3>
                    <div className="mt-0.5 flex flex-wrap items-center gap-1.5 text-[11px] text-muted">
                      <span className="capitalize">{org.businessType.replaceAll("_", " ")}</span>
                      <span>·</span>
                      <span className="font-mono">{org.slug}</span>
                    </div>
                  </div>
                  <span
                    className={`shrink-0 rounded-full border px-2.5 py-0.5 text-[10px] font-bold capitalize ${getStatusBadgeClass(org.status)}`}
                  >
                    {org.status}
                  </span>
                </div>

                {/* Per-tenant real usage counters */}
                <div className="grid grid-cols-3 gap-2 rounded-xl border border-border bg-surface px-3 py-2 text-center">
                  <div>
                    <p className="text-sm font-extrabold text-foreground tabular-nums">
                      {org.menuCount ?? 0}
                    </p>
                    <p className="text-[10px] text-muted">Dishes</p>
                  </div>
                  <div>
                    <p className="text-sm font-extrabold text-foreground tabular-nums">
                      {org.qrCount ?? 0}
                    </p>
                    <p className="text-[10px] text-muted">QRs</p>
                  </div>
                  <div>
                    <p className="text-sm font-extrabold text-foreground tabular-nums">
                      {org.orderCount ?? 0}
                    </p>
                    <p className="text-[10px] text-muted">Orders</p>
                  </div>
                </div>

                <div className="flex items-center justify-between gap-2 border-t border-border/70 pt-2.5">
                  <div className="flex items-center gap-2 text-[11px] text-muted">
                    <span className="font-mono">{org.createdAt.slice(0, 10)}</span>
                    <button
                      type="button"
                      onClick={() => void copyId(org.id)}
                      className="inline-flex items-center gap-1 font-semibold hover:text-foreground"
                    >
                      {copiedId === org.id ? (
                        <Check className="h-3 w-3 text-success" />
                      ) : (
                        <Copy className="h-3 w-3" />
                      )}
                      {copiedId === org.id ? "Copied" : "ID"}
                    </button>
                  </div>

                  <button
                    type="button"
                    disabled={updating}
                    onClick={() =>
                      startTransition(async () => {
                        const res = await setOrganizationStatusAction(
                          org.id,
                          isSuspended ? "active" : "suspended",
                        );
                        setFeedback({ ok: res.ok, text: res.message });
                      })
                    }
                    className={`rounded-xl border px-3 py-1.5 text-xs font-semibold transition-colors disabled:opacity-50 ${
                      isSuspended
                        ? "border-success/25 bg-success/10 text-success hover:bg-success/20"
                        : "border-danger/25 bg-danger/10 text-danger hover:bg-danger/20"
                    }`}
                  >
                    {isSuspended ? "Reactivate" : "Suspend"}
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
