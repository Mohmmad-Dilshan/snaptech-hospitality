import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  isPasswordSetupHash,
  resolveSafeRedirectPath,
} from "../src/lib/url/safe-redirect.ts";

describe("auth safe redirect helpers", () => {
  it("allows safe relative internal paths and preserves query strings", () => {
    assert.equal(resolveSafeRedirectPath("/set-password"), "/set-password");
    assert.equal(resolveSafeRedirectPath("/dashboard/staff?tab=team"), "/dashboard/staff?tab=team");
    assert.equal(resolveSafeRedirectPath("  /admin  "), "/admin");
  });

  it("blocks open redirects and falls back safely", () => {
    assert.equal(resolveSafeRedirectPath("https://evil.com/phish"), "/dashboard");
    assert.equal(resolveSafeRedirectPath("//evil.com/phish"), "/dashboard");
    assert.equal(resolveSafeRedirectPath("/\\evil.com"), "/dashboard");
    assert.equal(resolveSafeRedirectPath("javascript:alert(1)"), "/dashboard");
    assert.equal(resolveSafeRedirectPath("/bad\nheader"), "/dashboard");
    assert.equal(resolveSafeRedirectPath(null, "/set-password"), "/set-password");
    assert.equal(resolveSafeRedirectPath("", "//evil.com"), "/dashboard");
  });

  it("detects Supabase invite and recovery hash fragments accurately", () => {
    assert.equal(
      isPasswordSetupHash("#access_token=abc&refresh_token=xyz&type=invite"),
      true,
    );
    assert.equal(
      isPasswordSetupHash("#access_token=abc&refresh_token=xyz&type=recovery"),
      true,
    );
    assert.equal(
      isPasswordSetupHash("#access_token=abc&type=magiclink"),
      false,
    );
    assert.equal(isPasswordSetupHash("#type=invite"), false);
    assert.equal(isPasswordSetupHash(""), false);
  });
});
