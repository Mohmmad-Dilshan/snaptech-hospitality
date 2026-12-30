"use client";

import Link from "next/link";
import { useMemo, useState, useTransition } from "react";
import {
  ArrowRight,
  Building2,
  Check,
  Copy,
  CreditCard,
  Download,
  ExternalLink,
  MapPin,
  QrCode,
  RotateCcw,
  Search,
  X,
} from "lucide-react";
import { downloadCsv } from "@/lib/export/csv";
import { setOrganizationStatusAction } from "@/modules/admin/actions";
import {
  setOrganizationOnlinePaymentsAction,
  setOrganizationPlanAction,
} from "@/modules/admin/controls";
import {
  VALID_PLAN_CODES,
  type ValidPlanCode,
} from "@/modules/features/constants";
import type { OrgSubscriptionLifecycle } from "@/modules/subscriptions/lifecycle";

export interface AdminOrgRow {
  id: string;
  name: string;
  slug: string;
  businessType: string;
  status: string;
  createdAt: string;
  planCode: string;
  onlinePaymentsEnabled: boolean;
  menuCount?: number;
  qrCount?: number;
  orderCount?: number;
  bannerUrl?: string | null;
  logoUrl?: string | null;
  city?: string | null;
  sampleMenuPath?: string | null;
  qrDataUrl?: string | null;
  lifecycle?: OrgSubscriptionLifecycle;
}

function getLifecyclePillClass(tone: OrgSubscriptionLifecycle["tone"]): string {
  if (tone === "success") return "bg-success/10 text-success border-success/25";
  if (tone === "warning") return "bg-amber-50 text-amber-800 border-amber-200";
  if (tone === "danger") return "bg-danger/10 text-danger border-danger/25";
  return "bg-primary-soft text-primary border-primary/25";
}

const STATUS_TABS = ["all", "active", "onboarding", "suspended"] as const;
const PLAN_FILTERS = ["all", ...VALID_PLAN_CODES] as const;
const SORT_OPTIONS = [
  { value: "newest", label: "Newest first" },
  { value: "orders", label: "Most orders" },
  { value: "dishes", label: "Most dishes" },
  { value: "qrs", label: "Most QRs" },
  { value: "name", label: "Name A–Z" },
] as const;

type SortKey = (typeof SORT_OPTIONS)[number]["value"];

function getStatusBadgeClass(status: string): string {
  if (status === "suspended") return "border-danger/30 bg-danger/90 text-white";
  if (status === "onboarding") return "border-amber-300 bg-amber-500/90 text-white";
  return "border-white/25 bg-emerald-600/90 text-white";
}

function formatPlan(code: string): string {
  return code.replaceAll("_", " ");
}

function getOrgInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length >= 2) return (parts[0][0] + parts[1][0]).toUpperCase();
  return name.slice(0, 2).toUpperCase();
}

function compareOrgs(a: AdminOrgRow, b: AdminOrgRow, sortBy: SortKey): number {
  if (sortBy === "orders") return (b.orderCount ?? 0) - (a.orderCount ?? 0);
  if (sortBy === "dishes") return (b.menuCount ?? 0) - (a.menuCount ?? 0);
  if (sortBy === "qrs") return (b.qrCount ?? 0) - (a.qrCount ?? 0);
  if (sortBy === "name") return a.name.localeCompare(b.name);
  return b.createdAt.localeCompare(a.createdAt);
}

export function OrganizationsTable({
  rows: initialRows,
  controlsReady = true,
}: Readonly<{ rows: AdminOrgRow[]; controlsReady?: boolean }>) {
  const [rows, setRows] = useState<AdminOrgRow[]>(initialRows);
  const [query, setQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState<(typeof STATUS_TABS)[number]>("all");
  const [typeFilter, setTypeFilter] = useState("all");
  const [planFilter, setPlanFilter] = useState<(typeof PLAN_FILTERS)[number]>("all");
  const [sortBy, setSortBy] = useState<SortKey>("newest");
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [qrModalOrg, setQrModalOrg] = useState<AdminOrgRow | null>(null);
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
    return rows
      .filter((r) => {
        if (statusFilter !== "all" && r.status !== statusFilter) return false;
        if (typeFilter !== "all" && r.businessType !== typeFilter) return false;
        if (planFilter !== "all" && r.planCode !== planFilter) return false;
        if (
          q &&
          !r.name.toLowerCase().includes(q) &&
          !r.businessType.toLowerCase().includes(q) &&
          !r.slug.toLowerCase().includes(q) &&
          !(r.city ?? "").toLowerCase().includes(q)
        ) {
          return false;
        }
        return true;
      })
      .sort((a, b) => compareOrgs(a, b, sortBy));
  }, [rows, query, statusFilter, typeFilter, planFilter, sortBy]);

  const hasFilters =
    Boolean(query.trim()) ||
    statusFilter !== "all" ||
    typeFilter !== "all" ||
    planFilter !== "all";

  const resetFilters = () => {
    setQuery("");
    setStatusFilter("all");
    setTypeFilter("all");
    setPlanFilter("all");
  };

  const copyId = async (id: string) => {
    try {
      await navigator.clipboard.writeText(id);
      setCopiedId(id);
      setTimeout(() => setCopiedId(null), 1500);
    } catch {
      setCopiedId(null);
    }
  };

  const handleExport = () => {
    downloadCsv(
      "snaptech-organizations.csv",
      ["Name", "Slug", "Type", "City", "Status", "Plan", "Validity", "Valid Till", "Online Pay", "Dishes", "QRs", "Orders", "Created"],
      filtered.map((o) => [
        o.name,
        o.slug,
        o.businessType,
        o.city ?? "",
        o.status,
        o.planCode,
        o.lifecycle?.badgeLabel ?? "",
        o.lifecycle?.formattedEndDate ?? "",
        o.onlinePaymentsEnabled ? "ON" : "OFF",
        o.menuCount ?? 0,
        o.qrCount ?? 0,
        o.orderCount ?? 0,
        o.createdAt.slice(0, 10),
      ]),
    );
  };

  const updateRowLocally = (id: string, patch: Partial<AdminOrgRow>) => {
    setRows((prev) => prev.map((row) => (row.id === id ? { ...row, ...patch } : row)));
  };

  return (
    <div className="surface-panel space-y-4 rounded-2xl p-4 sm:p-6">
      {/* Header row */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-base font-bold text-foreground">
            All Businesses ({filtered.length})
          </h2>
          <p className="text-xs text-muted">
            Unified visual view for every real &amp; demo business — banners, logos, QR codes,
            plans &amp; live usage.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <select
            value={sortBy}
            aria-label="Sort businesses"
            onChange={(e) => setSortBy(e.target.value as SortKey)}
            className="rounded-xl border border-border bg-surface px-3 py-2 text-xs font-semibold text-foreground outline-none focus:border-primary"
          >
            {SORT_OPTIONS.map((opt) => (
              <option key={opt.value} value={opt.value}>
                {opt.label}
              </option>
            ))}
          </select>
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
                    ? "bg-primary text-white"
                    : "bg-background text-muted hover:text-foreground"
                }`}
              >
                {tab} <span className="ml-1 tabular-nums opacity-80">{count}</span>
              </button>
            );
          })}
        </div>

        <div className="relative w-full sm:w-64">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-muted" />
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search name, type, city..."
            className="input-field !py-1.5 !pl-8 !text-xs"
          />
        </div>
      </div>

      {/* Plan & business type filter pills */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-4">
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="mr-1 text-[11px] font-semibold text-muted">Plan:</span>
            {PLAN_FILTERS.map((plan) => (
              <button
                key={plan}
                type="button"
                onClick={() => setPlanFilter(plan)}
                className={`rounded-full border px-2.5 py-1 text-[11px] font-semibold capitalize transition-colors ${
                  planFilter === plan
                    ? "border-primary bg-primary-soft text-primary"
                    : "border-border bg-surface text-muted hover:text-foreground"
                }`}
              >
                {formatPlan(plan)}
              </button>
            ))}
          </div>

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
                      ? "border-primary/40 bg-primary-soft text-primary"
                      : "border-border bg-surface text-muted hover:text-foreground"
                  }`}
                >
                  {formatPlan(type)}
                </button>
              ))}
            </div>
          )}
        </div>

        {hasFilters && (
          <button
            type="button"
            onClick={resetFilters}
            className="inline-flex items-center gap-1 text-xs font-semibold text-primary hover:underline"
          >
            <RotateCcw className="h-3 w-3" />
            <span>Reset</span>
          </button>
        )}
      </div>

      {!controlsReady && (
        <p className="rounded-xl border border-amber-300 bg-amber-50 px-3.5 py-2 text-xs font-medium text-amber-900">
          Run migration 0012 in Supabase to unlock per-business Plan and Online Payments controls.
        </p>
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
        <div className="grid gap-4 md:grid-cols-2">
          {filtered.map((org) => {
            const isSuspended = org.status === "suspended";
            return (
              <div
                key={org.id}
                className="overflow-hidden rounded-2xl border border-border bg-surface shadow-2xs transition-all hover:border-border-strong hover:shadow-md flex flex-col"
              >
                {/* Luxury Banner + Logo Header for EVERY real & demo business */}
                <div className="relative h-28 w-full bg-gradient-to-br from-[#0b2545] via-[#0d3268] to-[#0a192f]">
                  {org.bannerUrl && (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={org.bannerUrl}
                      alt={`${org.name} cover`}
                      className="h-full w-full object-cover"
                    />
                  )}
                  <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/30 to-black/15" />

                  <span
                    className={`absolute right-3 top-3 rounded-full border px-2.5 py-0.5 text-[10px] font-bold capitalize shadow-xs backdrop-blur-xs ${getStatusBadgeClass(org.status)}`}
                  >
                    {org.status}
                  </span>

                  <div className="absolute bottom-3 left-3.5 right-3.5 flex items-end gap-3">
                    <div className="h-12 w-12 shrink-0 overflow-hidden rounded-xl border-2 border-white/85 bg-white shadow-md flex items-center justify-center">
                      {org.logoUrl ? (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img
                          src={org.logoUrl}
                          alt={`${org.name} logo`}
                          className="h-full w-full object-cover"
                        />
                      ) : (
                        <span className="text-xs font-extrabold text-primary">
                          {getOrgInitials(org.name)}
                        </span>
                      )}
                    </div>
                    <div className="min-w-0 flex-1 text-white">
                      <Link
                        href={`/admin/organizations/${org.id}`}
                        className="block truncate text-base font-extrabold leading-tight drop-shadow-xs hover:underline"
                      >
                        {org.name}
                      </Link>
                      <div className="mt-0.5 flex flex-wrap items-center gap-1.5 text-[11px] font-medium text-white/85">
                        <span className="capitalize">{formatPlan(org.businessType)}</span>
                        {org.city && (
                          <>
                            <span>·</span>
                            <span className="inline-flex items-center gap-0.5">
                              <MapPin className="h-3 w-3 shrink-0" />
                              {org.city}
                            </span>
                          </>
                        )}
                      </div>
                    </div>
                  </div>
                </div>

                {/* Body */}
                <div className="flex flex-1 flex-col gap-3 p-4">
                  {/* Usage counters */}
                  <div className="grid grid-cols-3 gap-2 rounded-xl border border-border bg-background/60 px-3 py-2 text-center">
                    <div>
                      <p className="text-sm font-extrabold text-foreground tabular-nums">
                        {org.menuCount ?? 0}
                      </p>
                      <p className="text-[10px] font-medium text-muted">Dishes</p>
                    </div>
                    <div>
                      <p className="text-sm font-extrabold text-foreground tabular-nums">
                        {org.qrCount ?? 0}
                      </p>
                      <p className="text-[10px] font-medium text-muted">QRs</p>
                    </div>
                    <div>
                      <p className="text-sm font-extrabold text-foreground tabular-nums">
                        {org.orderCount ?? 0}
                      </p>
                      <p className="text-[10px] font-medium text-muted">Orders</p>
                    </div>
                  </div>

                  {/* Per-business Trial / Paid Countdown Pill */}
                  {org.lifecycle && (
                    <div className="flex items-center justify-between gap-2 text-[11px]">
                      <span
                        className={`inline-flex items-center rounded-full border px-2.5 py-0.5 font-bold ${getLifecyclePillClass(org.lifecycle.tone)}`}
                      >
                        {org.lifecycle.badgeLabel}
                      </span>
                      <span className="text-muted">
                        {org.lifecycle.state === "expired" ? "Ended" : "Till"}{" "}
                        <strong className="font-semibold text-foreground">
                          {org.lifecycle.formattedEndDate}
                        </strong>
                      </span>
                    </div>
                  )}

                  {/* Plan & Online Payments controls */}
                  {controlsReady && (
                    <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-border/80 bg-background/40 px-3 py-2">
                      <label className="flex items-center gap-2 text-[11px] font-semibold text-muted">
                        <span>Plan</span>
                        <select
                          value={org.planCode}
                          disabled={updating}
                          aria-label={`Plan for ${org.name}`}
                          onChange={(e) => {
                            const nextPlan = e.target.value as ValidPlanCode;
                            startTransition(async () => {
                              const res = await setOrganizationPlanAction(org.id, nextPlan);
                              if (res.ok) updateRowLocally(org.id, { planCode: nextPlan });
                              setFeedback({ ok: res.ok, text: res.message });
                            });
                          }}
                          className="rounded-lg border border-border bg-surface px-2 py-1 text-[11px] font-bold capitalize text-foreground outline-none focus:border-primary"
                        >
                          {VALID_PLAN_CODES.map((code) => (
                            <option key={code} value={code}>
                              {formatPlan(code)}
                            </option>
                          ))}
                        </select>
                      </label>

                      <button
                        type="button"
                        disabled={updating}
                        onClick={() => {
                          const nextVal = !org.onlinePaymentsEnabled;
                          startTransition(async () => {
                            const res = await setOrganizationOnlinePaymentsAction(org.id, nextVal);
                            if (res.ok) {
                              updateRowLocally(org.id, { onlinePaymentsEnabled: nextVal });
                            }
                            setFeedback({ ok: res.ok, text: res.message });
                          });
                        }}
                        className={`inline-flex items-center gap-1 rounded-lg border px-2.5 py-1 text-[11px] font-bold transition-colors disabled:opacity-50 ${
                          org.onlinePaymentsEnabled
                            ? "border-success/25 bg-success/10 text-success hover:bg-success/20"
                            : "border-border bg-surface text-muted hover:text-foreground"
                        }`}
                      >
                        <CreditCard className="h-3 w-3" />
                        <span>Online Pay: {org.onlinePaymentsEnabled ? "ON" : "OFF"}</span>
                      </button>
                    </div>
                  )}

                  {/* Footer Actions */}
                  <div className="mt-auto flex flex-wrap items-center justify-between gap-2 border-t border-border/70 pt-3">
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
                        <span>{copiedId === org.id ? "Copied" : "ID"}</span>
                      </button>
                    </div>

                    <div className="flex flex-wrap items-center gap-1.5">
                      {org.qrDataUrl && (
                        <button
                          type="button"
                          onClick={() => setQrModalOrg(org)}
                          className="inline-flex h-8 items-center gap-1 rounded-xl border border-border bg-surface px-2.5 text-xs font-semibold text-foreground transition-colors hover:bg-surface-subtle"
                        >
                          <QrCode className="h-3.5 w-3.5 text-primary" />
                          <span>QR</span>
                        </button>
                      )}

                      {org.sampleMenuPath && (
                        <a
                          href={org.sampleMenuPath}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex h-8 items-center gap-1 rounded-xl border border-border bg-surface px-2.5 text-xs font-semibold text-foreground transition-colors hover:bg-surface-subtle"
                        >
                          <span>Menu</span>
                          <ExternalLink className="h-3 w-3 text-muted" />
                        </a>
                      )}

                      <Link
                        href={`/admin/organizations/${org.id}`}
                        className="inline-flex h-8 items-center gap-1 rounded-xl border border-primary/20 bg-primary-soft px-3 text-xs font-bold text-primary transition-colors hover:bg-primary hover:text-white"
                      >
                        <span>Inspect</span>
                        <ArrowRight className="h-3 w-3" />
                      </Link>

                      <button
                        type="button"
                        disabled={updating}
                        onClick={() => {
                          const nextStatus = isSuspended ? "active" : "suspended";
                          startTransition(async () => {
                            const res = await setOrganizationStatusAction(org.id, nextStatus);
                            if (res.ok) updateRowLocally(org.id, { status: nextStatus });
                            setFeedback({ ok: res.ok, text: res.message });
                          });
                        }}
                        className={`h-8 rounded-xl border px-2.5 text-xs font-semibold transition-colors disabled:opacity-50 ${
                          isSuspended
                            ? "border-success/25 bg-success/10 text-success hover:bg-success/20"
                            : "border-danger/25 bg-danger/10 text-danger hover:bg-danger/20"
                        }`}
                      >
                        {isSuspended ? "Reactivate" : "Suspend"}
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Unified Scannable QR Modal for ANY real or demo business */}
      {qrModalOrg?.qrDataUrl && (
        <dialog
          open
          aria-modal="true"
          aria-label={`QR code for ${qrModalOrg.name}`}
          className="fixed inset-0 z-50 m-0 flex h-full w-full max-w-none items-center justify-center border-0 bg-black/60 p-4 backdrop-blur-xs"
        >
          <div className="w-full max-w-xs space-y-4 rounded-3xl border border-border bg-surface p-6 text-center shadow-2xl">
            <div className="flex items-start justify-between gap-2">
              <div className="text-left">
                <h3 className="text-base font-extrabold text-foreground">{qrModalOrg.name}</h3>
                <p className="text-[11px] font-semibold uppercase tracking-wider text-primary">
                  {formatPlan(qrModalOrg.businessType)} · Live Menu QR
                </p>
              </div>
              <button
                type="button"
                aria-label="Close QR preview"
                onClick={() => setQrModalOrg(null)}
                className="inline-flex h-8 w-8 items-center justify-center rounded-xl border border-border text-muted hover:text-foreground"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="mx-auto aspect-square w-56 rounded-2xl border border-border bg-white p-3 shadow-inner">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={qrModalOrg.qrDataUrl}
                alt={`Scannable QR for ${qrModalOrg.name}`}
                className="h-full w-full object-contain"
              />
            </div>

            <p className="text-xs text-muted">
              Point any phone camera at this QR to open the live menu right away.
            </p>

            {qrModalOrg.sampleMenuPath && (
              <a
                href={qrModalOrg.sampleMenuPath}
                target="_blank"
                rel="noopener noreferrer"
                className="btn-primary w-full !h-10 !text-xs"
              >
                Open Live Menu
                <ExternalLink className="h-3.5 w-3.5" />
              </a>
            )}
          </div>
        </dialog>
      )}
    </div>
  );
}
