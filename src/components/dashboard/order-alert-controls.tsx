"use client";

import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { Bell, BellOff, BellRing, X } from "lucide-react";
import {
  playOrderBell,
  playServiceAlertBell,
  showBrowserOrderNotification,
  unlockOrderBellAudio,
} from "@/lib/audio/order-bell";

const SOUND_PREF_KEY = "snaptech_order_sound_enabled";
const SOUND_PREF_EVENT = "snaptech-sound-pref-changed";

export interface IncomingAlertBannerState {
  kind: "order" | "service";
  title: string;
  subtitle: string;
}

function readStoredSoundPref(): boolean {
  if (typeof window === "undefined") return true;
  try {
    const raw = window.localStorage.getItem(SOUND_PREF_KEY);
    return raw === null ? true : raw === "1";
  } catch {
    return true;
  }
}

function persistSoundPref(enabled: boolean): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(SOUND_PREF_KEY, enabled ? "1" : "0");
    window.dispatchEvent(new Event(SOUND_PREF_EVENT));
  } catch {
    // Ignore storage errors in private mode.
  }
}

function subscribeSoundPref(onStoreChange: () => void): () => void {
  if (typeof window === "undefined") return () => undefined;
  window.addEventListener("storage", onStoreChange);
  window.addEventListener(SOUND_PREF_EVENT, onStoreChange);
  return () => {
    window.removeEventListener("storage", onStoreChange);
    window.removeEventListener(SOUND_PREF_EVENT, onStoreChange);
  };
}

function requestDesktopNotificationPermission(): void {
  if (typeof window === "undefined" || !("Notification" in window)) return;
  if (Notification.permission === "default") {
    void Notification.requestPermission().catch(() => undefined);
  }
}

function countUnseenIds(seen: Set<string>, ids: readonly string[]): number {
  let added = 0;
  for (const id of ids) {
    if (!seen.has(id)) {
      seen.add(id);
      added += 1;
    }
  }
  return added;
}

/**
 * Tracks new incoming order IDs and guest service alert IDs across auto-sync refreshes.
 * Rings distinct hospitality chimes, flashes browser tab title, and surfaces an instant toast.
 */
export function useLiveAlertBell(params: {
  orderIds: readonly string[];
  latestOrderLabel?: string | null;
  alertIds?: readonly string[];
}) {
  const { orderIds, latestOrderLabel, alertIds = [] } = params;
  const soundEnabled = useSyncExternalStore(
    subscribeSoundPref,
    readStoredSoundPref,
    () => true,
  );
  const [banner, setBanner] = useState<IncomingAlertBannerState | null>(null);

  const seenOrdersRef = useRef<Set<string> | null>(null);
  const seenAlertsRef = useRef<Set<string> | null>(null);
  const originalTitleRef = useRef<string | null>(null);

  useEffect(() => {
    if (typeof document !== "undefined" && originalTitleRef.current === null) {
      originalTitleRef.current = document.title;
    }
  }, []);

  // Detect newly arrived orders (never ring on initial page load)
  useEffect(() => {
    if (seenOrdersRef.current === null) {
      seenOrdersRef.current = new Set(orderIds);
      return;
    }

    const newCount = countUnseenIds(seenOrdersRef.current, orderIds);
    if (newCount === 0) return;

    const title =
      newCount === 1 ? "New Order Arrived!" : `${newCount} New Orders Arrived!`;
    const subtitle = latestOrderLabel
      ? `Latest: ${latestOrderLabel} — please review & accept.`
      : "Check your Live Orders queue now.";

    if (soundEnabled) {
      playOrderBell();
    }
    showBrowserOrderNotification(title, subtitle);
    if (typeof document !== "undefined") {
      document.title = `(${newCount}) 🔔 New Order! — Snaptech`;
    }

    const timer = window.setTimeout(() => {
      setBanner({ kind: "order", title, subtitle });
    }, 0);
    return () => window.clearTimeout(timer);
  }, [orderIds, latestOrderLabel, soundEnabled]);

  // Detect newly arrived guest service alerts (Call Waiter / Bill / Water)
  useEffect(() => {
    if (seenAlertsRef.current === null) {
      seenAlertsRef.current = new Set(alertIds);
      return;
    }

    const newAlerts = countUnseenIds(seenAlertsRef.current, alertIds);
    if (newAlerts === 0) return;

    if (soundEnabled) {
      playServiceAlertBell();
    }

    const timer = window.setTimeout(() => {
      setBanner({
        kind: "service",
        title: newAlerts === 1 ? "Guest Alert!" : `${newAlerts} Guest Alerts!`,
        subtitle: "A table requested Waiter, Bill, or Water.",
      });
    }, 0);
    return () => window.clearTimeout(timer);
  }, [alertIds, soundEnabled]);

  const dismissBanner = () => {
    setBanner(null);
    if (typeof document !== "undefined" && originalTitleRef.current) {
      document.title = originalTitleRef.current;
    }
  };

  const toggleSound = () => {
    const next = !soundEnabled;
    persistSoundPref(next);
    if (next) {
      unlockOrderBellAudio();
      requestDesktopNotificationPermission();
      playOrderBell();
    }
  };

  const testBell = () => {
    unlockOrderBellAudio();
    requestDesktopNotificationPermission();
    playOrderBell();
    setBanner({
      kind: "order",
      title: "Bell Test Successful",
      subtitle: "You'll hear this chime automatically whenever a new order arrives.",
    });
  };

  return {
    soundEnabled,
    banner,
    dismissBanner,
    toggleSound,
    testBell,
  };
}

export function OrderSoundControls({
  soundEnabled,
  onToggleSound,
  onTestBell,
}: Readonly<{
  soundEnabled: boolean;
  onToggleSound: () => void;
  onTestBell: () => void;
}>) {
  return (
    <div className="flex items-center gap-1.5">
      <button
        type="button"
        onClick={onToggleSound}
        aria-pressed={soundEnabled}
        title={soundEnabled ? "Mute new order ring" : "Enable new order ring"}
        className={`inline-flex items-center gap-1.5 rounded-xl border px-3 py-1.5 text-xs font-semibold transition-colors ${
          soundEnabled
            ? "border-success/25 bg-success/10 text-success hover:bg-success/15"
            : "border-border bg-surface text-muted hover:text-foreground"
        }`}
      >
        {soundEnabled ? (
          <Bell className="h-3.5 w-3.5" />
        ) : (
          <BellOff className="h-3.5 w-3.5" />
        )}
        <span className="hidden sm:inline">{soundEnabled ? "Ring ON" : "Muted"}</span>
      </button>

      <button
        type="button"
        onClick={onTestBell}
        className="btn-secondary !h-[30px] !px-2.5 !text-xs"
        title="Play a test ring to check speaker volume"
      >
        <BellRing className="h-3.5 w-3.5 text-primary" />
        <span className="hidden md:inline">Test Bell</span>
      </button>
    </div>
  );
}

export function IncomingOrderToast({
  banner,
  onDismiss,
}: Readonly<{
  banner: IncomingAlertBannerState | null;
  onDismiss: () => void;
}>) {
  if (!banner) return null;

  const isService = banner.kind === "service";
  return (
    <output
      aria-live="assertive"
      className={`flex items-center justify-between gap-3 rounded-2xl border px-4 py-3 shadow-sm ${
        isService
          ? "border-amber-300 bg-amber-50 text-amber-950"
          : "border-primary/30 bg-primary-soft text-foreground"
      }`}
    >
      <div className="flex min-w-0 items-center gap-3">
        <span
          className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl text-white ${
            isService ? "bg-amber-500" : "bg-primary"
          }`}
        >
          <BellRing className="h-4 w-4" />
        </span>
        <div className="min-w-0">
          <p className="truncate text-sm font-extrabold">{banner.title}</p>
          <p className="truncate text-xs opacity-80">{banner.subtitle}</p>
        </div>
      </div>
      <button
        type="button"
        onClick={onDismiss}
        aria-label="Dismiss alert"
        className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-black/10 bg-white/70 text-foreground hover:bg-white"
      >
        <X className="h-4 w-4" />
      </button>
    </output>
  );
}
