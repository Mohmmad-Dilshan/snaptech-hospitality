"use client";

import { useState } from "react";
import { ArrowRight, Star } from "lucide-react";
import { GoogleReviewModal } from "@/components/customer/google-review-modal";

export function GoogleReviewBanner({
  token,
  venueName,
  reviewUrl,
}: Readonly<{
  token?: string;
  venueName: string;
  reviewUrl: string;
}>) {
  const [open, setOpen] = useState(false);

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="flex w-full items-center justify-between gap-3 rounded-2xl border border-amber-200/80 bg-amber-50/70 px-4 py-3 text-left transition-colors hover:border-amber-300 hover:bg-amber-50"
      >
        <div className="flex min-w-0 items-center gap-3">
          <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-white text-amber-500 shadow-2xs">
            <Star className="h-4.5 w-4.5 fill-amber-400" />
          </span>
          <div className="min-w-0">
            <p className="truncate text-xs font-extrabold text-foreground">
              Enjoying your visit? Review us on Google
            </p>
            <p className="truncate text-[11px] text-muted">
              Pick highlights &amp; copy a ready review in 1 tap.
            </p>
          </div>
        </div>

        <span className="inline-flex shrink-0 items-center gap-1 rounded-xl bg-white px-2.5 py-1.5 text-[11px] font-bold text-foreground shadow-2xs">
          <span>Write</span>
          <ArrowRight className="h-3 w-3" />
        </span>
      </button>

      {open && (
        <GoogleReviewModal
          open
          token={token}
          venueName={venueName}
          reviewUrl={reviewUrl}
          onClose={() => setOpen(false)}
        />
      )}
    </>
  );
}
