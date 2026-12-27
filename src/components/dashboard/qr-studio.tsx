"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import {
  Check,
  Eye,
  EyeOff,
  Info,
  QrCode,
  ShieldCheck,
  Wifi,
} from "lucide-react";
import {
  QR_TYPE_OPTIONS,
  QrActionButtons,
  QrDetailsPanel,
  QrStandeeCard,
  getQrTypeMeta,
  type QrArtifactView,
} from "@/components/dashboard/qr-shared";
import { WIFI_SECURITY_MODES, getWifiSecurityLabel, type WifiSecurityMode } from "@/lib/qr/wifi";
import type { QrResourceType } from "@/modules/qr/service";

interface GeneratedQrResponse {
  qr: QrArtifactView;
  persisted: boolean;
}

export interface TableSuggestion {
  id: string;
  tableNumber: string;
  label: string | null;
}

function defaultLabelForType(type: QrResourceType): string {
  if (type === "wifi") return "Guest Wi-Fi";
  if (type === "room") return "Room 101";
  if (type === "counter") return "Order Counter";
  if (type === "reception") return "Front Desk";
  if (type === "menu") return "Main Menu";
  if (type === "feedback") return "Feedback Card";
  if (type === "custom") return "Special Offer";
  return "Table 01";
}

function getSubmitButtonLabel(loading: boolean, isWifi: boolean): string {
  if (loading) return "Generating...";
  return isWifi ? "Generate Wi-Fi QR" : "Generate secure QR";
}

export function QrStudio({
  initialLabel,
  initialType,
  tableSuggestions = [],
  businessName,
}: Readonly<{
  initialLabel?: string;
  initialType?: QrResourceType;
  tableSuggestions?: readonly TableSuggestion[];
  businessName?: string | null;
}>) {
  const router = useRouter();
  const [resourceType, setResourceType] = useState<QrResourceType>(initialType ?? "table");
  const [label, setLabel] = useState(
    initialLabel ?? defaultLabelForType(initialType ?? "table"),
  );
  const [labelTouched, setLabelTouched] = useState(Boolean(initialLabel));

  // Wi-Fi specific fields
  const [wifiSsid, setWifiSsid] = useState("");
  const [wifiSecurity, setWifiSecurity] = useState<WifiSecurityMode>("WPA");
  const [wifiPassword, setWifiPassword] = useState("");
  const [showWifiPassword, setShowWifiPassword] = useState(false);
  const [wifiHidden, setWifiHidden] = useState(false);

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<GeneratedQrResponse | null>(null);

  const selectedMeta = getQrTypeMeta(resourceType);
  const isWifi = resourceType === "wifi";

  const handleSelectType = (nextType: QrResourceType) => {
    setResourceType(nextType);
    setError(null);
    if (!labelTouched) {
      setLabel(defaultLabelForType(nextType));
    }
  };

  const handleGenerate = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError(null);

    const effectiveLabel = label.trim() || (isWifi ? wifiSsid.trim() : "") || defaultLabelForType(resourceType);

    if (isWifi) {
      if (!wifiSsid.trim()) {
        setError("Enter your Wi-Fi network name (SSID).");
        return;
      }
      if (wifiSecurity !== "nopass" && !wifiPassword) {
        setError("Enter the Wi-Fi password, or select Open (no password).");
        return;
      }
    }

    setLoading(true);
    try {
      let payload: Record<string, unknown> = { label: effectiveLabel, resourceType };
      if (isWifi) {
        const wifiPayload: {
          ssid: string;
          security: WifiSecurityMode;
          hidden: boolean;
          password?: string;
        } = {
          ssid: wifiSsid.trim(),
          security: wifiSecurity,
          hidden: wifiHidden,
        };
        if (wifiSecurity !== "nopass") {
          wifiPayload.password = wifiPassword;
        }
        payload = { label: effectiveLabel, resourceType, wifi: wifiPayload };
      }

      const response = await fetch("/api/qr/generate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const data = await response.json();
      if (!response.ok) {
        setError(data?.error?.message ?? "Failed to generate QR code.");
        return;
      }
      setResult(data as GeneratedQrResponse);
      router.refresh();
    } catch {
      setError("Network error while generating QR code.");
    } finally {
      setLoading(false);
    }
  };

  const resultMeta = result ? getQrTypeMeta(result.qr.resourceType) : selectedMeta;

  return (
    <div className="grid min-w-0 gap-6 lg:grid-cols-12">
      <form
        onSubmit={handleGenerate}
        className="surface-panel min-w-0 space-y-5 rounded-2xl p-4 sm:p-6 lg:col-span-6"
      >
        <div>
          <h2 className="text-base font-bold text-foreground">Create Secure QR Code</h2>
          <p className="mt-1 text-xs leading-relaxed text-muted">
            Pick a type, fill in the details, and print or download your standee card instantly.
          </p>
        </div>

        {error && (
          <div
            role="alert"
            className="rounded-xl border border-danger/25 bg-danger/10 px-3.5 py-2.5 text-sm font-medium text-danger"
          >
            {error}
          </div>
        )}

        {/* Balanced 2x4 grid (no orphaned pills on mobile or desktop) */}
        <div className="min-w-0">
          <span className="block text-xs font-semibold text-foreground">Where will it be placed?</span>
          <div className="mt-2 grid grid-cols-2 gap-2 sm:grid-cols-4">
            {QR_TYPE_OPTIONS.map((opt) => {
              const Icon = opt.icon;
              const active = resourceType === opt.value;
              return (
                <button
                  key={opt.value}
                  type="button"
                  onClick={() => handleSelectType(opt.value)}
                  className={`flex min-w-0 flex-col items-center gap-1 rounded-xl border px-2 py-2.5 text-xs font-semibold transition-all ${
                    active
                      ? "border-primary bg-primary-soft text-primary ring-1 ring-primary/20"
                      : "border-border bg-background/60 text-muted hover:border-border-strong hover:text-foreground"
                  }`}
                >
                  <Icon className="h-4 w-4 shrink-0" />
                  <span className="truncate">{opt.label}</span>
                </button>
              );
            })}
          </div>

          <p className="mt-2.5 flex items-start gap-2 rounded-xl border border-border bg-background/70 px-3 py-2 text-[11px] leading-relaxed text-muted">
            <Info className="mt-0.5 h-3.5 w-3.5 shrink-0 text-primary" />
            <span>
              <strong className="font-semibold text-foreground">{selectedMeta.label}:</strong>{" "}
              {selectedMeta.guestHint}
            </span>
          </p>
        </div>

        {/* Real table quick-pick */}
        {tableSuggestions.length > 0 && resourceType === "table" && (
          <div>
            <span className="block text-xs font-semibold text-muted">Quick pick from your tables</span>
            <div className="mt-1.5 flex flex-wrap gap-1.5">
              {tableSuggestions.slice(0, 12).map((t) => {
                const candidate = t.label ? `${t.tableNumber} · ${t.label}` : `Table ${t.tableNumber}`;
                return (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() => {
                      setLabel(candidate);
                      setLabelTouched(true);
                    }}
                    className={`rounded-full border px-3 py-1 text-[11px] font-semibold transition-colors ${
                      label === candidate
                        ? "border-foreground bg-foreground text-white"
                        : "border-border bg-surface text-foreground hover:bg-surface-subtle"
                    }`}
                  >
                    {t.tableNumber}
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {/* Wi-Fi specific fields */}
        {isWifi && (
          <div className="space-y-3.5 rounded-2xl border border-primary/20 bg-primary-soft/50 p-3.5 sm:p-4">
            <div className="flex items-center gap-2 text-xs font-bold text-primary">
              <Wifi className="h-4 w-4 shrink-0" />
              <span>Wi-Fi Auto-Join Details</span>
            </div>

            <div>
              <label htmlFor="wifi-ssid" className="block text-xs font-semibold text-foreground">
                Wi-Fi Network Name (SSID)
              </label>
              <input
                id="wifi-ssid"
                value={wifiSsid}
                onChange={(e) => setWifiSsid(e.target.value)}
                required
                placeholder="e.g. Cafe_Guest_5G"
                className="input-field mt-1.5 bg-surface"
              />
            </div>

            <div>
              <span className="block text-xs font-semibold text-foreground">Security Type</span>
              <div className="mt-1.5 grid grid-cols-3 gap-1.5">
                {WIFI_SECURITY_MODES.map((mode) => (
                  <button
                    key={mode}
                    type="button"
                    onClick={() => setWifiSecurity(mode)}
                    className={`rounded-xl border px-2 py-2 text-[11px] font-semibold transition-colors ${
                      wifiSecurity === mode
                        ? "border-primary bg-surface text-primary ring-1 ring-primary/20"
                        : "border-border bg-surface/70 text-muted hover:text-foreground"
                    }`}
                  >
                    {mode === "nopass" ? "Open" : getWifiSecurityLabel(mode).replace(" / ", "/")}
                  </button>
                ))}
              </div>
            </div>

            {wifiSecurity !== "nopass" && (
              <div>
                <label htmlFor="wifi-password" className="block text-xs font-semibold text-foreground">
                  Wi-Fi Password
                </label>
                <div className="relative mt-1.5">
                  <input
                    id="wifi-password"
                    type={showWifiPassword ? "text" : "password"}
                    value={wifiPassword}
                    onChange={(e) => setWifiPassword(e.target.value)}
                    required
                    placeholder="Enter Wi-Fi password"
                    className="input-field bg-surface pr-10"
                  />
                  <button
                    type="button"
                    onClick={() => setShowWifiPassword((prev) => !prev)}
                    aria-label={showWifiPassword ? "Hide password" : "Show password"}
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 text-muted hover:text-foreground"
                  >
                    {showWifiPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                  </button>
                </div>
              </div>
            )}

            <label className="flex items-center gap-2 text-xs font-medium text-foreground">
              <input
                type="checkbox"
                checked={wifiHidden}
                onChange={(e) => setWifiHidden(e.target.checked)}
                className="h-4 w-4 rounded border-border accent-primary"
              />
              <span>Hidden Wi-Fi network</span>
            </label>
          </div>
        )}

        <div>
          <label htmlFor="qr-label" className="block text-xs font-semibold text-foreground">
            Display label (printed on card)
          </label>
          <input
            id="qr-label"
            value={label}
            onChange={(e) => {
              setLabel(e.target.value);
              setLabelTouched(true);
            }}
            required
            placeholder={
              isWifi
                ? "e.g. Guest Wi-Fi, Lobby Wi-Fi"
                : "e.g. Table 01, Rooftop 04, Room 204"
            }
            className="input-field mt-1.5"
          />
        </div>

        <button type="submit" disabled={loading} className="btn-primary h-11 w-full">
          <QrCode className="h-4 w-4" />
          {getSubmitButtonLabel(loading, isWifi)}
        </button>

        <div className="flex items-start gap-2 rounded-xl border border-primary/15 bg-primary-soft p-3 text-xs text-foreground">
          <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-primary" />
          <span>
            {isWifi
              ? "Wi-Fi details are AES-256-GCM encrypted in your database — never stored as plain text."
              : "Each QR uses a unique SHA-256 hashed opaque token — you can revoke it anytime if misplaced."}
          </span>
        </div>
      </form>

      <div className="surface-panel flex min-w-0 flex-col justify-between rounded-2xl p-4 sm:p-6 lg:col-span-6">
        {result ? (
          <>
            <div className="flex min-w-0 flex-col items-center gap-5 sm:flex-row sm:items-start">
              <QrStandeeCard artifact={result.qr} businessName={businessName} />

              <div className="w-full min-w-0 flex-1 space-y-3.5 text-sm">
                <div className="min-w-0">
                  <span className="inline-flex items-center gap-1.5 rounded-full border border-success/25 bg-success/10 px-2.5 py-0.5 text-[11px] font-semibold text-success">
                    <Check className="h-3 w-3" />
                    Saved &amp; Ready
                  </span>
                  <h3 className="mt-2 break-words text-lg font-bold text-foreground">
                    {result.qr.label}
                  </h3>
                  <p className="text-xs text-muted">
                    {result.qr.payloadKind === "wifi"
                      ? "Wi-Fi Auto-Join QR"
                      : `${resultMeta.label} QR`}
                  </p>
                </div>

                <QrDetailsPanel artifact={result.qr} />

                {!result.persisted && (
                  <p className="text-xs text-muted">
                    Could not persist to database yet — check your workspace connection.
                  </p>
                )}
              </div>
            </div>

            <div className="mt-6 border-t border-border pt-4">
              <QrActionButtons
                artifact={result.qr}
                businessName={businessName}
                columnsClass="grid grid-cols-2 gap-2 sm:flex sm:flex-wrap"
              />
            </div>
          </>
        ) : (
          <div className="flex flex-1 flex-col items-center justify-center py-12 text-center">
            <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-primary-soft text-primary">
              <QrCode className="h-7 w-7" />
            </div>
            <h3 className="mt-4 text-base font-bold text-foreground">Live Standee Preview</h3>
            <p className="mt-1.5 max-w-xs text-sm text-muted">
              Choose a QR type and fill the details on the left to preview a printable standee with
              PNG, SVG &amp; instant download.
            </p>
          </div>
        )}
      </div>
    </div>
  );
}
