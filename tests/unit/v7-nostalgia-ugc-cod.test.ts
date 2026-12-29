import { describe, it, expect } from "vitest";
import { calculateBulkPricing, validatePostalCode, calculateAmbassadorCommission, type CartLineInput } from "@/lib/pricing";
import { moderateUgcText } from "@/lib/moderation";
import { checkRateLimit } from "@/lib/rate-limit";

const baseTee: CartLineInput = {
  lineId: "l1",
  collegeId: "col_uwa",
  garment: "TEE",
  gsm: 240,
  fit: "OVERSIZED_BOXY",
  colorName: "Crawley Navy",
  colorHex: "#003087",
  size: "L",
  quantity: 2,
};

describe("v7.1 COD Gating, FX Rounding, Postal Validation & UGC Moderation", () => {
  it("disables COD on personalized nickname/rollNumber garments", () => {
    const plain = calculateBulkPricing({ lines: [baseTee], buyerCountry: "IN" });
    expect(plain.codEligible).toBe(true);

    const personalized = calculateBulkPricing({
      lines: [{ ...baseTee, nickname: "Aarav", rollNumber: "24BTECH01" }],
      buyerCountry: "IN",
    });
    expect(personalized.codEligible).toBe(false);
    expect(personalized.codIneligibleReason).toContain("personalized");
  });

  it("computes explicit FX USD rounding and Stripe routing for non-India lanes", () => {
    const exportQuote = calculateBulkPricing({
      lines: [baseTee],
      buyerCountry: "AU",
      buyerState: "WA",
    });
    expect(exportQuote.gatewayRecommendation).toBe("STRIPE_GLOBAL");
    expect(exportQuote.grandTotalUsd).toBeGreaterThan(0);
    expect(exportQuote.codEligible).toBe(false);
  });

  it("validates 6-digit India PIN codes and international postal codes", () => {
    expect(validatePostalCode("IN", "560001")).toBe(true);
    expect(validatePostalCode("IN", "012345")).toBe(false);
    expect(validatePostalCode("AU", "6009")).toBe(true);
  });

  it("blocks PII and harassment in UGC Memory Wall submissions", () => {
    expect(moderateUgcText("Contact me at test@iitb.ac.in").allowed).toBe(false);
    expect(moderateUgcText("Call 9876543210 for passes").allowed).toBe(false);
    expect(moderateUgcText("Midnight coffee outside Hostel 4 during Mood Indigo.").allowed).toBe(true);
  });

  it("enforces sliding-window rate limits", () => {
    const key = `test_rl_${Date.now()}`;
    expect(checkRateLimit(key, 2, 60_000).allowed).toBe(true);
    expect(checkRateLimit(key, 2, 60_000).allowed).toBe(true);
    expect(checkRateLimit(key, 2, 60_000).allowed).toBe(false);
  });

  it("holds ambassador commission until delivery and claws back on refund or MOQ_NOT_MET", () => {
    const held = calculateAmbassadorCommission({
      taxableAmountInr: 10000,
      paymentStatus: "CAPTURED",
      dropStatus: "LOCKED",
    });
    expect(held.status).toBe("HELD_PENDING_HANDOVER");
    expect(held.commissionInr).toBe(600);

    const released = calculateAmbassadorCommission({
      taxableAmountInr: 10000,
      paymentStatus: "CAPTURED",
      dropStatus: "DELIVERED",
    });
    expect(released.status).toBe("RELEASED");
    expect(released.commissionInr).toBe(600);

    const clawed = calculateAmbassadorCommission({
      taxableAmountInr: 10000,
      paymentStatus: "REFUNDED",
      dropStatus: "DELIVERED",
    });
    expect(clawed.status).toBe("CLAWED_BACK");
    expect(clawed.commissionInr).toBe(0);

    const moqClawed = calculateAmbassadorCommission({
      taxableAmountInr: 10000,
      paymentStatus: "CAPTURED",
      dropStatus: "MOQ_NOT_MET",
    });
    expect(moqClawed.status).toBe("CLAWED_BACK");
    expect(moqClawed.commissionInr).toBe(0);
  });
});
