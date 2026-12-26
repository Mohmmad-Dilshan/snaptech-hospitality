"use client";

import { useMemo, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import {
  BedDouble,
  BookOpen,
  Check,
  ConciergeBell,
  Copy,
  Download,
  ExternalLink,
  Loader2,
  MessageSquare,
  Pencil,
  Printer,
  QrCode,
  RefreshCw,
  Search,
  Store,
  Trash2,
  UtensilsCrossed,
  Wifi,
  X,
} from "lucide-react";
import { APP_CONFIG } from "@/config/app";
import {
  deleteQrAction,
  renameQrAction,
  setQrStatusAction,
} from "@/modules/qr/actions";

export interface SavedQrRow {
  id: string;
  label: string;
  resourceType: string;
  status: string;
  createdAt?: string;
}

interface ViewedQrArtifact {
  id: string;
  tokenHash: string;
  scanUrl: string;
  svg: string;
  pngDataUrl: string;
  resourceType: string;
  label: string;
  status: string;
}

const TYPE_ICON: Record<string, typeof QrCode> = {
  table: UtensilsCrossed,
  room: BedDouble,
  counter: Store,
  reception: ConciergeBell,
  menu: BookOpen,
  wifi: Wifi,
  feedback: MessageSquare,
};

const TYPE_TAGLINE: Record<string, string> = {
  table: "Scan to Order",
  room: "Room Service",
  counter: "Order Here",
  reception: "Guest Services",
  menu: "View Menu",
  wifi: "Guest Wi-Fi",
  feedback: "Rate Your Visit",
};

const FILTER_TABS = ["all", "active", "revoked"] as const;

function downloadDataUrl(dataUrl: string, filename: string) {
  const link = document.createElement("a");
  link.href = dataUrl;
  link.download = filename;
  link.click();
}

function downloadSvgString(svg: string, filename: string) {
  const blob = new Blob([svg], { type: "image/svg+xml;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  link.click();
  URL.revokeObjectURL(url);
}

export function SavedQrTable({
  rows,
  businessName,
}: Readonly<{
  rows: SavedQrRow[];
  businessName?: string | null;
}>) {
  const router = useRouter();
  const [query, setQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState<(typeof FILTER_TABS)[number]>("all");
  const [editingId, setEditingId] = useState<string | null>(null);
  const [draftLabel, setDraftLabel] = useState("");
  const [feedback, setFeedback] = useState<{ ok: boolean; text: string } | null>(null);
  const [updating, startTransition] = useTransition();

  // QR Viewer Modal State
  const [modalRow, setModalRow] = useState<SavedQrRow | null>(null);
  const [loadingModal, setLoadingModal] = useState(false);
  const [modalError, setModalError] = useState<string | null>(null);
  const [missingToken, setMissingToken] = useState(false);
  const [migrationPending, setMigrationPending] = useState(false);
  const [viewedQr, setViewedQr] = useState<ViewedQrArtifact | null>(null);
  const [copiedUrl, setCopiedUrl] = useState(false);

  const counts = useMemo(() => {
    const active = rows.filter((r) => r.status === "active").length;
    const revoked = rows.length - active;
    return { all: rows.length, active, revoked };
  }, [rows]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return rows.filter((r) => {
      if (statusFilter !== "all" && r.status !== statusFilter) return false;
      if (
        q &&
        !r.label.toLowerCase().includes(q) &&
        !r.resourceType.toLowerCase().includes(q)
      ) {
        return false;
      }
      return true;
    });
  }, [rows, query, statusFilter]);

  const saveRename = (id: string) => {
    startTransition(async () => {
      const res = await renameQrAction(id, draftLabel);
      setFeedback({ ok: res.ok, text: res.message });
      if (res.ok) setEditingId(null);
    });
  };

  const openQrViewer = async (row: SavedQrRow) => {
    setModalRow(row);
    setViewedQr(null);
    setModalError(null);
    setMissingToken(false);
    setMigrationPending(false);
    setCopiedUrl(false);
    setLoadingModal(true);

    try {
      const res = await fetch(`/api/qr/${row.id}`, { cache: "no-store" });
      const data = await res.json();
      if (!res.ok) {
        setModalError(data?.error?.message ?? "Could not load QR code.");
        return;
      }
      if (data.missingToken) {
        setMissingToken(true);
        setMigrationPending(Boolean(data.migrationPending));
        return;
      }
      setViewedQr(data.qr as ViewedQrArtifact);
    } catch {
      setModalError("Network error while loading QR code.");
    } finally {
      setLoadingModal(false);
    }
  };

  const regenerateQr = async (row: SavedQrRow) => {
    setModalError(null);
    setLoadingModal(true);
    setCopiedUrl(false);

    try {
      const res = await fetch(`/api/qr/${row.id}`, { method: "POST" });
      const data = await res.json();
      if (!res.ok) {
        setModalError(data?.error?.message ?? "Could not regenerate QR code.");
        return;
      }
      setMissingToken(false);
      setMigrationPending(false);
      setViewedQr(data.qr as ViewedQrArtifact);
      setFeedback({ ok: true, text: `Fresh QR generated for "${row.label}".` });
      router.refresh();
    } catch {
      setModalError("Network error while regenerating QR code.");
    } finally {
      setLoadingModal(false);
    }
  };

  const copyLink = async (url: string) => {
    try {
      await navigator.clipboard.writeText(url);
      setCopiedUrl(true);
      setTimeout(() => setCopiedUrl(false), 2000);
    } catch {
      setCopiedUrl(false);
    }
  };

  const closeModal = () => {
    setModalRow(null);
    setViewedQr(null);
    setModalError(null);
  };

  const safeSlug = (label: string) =>
    label.toLowerCase().replace(/[^a-z0-9]+/g, "-") || "qr";

  return (
    <div className="space-y-4">
      {/* KPI strip */}
      <div className="grid grid-cols-3 gap-3 sm:gap-4">
        <div className="surface-card rounded-2xl p-4">
          <p className="text-[11px] font-semibold uppercase tracking-wider text-muted">Total QRs</p>
          <p className="mt-1 text-2xl font-extrabold text-foreground tabular-nums">{counts.all}</p>
        </div>
        <div className="surface-card rounded-2xl p-4">
          <p className="text-[11px] font-semibold uppercase tracking-wider text-success">Active</p>
          <p className="mt-1 text-2xl font-extrabold text-foreground tabular-nums">{counts.active}</p>
        </div>
        <div className="surface-card rounded-2xl p-4">
          <p className="text-[11px] font-semibold uppercase tracking-wider text-danger">Revoked</p>
          <p className="mt-1 text-2xl font-extrabold text-foreground tabular-nums">{counts.revoked}</p>
        </div>
      </div>

      <div className="surface-panel rounded-2xl p-5 sm:p-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-1.5">
            {FILTER_TABS.map((tab) => {
              const active = statusFilter === tab;
              return (
                <button
                  key={tab}
                  type="button"
                  onClick={() => setStatusFilter(tab)}
                  className={`rounded-full px-3.5 py-1.5 text-xs font-semibold capitalize transition-colors ${
                    active
                      ? "bg-primary text-white"
                      : "bg-background text-muted hover:text-foreground"
                  }`}
                >
                  {tab} <span className="ml-1 tabular-nums opacity-75">{counts[tab]}</span>
                </button>
              );
            })}
          </div>

          <div className="relative w-full sm:w-56">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-muted" />
            <input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search QR codes..."
              className="input-field !py-1.5 !pl-8 !text-xs"
            />
          </div>
        </div>

        {feedback && (
          <output
            className={`block rounded-xl border px-3.5 py-2 text-xs font-semibold ${
              feedback.ok
                ? "border-success/25 bg-success/10 text-success"
                : "border-danger/25 bg-danger/10 text-danger"
            }`}
          >
            {feedback.text}
          </output>
        )}

        {filtered.length === 0 ? (
          <p className="py-8 text-center text-sm text-muted">No matching QR codes found.</p>
        ) : (
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {filtered.map((qr) => {
              const isActive = qr.status === "active";
              const isEditing = editingId === qr.id;
              const Icon = TYPE_ICON[qr.resourceType] ?? QrCode;

              return (
                <div
                  key={qr.id}
                  className="flex flex-col justify-between gap-3 rounded-2xl border border-border bg-background/50 p-4 transition-colors hover:border-border-strong hover:bg-surface"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex min-w-0 items-center gap-3">
                      <span
                        className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${
                          isActive ? "bg-primary-soft text-primary" : "bg-surface-subtle text-muted"
                        }`}
                      >
                        <Icon className="h-4 w-4" />
                      </span>
                      <div className="min-w-0">
                        {isEditing ? (
                          <div className="flex items-center gap-1.5">
                            <input
                              value={draftLabel}
                              onChange={(e) => setDraftLabel(e.target.value)}
                              className="input-field !py-1 !px-2 !text-xs"
                              autoFocus
                            />
                            <button
                              type="button"
                              disabled={updating}
                              onClick={() => saveRename(qr.id)}
                              aria-label="Save name"
                              className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-primary text-white"
                            >
                              <Check className="h-3.5 w-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() => setEditingId(null)}
                              aria-label="Cancel rename"
                              className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-lg border border-border bg-surface text-muted"
                            >
                              <X className="h-3.5 w-3.5" />
                            </button>
                          </div>
                        ) : (
                          <h3 className="truncate text-sm font-bold text-foreground">{qr.label}</h3>
                        )}
                        <p className="mt-0.5 text-[11px] capitalize text-muted">
                          {qr.resourceType}
                          {qr.createdAt ? ` · ${qr.createdAt.slice(0, 10)}` : ""}
                        </p>
                      </div>
                    </div>

                    <span
                      className={`shrink-0 rounded-full border px-2 py-0.5 text-[10px] font-bold capitalize ${
                        isActive
                          ? "border-success/25 bg-success/10 text-success"
                          : "border-danger/25 bg-danger/10 text-danger"
                      }`}
                    >
                      {qr.status}
                    </span>
                  </div>

                  {/* Primary View QR Button */}
                  <button
                    type="button"
                    onClick={() => void openQrViewer(qr)}
                    className="btn-primary !h-9 w-full !text-xs"
                  >
                    <QrCode className="h-3.5 w-3.5" />
                    View / Download QR
                  </button>

                  <div className="flex items-center gap-2 border-t border-border/70 pt-3">
                    <button
                      type="button"
                      disabled={updating}
                      onClick={() =>
                        startTransition(async () => {
                          const res = await setQrStatusAction(qr.id, isActive ? "revoked" : "active");
                          setFeedback({ ok: res.ok, text: res.message });
                        })
                      }
                      className={`flex-1 rounded-xl border py-1.5 text-xs font-semibold transition-colors disabled:opacity-50 ${
                        isActive
                          ? "border-danger/25 bg-danger/10 text-danger hover:bg-danger/20"
                          : "border-success/25 bg-success/10 text-success hover:bg-success/20"
                      }`}
                    >
                      {isActive ? "Revoke" : "Reactivate"}
                    </button>
                    <button
                      type="button"
                      aria-label={`Rename ${qr.label}`}
                      onClick={() => {
                        setEditingId(qr.id);
                        setDraftLabel(qr.label);
                      }}
                      className="inline-flex h-8 w-8 items-center justify-center rounded-xl border border-border bg-surface text-muted hover:text-foreground transition-colors"
                    >
                      <Pencil className="h-3.5 w-3.5" />
                    </button>
                    <button
                      type="button"
                      aria-label={`Delete ${qr.label}`}
                      disabled={updating}
                      onClick={() =>
                        startTransition(async () => {
                          const res = await deleteQrAction(qr.id);
                          setFeedback({ ok: res.ok, text: res.message });
                        })
                      }
                      className="inline-flex h-8 w-8 items-center justify-center rounded-xl border border-border bg-surface text-muted hover:border-danger/35 hover:text-danger transition-colors"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* View / Re-Download / Regenerate QR Modal */}
      {modalRow && (
        <dialog
          open
          aria-modal="true"
          aria-label={`QR code for ${modalRow.label}`}
          className="fixed inset-0 z-50 m-0 flex h-full w-full max-w-none items-center justify-center border-0 bg-black/45 p-4 backdrop-blur-[2px]"
        >
          <div className="w-full max-w-md rounded-2xl border border-border bg-surface p-5 sm:p-6 shadow-2xl space-y-5">
            <div className="flex items-center justify-between border-b border-border pb-3">
              <div className="min-w-0">
                <h2 className="truncate text-base font-bold text-foreground">{modalRow.label}</h2>
                <p className="text-xs capitalize text-muted">
                  {modalRow.resourceType} QR · {modalRow.status}
                </p>
              </div>
              <button
                type="button"
                aria-label="Close QR preview"
                onClick={closeModal}
                className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-border text-foreground hover:bg-surface-subtle"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {loadingModal && (
              <div className="flex flex-col items-center justify-center py-10 text-muted gap-2">
                <Loader2 className="h-6 w-6 animate-spin text-primary" />
                <span className="text-xs font-medium">Loading scannable QR...</span>
              </div>
            )}

            {!loadingModal && modalError && (
              <p
                role="alert"
                className="rounded-xl border border-danger/25 bg-danger/10 px-4 py-3 text-sm font-medium text-danger"
              >
                {modalError}
              </p>
            )}

            {!loadingModal && missingToken && (
              <div className="space-y-4 text-center py-4">
                <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-amber-50 text-amber-700">
                  <QrCode className="h-6 w-6" />
                </div>
                <div className="space-y-1.5">
                  <h3 className="text-sm font-bold text-foreground">
                    Saved before QR re-view was enabled
                  </h3>
                  <p className="text-xs leading-relaxed text-muted">
                    {migrationPending
                      ? "Run migration 0010_qr_encrypted_token.sql in Supabase SQL Editor to store QR codes permanently, or regenerate a fresh QR right now."
                      : "This older QR only stored a one-way security hash. Tap Regenerate below to create a fresh viewable & downloadable QR on this same card."}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => void regenerateQr(modalRow)}
                  className="btn-primary w-full"
                >
                  <RefreshCw className="h-4 w-4" />
                  Regenerate Fresh QR
                </button>
              </div>
            )}

            {!loadingModal && viewedQr && (
              <div className="space-y-5">
                <div className="mx-auto w-56 rounded-2xl border-2 border-foreground/10 bg-white p-5 text-center shadow-sm">
                  <div className="text-[10px] font-extrabold uppercase tracking-[0.16em] text-primary">
                    {TYPE_TAGLINE[viewedQr.resourceType] ?? "Scan to Order"}
                  </div>
                  <div className="my-3 flex justify-center">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={viewedQr.pngDataUrl}
                      alt={`QR code for ${viewedQr.label}`}
                      className="h-40 w-40"
                    />
                  </div>
                  <div className="text-base font-extrabold text-foreground">{viewedQr.label}</div>
                  <div className="mt-1 text-[10px] font-medium text-muted">
                    {businessName || APP_CONFIG.brand}
                  </div>
                </div>

                <div className="flex items-center gap-2">
                  <code className="block flex-1 truncate rounded-lg border border-border bg-background px-2.5 py-1.5 font-mono text-[11px] text-foreground">
                    {viewedQr.scanUrl}
                  </code>
                  <button
                    type="button"
                    aria-label="Copy scan link"
                    onClick={() => void copyLink(viewedQr.scanUrl)}
                    className="btn-secondary !p-2 shrink-0"
                  >
                    {copiedUrl ? (
                      <Check className="h-3.5 w-3.5 text-success" />
                    ) : (
                      <Copy className="h-3.5 w-3.5" />
                    )}
                  </button>
                </div>

                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() =>
                      downloadDataUrl(viewedQr.pngDataUrl, `${safeSlug(viewedQr.label)}.png`)
                    }
                    className="btn-primary !py-2 !text-xs"
                  >
                    <Download className="h-3.5 w-3.5" />
                    PNG
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      downloadSvgString(viewedQr.svg, `${safeSlug(viewedQr.label)}.svg`)
                    }
                    className="btn-secondary !py-2 !text-xs"
                  >
                    <Download className="h-3.5 w-3.5" />
                    SVG
                  </button>
                  <button
                    type="button"
                    onClick={() => window.print()}
                    className="btn-secondary !py-2 !text-xs"
                  >
                    <Printer className="h-3.5 w-3.5" />
                    Print
                  </button>
                  <a
                    href={viewedQr.scanUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="btn-secondary !py-2 !text-xs"
                  >
                    <ExternalLink className="h-3.5 w-3.5" />
                    Test Menu
                  </a>
                </div>

                <button
                  type="button"
                  onClick={() => void regenerateQr(modalRow)}
                  className="flex w-full items-center justify-center gap-1.5 rounded-xl border border-border bg-background py-2 text-xs font-semibold text-muted hover:text-foreground transition-colors"
                >
                  <RefreshCw className="h-3.5 w-3.5" />
                  Replace / Regenerate QR
                </button>
              </div>
            )}
          </div>
        </dialog>
      )}
    </div>
  );
}
