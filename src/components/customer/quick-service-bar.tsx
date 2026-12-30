"use client";

import { useRef, useState } from "react";
import {
  BellRing,
  Check,
  Droplets,
  Minus,
  Plus,
  ReceiptText,
  ShoppingBag,
} from "lucide-react";
import { AppModal } from "@/components/shared/app-modal";
import { CUSTOMER_COPY, type CustomerLang } from "@/lib/i18n/customer";
import { formatINR } from "@/lib/money";
import {
  DEFAULT_WATER_SERVICE_CONFIG,
  FREE_WATER_NOTE,
  clampWaterQuantity,
  formatWaterServiceNote,
  resolveEffectiveBottlePrice,
  type WaterServiceConfig,
} from "@/modules/orders/water-service";

type ServiceType = "waiter" | "bill" | "water";

export interface MatchedWaterBottleItem {
  id: string;
  name: string;
  basePriceMinorUnits: number;
}

function getNowMs(): number {
  return Date.now();
}

function WaterOptionModal({
  open,
  waterConfig,
  matchedBottleItem,
  sending,
  onClose,
  onRequestFree,
  onRequestBottle,
  onAddBottleToCart,
}: Readonly<{
  open: boolean;
  waterConfig: WaterServiceConfig;
  matchedBottleItem: MatchedWaterBottleItem | null;
  sending: boolean;
  onClose: () => void;
  onRequestFree: () => void;
  onRequestBottle: (quantity: number, label: string, priceMinorUnits: number) => void;
  onAddBottleToCart?: (itemId: string, qty: number) => void;
}>) {
  const [qty, setQty] = useState(1);
  const label = matchedBottleItem?.name || waterConfig.bottleLabel;
  const priceMinorUnits = resolveEffectiveBottlePrice(
    waterConfig.bottlePriceMinorUnits,
    matchedBottleItem?.basePriceMinorUnits,
  );
  const priceLabel =
    priceMinorUnits > 0
      ? `${formatINR(priceMinorUnits).replace(".00", "")} each`
      : "Confirm price with staff";
  const showFreeOption = waterConfig.mode === "both";

  return (
    <AppModal
      open={open}
      title="Need Drinking Water?"
      subtitle="Choose clearly so there are no surprises on your bill."
      onClose={onClose}
      maxWidth="sm"
    >
      <div className="space-y-3">
        {showFreeOption && (
          <button
            type="button"
            disabled={sending}
            onClick={onRequestFree}
            className="flex w-full items-center justify-between gap-3 rounded-2xl border border-emerald-200 bg-emerald-50/70 px-4 py-3.5 text-left transition-colors hover:border-emerald-300 hover:bg-emerald-50 disabled:opacity-60"
          >
            <div>
              <p className="text-sm font-bold text-foreground">
                Regular / RO Water
              </p>
              <p className="text-[11px] text-muted">
                Complimentary glass or jug water
              </p>
            </div>
            <span className="shrink-0 rounded-full bg-emerald-600 px-2.5 py-1 text-[10px] font-bold uppercase tracking-wide text-white">
              Free
            </span>
          </button>
        )}

        <div className="space-y-3 rounded-2xl border border-border bg-background/60 p-4">
          <div className="flex items-start justify-between gap-3">
            <div>
              <p className="text-sm font-bold text-foreground">{label}</p>
              <p className="text-[11px] font-semibold text-primary">
                {priceLabel}
              </p>
            </div>
            <div className="inline-flex h-8 items-center gap-2 rounded-xl border border-border bg-surface px-2">
              <button
                type="button"
                aria-label="Decrease water bottle quantity"
                onClick={() => setQty((n) => clampWaterQuantity(n - 1))}
                className="text-foreground hover:text-primary"
              >
                <Minus className="h-3.5 w-3.5" />
              </button>
              <span className="min-w-4 text-center text-xs font-bold tabular-nums">
                {qty}
              </span>
              <button
                type="button"
                aria-label="Increase water bottle quantity"
                onClick={() => setQty((n) => clampWaterQuantity(n + 1))}
                className="text-foreground hover:text-primary"
              >
                <Plus className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>

          <div className="grid gap-2 sm:grid-cols-2">
            {matchedBottleItem && onAddBottleToCart && (
              <button
                type="button"
                onClick={() => {
                  onAddBottleToCart(matchedBottleItem.id, qty);
                  onClose();
                }}
                className="btn-primary !h-10 !text-xs"
              >
                <ShoppingBag className="h-3.5 w-3.5" />
                <span>Add to Cart</span>
              </button>
            )}
            <button
              type="button"
              disabled={sending}
              onClick={() => onRequestBottle(qty, label, priceMinorUnits)}
              className={`${
                matchedBottleItem && onAddBottleToCart ? "btn-secondary" : "btn-primary sm:col-span-2"
              } !h-10 !text-xs`}
            >
              <Droplets className="h-3.5 w-3.5" />
              <span>{sending ? "Sending..." : "Ask Staff to Bring"}</span>
            </button>
          </div>
        </div>
      </div>
    </AppModal>
  );
}

export function QuickServiceBar({
  token,
  lang = "en",
  waterConfig = DEFAULT_WATER_SERVICE_CONFIG,
  matchedBottleItem = null,
  onAddBottleToCart,
}: Readonly<{
  token: string;
  lang?: CustomerLang;
  waterConfig?: WaterServiceConfig;
  matchedBottleItem?: MatchedWaterBottleItem | null;
  onAddBottleToCart?: (itemId: string, qty: number) => void;
}>) {
  const copy = CUSTOMER_COPY[lang];
  const [sending, setSending] = useState<ServiceType | null>(null);
  const [waterModalOpen, setWaterModalOpen] = useState(false);
  const cooldownUntilRef = useRef<number>(0);
  const [feedback, setFeedback] = useState<{ ok: boolean; text: string } | null>(null);

  const buttons: readonly { type: ServiceType; label: string; icon: typeof BellRing }[] = [
    { type: "waiter", label: copy.callWaiter, icon: BellRing },
    { type: "bill", label: copy.requestBill, icon: ReceiptText },
    { type: "water", label: copy.water, icon: Droplets },
  ];

  const sendRequest = async (requestType: ServiceType, note?: string) => {
    const now = getNowMs();
    if (now < cooldownUntilRef.current) {
      const waitSec = Math.ceil((cooldownUntilRef.current - now) / 1000);
      setFeedback({ ok: false, text: `Request already sent — please wait ${waitSec}s.` });
      return;
    }

    setSending(requestType);
    setFeedback(null);
    try {
      const res = await fetch("/api/customer/service-request", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ token, requestType, note }),
      });
      const data = await res.json();
      if (!res.ok) {
        setFeedback({
          ok: false,
          text: data?.error?.message ?? "Could not send request. Please wave to our staff.",
        });
        return;
      }
      cooldownUntilRef.current = getNowMs() + 30_000;
      setFeedback({ ok: true, text: data.message ?? "Request sent to staff!" });
    } catch {
      setFeedback({ ok: false, text: "Network error. Please wave to our staff." });
    } finally {
      setSending(null);
      setWaterModalOpen(false);
    }
  };

  const handleButtonClick = (type: ServiceType) => {
    if (type !== "water") {
      void sendRequest(type);
      return;
    }
    if (waterConfig.mode === "free_only") {
      void sendRequest("water", FREE_WATER_NOTE);
      return;
    }
    setWaterModalOpen(true);
  };

  return (
    <div className="space-y-2">
      <div className="grid grid-cols-3 gap-2">
        {buttons.map(({ type, label, icon: Icon }) => (
          <button
            key={type}
            type="button"
            disabled={sending !== null}
            onClick={() => handleButtonClick(type)}
            className="flex items-center justify-center gap-1.5 rounded-xl border border-border bg-surface px-2.5 py-2.5 text-[11px] font-bold text-foreground shadow-xs transition-colors hover:border-primary/40 hover:bg-primary-soft/50 hover:text-primary disabled:opacity-60 sm:text-xs"
          >
            <Icon className="h-3.5 w-3.5 shrink-0 text-primary" />
            <span className="truncate">{sending === type ? copy.sending : label}</span>
          </button>
        ))}
      </div>

      {feedback && (
        <output
          className={`flex items-center justify-center gap-1.5 rounded-xl border px-3 py-2 text-xs font-semibold ${
            feedback.ok
              ? "border-success/25 bg-success/10 text-success"
              : "border-amber-200 bg-amber-50 text-amber-800"
          }`}
        >
          {feedback.ok && <Check className="h-3.5 w-3.5 shrink-0" />}
          <span>{feedback.text}</span>
        </output>
      )}

      {waterModalOpen && (
        <WaterOptionModal
          open
          waterConfig={waterConfig}
          matchedBottleItem={matchedBottleItem}
          sending={sending === "water"}
          onClose={() => setWaterModalOpen(false)}
          onRequestFree={() => void sendRequest("water", FREE_WATER_NOTE)}
          onRequestBottle={(quantity, bottleLabel, bottlePriceMinorUnits) =>
            void sendRequest(
              "water",
              formatWaterServiceNote({
                kind: "bottle",
                quantity,
                bottleLabel,
                bottlePriceMinorUnits,
              }),
            )
          }
          onAddBottleToCart={
            onAddBottleToCart
              ? (itemId, qty) => {
                  onAddBottleToCart(itemId, qty);
                  setFeedback({
                    ok: true,
                    text: `${qty}× ${matchedBottleItem?.name ?? "Water Bottle"} added to cart.`,
                  });
                }
              : undefined
          }
        />
      )}
    </div>
  );
}
