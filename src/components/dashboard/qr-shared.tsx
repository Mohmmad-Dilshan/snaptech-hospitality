"use client";

import { useState, useSyncExternalStore } from "react";
import {
  BedDouble,
  BookOpen,
  Check,
  ConciergeBell,
  Copy,
  Download,
  ExternalLink,
  Eye,
  EyeOff,
  MessageSquare,
  Printer,
  QrCode,
  Store,
  Tag,
  UtensilsCrossed,
  Wifi,
} from "lucide-react";
import { APP_CONFIG } from "@/config/app";
import {
  buildPrintableCard,
  downloadPlainQrLabelPng,
  downloadStandeePosterPng,
  printStandeeCards,
} from "@/lib/qr/standee";
import {
  DEFAULT_STANDEE_THEME,
  getStandeeTheme,
  isQrCardStyle,
  STANDEE_THEMES,
  type QrCardStyle,
} from "@/lib/qr/themes";
import { getWifiSecurityLabel, type WifiSecurityMode } from "@/lib/qr/wifi";
import type { QrResourceType } from "@/modules/qr/service";

const THEME_STORAGE_KEY = "snaptech_qr_standee_theme";
const THEME_CHANGE_EVENT = "snaptech-qr-theme-changed";

function readStoredTheme(): QrCardStyle {
  if (typeof window === "undefined") return DEFAULT_STANDEE_THEME;
  try {
    const raw = window.localStorage.getItem(THEME_STORAGE_KEY);
    return isQrCardStyle(raw) ? raw : DEFAULT_STANDEE_THEME;
  } catch {
    return DEFAULT_STANDEE_THEME;
  }
}

function subscribeTheme(onChange: () => void): () => void {
  if (typeof window === "undefined") return () => undefined;
  window.addEventListener("storage", onChange);
  window.addEventListener(THEME_CHANGE_EVENT, onChange);
  return () => {
    window.removeEventListener("storage", onChange);
    window.removeEventListener(THEME_CHANGE_EVENT, onChange);
  };
}

export function useStandeeTheme(): [QrCardStyle, (next: QrCardStyle) => void] {
  const themeId = useSyncExternalStore(
    subscribeTheme,
    readStoredTheme,
    () => DEFAULT_STANDEE_THEME,
  );

  const setTheme = (next: QrCardStyle) => {
    if (typeof window === "undefined") return;
    try {
      window.localStorage.setItem(THEME_STORAGE_KEY, next);
      window.dispatchEvent(new Event(THEME_CHANGE_EVENT));
    } catch {
      // Ignore storage errors in private mode.
    }
  };

  return [themeId, setTheme];
}

export function QrThemePicker({
  value,
  onChange,
}: Readonly<{
  value: QrCardStyle;
  onChange: (next: QrCardStyle) => void;
}>) {
  const isPlain = value === "plain";
  return (
    <div className="space-y-1.5">
      <p className="text-[11px] font-semibold uppercase tracking-wider text-muted">
        Card Design
      </p>
      <div className="flex flex-wrap gap-1.5">
        <button
          type="button"
          onClick={() => onChange("plain")}
          aria-pressed={isPlain}
          title="Pure white background — saves ink, best for stickers & Canva"
          className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[11px] font-bold transition-all ${
            isPlain
              ? "border-primary bg-primary-soft text-primary ring-1 ring-primary/20"
              : "border-border bg-surface text-muted hover:border-border-strong hover:text-foreground"
          }`}
        >
          <span className="flex h-3.5 w-3.5 shrink-0 items-center justify-center rounded-full border border-slate-300 bg-white">
            <span className="h-1.5 w-1.5 rounded-full bg-slate-900" />
          </span>
          <span>Plain (No Theme)</span>
        </button>

        {STANDEE_THEMES.map((theme) => {
          const active = theme.id === value;
          return (
            <button
              key={theme.id}
              type="button"
              onClick={() => onChange(theme.id)}
              aria-pressed={active}
              title={theme.vibe}
              className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[11px] font-bold transition-all ${
                active
                  ? "border-primary bg-primary-soft text-primary ring-1 ring-primary/20"
                  : "border-border bg-surface text-muted hover:border-border-strong hover:text-foreground"
              }`}
            >
              <span
                className="flex h-3.5 w-3.5 shrink-0 items-center justify-center rounded-full border border-black/15"
                style={{ background: theme.swatchHex }}
              >
                <span
                  className="h-1.5 w-1.5 rounded-full"
                  style={{ background: theme.swatchAccentHex }}
                />
              </span>
              <span>{theme.name}</span>
            </button>
          );
        })}
      </div>
    </div>
  );
}

export interface QrWifiDetails {
  ssid: string;
  security: WifiSecurityMode;
  hidden?: boolean;
  hasPassword: boolean;
  password?: string;
}

export interface QrArtifactView {
  id?: string;
  tokenHash: string;
  scanUrl: string;
  payloadKind?: "url" | "wifi";
  wifiDetails?: QrWifiDetails;
  svg: string;
  pngDataUrl: string;
  resourceType: string;
  label: string;
  status?: string;
}

export interface QrTypeMeta {
  value: QrResourceType;
  label: string;
  tagline: string;
  guestHint: string;
  testLabel: string | null;
  icon: typeof QrCode;
}

export const QR_TYPE_OPTIONS: readonly QrTypeMeta[] = [
  {
    value: "table",
    label: "Table",
    tagline: "Scan to Order",
    guestHint: "Opens your live digital menu so guests at this table can browse offers and order.",
    testLabel: "Test Menu",
    icon: UtensilsCrossed,
  },
  {
    value: "room",
    label: "Room",
    tagline: "Room Service",
    guestHint: "Opens your digital menu for in-room dining or guest room service orders.",
    testLabel: "Test Menu",
    icon: BedDouble,
  },
  {
    value: "counter",
    label: "Counter",
    tagline: "Order Here",
    guestHint: "Perfect for takeaway desks — guests scan to browse and place quick orders.",
    testLabel: "Test Menu",
    icon: Store,
  },
  {
    value: "reception",
    label: "Reception",
    tagline: "Guest Services",
    guestHint: "Place at the front desk so arriving guests can instantly view your menu & services.",
    testLabel: "Test Menu",
    icon: ConciergeBell,
  },
  {
    value: "menu",
    label: "Menu",
    tagline: "View Menu",
    guestHint: "Stand-alone menu QR for flyers, windows, or table tents (opens full ordering menu).",
    testLabel: "Test Menu",
    icon: BookOpen,
  },
  {
    value: "wifi",
    label: "Wi-Fi",
    tagline: "Guest Wi-Fi",
    guestHint: "Creates a real auto-join Wi-Fi QR — phone cameras offer to connect instantly without typing.",
    testLabel: null,
    icon: Wifi,
  },
  {
    value: "feedback",
    label: "Feedback",
    tagline: "Rate Your Visit",
    guestHint: "Opens your guest page so diners can browse or reach out after their visit.",
    testLabel: "Test Link",
    icon: MessageSquare,
  },
  {
    value: "custom",
    label: "Custom",
    tagline: "Scan to View",
    guestHint: "Flexible opaque QR link for events, pool decks, or special promotions.",
    testLabel: "Test Link",
    icon: Tag,
  },
];

const QR_TYPE_META_MAP = new Map<string, QrTypeMeta>(
  QR_TYPE_OPTIONS.map((item) => [item.value, item]),
);

export function getQrTypeMeta(resourceType: string): QrTypeMeta {
  return QR_TYPE_META_MAP.get(resourceType) ?? QR_TYPE_OPTIONS[0];
}

export function safeQrSlug(label: string): string {
  return label.toLowerCase().replace(/[^a-z0-9]+/g, "-") || "qr";
}

export function downloadQrPng(pngDataUrl: string, label: string): void {
  const link = document.createElement("a");
  link.href = pngDataUrl;
  link.download = `${safeQrSlug(label)}.png`;
  link.click();
}

export function downloadQrSvg(svg: string, label: string): void {
  const blob = new Blob([svg], { type: "image/svg+xml;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = `${safeQrSlug(label)}.svg`;
  link.click();
  URL.revokeObjectURL(url);
}

export function QrStandeeCard({
  artifact,
  businessName,
  className = "",
  showPicker = true,
}: Readonly<{
  artifact: QrArtifactView;
  businessName?: string | null;
  className?: string;
  showPicker?: boolean;
}>) {
  const [themeId, setThemeId] = useStandeeTheme();
  const meta = getQrTypeMeta(artifact.resourceType);
  const isWifi = artifact.payloadKind === "wifi" && Boolean(artifact.wifiDetails);

  if (themeId === "plain") {
    return (
      <div className={`mx-auto w-full max-w-[260px] shrink-0 space-y-3 ${className}`}>
        <div className="rounded-[20px] border border-slate-200 bg-white px-4 py-5 text-center shadow-sm">
          {businessName && (
            <p className="truncate text-[11px] font-bold text-slate-500">
              {businessName}
            </p>
          )}
          <div className="mx-auto mt-2 inline-block rounded-xl bg-white p-1.5">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={artifact.pngDataUrl}
              alt={`QR code for ${artifact.label}`}
              className="h-36 w-36 object-contain"
            />
          </div>
          <div className="mt-2 break-words text-base font-extrabold tracking-tight text-slate-900">
            {artifact.label}
          </div>
          <p className="mt-0.5 text-[10px] font-semibold uppercase tracking-wider text-slate-500">
            {isWifi && artifact.wifiDetails
              ? `Network: ${artifact.wifiDetails.ssid}`
              : meta.tagline}
          </p>
        </div>
        {showPicker && <QrThemePicker value={themeId} onChange={setThemeId} />}
      </div>
    );
  }

  const theme = getStandeeTheme(themeId);
  const steps = isWifi ? ["Camera", "Scan", "Join"] : ["Camera", "Scan", "Order"];

  return (
    <div className={`mx-auto w-full max-w-[260px] shrink-0 space-y-3 ${className}`}>
      <div
        className="relative overflow-hidden rounded-[22px] pb-4 text-center shadow-lg transition-all"
        style={{
          background: `linear-gradient(180deg, ${theme.cardBgStart} 0%, ${theme.cardBgEnd} 100%)`,
          border: `2px solid ${theme.cardBorder}`,
        }}
      >
        {/* Ornamental inner frame on luxury dark themes */}
        {theme.isDark && (
          <div
            className="pointer-events-none absolute inset-2 rounded-[15px]"
            style={{ border: `1px solid ${theme.innerBorder}` }}
          />
        )}

        {/* Header Band */}
        <div
          className="relative px-4 pb-4 pt-5"
          style={{
            background: theme.isDark
              ? `radial-gradient(circle at 50% 0%, ${theme.accentSoft}, transparent 80%)`
              : `linear-gradient(135deg, ${theme.headerStart}, ${theme.headerEnd})`,
            borderRadius: theme.isDark ? undefined : "0 0 50% 50% / 0 0 16px 16px",
          }}
        >
          <p
            className="text-[8px] font-extrabold uppercase tracking-[0.22em]"
            style={{ color: theme.isDark ? theme.accent : "rgba(255,255,255,0.86)" }}
          >
            Welcome to
          </p>
          <p
            className="mt-0.5 truncate text-[15px] font-extrabold tracking-tight"
            style={{ color: theme.brandText }}
          >
            {businessName || APP_CONFIG.brand}
          </p>
        </div>

        {/* Action Tagline Pill */}
        <div className={theme.isDark ? "relative z-10 mb-3" : "relative z-10 -mt-2.5 mb-3"}>
          <span
            className="inline-block rounded-full px-3 py-0.5 text-[9px] font-extrabold uppercase tracking-[0.14em]"
            style={{
              background: theme.isDark ? theme.accentSoft : "#ffffff",
              color: theme.isDark ? theme.pillText : theme.accent,
              border: `1.5px solid ${theme.isDark ? theme.accentBorder : theme.cardBorder}`,
            }}
          >
            {meta.tagline}
          </span>
        </div>

        {/* Floating pure-white QR Pedestal with viewfinder L-brackets */}
        <div className="relative mx-auto inline-block p-2.5">
          <span
            className="pointer-events-none absolute left-0 top-0 h-4 w-4 rounded-tl-lg border-l-[3px] border-t-[3px]"
            style={{ borderColor: theme.bracket }}
          />
          <span
            className="pointer-events-none absolute right-0 top-0 h-4 w-4 rounded-tr-lg border-r-[3px] border-t-[3px]"
            style={{ borderColor: theme.bracket }}
          />
          <span
            className="pointer-events-none absolute bottom-0 left-0 h-4 w-4 rounded-bl-lg border-b-[3px] border-l-[3px]"
            style={{ borderColor: theme.bracket }}
          />
          <span
            className="pointer-events-none absolute bottom-0 right-0 h-4 w-4 rounded-br-lg border-b-[3px] border-r-[3px]"
            style={{ borderColor: theme.bracket }}
          />
          <div className="rounded-xl bg-white p-2 shadow-md">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={artifact.pngDataUrl}
              alt={`QR code for ${artifact.label}`}
              className="h-36 w-36 object-contain"
            />
          </div>
        </div>

        {/* Label */}
        <div
          className="mt-2 break-words px-3 text-base font-extrabold tracking-tight"
          style={{ color: theme.labelText }}
        >
          {artifact.label}
        </div>

        {isWifi && artifact.wifiDetails && (
          <div
            className="mt-0.5 truncate px-3 text-[10px] font-semibold"
            style={{ color: theme.subText }}
          >
            Network: {artifact.wifiDetails.ssid}
          </div>
        )}

        {/* 3-Step visual guide */}
        <div className="mt-2.5 flex flex-wrap justify-center gap-1 px-2">
          {steps.map((step, idx) => (
            <span
              key={step}
              className="inline-flex items-center gap-1 rounded-full px-1.5 py-0.5 text-[8.5px] font-bold"
              style={{ background: theme.stepBg, color: theme.stepText }}
            >
              <span
                className="flex h-3 w-3 items-center justify-center rounded-full text-[7px] font-extrabold"
                style={{ background: theme.stepNumBg, color: theme.stepNumText }}
              >
                {idx + 1}
              </span>
              {step}
            </span>
          ))}
        </div>

        <div
          className="mx-8 my-2.5 h-px"
          style={{ background: theme.divider }}
        />
        <p
          className="text-[7px] font-bold uppercase tracking-[0.16em]"
          style={{ color: theme.footerText }}
        >
          Powered by {APP_CONFIG.brand}
        </p>
      </div>

      {showPicker && <QrThemePicker value={themeId} onChange={setThemeId} />}
    </div>
  );
}

function WifiDetailsPanel({
  details,
  copied,
  onCopy,
}: Readonly<{
  details: QrWifiDetails;
  copied: boolean;
  onCopy: (value: string) => void;
}>) {
  const [showPassword, setShowPassword] = useState(false);
  const { ssid, security, password, hidden } = details;
  const shareSummary = password
    ? `Wi-Fi: ${ssid}\nPassword: ${password}`
    : `Wi-Fi: ${ssid} (Open network)`;

  return (
    <div className="min-w-0 w-full space-y-2.5">
      <div className="space-y-1.5 rounded-xl border border-border bg-background px-3 py-2.5 text-xs">
        <div className="flex min-w-0 items-center justify-between gap-2">
          <span className="shrink-0 font-semibold text-muted">Network</span>
          <span className="truncate font-bold text-foreground">{ssid}</span>
        </div>
        <div className="flex min-w-0 items-center justify-between gap-2">
          <span className="shrink-0 font-semibold text-muted">Security</span>
          <span className="truncate font-medium text-foreground">
            {getWifiSecurityLabel(security)}
            {hidden ? " · Hidden" : ""}
          </span>
        </div>
        {password && (
          <div className="flex min-w-0 items-center justify-between gap-2">
            <span className="shrink-0 font-semibold text-muted">Password</span>
            <div className="flex min-w-0 items-center gap-1.5">
              <span className="truncate font-mono font-semibold text-foreground">
                {showPassword ? password : "••••••••"}
              </span>
              <button
                type="button"
                onClick={() => setShowPassword((prev) => !prev)}
                aria-label={showPassword ? "Hide Wi-Fi password" : "Show Wi-Fi password"}
                className="shrink-0 text-muted hover:text-foreground"
              >
                {showPassword ? <EyeOff className="h-3.5 w-3.5" /> : <Eye className="h-3.5 w-3.5" />}
              </button>
            </div>
          </div>
        )}
      </div>
      <button
        type="button"
        onClick={() => onCopy(shareSummary)}
        className="btn-secondary !h-9 w-full !text-xs"
      >
        {copied ? <Check className="h-3.5 w-3.5 text-success" /> : <Copy className="h-3.5 w-3.5" />}
        {copied ? "Wi-Fi details copied" : "Copy Wi-Fi name & password"}
      </button>
    </div>
  );
}

export function QrDetailsPanel({
  artifact,
}: Readonly<{
  artifact: QrArtifactView;
}>) {
  const [copied, setCopied] = useState(false);

  const copyText = async (value: string) => {
    try {
      await navigator.clipboard.writeText(value);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      setCopied(false);
    }
  };

  if (artifact.payloadKind === "wifi" && artifact.wifiDetails) {
    return (
      <WifiDetailsPanel
        details={artifact.wifiDetails}
        copied={copied}
        onCopy={(value) => void copyText(value)}
      />
    );
  }

  return (
    <div className="min-w-0 w-full">
      <p className="text-xs font-semibold text-muted">Customer scan link</p>
      <div className="mt-1 flex min-w-0 w-full items-center gap-2">
        <code className="block min-w-0 flex-1 truncate rounded-lg border border-border bg-background px-2.5 py-1.5 font-mono text-[11px] text-foreground">
          {artifact.scanUrl}
        </code>
        <button
          type="button"
          onClick={() => void copyText(artifact.scanUrl)}
          className="btn-secondary !p-2 shrink-0"
          aria-label="Copy scan link"
        >
          {copied ? <Check className="h-3.5 w-3.5 text-success" /> : <Copy className="h-3.5 w-3.5" />}
        </button>
      </div>
    </div>
  );
}

export function QrActionButtons({
  artifact,
  businessName,
  columnsClass = "grid grid-cols-2 gap-2",
}: Readonly<{
  artifact: QrArtifactView;
  businessName?: string | null;
  columnsClass?: string;
}>) {
  const [themeId] = useStandeeTheme();
  const [savingPoster, setSavingPoster] = useState(false);
  const [actionMsg, setActionMsg] = useState<string | null>(null);
  const meta = getQrTypeMeta(artifact.resourceType);
  const canOpenLink = artifact.payloadKind !== "wifi" && artifact.scanUrl.startsWith("http");

  const handleSavePoster = async () => {
    setSavingPoster(true);
    setActionMsg(null);
    try {
      if (themeId === "plain") {
        await downloadPlainQrLabelPng(artifact, businessName, true);
      } else {
        await downloadStandeePosterPng(artifact, meta.tagline, businessName, themeId);
      }
    } catch {
      downloadQrPng(artifact.pngDataUrl, artifact.label);
    } finally {
      setSavingPoster(false);
    }
  };

  const handleSavePlain = async () => {
    setActionMsg(null);
    try {
      await downloadPlainQrLabelPng(artifact, businessName, true);
    } catch {
      downloadQrPng(artifact.pngDataUrl, artifact.label);
    }
  };

  const handlePrint = () => {
    setActionMsg(null);
    const opened = printStandeeCards(
      [buildPrintableCard(artifact, meta.tagline, businessName)],
      themeId,
      { perPage: 1, showCutGuides: false, showVenueName: true },
    );
    if (!opened) {
      setActionMsg("Allow pop-ups for this site to open the clean print sheet, or use Save Card.");
    }
  };

  let saveButtonLabel = themeId === "plain" ? "Save Plain Card" : "Save Poster";
  if (savingPoster) saveButtonLabel = "Saving...";

  return (
    <div className="space-y-2">
      <div className={columnsClass}>
        <button
          type="button"
          disabled={savingPoster}
          onClick={() => void handleSavePoster()}
          className="btn-primary !py-2 !text-xs disabled:opacity-60"
        >
          <Download className="h-3.5 w-3.5" />
          <span>{saveButtonLabel}</span>
        </button>
        <button
          type="button"
          onClick={handlePrint}
          className="btn-secondary !py-2 !text-xs"
        >
          <Printer className="h-3.5 w-3.5" />
          <span>Print Card</span>
        </button>
        <button
          type="button"
          onClick={() => void handleSavePlain()}
          className="btn-secondary !py-2 !text-xs"
        >
          <Download className="h-3.5 w-3.5" />
          <span>Plain Label</span>
        </button>
        <button
          type="button"
          onClick={() => downloadQrPng(artifact.pngDataUrl, artifact.label)}
          className="btn-secondary !py-2 !text-xs"
        >
          <Download className="h-3.5 w-3.5" />
          <span>QR Only PNG</span>
        </button>
        <button
          type="button"
          onClick={() => downloadQrSvg(artifact.svg, artifact.label)}
          className="btn-secondary !py-2 !text-xs"
        >
          <Download className="h-3.5 w-3.5" />
          <span>SVG</span>
        </button>
        {canOpenLink && (
          <a
            href={artifact.scanUrl}
            target="_blank"
            rel="noreferrer"
            className="btn-secondary col-span-2 !py-2 !text-xs sm:col-span-1"
          >
            <ExternalLink className="h-3.5 w-3.5" />
            <span>{meta.testLabel ?? "Test Link"}</span>
          </a>
        )}
      </div>
      {actionMsg && (
        <p className="text-[11px] font-medium text-amber-700">{actionMsg}</p>
      )}
    </div>
  );
}
