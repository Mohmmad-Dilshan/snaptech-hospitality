import { randomUUID } from "node:crypto";
import { NextResponse } from "next/server";
import { isSupabaseConfigured } from "@/config/env";
import { createSupabaseAdminClient } from "@/lib/database/supabase/admin";
import { getAuthenticatedContext } from "@/modules/auth/session";

const BUCKET = "menu-images";
const MAX_FILE_BYTES = 5 * 1024 * 1024; // 5 MB

const ALLOWED_TYPES: Record<string, string> = {
  "image/jpeg": "jpg",
  "image/png": "png",
  "image/webp": "webp",
};

function hasValidImageMagicBytes(bytes: Uint8Array, mimeType: string): boolean {
  if (bytes.length < 12) return false;
  if (mimeType === "image/jpeg") {
    return bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff;
  }
  if (mimeType === "image/png") {
    return (
      bytes[0] === 0x89 &&
      bytes[1] === 0x50 &&
      bytes[2] === 0x4e &&
      bytes[3] === 0x47
    );
  }
  if (mimeType === "image/webp") {
    return (
      bytes[0] === 0x52 &&
      bytes[1] === 0x49 &&
      bytes[2] === 0x46 &&
      bytes[3] === 0x46 &&
      bytes[8] === 0x57 &&
      bytes[9] === 0x45 &&
      bytes[10] === 0x42 &&
      bytes[11] === 0x50
    );
  }
  return false;
}

async function ensureMenuImagesBucket(admin: ReturnType<typeof createSupabaseAdminClient>) {
  const { data: existing } = await admin.storage.getBucket(BUCKET);
  if (existing) return;

  await admin.storage.createBucket(BUCKET, {
    public: true,
    fileSizeLimit: MAX_FILE_BYTES,
    allowedMimeTypes: Object.keys(ALLOWED_TYPES),
  });
}

export async function POST(request: Request) {
  if (!isSupabaseConfigured()) {
    return NextResponse.json(
      {
        error: {
          code: "STORAGE_UNAVAILABLE",
          message: "Image storage is not configured right now.",
        },
      },
      { status: 503 },
    );
  }

  const ctx = await getAuthenticatedContext();
  if (!ctx?.organizationId) {
    return NextResponse.json(
      {
        error: {
          code: "UNAUTHORIZED",
          message: "Please sign in and complete workspace setup before uploading photos.",
        },
      },
      { status: 401 },
    );
  }

  let formData: FormData;
  try {
    formData = await request.formData();
  } catch {
    return NextResponse.json(
      {
        error: {
          code: "INVALID_FORM_DATA",
          message: "Could not read uploaded file. Please try again.",
        },
      },
      { status: 400 },
    );
  }

  const entry = formData.get("file");
  if (!(entry instanceof File)) {
    return NextResponse.json(
      {
        error: {
          code: "MISSING_FILE",
          message: "Please choose a photo to upload.",
        },
      },
      { status: 400 },
    );
  }

  const ext = ALLOWED_TYPES[entry.type];
  if (!ext) {
    return NextResponse.json(
      {
        error: {
          code: "UNSUPPORTED_TYPE",
          message: "Please upload a JPG, PNG, or WebP image.",
        },
      },
      { status: 400 },
    );
  }

  if (entry.size === 0 || entry.size > MAX_FILE_BYTES) {
    return NextResponse.json(
      {
        error: {
          code: "FILE_TOO_LARGE",
          message: "Photo must be smaller than 5 MB.",
        },
      },
      { status: 400 },
    );
  }

  const buffer = new Uint8Array(await entry.arrayBuffer());
  if (!hasValidImageMagicBytes(buffer, entry.type)) {
    return NextResponse.json(
      {
        error: {
          code: "INVALID_IMAGE",
          message: "That file does not look like a valid JPG, PNG, or WebP image.",
        },
      },
      { status: 400 },
    );
  }

  const objectPath = `${ctx.organizationId}/${randomUUID()}.${ext}`;
  const admin = createSupabaseAdminClient();

  let { error: uploadErr } = await admin.storage.from(BUCKET).upload(objectPath, buffer, {
    contentType: entry.type,
    cacheControl: "31536000",
    upsert: false,
  });

  if (uploadErr && uploadErr.message.toLowerCase().includes("bucket")) {
    try {
      await ensureMenuImagesBucket(admin);
      const retry = await admin.storage.from(BUCKET).upload(objectPath, buffer, {
        contentType: entry.type,
        cacheControl: "31536000",
        upsert: false,
      });
      uploadErr = retry.error;
    } catch {
      // Keep original uploadErr below.
    }
  }

  if (uploadErr) {
    return NextResponse.json(
      {
        error: {
          code: "UPLOAD_FAILED",
          message: uploadErr.message || "Could not upload image. Please try again.",
        },
      },
      { status: 500 },
    );
  }

  const { data: publicUrlData } = admin.storage.from(BUCKET).getPublicUrl(objectPath);

  return NextResponse.json({
    url: publicUrlData.publicUrl,
    path: objectPath,
  });
}
