"use client";

import { useRef, useState } from "react";
import {
  Check,
  Copy,
  ExternalLink,
  RefreshCw,
  Star,
} from "lucide-react";
import { AppModal } from "@/components/shared/app-modal";
import {
  CONSTRUCTIVE_TAGS,
  REVIEW_TAGS,
  buildReviewDraft,
  isSafeGoogleReviewUrl,
} from "@/modules/reviews/templates";

export function GoogleReviewModal({
  open,
  token,
  orderNumber,
  venueName,
  reviewUrl,
  initialRating = 5,
  initialNote = "",
  onClose,
}: Readonly<{
  open: boolean;
  token?: string;
  orderNumber?: string;
  venueName: string;
  reviewUrl: string;
  initialRating?: number;
  initialNote?: string;
  onClose: () => void;
}>) {
  const safeInitialRating =
    initialRating >= 1 && initialRating <= 5 ? initialRating : 5;
  const [rating, setRating] = useState(safeInitialRating);
  const [selectedTags, setSelectedTags] = useState<string[]>(
    safeInitialRating >= 4 ? ["taste", "service"] : ["wait"],
  );
  const [customNote, setCustomNote] = useState(initialNote);
  const [variant, setVariant] = useState(0);
  const [manualText, setManualText] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  const [savedNotice, setSavedNotice] = useState(false);
  const lastSavedKeyRef = useRef<string | null>(null);

  const safeUrl = isSafeGoogleReviewUrl(reviewUrl) ? reviewUrl.trim() : null;
  const tagPool = rating >= 4 ? REVIEW_TAGS : CONSTRUCTIVE_TAGS;

  const autoDraft = buildReviewDraft({
    venueName,
    rating,
    selectedTagIds: selectedTags,
    customNote,
    variant,
  });
  const reviewText = manualText ?? autoDraft;

  const handleRatingChange = (nextRating: number) => {
    const crossing = (rating >= 4 && nextRating < 4) || (rating < 4 && nextRating >= 4);
    setRating(nextRating);
    if (crossing) {
      setSelectedTags(nextRating >= 4 ? ["taste", "service"] : ["wait"]);
    }
    setManualText(null);
  };

  const toggleTag = (id: string) => {
    setSelectedTags((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id],
    );
    setManualText(null);
  };

  const saveDraftToVenue = async () => {
    if (!token) return;
    const dedupeKey = `${rating}|${reviewText.trim()}`;
    if (lastSavedKeyRef.current === dedupeKey) return;
    lastSavedKeyRef.current = dedupeKey;
    try {
      const res = await fetch("/api/customer/feedback", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          token,
          orderNumber,
          rating,
          comment: reviewText.trim(),
          source: "google",
        }),
      });
      if (res.ok) {
        setSavedNotice(true);
      } else {
        lastSavedKeyRef.current = null;
      }
    } catch {
      lastSavedKeyRef.current = null;
    }
  };

  const copyToClipboard = async () => {
    try {
      await navigator.clipboard.writeText(reviewText);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
      return true;
    } catch {
      setCopied(false);
      return false;
    }
  };

  const handleCopyOnly = async () => {
    await copyToClipboard();
    void saveDraftToVenue();
  };

  const handleCopyAndOpen = () => {
    void copyToClipboard();
    void saveDraftToVenue();
    if (safeUrl) {
      globalThis.window.open(safeUrl, "_blank", "noopener,noreferrer");
    }
  };

  return (
    <AppModal
      open={open}
      title="Quick Google Review"
      subtitle={`Pick what you experienced at ${venueName} — copy & paste in 1 tap.`}
      onClose={onClose}
      maxWidth="md"
    >
      <div className="space-y-4">
        {/* Star selector */}
        <div className="space-y-1.5 text-center">
          <p className="text-[11px] font-bold uppercase tracking-wider text-muted">
            Your Rating
          </p>
          <div className="flex items-center justify-center gap-1.5">
            {[1, 2, 3, 4, 5].map((star) => (
              <button
                key={star}
                type="button"
                aria-label={`${star} stars`}
                onClick={() => handleRatingChange(star)}
                className="rounded-xl p-1 transition-transform hover:scale-110"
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
        </div>

        {/* Multi-select quick aspect chips */}
        <div className="space-y-2">
          <p className="text-[11px] font-bold uppercase tracking-wider text-muted">
            {rating >= 4 ? "What did you enjoy?" : "What should we improve?"}
          </p>
          <div className="flex flex-wrap gap-1.5">
            {tagPool.map((tag) => {
              const active = selectedTags.includes(tag.id);
              return (
                <button
                  key={tag.id}
                  type="button"
                  onClick={() => toggleTag(tag.id)}
                  className={`rounded-full border px-3 py-1.5 text-[11px] font-semibold transition-colors ${
                    active
                      ? "border-primary bg-primary text-white"
                      : "border-border bg-surface text-foreground hover:border-primary/40"
                  }`}
                >
                  {tag.label}
                </button>
              );
            })}
          </div>
        </div>

        {/* Optional personal note */}
        <label className="block space-y-1 text-[11px] font-semibold text-muted">
          <span>Add a dish or personal note (optional)</span>
          <input
            value={customNote}
            onChange={(e) => {
              setCustomNote(e.target.value);
              setManualText(null);
            }}
            maxLength={140}
            placeholder="e.g. Loved the cold coffee and pasta!"
            className="input-field !py-2 !text-xs text-foreground"
          />
        </label>

        {/* Auto-written editable draft */}
        <div className="space-y-1.5">
          <div className="flex items-center justify-between gap-2">
            <label
              htmlFor="google-review-draft"
              className="text-[11px] font-bold uppercase tracking-wider text-foreground"
            >
              Ready Review (Editable)
            </label>
            <button
              type="button"
              onClick={() => {
                setVariant((v) => v + 1);
                setManualText(null);
              }}
              className="inline-flex items-center gap-1 rounded-full border border-border bg-surface px-2.5 py-1 text-[10px] font-bold text-primary hover:bg-primary-soft"
            >
              <RefreshCw className="h-3 w-3" />
              <span>Another Style</span>
            </button>
          </div>
          <textarea
            id="google-review-draft"
            rows={4}
            value={reviewText}
            onChange={(e) => setManualText(e.target.value)}
            maxLength={500}
            className="input-field w-full resize-none !py-2.5 !text-xs leading-relaxed text-foreground"
          />
          <p className="text-[10px] text-muted">
            Feel free to edit before pasting on Google — honest reviews help everyone.
          </p>
        </div>

        {savedNotice && (
          <p className="inline-flex items-center gap-1.5 rounded-full bg-success/10 px-3 py-1 text-[11px] font-semibold text-success">
            <Check className="h-3.5 w-3.5" />
            <span>Also saved to venue feedback</span>
          </p>
        )}

        {/* 1-Click Actions */}
        <div className="grid gap-2 border-t border-border pt-3.5 sm:grid-cols-2">
          <button
            type="button"
            onClick={() => void handleCopyOnly()}
            className="btn-secondary !h-10 !text-xs"
          >
            {copied ? (
              <Check className="h-4 w-4 text-success" />
            ) : (
              <Copy className="h-4 w-4" />
            )}
            <span>{copied ? "Copied!" : "Copy Review"}</span>
          </button>

          {safeUrl && (
            <button
              type="button"
              onClick={handleCopyAndOpen}
              className="btn-primary !h-10 !text-xs"
            >
              <span>Copy &amp; Open Google</span>
              <ExternalLink className="h-3.5 w-3.5" />
            </button>
          )}
        </div>
      </div>
    </AppModal>
  );
}
