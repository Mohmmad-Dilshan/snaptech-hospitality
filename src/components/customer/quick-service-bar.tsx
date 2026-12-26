"use client";

import { useRef, useState } from "react";
import { BellRing, Check, Droplets, ReceiptText } from "lucide-react";
import { CUSTOMER_COPY, type CustomerLang } from "@/lib/i18n/customer";

type ServiceType = "waiter" | "bill" | "water";

function getNowMs(): number {
  return Date.now();
}

export function QuickServiceBar({
  token,
  lang = "en",
}: Readonly<{
  token: string;
  lang?: CustomerLang;
}>) {
  const copy = CUSTOMER_COPY[lang];
  const [sending, setSending] = useState<ServiceType | null>(null);
  const cooldownUntilRef = useRef<number>(0);
  const [feedback, setFeedback] = useState<{ ok: boolean; text: string } | null>(null);

  const buttons: readonly { type: ServiceType; label: string; icon: typeof BellRing }[] = [
    { type: "waiter", label: copy.callWaiter, icon: BellRing },
    { type: "bill", label: copy.requestBill, icon: ReceiptText },
    { type: "water", label: copy.water, icon: Droplets },
  ];

  const sendRequest = async (requestType: ServiceType) => {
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
        body: JSON.stringify({ token, requestType }),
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
    }
  };

  return (
    <div className="space-y-2">
      <div className="grid grid-cols-3 gap-2">
        {buttons.map(({ type, label, icon: Icon }) => (
          <button
            key={type}
            type="button"
            disabled={sending !== null}
            onClick={() => void sendRequest(type)}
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
    </div>
  );
}
