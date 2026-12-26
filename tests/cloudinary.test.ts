import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { signCloudinaryUploadParams } from "../src/lib/storage/cloudinary.ts";
import {
  buildOptimizedCloudinaryUrl,
  buildTenantMenuFolder,
} from "../src/lib/storage/cloudinary-url.ts";

describe("Cloudinary signed upload helpers", () => {
  it("computes SHA-256 signature with alphabetically sorted parameters", () => {
    const sampleSecret = "unit_test_dummy_value";
    const sig = signCloudinaryUploadParams(
      { timestamp: 1700000000, folder: "snaptech/menu/org1" },
      sampleSecret,
    );
    const expected = createHash("sha256")
      .update(`folder=snaptech/menu/org1&timestamp=1700000000${sampleSecret}`, "utf8")
      .digest("hex");
    assert.equal(sig, expected);
    assert.equal(sig.length, 64);
  });

  it("injects auto format, quality, and max width transforms safely", () => {
    const raw = "https://res.cloudinary.com/demo/image/upload/v123/snaptech/menu/dish.webp";
    const optimized = buildOptimizedCloudinaryUrl(raw);
    assert.equal(
      optimized,
      "https://res.cloudinary.com/demo/image/upload/f_auto,q_auto,c_limit,w_1200/v123/snaptech/menu/dish.webp",
    );
    // Idempotent when called a second time
    assert.equal(buildOptimizedCloudinaryUrl(optimized), optimized);
    // Leaves non-Cloudinary URLs untouched
    const other = "https://example.com/photo.jpg";
    assert.equal(buildOptimizedCloudinaryUrl(other), other);
  });

  it("sanitizes organization id into a safe tenant folder path", () => {
    assert.equal(buildTenantMenuFolder("org-123_abc"), "snaptech/menu/org-123_abc");
    assert.equal(buildTenantMenuFolder("org/../../bad"), "snaptech/menu/orgbad");
  });
});
