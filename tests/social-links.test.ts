import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  buildWhatsAppHref,
  isSafeHttpUrl,
  resolveVenueSocialLinks,
} from "../src/lib/social/links.ts";

describe("venue social links helper", () => {
  it("allows only http/https URLs", () => {
    assert.equal(isSafeHttpUrl("https://instagram.com/kafebhilwara"), true);
    assert.equal(isSafeHttpUrl("http://example.com"), true);
    assert.equal(isSafeHttpUrl("javascript:alert(1)"), false);
    assert.equal(isSafeHttpUrl(""), false);
  });

  it("normalizes Indian 10-digit WhatsApp numbers and full wa.me URLs", () => {
    assert.equal(buildWhatsAppHref("98765 43210"), "https://wa.me/919876543210");
    assert.equal(buildWhatsAppHref("+91-98765-43210"), "https://wa.me/919876543210");
    assert.equal(buildWhatsAppHref("https://wa.me/919876543210"), "https://wa.me/919876543210");
    assert.equal(buildWhatsAppHref("123"), null);
  });

  it("returns only valid configured social entries", () => {
    const items = resolveVenueSocialLinks({
      instagramUrl: "https://instagram.com/kafebhilwara",
      whatsappNumber: "9876543210",
      mapsUrl: "javascript:void(0)",
      facebookUrl: null,
    });
    assert.equal(items.length, 2);
    assert.equal(items[0].key, "instagram");
    assert.equal(items[1].key, "whatsapp");
  });
});
