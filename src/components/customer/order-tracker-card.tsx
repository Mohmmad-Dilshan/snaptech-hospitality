"use client";

import { useCallback, useEffect, useState } from "react";
import {
  Check,
  CheckCircle2,
  ChefHat,
  Clock,
  Copy,
  CreditCard,
  ExternalLink,
  RefreshCw,
  Star,
  UtensilsCrossed,
  XCircle,
} from "lucide-react";
import { formatINR } from "@/lib/money";
import { CUSTOMER_COPY, type CustomerLang } from "@/lib/i18n/customer";
import { GoogleReviewModal } from "@/components/customer/google-review-modal";
import { isSafeGoogleReviewUrl } from "@/modules/reviews/templates";

interface RazorpayCheckoutInstance {
  open: () => void;
}

type RazorpayConstructor = new (options: Record<string, unknown>) => RazorpayCheckoutInstance;

declare global {
  interface Window {
    Razorpay?: RazorpayConstructor;
  }
}

function loadRazorpayScript(): Promise<boolean> {
  if (globalThis.window === undefined) return Promise.resolve(false);
  if (globalThis.window.Razorpay) return Promise.resolve(true);
  return new Promise((resolve) => {
    const script = document.createElement("script");
    script.src = "https://checkout.razorpay.com/v1/checkout.js";
    script.async = true;
    script.onload = () => resolve(true);
    script.onerror = () => resolve(false);
    document.body.appendChild(script);
  });
}

export interface TrackedOrderItem {
  itemName: string;
  quantity: number;
  lineTotalMinorUnits: number;
}

export interface TrackedOrder {
  orderNumber: string;
  status: string;
  paymentStatus?: string;
  subtotalMinorUnits?: number;
  taxMinorUnits?: number;
  totalMinorUnits: number;
  createdAt?: string;
  updatedAt?: string;
  tableLabel?: string;
  items?: TrackedOrderItem[];
}

const PROGRESS_STEPS = [
  { key: "pending", icon: Clock },
  { key: "confirmed", icon: Check },
  { key: "preparing", icon: ChefHat },
  { key: "ready", icon: UtensilsCrossed },
  { key: "served", icon: CheckCircle2 },
] as const;

const TERMINAL_STATUSES = new Set(["served", "completed", "cancelled"]);

function getStepIndex(status: string): number {
  if (status === "completed") return PROGRESS_STEPS.length - 1;
  const idx = PROGRESS_STEPS.findIndex((step) => step.key === status);
  return idx === -1 ? 0 : idx;
}

export function OrderTrackerCard({
  token,
  initialOrder,
  tableLabel,
  venueName,
  googleReviewUrl,
  lang = "en",
  onlinePaymentsEnabled = false,
  hideAutoPoll = false,
  onOrderUpdated,
  onOrderMore,
}: Readonly<{
  token: string;
  initialOrder: TrackedOrder;
  tableLabel?: string;
  venueName?: string;
  googleReviewUrl?: string | null;
  lang?: CustomerLang;
  onlinePaymentsEnabled?: boolean;
  hideAutoPoll?: boolean;
  onOrderUpdated?: (updated: TrackedOrder) => void;
  onOrderMore: () => void;
}>) {
  const copy = CUSTOMER_COPY[lang];
  const [order, setOrder] = useState<TrackedOrder>(initialOrder);
  const [prevInitial, setPrevInitial] = useState<TrackedOrder>(initialOrder);
  if (initialOrder !== prevInitial) {
    setPrevInitial(initialOrder);
    setOrder(initialOrder);
  }
  const [refreshing, setRefreshing] = useState(false);
  const [paying, setPaying] = useState(false);
  const [copied, setCopied] = useState(false);
  const [lastError, setLastError] = useState<string | null>(null);

  // Post-order star rating state
  const [rating, setRating] = useState(0);
  const [comment, setComment] = useState("");
  const [submittingRating, setSubmittingRating] = useState(false);
  const [ratingDone, setRatingDone] = useState(false);
  const [ratingError, setRatingError] = useState<string | null>(null);
  const [reviewModalOpen, setReviewModalOpen] = useState(false);

  const safeGoogleUrl = isSafeGoogleReviewUrl(googleReviewUrl)
    ? googleReviewUrl!.trim()
    : null;

  const isTerminal = TERMINAL_STATUSES.has(order.status);

  const fetchLatest = useCallback(async () => {
    setRefreshing(true);
    setLastError(null);
    try {
      const qs = new URLSearchParams({ token, orderNumber: order.orderNumber });
      const res = await fetch(`/api/customer/orders/status?${qs.toString()}`, {
        cache: "no-store",
      });
      const data = await res.json();
      if (!res.ok || !data?.order) {
        setLastError(data?.error?.message ?? "Could not refresh status right now.");
        return;
      }
      const next = data.order as TrackedOrder;
      setOrder(next);
      onOrderUpdated?.(next);
    } catch {
      setLastError("Offline — showing last known status.");
    } finally {
      setRefreshing(false);
    }
  }, [token, order.orderNumber, onOrderUpdated]);

  useEffect(() => {
    if (hideAutoPoll || isTerminal) return;
    const timer = setInterval(() => {
      void fetchLatest();
    }, 12000);
    return () => clearInterval(timer);
  }, [fetchLatest, hideAutoPoll, isTerminal]);

  const copyOrderNo = async () => {
    try {
      await navigator.clipboard.writeText(order.orderNumber);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      setCopied(false);
    }
  };

  const submitFeedback = async () => {
    if (rating < 1) return;
    setSubmittingRating(true);
    setRatingError(null);
    try {
      const res = await fetch("/api/customer/feedback", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          token,
          orderNumber: order.orderNumber,
          rating,
          comment: comment.trim() || undefined,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setRatingError(data?.error?.message ?? "Could not save rating.");
        return;
      }
      setRatingDone(true);
    } catch {
      setRatingError("Network error while sending rating.");
    } finally {
      setSubmittingRating(false);
    }
  };

  const currentIdx = getStepIndex(order.status);
  const isCancelled = order.status === "cancelled";
  const headline =
    copy.statusHeadlines[order.status as keyof typeof copy.statusHeadlines] ??
    copy.statusHeadlines.pending;

  return (
    <div className="space-y-4">
      <div className="surface-panel space-y-5 rounded-3xl p-5 sm:p-7">
        <div className="text-center">
          <div
            className={`mx-auto flex h-14 w-14 items-center justify-center rounded-full ${
              isCancelled ? "bg-danger/10 text-danger" : "bg-success/10 text-success"
            }`}
          >
            {isCancelled ? (
              <XCircle className="h-8 w-8" />
            ) : (
              <CheckCircle2 className="h-8 w-8" />
            )}
          </div>
          <h2 className="mt-3 text-xl font-extrabold tracking-tight text-foreground">
            {headline}
          </h2>
          <p className="mt-1 text-xs text-muted">
            {isTerminal ? copy.thanksOrder : copy.liveUpdatesHint}
            {tableLabel ? ` · ${tableLabel}` : ""}
          </p>
        </div>

        {/* Live 5-step progress tracker */}
        {!isCancelled && (
          <div className="grid grid-cols-5 gap-1 pt-1">
            {PROGRESS_STEPS.map((step, idx) => {
              const Icon = step.icon;
              const done = idx <= currentIdx;
              const current = idx === currentIdx && !isTerminal;
              return (
                <div key={step.key} className="flex flex-col items-center text-center">
                  <div
                    className={`flex h-9 w-9 items-center justify-center rounded-full border transition-all ${
                      done
                        ? "border-primary bg-primary text-white"
                        : "border-border bg-background text-muted"
                    } ${current ? "ring-4 ring-primary/15" : ""}`}
                  >
                    <Icon className="h-4 w-4" />
                  </div>
                  <span
                    className={`mt-1.5 text-[10px] font-semibold leading-tight ${
                      done ? "text-foreground" : "text-muted"
                    }`}
                  >
                    {copy.statusSteps[step.key]}
                  </span>
                </div>
              );
            })}
          </div>
        )}

        {/* Order meta & bill summary */}
        <div className="space-y-2.5 rounded-2xl border border-border bg-background p-4 text-sm">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs text-muted">{copy.orderNo}</span>
            <button
              type="button"
              onClick={() => void copyOrderNo()}
              className="inline-flex items-center gap-1.5 font-mono text-xs font-bold text-foreground hover:text-primary"
            >
              {order.orderNumber}
              {copied ? (
                <Check className="h-3.5 w-3.5 text-success" />
              ) : (
                <Copy className="h-3.5 w-3.5 text-muted" />
              )}
            </button>
          </div>

          <div className="flex items-center justify-between gap-2">
            <span className="text-xs text-muted">{copy.payment}</span>
            <span
              className={`rounded-full px-2.5 py-0.5 text-[11px] font-bold ${
                order.paymentStatus === "paid"
                  ? "bg-success/10 text-success"
                  : "bg-amber-50 text-amber-800"
              }`}
            >
              {order.paymentStatus === "paid" ? copy.paid : copy.payAtVenue}
            </span>
          </div>

          {order.items && order.items.length > 0 && (
            <ul className="space-y-1 border-t border-border pt-2.5 text-xs">
              {order.items.map((it, idx) => (
                <li key={`${it.itemName}-${idx}`} className="flex justify-between gap-2">
                  <span className="truncate text-foreground">
                    {it.quantity}× {it.itemName}
                  </span>
                  <span className="shrink-0 font-semibold text-foreground tabular-nums">
                    {formatINR(it.lineTotalMinorUnits)}
                  </span>
                </li>
              ))}
            </ul>
          )}

          {order.subtotalMinorUnits != null && order.taxMinorUnits != null && (
            <div className="space-y-1 border-t border-border pt-2 text-xs text-muted">
              <div className="flex justify-between tabular-nums">
                <span>{copy.itemTotal}</span>
                <span>{formatINR(order.subtotalMinorUnits)}</span>
              </div>
              <div className="flex justify-between tabular-nums">
                <span>{copy.gst}</span>
                <span>{formatINR(order.taxMinorUnits)}</span>
              </div>
            </div>
          )}

          <div className="flex justify-between border-t border-border pt-2.5 font-bold">
            <span className="text-foreground">{copy.totalInclGst}</span>
            <span className="text-foreground tabular-nums">
              {formatINR(order.totalMinorUnits)}
            </span>
          </div>
        </div>

        {lastError && (
          <p className="text-center text-xs font-medium text-muted">{lastError}</p>
        )}

        {onlinePaymentsEnabled && !isCancelled && order.paymentStatus !== "paid" && (
          <button
            type="button"
            disabled={paying}
            onClick={() => {
              void (async () => {
                setPaying(true);
                setLastError(null);
                try {
                  const res = await fetch("/api/customer/payments/create", {
                    method: "POST",
                    headers: { "Content-Type": "application/json" },
                    body: JSON.stringify({ token, orderNumber: order.orderNumber }),
                  });
                  const data = (await res.json()) as {
                    keyId?: string;
                    razorpayOrderId?: string;
                    amount?: number;
                    currency?: string;
                    error?: { message?: string };
                  };
                  if (!res.ok || !data.keyId || !data.razorpayOrderId) {
                    setLastError(data.error?.message ?? "Online payment unavailable right now.");
                    return;
                  }
                  const loaded = await loadRazorpayScript();
                  if (!loaded || !globalThis.window.Razorpay) {
                    setLastError("Could not load payment window. Please pay at counter.");
                    return;
                  }
                  const checkout = new globalThis.window.Razorpay({
                    key: data.keyId,
                    amount: data.amount,
                    currency: data.currency ?? "INR",
                    order_id: data.razorpayOrderId,
                    name: "Snaptech Hospitality",
                    description: `Order ${order.orderNumber}`,
                    handler: () => {
                      void fetchLatest();
                    },
                  });
                  checkout.open();
                } catch {
                  setLastError("Network error starting online payment.");
                } finally {
                  setPaying(false);
                }
              })();
            }}
            className="inline-flex h-11 w-full items-center justify-center gap-2 rounded-2xl bg-emerald-600 px-4 text-xs font-bold text-white shadow-xs transition-colors hover:bg-emerald-700 disabled:opacity-60"
          >
            <CreditCard className="h-4 w-4" />
            {paying ? "Starting payment..." : `Pay Online (${formatINR(order.totalMinorUnits)})`}
          </button>
        )}

        <div className="grid grid-cols-2 gap-2.5">
          <button
            type="button"
            onClick={() => void fetchLatest()}
            disabled={refreshing}
            className="btn-secondary !h-10 !text-xs"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${refreshing ? "animate-spin" : ""}`} />
            {copy.refreshStatus}
          </button>
          <button
            type="button"
            onClick={onOrderMore}
            className="btn-primary !h-10 !text-xs"
          >
            {copy.orderMore}
          </button>
        </div>
      </div>

      {/* Post-order 1-5 star rating card */}
      {!isCancelled && (
        <div className="surface-panel rounded-3xl p-5 text-center space-y-3">
          {ratingDone ? (
            <div className="flex flex-col items-center gap-1.5 py-2">
              <div className="flex gap-1 text-amber-400">
                {[1, 2, 3, 4, 5].map((n) => (
                  <Star
                    key={n}
                    className={`h-5 w-5 ${n <= rating ? "fill-amber-400" : "text-border"}`}
                  />
                ))}
              </div>
              <p className="text-sm font-bold text-success">{copy.ratingThanks}</p>
            </div>
          ) : (
            <>
              <div>
                <h3 className="text-sm font-bold text-foreground">{copy.rateTitle}</h3>
                <p className="mt-0.5 text-[11px] text-muted">{copy.rateSubtitle}</p>
              </div>
              <div className="flex justify-center gap-2">
                {[1, 2, 3, 4, 5].map((star) => (
                  <button
                    key={star}
                    type="button"
                    aria-label={`${star} star rating`}
                    onClick={() => setRating(star)}
                    className="rounded-xl p-1.5 transition-transform hover:scale-110"
                  >
                    <Star
                      className={`h-7 w-7 ${
                        star <= rating
                          ? "fill-amber-400 text-amber-400"
                          : "text-border-strong hover:text-amber-300"
                      }`}
                    />
                  </button>
                ))}
              </div>
              {rating > 0 && (
                <div className="space-y-2.5 pt-1">
                  <input
                    value={comment}
                    onChange={(e) => setComment(e.target.value)}
                    placeholder={copy.rateCommentPlaceholder}
                    maxLength={400}
                    className="input-field !text-xs"
                  />
                  {ratingError && (
                    <p className="text-xs font-semibold text-danger">{ratingError}</p>
                  )}
                  <button
                    type="button"
                    disabled={submittingRating}
                    onClick={() => void submitFeedback()}
                    className="btn-primary !h-10 w-full !text-xs"
                  >
                    {submittingRating ? copy.sending : copy.submitRating}
                  </button>
                </div>
              )}
            </>
          )}
          {safeGoogleUrl && (
            <div className="border-t border-border pt-3">
              <button
                type="button"
                onClick={() => setReviewModalOpen(true)}
                className="inline-flex h-10 w-full items-center justify-center gap-2 rounded-xl border border-amber-200 bg-amber-50/80 px-3 text-xs font-bold text-foreground transition-colors hover:border-amber-300 hover:bg-amber-50"
              >
                <Star className="h-3.5 w-3.5 fill-amber-400 text-amber-500" />
                <span>Write &amp; Copy for Google</span>
                <ExternalLink className="h-3.5 w-3.5 text-muted" />
              </button>
            </div>
          )}
        </div>
      )}

      {reviewModalOpen && safeGoogleUrl && (
        <GoogleReviewModal
          open
          token={token}
          orderNumber={order.orderNumber}
          venueName={venueName ?? "our venue"}
          reviewUrl={safeGoogleUrl}
          initialRating={rating > 0 ? rating : 5}
          initialNote={comment}
          onClose={() => setReviewModalOpen(false)}
        />
      )}
    </div>
  );
}
