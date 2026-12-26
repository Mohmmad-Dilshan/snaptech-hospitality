"use client";

import { useEffect, useRef, useState } from "react";
import {
  Camera,
  CheckCircle2,
  Link2,
  Loader2,
  RefreshCw,
  Trash2,
  UploadCloud,
} from "lucide-react";

const ACCEPTED_TYPES = new Set(["image/jpeg", "image/png", "image/webp"]);
const MAX_UPLOAD_BYTES = 5 * 1024 * 1024;
const MAX_DIMENSION = 1280;

interface DishPhotoUploaderProps {
  readonly initialUrl?: string | null;
  readonly onBusyChange?: (busy: boolean) => void;
}

async function compressImageIfNeeded(file: File): Promise<File> {
  if (file.size <= 900 * 1024) return file;
  try {
    const bitmap = await createImageBitmap(file);
    const scale = Math.min(1, MAX_DIMENSION / Math.max(bitmap.width, bitmap.height));
    const width = Math.max(1, Math.round(bitmap.width * scale));
    const height = Math.max(1, Math.round(bitmap.height * scale));
    const canvas = document.createElement("canvas");
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext("2d");
    if (!ctx) return file;
    ctx.drawImage(bitmap, 0, 0, width, height);
    bitmap.close();

    const blob = await new Promise<Blob | null>((resolve) =>
      canvas.toBlob(resolve, "image/webp", 0.82),
    );
    if (!blob || blob.size >= file.size) return file;
    return new File([blob], "dish.webp", { type: "image/webp" });
  } catch {
    return file;
  }
}

export function DishPhotoUploader({ initialUrl, onBusyChange }: DishPhotoUploaderProps) {
  const inputRef = useRef<HTMLInputElement | null>(null);
  const [imageUrl, setImageUrl] = useState(initialUrl ?? "");
  const [previewUrl, setPreviewUrl] = useState<string | null>(initialUrl ?? null);
  const [uploading, setUploading] = useState(false);
  const [dragActive, setDragActive] = useState(false);
  const [showUrlMode, setShowUrlMode] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    return () => {
      if (previewUrl?.startsWith("blob:")) {
        URL.revokeObjectURL(previewUrl);
      }
    };
  }, [previewUrl]);

  const setBusy = (busy: boolean) => {
    setUploading(busy);
    onBusyChange?.(busy);
  };

  const clearPhoto = () => {
    setImageUrl("");
    setPreviewUrl(null);
    setError(null);
    if (inputRef.current) inputRef.current.value = "";
  };

  const handleFile = async (rawFile: File) => {
    setError(null);
    if (!ACCEPTED_TYPES.has(rawFile.type)) {
      setError("Please choose a JPG, PNG, or WebP photo.");
      return;
    }

    setBusy(true);
    try {
      const prepared = await compressImageIfNeeded(rawFile);
      if (prepared.size > MAX_UPLOAD_BYTES) {
        setError("Photo is too large (max 5 MB). Please choose a smaller image.");
        return;
      }

      const localPreview = URL.createObjectURL(prepared);
      setPreviewUrl(localPreview);

      const payload = new FormData();
      payload.append("file", prepared);

      const response = await fetch("/api/menu/upload", {
        method: "POST",
        body: payload,
      });
      const data = await response.json();

      if (!response.ok || !data?.url) {
        setPreviewUrl(null);
        setImageUrl("");
        setError(data?.error?.message ?? "Could not upload photo. Please try again.");
        return;
      }

      setImageUrl(String(data.url));
      setPreviewUrl(String(data.url));
    } catch {
      setPreviewUrl(null);
      setImageUrl("");
      setError("Upload failed due to a network error. Please try again.");
    } finally {
      setBusy(false);
    }
  };

  const onFileInputChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (file) {
      void handleFile(file);
    }
  };

  const onDrop = (event: React.DragEvent<HTMLButtonElement>) => {
    event.preventDefault();
    setDragActive(false);
    const file = event.dataTransfer.files?.[0];
    if (file) {
      void handleFile(file);
    }
  };

  const dropzoneClass = dragActive
    ? "border-primary bg-primary-soft/80"
    : "border-border-strong bg-background/60 hover:border-primary/60 hover:bg-primary-soft/30";

  const renderUploaderBody = () => {
    if (showUrlMode) {
      return (
        <input
          type="url"
          value={imageUrl}
          onChange={(e) => {
            setImageUrl(e.target.value);
            setPreviewUrl(e.target.value.trim() || null);
            setError(null);
          }}
          placeholder="https://example.com/dish-photo.jpg"
          className="input-field"
        />
      );
    }

    if (previewUrl) {
      return (
        <div className="flex items-center gap-4 rounded-2xl border border-border bg-background/50 p-3">
          <div className="relative h-20 w-20 shrink-0 overflow-hidden rounded-xl border border-border bg-surface-subtle">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={previewUrl} alt="Dish preview" className="h-full w-full object-cover" />
            {uploading && (
              <div className="absolute inset-0 flex items-center justify-center bg-black/45 text-white">
                <Loader2 className="h-5 w-5 animate-spin" />
              </div>
            )}
          </div>

          <div className="min-w-0 flex-1 space-y-2">
            {uploading ? (
              <p className="flex items-center gap-1.5 text-xs font-semibold text-primary">
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
                Optimizing &amp; uploading...
              </p>
            ) : (
              <p className="flex items-center gap-1.5 text-xs font-semibold text-success">
                <CheckCircle2 className="h-3.5 w-3.5" />
                Photo ready for menu
              </p>
            )}
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                disabled={uploading}
                onClick={() => inputRef.current?.click()}
                className="btn-secondary !h-8 !px-3 !text-xs"
              >
                <RefreshCw className="h-3 w-3" />
                Change
              </button>
              <button
                type="button"
                disabled={uploading}
                onClick={clearPhoto}
                className="inline-flex h-8 items-center gap-1.5 rounded-xl border border-danger/25 bg-danger/10 px-3 text-xs font-semibold text-danger hover:bg-danger/20 disabled:opacity-50"
              >
                <Trash2 className="h-3 w-3" />
                Remove
              </button>
            </div>
          </div>
        </div>
      );
    }

    return (
      <button
        type="button"
        onClick={() => inputRef.current?.click()}
        onDragOver={(e) => {
          e.preventDefault();
          setDragActive(true);
        }}
        onDragLeave={() => setDragActive(false)}
        onDrop={onDrop}
        className={`flex w-full items-center gap-4 rounded-2xl border-2 border-dashed p-4 text-left transition-all ${dropzoneClass}`}
      >
        <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-primary-soft text-primary">
          <Camera className="h-5 w-5 sm:hidden" />
          <UploadCloud className="hidden h-5 w-5 sm:block" />
        </span>
        <div className="min-w-0 flex-1">
          <p className="text-sm font-bold text-foreground">
            <span className="sm:hidden">Tap to add photo from phone</span>
            <span className="hidden sm:inline">Click to upload or drag &amp; drop dish photo</span>
          </p>
          <p className="mt-0.5 text-xs text-muted">
            JPG, PNG or WebP · Max 5 MB · Auto-optimized for fast loading
          </p>
        </div>
      </button>
    );
  };

  return (
    <div className="space-y-2.5">
      <div className="flex items-center justify-between gap-2">
        <span className="text-xs font-semibold text-foreground">
          Dish photo <span className="font-normal text-muted">(optional)</span>
        </span>
        <button
          type="button"
          onClick={() => setShowUrlMode((prev) => !prev)}
          className="inline-flex items-center gap-1 text-[11px] font-semibold text-muted hover:text-primary transition-colors"
        >
          <Link2 className="h-3 w-3" />
          {showUrlMode ? "Upload file instead" : "Use link instead"}
        </button>
      </div>

      {/* Hidden input submitted with the menu form */}
      <input type="hidden" name="imageUrl" value={imageUrl} />

      <input
        ref={inputRef}
        id="dish-photo-input"
        type="file"
        accept="image/jpeg,image/png,image/webp"
        onChange={onFileInputChange}
        className="sr-only"
      />

      {renderUploaderBody()}

      {error && (
        <p role="alert" className="text-xs font-semibold text-danger">
          {error}
        </p>
      )}
    </div>
  );
}
