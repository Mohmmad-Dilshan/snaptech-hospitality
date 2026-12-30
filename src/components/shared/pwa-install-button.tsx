"use client";

import { useEffect, useState, useSyncExternalStore } from "react";
import { Download, Share, X } from "lucide-react";

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed" }>;
}

const NOOP_SUBSCRIBE = () => () => {};

function isStandaloneMode(): boolean {
  if (globalThis.window === undefined) return true;
  const nav = globalThis.navigator as Navigator & { standalone?: boolean };
  return (
    globalThis.window.matchMedia("(display-mode: standalone)").matches ||
    Boolean(nav.standalone)
  );
}

function isIosSafari(): boolean {
  if (globalThis.window === undefined) return false;
  const ua = globalThis.navigator.userAgent;
  return /iPhone|iPad|iPod/i.test(ua) && /Safari/i.test(ua) && !/CriOS|FxiOS/i.test(ua);
}

export function PwaInstallButton({
  variant,
}: Readonly<{
  variant: "business" | "admin";
}>) {
  const [deferredPrompt, setDeferredPrompt] = useState<BeforeInstallPromptEvent | null>(null);
  const [justInstalled, setJustInstalled] = useState(false);
  const [showIosModal, setShowIosModal] = useState(false);

  const isStandalone = useSyncExternalStore(NOOP_SUBSCRIBE, isStandaloneMode, () => true);
  const iosHint = useSyncExternalStore(NOOP_SUBSCRIBE, isIosSafari, () => false);

  useEffect(() => {
    if (globalThis.window === undefined || isStandalone) return;

    // Register lightweight service worker strictly on Business / Admin portals (never /customer)
    if ("serviceWorker" in globalThis.navigator) {
      globalThis.navigator.serviceWorker
        .register("/sw.js", { scope: "/" })
        .catch(() => undefined);
    }

    const onBeforeInstall = (e: Event) => {
      e.preventDefault();
      setDeferredPrompt(e as BeforeInstallPromptEvent);
    };
    const onInstalled = () => {
      setDeferredPrompt(null);
      setJustInstalled(true);
    };

    globalThis.window.addEventListener("beforeinstallprompt", onBeforeInstall);
    globalThis.window.addEventListener("appinstalled", onInstalled);
    return () => {
      globalThis.window.removeEventListener("beforeinstallprompt", onBeforeInstall);
      globalThis.window.removeEventListener("appinstalled", onInstalled);
    };
  }, [isStandalone]);

  if (isStandalone || justInstalled || (!deferredPrompt && !iosHint)) {
    return null;
  }

  const label = variant === "admin" ? "Install Admin App" : "Install Business App";

  const handleInstall = async () => {
    if (deferredPrompt) {
      await deferredPrompt.prompt();
      const choice = await deferredPrompt.userChoice;
      if (choice.outcome === "accepted") {
        setJustInstalled(true);
      }
      setDeferredPrompt(null);
      return;
    }
    setShowIosModal(true);
  };

  return (
    <>
      <button
        type="button"
        onClick={() => void handleInstall()}
        className="flex h-9 w-full items-center justify-center gap-1.5 rounded-xl border border-primary/25 bg-primary-soft px-3 text-[11px] font-bold text-primary transition-colors hover:bg-primary hover:text-white"
      >
        <Download className="h-3.5 w-3.5 shrink-0" />
        <span className="truncate">{label}</span>
      </button>

      {showIosModal && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4"
          role="dialog"
          aria-modal="true"
          aria-label={label}
        >
          <div className="w-full max-w-xs space-y-3 rounded-2xl border border-border bg-surface p-5 text-foreground shadow-xl">
            <div className="flex items-center justify-between gap-2">
              <h3 className="text-sm font-bold">{label}</h3>
              <button
                type="button"
                aria-label="Close"
                onClick={() => setShowIosModal(false)}
                className="inline-flex h-7 w-7 items-center justify-center rounded-lg border border-border text-muted hover:text-foreground"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <p className="text-xs leading-relaxed text-muted">
              On iPhone / iPad Safari, tap{" "}
              <span className="inline-flex items-center gap-1 rounded bg-surface-subtle px-1.5 py-0.5 font-semibold text-foreground">
                <Share className="h-3 w-3" /> Share
              </span>{" "}
              and then select <strong>Add to Home Screen</strong> to install this app.
            </p>
            <button
              type="button"
              onClick={() => setShowIosModal(false)}
              className="btn-primary w-full !h-9 !text-xs"
            >
              Got it
            </button>
          </div>
        </div>
      )}
    </>
  );
}
