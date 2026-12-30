"use client";

import { useState } from "react";
import { Check, Share2 } from "lucide-react";

export function ShareMenuButton({
  venueName,
  sharePath,
}: Readonly<{
  venueName: string;
  sharePath: string;
}>) {
  const [copied, setCopied] = useState(false);

  const handleShare = async () => {
    const shareUrl = `${globalThis.location.origin}${sharePath}`;

    if (typeof navigator !== "undefined" && typeof navigator.share === "function") {
      try {
        await navigator.share({
          title: `${venueName} — Menu`,
          text: `Check out the menu at ${venueName}`,
          url: shareUrl,
        });
        return;
      } catch (err) {
        if (err instanceof DOMException && err.name === "AbortError") {
          return;
        }
      }
    }

    try {
      await navigator.clipboard.writeText(shareUrl);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      setCopied(false);
    }
  };

  return (
    <button
      type="button"
      onClick={() => void handleShare()}
      aria-label={copied ? "Menu link copied" : `Share ${venueName} menu`}
      title={copied ? "Menu link copied!" : "Share menu"}
      className="absolute left-3.5 top-3.5 z-10 inline-flex h-8 w-8 items-center justify-center rounded-full border border-white/25 bg-black/35 text-white/95 backdrop-blur-xs transition-colors hover:bg-black/55"
    >
      {copied ? (
        <Check className="h-3.5 w-3.5 text-emerald-300" />
      ) : (
        <Share2 className="h-3.5 w-3.5" />
      )}
    </button>
  );
}
