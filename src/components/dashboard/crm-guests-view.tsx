"use client";

import { useMemo, useState } from "react";
import {
  CheckCircle2,
  Gift,
  HeartHandshake,
  Loader2,
  Phone,
  Repeat,
  Search,
  Star,
  UserRound,
} from "lucide-react";
import { formatINR } from "@/lib/money";
import { redeemLoyaltyRewardAction } from "@/modules/crm/actions";
import {
  computeLoyaltyProgress,
  normalizePhoneKey,
  type LoyaltyConfig,
} from "@/modules/crm/loyalty";
import type { GuestSummary } from "@/modules/crm/parse-guests";
import { parseFeedbackSource } from "@/modules/reviews/templates";

export interface FeedbackEntryRow {
  id: string;
  rating: number;
  comment: string | null;
  createdAt: string;
}

function GuestLoyaltyBar({
  guest,
  loyaltyConfig,
  redeemedCount,
  onRedeemed,
}: Readonly<{
  guest: GuestSummary;
  loyaltyConfig: LoyaltyConfig;
  redeemedCount: number;
  onRedeemed: (phoneKey: string, message: string) => void;
}>) {
  const [confirming, setConfirming] = useState(false);
  const [busy, setBusy] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const phoneKey = normalizePhoneKey(guest.phone);
  const prog = computeLoyaltyProgress(
    guest.visitCount,
    loyaltyConfig.targetOrders,
    loyaltyConfig.rewardLabel,
    redeemedCount,
  );

  const handleConfirm = async () => {
    if (!phoneKey) return;
    setBusy(true);
    setErrorMsg(null);
    const res = await redeemLoyaltyRewardAction({ phone: phoneKey, guestName: guest.name });
    setBusy(false);
    setConfirming(false);
    if (!res.ok) {
      setErrorMsg(res.message);
      return;
    }
    onRedeemed(phoneKey, res.message);
  };

  let label = `${prog.orderCount}/${prog.targetOrders} for ${prog.rewardLabel}`;
  if (prog.unlocked) {
    label = `${prog.rewardLabel} Unlocked (${prog.availableRewards}×)`;
  } else if (prog.redeemedCount > 0) {
    label = `${prog.redeemedCount} redeemed · ${prog.remainingOrders} left`;
  }

  return (
    <div className="space-y-1.5">
      <div className="flex items-center justify-between gap-2 text-[10px] font-bold">
        <span
          className={`inline-flex items-center gap-1 ${
            prog.unlocked ? "text-success" : "text-primary"
          }`}
        >
          <Gift className="h-3 w-3 shrink-0" />
          {label}
        </span>
        <span className="text-muted tabular-nums">{prog.progressPercent}%</span>
      </div>
      <div className="h-1.5 w-full overflow-hidden rounded-full bg-surface-subtle">
        <div
          className={`h-full rounded-full ${prog.unlocked ? "bg-success" : "bg-primary"}`}
          style={{ width: `${prog.progressPercent}%` }}
        />
      </div>
      {prog.unlocked && phoneKey && (
        <div className="flex items-center justify-end gap-1.5 pt-0.5">
          {confirming ? (
            <>
              <button
                type="button"
                disabled={busy}
                onClick={() => setConfirming(false)}
                className="rounded-lg border border-border px-2 py-0.5 text-[10px] font-semibold text-muted hover:text-foreground"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={busy}
                onClick={() => void handleConfirm()}
                className="inline-flex items-center gap-1 rounded-lg bg-success px-2 py-0.5 text-[10px] font-bold text-white disabled:opacity-60"
              >
                {busy ? (
                  <Loader2 className="h-2.5 w-2.5 animate-spin" />
                ) : (
                  <CheckCircle2 className="h-2.5 w-2.5" />
                )}
                Confirm Given
              </button>
            </>
          ) : (
            <button
              type="button"
              onClick={() => setConfirming(true)}
              className="rounded-lg bg-success/10 px-2.5 py-0.5 text-[10px] font-bold text-success hover:bg-success/20"
            >
              Mark Redeemed
            </button>
          )}
        </div>
      )}
      {errorMsg && <p className="text-[10px] font-semibold text-danger">{errorMsg}</p>}
    </div>
  );
}

export function CrmGuestsView({
  guests,
  feedbackList = [],
  loyaltyConfig,
  initialRedeemedByPhone = {},
}: Readonly<{
  guests: GuestSummary[];
  feedbackList?: FeedbackEntryRow[];
  loyaltyConfig?: LoyaltyConfig;
  initialRedeemedByPhone?: Record<string, number>;
}>) {
  const [query, setQuery] = useState("");
  const [repeatOnly, setRepeatOnly] = useState(false);
  const [redeemedMap, setRedeemedMap] = useState<Record<string, number>>(initialRedeemedByPhone);
  const [toast, setToast] = useState<string | null>(null);

  const handleRedeemed = (phoneKey: string, message: string) => {
    setRedeemedMap((prev) => ({ ...prev, [phoneKey]: (prev[phoneKey] ?? 0) + 1 }));
    setToast(message);
  };

  const stats = useMemo(() => {
    const repeat = guests.filter((g) => g.visitCount > 1).length;
    const totalSpend = guests.reduce((sum, g) => sum + g.totalSpendMinorUnits, 0);
    const avgRating =
      feedbackList.length > 0
        ? (
            feedbackList.reduce((sum, f) => sum + f.rating, 0) / feedbackList.length
          ).toFixed(1)
        : null;
    return { total: guests.length, repeat, totalSpend, avgRating };
  }, [guests, feedbackList]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return guests.filter((g) => {
      if (repeatOnly && g.visitCount < 2) return false;
      if (
        q &&
        !g.name.toLowerCase().includes(q) &&
        !(g.phone ?? "").toLowerCase().includes(q)
      ) {
        return false;
      }
      return true;
    });
  }, [guests, query, repeatOnly]);

  return (
    <div className="space-y-5">
      {toast && (
        <div className="flex items-center justify-between gap-2 rounded-xl border border-success/30 bg-success/10 px-4 py-2.5 text-xs font-semibold text-success">
          <span className="inline-flex items-center gap-1.5">
            <CheckCircle2 className="h-4 w-4 shrink-0" />
            {toast}
          </span>
          <button
            type="button"
            onClick={() => setToast(null)}
            className="text-[11px] font-bold underline"
          >
            Dismiss
          </button>
        </div>
      )}

      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4 sm:gap-4">
        <div className="surface-card rounded-2xl p-3.5 sm:p-4">
          <p className="text-[10px] font-semibold uppercase tracking-wider text-muted sm:text-[11px]">
            Guests
          </p>
          <p className="mt-1 text-xl font-extrabold text-foreground tabular-nums sm:text-2xl">
            {stats.total}
          </p>
        </div>
        <div className="surface-card rounded-2xl p-3.5 sm:p-4">
          <p className="text-[10px] font-semibold uppercase tracking-wider text-primary sm:text-[11px]">
            Repeat
          </p>
          <p className="mt-1 text-xl font-extrabold text-foreground tabular-nums sm:text-2xl">
            {stats.repeat}
          </p>
        </div>
        <div className="surface-card rounded-2xl p-3.5 sm:p-4">
          <p className="text-[10px] font-semibold uppercase tracking-wider text-success sm:text-[11px]">
            Spend
          </p>
          <p className="mt-1 truncate text-lg font-extrabold text-foreground tabular-nums sm:text-2xl">
            {formatINR(stats.totalSpend).replace(".00", "")}
          </p>
        </div>
        <div className="surface-card rounded-2xl p-3.5 sm:p-4">
          <p className="text-[10px] font-semibold uppercase tracking-wider text-amber-700 sm:text-[11px]">
            Avg Rating
          </p>
          <p className="mt-1 flex items-center gap-1 text-xl font-extrabold text-foreground tabular-nums sm:text-2xl">
            <Star className="h-4 w-4 fill-amber-400 text-amber-400" />
            {stats.avgRating ?? "—"}
          </p>
        </div>
      </div>

      {/* Real Guest Feedback Section */}
      {feedbackList.length > 0 && (
        <section className="surface-panel space-y-3 rounded-2xl p-4 sm:p-6">
          <div className="flex items-center justify-between gap-2">
            <h2 className="text-base font-bold text-foreground">
              Recent Guest Ratings &amp; Reviews ({feedbackList.length})
            </h2>
            <span className="inline-flex items-center gap-1 rounded-full bg-amber-50 px-2.5 py-0.5 text-xs font-bold text-amber-800">
              <Star className="h-3 w-3 fill-amber-400 text-amber-400" />
              {stats.avgRating} / 5
            </span>
          </div>
          <div className="grid gap-2.5 sm:grid-cols-2 lg:grid-cols-3">
            {feedbackList.slice(0, 12).map((fb) => {
              const parsed = parseFeedbackSource(fb.comment);
              return (
                <div
                  key={fb.id}
                  className="space-y-1.5 rounded-xl border border-border bg-background/60 p-3.5"
                >
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-1.5">
                      <div className="flex gap-0.5">
                        {[1, 2, 3, 4, 5].map((star) => (
                          <Star
                            key={star}
                            className={`h-3.5 w-3.5 ${
                              star <= fb.rating ? "fill-amber-400 text-amber-400" : "text-border"
                            }`}
                          />
                        ))}
                      </div>
                      {parsed.source === "google" && (
                        <span className="rounded-full bg-primary-soft px-1.5 py-0.5 text-[9px] font-bold uppercase tracking-wide text-primary">
                          Google Draft
                        </span>
                      )}
                    </div>
                    <span className="text-[10px] text-muted">{fb.createdAt.slice(0, 10)}</span>
                  </div>
                  <p className="text-xs text-foreground">
                    {parsed.text || "Rated via QR order tracker"}
                  </p>
                </div>
              );
            })}
          </div>
        </section>
      )}

      {/* Guest Directory */}
      <div className="surface-panel space-y-4 rounded-2xl p-4 sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => setRepeatOnly(false)}
              className={`rounded-full px-3.5 py-1.5 text-xs font-semibold ${
                repeatOnly ? "bg-background text-muted" : "bg-primary text-white"
              }`}
            >
              All ({stats.total})
            </button>
            <button
              type="button"
              onClick={() => setRepeatOnly(true)}
              className={`inline-flex items-center gap-1 rounded-full px-3.5 py-1.5 text-xs font-semibold ${
                repeatOnly
                  ? "bg-primary text-white"
                  : "bg-primary-soft text-primary hover:bg-primary/15"
              }`}
            >
              <Repeat className="h-3 w-3" />
              Repeat ({stats.repeat})
            </button>
          </div>

          <div className="relative w-full sm:w-56">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-muted" />
            <input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search name or phone..."
              className="input-field !py-1.5 !pl-8 !text-xs"
            />
          </div>
        </div>

        {filtered.length === 0 ? (
          <div className="py-10 text-center space-y-2">
            <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-primary-soft text-primary">
              <HeartHandshake className="h-6 w-6" />
            </div>
            <p className="text-sm font-bold text-foreground">No guest profiles yet</p>
            <p className="mx-auto max-w-md text-xs leading-relaxed text-muted">
              Whenever customers enter their optional name or phone while placing a QR order,
              their visit count and total spend appear here automatically.
            </p>
          </div>
        ) : (
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {filtered.map((guest) => {
              const phoneKey = normalizePhoneKey(guest.phone);
              const redeemedCount = phoneKey ? (redeemedMap[phoneKey] ?? 0) : 0;
              return (
                <div
                  key={guest.key}
                  className="flex flex-col justify-between gap-3 rounded-2xl border border-border bg-background/50 p-4"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex min-w-0 items-center gap-2.5">
                      <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-primary-soft text-primary">
                        <UserRound className="h-4 w-4" />
                      </span>
                      <div className="min-w-0">
                        <h3 className="truncate text-sm font-bold text-foreground">{guest.name}</h3>
                        {guest.phone ? (
                          <a
                            href={`tel:${guest.phone}`}
                            className="mt-0.5 inline-flex items-center gap-1 text-[11px] font-medium text-muted hover:text-primary"
                          >
                            <Phone className="h-3 w-3" />
                            {guest.phone}
                          </a>
                        ) : (
                          <p className="mt-0.5 text-[11px] text-muted">
                            {guest.lastSource ?? "QR Guest"}
                          </p>
                        )}
                      </div>
                    </div>
                    <span className="shrink-0 rounded-full bg-surface-subtle px-2 py-0.5 text-[10px] font-bold text-foreground tabular-nums">
                      {guest.visitCount} {guest.visitCount === 1 ? "order" : "orders"}
                    </span>
                  </div>

                  {loyaltyConfig?.enabled && (
                    <GuestLoyaltyBar
                      guest={guest}
                      loyaltyConfig={loyaltyConfig}
                      redeemedCount={redeemedCount}
                      onRedeemed={handleRedeemed}
                    />
                  )}

                  <div className="flex items-center justify-between border-t border-border/70 pt-2.5 text-xs">
                    <span className="text-muted">Last: {guest.lastVisitAt.slice(0, 10)}</span>
                    <span className="font-extrabold text-foreground tabular-nums">
                      {formatINR(guest.totalSpendMinorUnits)}
                    </span>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
