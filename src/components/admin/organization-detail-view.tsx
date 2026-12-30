"use client";

import Link from "next/link";
import { useState, useTransition } from "react";
import {
  ArrowLeft,
  Bell,
  Building2,
  Check,
  CheckCircle2,
  CircleAlert,
  Copy,
  CreditCard,
  MapPin,
  QrCode,
  ReceiptText,
  Star,
  Store,
  Users,
  UtensilsCrossed,
} from "lucide-react";
import { formatINR } from "@/lib/money";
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
import { OrgSubscriptionControlCard } from "@/components/admin/org-subscription-control";
import {
  OrgOrderSecurityControlCard,
  type AdminOrgSecuritySnapshot,
} from "@/components/admin/org-order-security-control";

export interface OrgDetailData {
  id: string;
  name: string;
  slug: string;
  businessType: string;
  status: string;
  planCode: string;
  onlinePaymentsEnabled: boolean;
  createdAt: string;
  controlsReady: boolean;
  gatewayConnected: boolean;
  lifecycle: OrgSubscriptionLifecycle;
  securityControls: AdminOrgSecuritySnapshot;
  branding: {
    bannerUrl: string | null;
    logoUrl: string | null;
    promoBannerText: string | null;
    instagramUrl: string | null;
    whatsappNumber: string | null;
    mapsUrl: string | null;
    facebookUrl: string | null;
  };
  outlets: Array<{
    id: string;
    name: string;
    city: string | null;
    state: string | null;
    phone: string | null;
  }>;
  members: Array<{
    id: string;
    email: string;
    fullName: string | null;
    roleKey: string;
    isActive: boolean;
    createdAt: string;
  }>;
  menuItems: Array<{
    id: string;
    name: string;
    categoryName: string | null;
    basePriceMinor: number;
    compareAtPriceMinor: number | null;
    dietaryType: string | null;
    isAvailable: boolean;
  }>;
  qrCodes: Array<{
    id: string;
    label: string;
    resourceType: string;
    status: string;
    createdAt: string;
  }>;
  orders: Array<{
    id: string;
    orderNumber: string;
    status: string;
    paymentStatus: string;
    totalMinor: number;
    customerNotes: string | null;
    createdAt: string;
  }>;
  feedback: Array<{
    id: string;
    rating: number;
    comment: string | null;
    createdAt: string;
  }>;
  serviceRequests: Array<{
    id: string;
    sourceLabel: string;
    requestType: string;
    status: string;
    note: string | null;
    createdAt: string;
  }>;
  stats: {
    totalDishes: number;
    activeDishes: number;
    totalQrs: number;
    activeQrs: number;
    totalOrders: number;
    grossRevenueMinor: number;
    avgRating: number | null;
  };
}

const INSPECTOR_TABS = [
  { id: "overview", label: "Overview & Team", icon: Store },
  { id: "menu", label: "Menu & Offers", icon: UtensilsCrossed },
  { id: "qr", label: "QR Codes", icon: QrCode },
  { id: "orders", label: "Orders", icon: ReceiptText },
  { id: "feedback", label: "Ratings & Alerts", icon: Star },
] as const;

type InspectorTabId = (typeof INSPECTOR_TABS)[number]["id"];

function formatLabel(value: string): string {
  return value.replaceAll("_", " ");
}

function statusPillClass(status: string): string {
  if (status === "suspended" || status === "cancelled" || status === "revoked") {
    return "border-danger/25 bg-danger/10 text-danger";
  }
  if (status === "pending" || status === "onboarding" || status === "open") {
    return "border-amber-200 bg-amber-50 text-amber-800";
  }
  return "border-success/25 bg-success/10 text-success";
}

function buildSetupChecklist(data: OrgDetailData) {
  const hasSocial = Boolean(
    data.branding.instagramUrl ||
      data.branding.whatsappNumber ||
      data.branding.mapsUrl ||
      data.branding.facebookUrl,
  );
  return [
    { label: "Cover Banner", ready: Boolean(data.branding.bannerUrl) },
    { label: "Venue Logo", ready: Boolean(data.branding.logoUrl) },
    { label: "Promo Strip", ready: Boolean(data.branding.promoBannerText) },
    { label: "Social Icons", ready: hasSocial },
    { label: "Live Dishes", ready: data.stats.activeDishes > 0 },
    { label: "Active QRs", ready: data.stats.activeQrs > 0 },
    { label: "BYO Razorpay", ready: data.gatewayConnected },
  ];
}

function getFeedbackBannerClass(ok: boolean): string {
  return ok
    ? "border-success/25 bg-success/10 text-success"
    : "border-danger/25 bg-danger/10 text-danger";
}

export function OrganizationDetailView({
  initialData,
}: Readonly<{ initialData: OrgDetailData }>) {
  const [data, setData] = useState(initialData);
  const [activeTab, setActiveTab] = useState<InspectorTabId>("overview");
  const [copiedId, setCopiedId] = useState(false);
  const [feedbackMsg, setFeedbackMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const [pending, startTransition] = useTransition();

  const isSuspended = data.status === "suspended";
  const setupChecklist = buildSetupChecklist(data);

  const handleCopyId = async () => {
    try {
      await navigator.clipboard.writeText(data.id);
      setCopiedId(true);
      setTimeout(() => setCopiedId(false), 1500);
    } catch {
      setCopiedId(false);
    }
  };

  return (
    <div className="space-y-5">
      {/* Top navigation & quick controls */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Link
          href="/admin/organizations"
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-muted transition-colors hover:text-foreground"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          <span>Back to Organizations</span>
        </Link>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => void handleCopyId()}
            className="btn-secondary !h-8 !px-3 !text-xs"
          >
            {copiedId ? <Check className="h-3.5 w-3.5 text-success" /> : <Copy className="h-3.5 w-3.5" />}
            <span>{copiedId ? "ID Copied" : "Copy ID"}</span>
          </button>

          <button
            type="button"
            disabled={pending}
            onClick={() => {
              const nextStatus = isSuspended ? "active" : "suspended";
              startTransition(async () => {
                const res = await setOrganizationStatusAction(data.id, nextStatus);
                if (res.ok) setData((prev) => ({ ...prev, status: nextStatus }));
                setFeedbackMsg({ ok: res.ok, text: res.message });
              });
            }}
            className={`inline-flex h-8 items-center rounded-xl border px-3 text-xs font-semibold transition-colors disabled:opacity-50 ${
              isSuspended
                ? "border-success/25 bg-success/10 text-success hover:bg-success/20"
                : "border-danger/25 bg-danger/10 text-danger hover:bg-danger/20"
            }`}
          >
            {isSuspended ? "Reactivate Business" : "Suspend Business"}
          </button>
        </div>
      </div>

      {feedbackMsg && (
        <output
          className={`block rounded-xl border px-3.5 py-2 text-xs font-semibold ${getFeedbackBannerClass(feedbackMsg.ok)}`}
        >
          {feedbackMsg.text}
        </output>
      )}

      {/* Business Header Card */}
      <section className="surface-panel rounded-2xl p-5 space-y-4">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="flex min-w-0 items-center gap-3.5">
            {data.branding.logoUrl ? (
              <div className="h-14 w-14 shrink-0 overflow-hidden rounded-2xl border border-border bg-surface shadow-xs">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={data.branding.logoUrl}
                  alt={data.name}
                  className="h-full w-full object-cover"
                />
              </div>
            ) : (
              <span className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl border border-primary/15 bg-primary-soft text-primary">
                <Building2 className="h-6 w-6" />
              </span>
            )}
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <h2 className="truncate text-xl font-extrabold tracking-tight text-foreground">
                  {data.name}
                </h2>
                <span
                  className={`rounded-full border px-2.5 py-0.5 text-[10px] font-bold capitalize ${statusPillClass(data.status)}`}
                >
                  {data.status}
                </span>
              </div>
              <p className="mt-0.5 flex flex-wrap items-center gap-2 text-xs text-muted">
                <span className="capitalize">{formatLabel(data.businessType)}</span>
                <span>·</span>
                <span className="font-mono">{data.slug}</span>
                <span>·</span>
                <span>Joined {data.createdAt.slice(0, 10)}</span>
              </p>
            </div>
          </div>

          {data.controlsReady && (
            <div className="flex flex-wrap items-center gap-2">
              <label className="flex items-center gap-2 rounded-xl border border-border bg-background/70 px-3 py-1.5 text-xs font-semibold text-muted">
                <span>Plan</span>
                <select
                  value={data.planCode}
                  disabled={pending}
                  aria-label="Business subscription plan"
                  onChange={(e) => {
                    const nextPlan = e.target.value as ValidPlanCode;
                    startTransition(async () => {
                      const res = await setOrganizationPlanAction(data.id, nextPlan);
                      if (res.ok) setData((prev) => ({ ...prev, planCode: nextPlan }));
                      setFeedbackMsg({ ok: res.ok, text: res.message });
                    });
                  }}
                  className="rounded-lg border border-border bg-surface px-2 py-1 text-xs font-bold capitalize text-foreground outline-none focus:border-primary"
                >
                  {VALID_PLAN_CODES.map((code) => (
                    <option key={code} value={code}>
                      {formatLabel(code)}
                    </option>
                  ))}
                </select>
              </label>

              <button
                type="button"
                disabled={pending}
                onClick={() => {
                  const nextVal = !data.onlinePaymentsEnabled;
                  startTransition(async () => {
                    const res = await setOrganizationOnlinePaymentsAction(data.id, nextVal);
                    if (res.ok) {
                      setData((prev) => ({ ...prev, onlinePaymentsEnabled: nextVal }));
                    }
                    setFeedbackMsg({ ok: res.ok, text: res.message });
                  });
                }}
                className={`inline-flex h-9 items-center gap-1.5 rounded-xl border px-3 text-xs font-bold transition-colors disabled:opacity-50 ${
                  data.onlinePaymentsEnabled
                    ? "border-success/25 bg-success/10 text-success hover:bg-success/20"
                    : "border-border bg-surface text-muted hover:text-foreground"
                }`}
              >
                <CreditCard className="h-3.5 w-3.5" />
                <span>Online Pay: {data.onlinePaymentsEnabled ? "ON" : "OFF"}</span>
              </button>
            </div>
          )}
        </div>

        {/* Setup & Health pills */}
        <div className="flex flex-wrap gap-2 border-t border-border/70 pt-3.5">
          {setupChecklist.map((item) => (
            <span
              key={item.label}
              className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[11px] font-semibold ${
                item.ready
                  ? "border-success/20 bg-success/10 text-success"
                  : "border-border bg-background text-muted"
              }`}
            >
              {item.ready ? (
                <CheckCircle2 className="h-3 w-3 shrink-0" />
              ) : (
                <CircleAlert className="h-3 w-3 shrink-0" />
              )}
              <span>{item.label}</span>
            </span>
          ))}
        </div>
      </section>

      {/* Per-Business Trial & Paid Expiry Controls */}
      <OrgSubscriptionControlCard
        organizationId={data.id}
        initialPlanCode={data.planCode}
        initialLifecycle={data.lifecycle}
        onUpdated={(nextPlanCode, nextLifecycle) =>
          setData((prev) => ({
            ...prev,
            planCode: nextPlanCode,
            lifecycle: nextLifecycle,
          }))
        }
      />

      {/* Master Admin Remote Order Security, Bio Mode & Loyalty Controls */}
      <OrgOrderSecurityControlCard
        organizationId={data.id}
        initial={data.securityControls}
      />

      {/* 6 Live Business KPIs */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
        {[
          { label: "Active Dishes", value: `${data.stats.activeDishes}/${data.stats.totalDishes}` },
          { label: "Active QRs", value: `${data.stats.activeQrs}/${data.stats.totalQrs}` },
          { label: "Orders", value: String(data.stats.totalOrders) },
          { label: "Gross Order Value", value: formatINR(data.stats.grossRevenueMinor).replace(".00", "") },
          { label: "Team Members", value: String(data.members.length) },
          {
            label: "Avg Rating",
            value: data.stats.avgRating === null ? "—" : `${data.stats.avgRating.toFixed(1)} ★`,
          },
        ].map((kpi) => (
          <div key={kpi.label} className="surface-card rounded-2xl p-4">
            <p className="text-[11px] font-medium text-muted">{kpi.label}</p>
            <p className="mt-1.5 text-xl font-extrabold text-foreground tabular-nums">
              {kpi.value}
            </p>
          </div>
        ))}
      </div>

      {/* Instant Client-Side Inspector Tabs */}
      <div className="surface-panel rounded-2xl p-4 sm:p-5 space-y-4">
        <div className="flex gap-1.5 overflow-x-auto no-scrollbar border-b border-border pb-3">
          {INSPECTOR_TABS.map((tab) => {
            const Icon = tab.icon;
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id)}
                className={`inline-flex shrink-0 items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-bold transition-colors ${
                  active
                    ? "bg-primary text-white shadow-xs"
                    : "bg-background text-muted hover:bg-surface-subtle hover:text-foreground"
                }`}
              >
                <Icon className="h-3.5 w-3.5" />
                <span>{tab.label}</span>
              </button>
            );
          })}
        </div>

        {/* Tab 1: Overview & Team */}
        {activeTab === "overview" && (
          <div className="grid gap-5 lg:grid-cols-2">
            <div className="space-y-2.5">
              <h3 className="flex items-center gap-1.5 text-sm font-bold text-foreground">
                <MapPin className="h-4 w-4 text-primary" />
                Outlets ({data.outlets.length})
              </h3>
              {data.outlets.length === 0 ? (
                <p className="rounded-xl border border-dashed border-border p-4 text-xs text-muted">
                  No outlets created yet.
                </p>
              ) : (
                <ul className="space-y-2">
                  {data.outlets.map((outlet) => (
                    <li
                      key={outlet.id}
                      className="rounded-xl border border-border bg-background/50 px-3.5 py-2.5 text-xs"
                    >
                      <p className="font-bold text-foreground">{outlet.name}</p>
                      <p className="mt-0.5 text-muted">
                        {[outlet.city, outlet.state, outlet.phone].filter(Boolean).join(" · ") ||
                          "No address / phone added yet"}
                      </p>
                    </li>
                  ))}
                </ul>
              )}
            </div>

            <div className="space-y-2.5">
              <h3 className="flex items-center gap-1.5 text-sm font-bold text-foreground">
                <Users className="h-4 w-4 text-primary" />
                Team &amp; Owners ({data.members.length})
              </h3>
              {data.members.length === 0 ? (
                <p className="rounded-xl border border-dashed border-border p-4 text-xs text-muted">
                  No members linked yet.
                </p>
              ) : (
                <ul className="divide-y divide-border overflow-hidden rounded-xl border border-border">
                  {data.members.map((m) => (
                    <li
                      key={m.id}
                      className="flex items-center justify-between gap-3 bg-surface px-3.5 py-2.5 text-xs"
                    >
                      <div className="min-w-0">
                        <p className="truncate font-bold text-foreground">
                          {m.fullName || m.email}
                        </p>
                        <p className="truncate text-muted">{m.email}</p>
                      </div>
                      <span className="shrink-0 rounded-full bg-primary-soft px-2.5 py-0.5 text-[10px] font-bold capitalize text-primary">
                        {formatLabel(m.roleKey)}
                      </span>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </div>
        )}

        {/* Tab 2: Menu & Offers */}
        {activeTab === "menu" && (
          <div className="space-y-2.5">
            {data.menuItems.length === 0 ? (
              <p className="rounded-xl border border-dashed border-border p-6 text-center text-xs text-muted">
                This business hasn&apos;t added any dishes yet.
              </p>
            ) : (
              <div className="grid gap-2.5 sm:grid-cols-2">
                {data.menuItems.map((item) => {
                  const hasOffer =
                    item.compareAtPriceMinor !== null &&
                    item.compareAtPriceMinor > item.basePriceMinor;
                  return (
                    <div
                      key={item.id}
                      className="flex items-center justify-between gap-3 rounded-xl border border-border bg-background/40 px-3.5 py-2.5 text-xs"
                    >
                      <div className="min-w-0">
                        <p className="truncate font-bold text-foreground">{item.name}</p>
                        <p className="truncate text-[11px] text-muted">
                          {item.categoryName ?? "Uncategorized"}
                          {item.dietaryType ? ` · ${formatLabel(item.dietaryType)}` : ""}
                        </p>
                      </div>
                      <div className="shrink-0 text-right">
                        <p className="font-extrabold text-foreground tabular-nums">
                          {formatINR(item.basePriceMinor).replace(".00", "")}
                        </p>
                        {hasOffer && item.compareAtPriceMinor !== null && (
                          <p className="text-[10px] font-semibold text-success line-through tabular-nums">
                            {formatINR(item.compareAtPriceMinor).replace(".00", "")}
                          </p>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        )}

        {/* Tab 3: QR Codes */}
        {activeTab === "qr" && (
          <div className="space-y-2.5">
            {data.qrCodes.length === 0 ? (
              <p className="rounded-xl border border-dashed border-border p-6 text-center text-xs text-muted">
                No QR codes generated yet.
              </p>
            ) : (
              <ul className="grid gap-2.5 sm:grid-cols-2 lg:grid-cols-3">
                {data.qrCodes.map((qr) => (
                  <li
                    key={qr.id}
                    className="flex items-center justify-between gap-2 rounded-xl border border-border bg-background/40 px-3.5 py-2.5 text-xs"
                  >
                    <div className="min-w-0">
                      <p className="truncate font-bold text-foreground">{qr.label}</p>
                      <p className="text-[11px] capitalize text-muted">
                        {formatLabel(qr.resourceType)} · {qr.createdAt.slice(0, 10)}
                      </p>
                    </div>
                    <span
                      className={`shrink-0 rounded-full border px-2 py-0.5 text-[10px] font-bold capitalize ${statusPillClass(qr.status)}`}
                    >
                      {qr.status}
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </div>
        )}

        {/* Tab 4: Orders */}
        {activeTab === "orders" && (
          <div className="space-y-2.5">
            {data.orders.length === 0 ? (
              <p className="rounded-xl border border-dashed border-border p-6 text-center text-xs text-muted">
                No orders placed yet.
              </p>
            ) : (
              <ul className="divide-y divide-border overflow-hidden rounded-xl border border-border">
                {data.orders.map((ord) => (
                  <li
                    key={ord.id}
                    className="flex flex-wrap items-center justify-between gap-2 bg-surface px-4 py-3 text-xs"
                  >
                    <div className="min-w-0">
                      <p className="font-bold text-foreground">{ord.orderNumber}</p>
                      <p className="truncate text-[11px] text-muted">
                        {ord.createdAt.slice(0, 16).replace("T", " ")}
                        {ord.customerNotes ? ` · ${ord.customerNotes}` : ""}
                      </p>
                    </div>
                    <div className="flex items-center gap-2">
                      <span
                        className={`rounded-full border px-2 py-0.5 text-[10px] font-bold capitalize ${statusPillClass(ord.status)}`}
                      >
                        {formatLabel(ord.status)}
                      </span>
                      <span className="font-extrabold text-foreground tabular-nums">
                        {formatINR(ord.totalMinor)}
                      </span>
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </div>
        )}

        {/* Tab 5: Ratings & Service Alerts */}
        {activeTab === "feedback" && (
          <div className="grid gap-5 lg:grid-cols-2">
            <div className="space-y-2.5">
              <h3 className="flex items-center gap-1.5 text-sm font-bold text-foreground">
                <Star className="h-4 w-4 text-amber-500" />
                Guest Ratings ({data.feedback.length})
              </h3>
              {data.feedback.length === 0 ? (
                <p className="rounded-xl border border-dashed border-border p-4 text-xs text-muted">
                  No ratings received yet.
                </p>
              ) : (
                <ul className="space-y-2">
                  {data.feedback.map((fb) => (
                    <li
                      key={fb.id}
                      className="rounded-xl border border-border bg-background/50 px-3.5 py-2.5 text-xs"
                    >
                      <div className="flex items-center justify-between">
                        <span className="font-extrabold text-amber-600">{fb.rating} / 5 ★</span>
                        <span className="text-[11px] text-muted">{fb.createdAt.slice(0, 10)}</span>
                      </div>
                      {fb.comment && <p className="mt-1 text-foreground/85">{fb.comment}</p>}
                    </li>
                  ))}
                </ul>
              )}
            </div>

            <div className="space-y-2.5">
              <h3 className="flex items-center gap-1.5 text-sm font-bold text-foreground">
                <Bell className="h-4 w-4 text-primary" />
                Table Service Alerts ({data.serviceRequests.length})
              </h3>
              {data.serviceRequests.length === 0 ? (
                <p className="rounded-xl border border-dashed border-border p-4 text-xs text-muted">
                  No service requests recorded yet.
                </p>
              ) : (
                <ul className="space-y-2">
                  {data.serviceRequests.map((req) => (
                    <li
                      key={req.id}
                      className="flex items-center justify-between gap-2 rounded-xl border border-border bg-background/50 px-3.5 py-2.5 text-xs"
                    >
                      <div className="min-w-0">
                        <p className="font-bold capitalize text-foreground">
                          {req.requestType} · {req.sourceLabel}
                        </p>
                        {req.note && <p className="truncate text-muted">{req.note}</p>}
                      </div>
                      <span
                        className={`shrink-0 rounded-full border px-2 py-0.5 text-[10px] font-bold capitalize ${statusPillClass(req.status)}`}
                      >
                        {req.status}
                      </span>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
