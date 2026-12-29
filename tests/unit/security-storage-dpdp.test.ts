import { describe, it, expect } from "vitest";
import {
  validateUploadBytes,
  createSignedPrintMasterUrl,
  verifySignedPrintMasterUrl,
} from "@/lib/storage";
import { redactPiiString } from "@/lib/logger";
import { getEnv, resetEnvCacheForTest } from "@/lib/env";
import { execSync } from "child_process";

describe("Upload Validation, Print Master Separation, DPDP & Git Guard", () => {
  it("accepts valid PNG magic bytes and rejects spoofed PNG", () => {
    const validPng = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0x00]);
    expect(validateUploadBytes(validPng, "image/png").valid).toBe(true);

    const fakePng = Buffer.from("not-a-png");
    const res = validateUploadBytes(fakePng, "image/png");
    expect(res.valid).toBe(false);
    expect(res.quarantined).toBe(true);
  });

  it("quarantines SVG containing script or event handlers", () => {
    const xssSvg = Buffer.from('<svg xmlns="http://www.w3.org/2000/svg" onload="alert(1)"></svg>');
    const res = validateUploadBytes(xssSvg, "image/svg+xml");
    expect(res.valid).toBe(false);
    expect(res.quarantined).toBe(true);
  });

  it("verifies signed print-master URLs and rejects tampered signatures", () => {
    const url = createSignedPrintMasterUrl("masters/d1/press.json", 300);
    const parsed = new URL(url);
    const expires = Number(parsed.searchParams.get("expires"));
    const sig = parsed.searchParams.get("sig") ?? "";

    expect(verifySignedPrintMasterUrl("masters/d1/press.json", expires, sig)).toBe(true);
    expect(verifySignedPrintMasterUrl("masters/d1/press.json", expires, "0".repeat(sig.length))).toBe(false);
  });

  it("redacts email and phone PII from log strings", () => {
    const out = redactPiiString("User aarav@iitb.ac.in called +91 9876543210");
    expect(out).not.toContain("aarav@iitb.ac.in");
    expect(out).not.toContain("9876543210");
    expect(out).toContain("[REDACTED_EMAIL]");
    expect(out).toContain("[REDACTED_PHONE]");
  });

  it("fails fast on invalid production env secrets", () => {
    resetEnvCacheForTest();
    expect(() =>
      getEnv({
        NODE_ENV: "production",
        SESSION_SECRET: "campusdrop_dev_session_secret_change_in_prod_32chars",
      }),
    ).toThrow(/non-default SESSION_SECRET/);
  });

  it("passes git secret and binary guard in check-only mode", () => {
    const output = execSync("node scripts/git-guard.mjs --check-only", {
      encoding: "utf8",
    });
    expect(output).toContain("Secret and binary guard passed");
  });
});
