"use client";

import { useState } from "react";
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
  downloadStandeePosterPng,
  printStandeeCards,
} from "@/lib/qr/standee";
import { getWifiSecurityLabel, type WifiSecurityMode } from "@/lib/qr/wifi";
import type { QrResourceType } from "@/modules/qr/service";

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
}: Readonly<{
  artifact: QrArtifactView;
  businessName?: string | null;
  className?: string;
}>) {
  const meta = getQrTypeMeta(artifact.resourceType);
  return (
    <div
      className={`mx-auto w-56 max-w-full shrink-0 rounded-2xl border-2 border-foreground/10 bg-white p-5 text-center shadow-sm ${className}`}
    >
      <div className="text-[10px] font-extrabold uppercase tracking-[0.16em] text-primary">
        {meta.tagline}
      </div>
      <div className="my-3 flex justify-center">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={artifact.pngDataUrl}
          alt={`QR code for ${artifact.label}`}
          className="h-40 w-40 max-w-full object-contain"
        />
      </div>
      <div className="break-words text-base font-extrabold text-foreground">{artifact.label}</div>
      {artifact.payloadKind === "wifi" && artifact.wifiDetails && (
        <div className="mt-1 truncate text-[11px] font-semibold text-primary">
          Network: {artifact.wifiDetails.ssid}
        </div>
      )}
      <div className="mt-1 truncate text-[10px] font-medium text-muted">
        {businessName || APP_CONFIG.brand}
      </div>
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
  const [savingPoster, setSavingPoster] = useState(false);
  const [actionMsg, setActionMsg] = useState<string | null>(null);
  const meta = getQrTypeMeta(artifact.resourceType);
  const canOpenLink = artifact.payloadKind !== "wifi" && artifact.scanUrl.startsWith("http");

  const handleSavePoster = async () => {
    setSavingPoster(true);
    setActionMsg(null);
    try {
      await downloadStandeePosterPng(artifact, meta.tagline, businessName);
    } catch {
      downloadQrPng(artifact.pngDataUrl, artifact.label);
    } finally {
      setSavingPoster(false);
    }
  };

  const handlePrint = () => {
    setActionMsg(null);
    const opened = printStandeeCards([buildPrintableCard(artifact, meta.tagline, businessName)]);
    if (!opened) {
      setActionMsg("Allow pop-ups for this site to open the clean print sheet, or use Save Poster.");
    }
  };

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
          <span>{savingPoster ? "Saving..." : "Save Poster"}</span>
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
          onClick={() => downloadQrPng(artifact.pngDataUrl, artifact.label)}
          className="btn-secondary !py-2 !text-xs"
        >
          <Download className="h-3.5 w-3.5" />
          <span>Raw PNG</span>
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
