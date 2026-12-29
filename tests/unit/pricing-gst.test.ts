import { describe, it, expect } from "vitest";
import { calculateBulkPricing, type CartLineInput } from "@/lib/pricing";

const baseHoodie: CartLineInput = {
  lineId: "l1",
  collegeId: "col_iitb",
  garment: "HOODIE",
  gsm: 420,
  fit: "OVERSIZED_BOXY",
  colorName: "Obsidian",
  colorHex: "#18181B",
  size: "L",
  quantity: 1,
};

describe("Bulk Pricing & India GST / Export Engine", () => {
  it("applies intra-state CGST + SGST (2.5% + 2.5%) for <= Rs 2,500 piece in KA", () => {
    // Hoodie 420 GSM = 2299 + 450 = 2749; with 10+ units (8% off) -> 2529.08 (>2500 -> 18%)
    // With 25+ units (15% off) -> 2336.65 (<=2500 -> 5% slab!)
    const quote = calculateBulkPricing({
      lines: [{ ...baseHoodie, quantity: 25 }],
      sellerState: "KA",
      buyerState: "KA",
      buyerCountry: "IN",
    });

    expect(quote.tierDiscountPct).toBe(15);
    expect(quote.lines[0].hsnCode).toBe("6110");
    expect(quote.lines[0].gstSlabPct).toBe(5);
    expect(quote.cgstTotalInr).toBeGreaterThan(0);
    expect(quote.sgstTotalInr).toBeGreaterThan(0);
    expect(quote.igstTotalInr).toBe(0);
  });

  it("applies 18% IGST for inter-state piece > Rs 2,500 after discount", () => {
    const quote = calculateBulkPricing({
      lines: [{ ...baseHoodie, quantity: 2 }], // 0% discount -> 2749 > 2500 -> 18%
      sellerState: "KA",
      buyerState: "MH",
      buyerCountry: "IN",
    });

    expect(quote.lines[0].gstSlabPct).toBe(18);
    expect(quote.igstTotalInr).toBeGreaterThan(0);
    expect(quote.cgstTotalInr).toBe(0);
    expect(quote.sgstTotalInr).toBe(0);
  });

  it("enforces MAX_OF_TIER_OR_PROMO stacking policy (no double-dipping)", () => {
    const quote = calculateBulkPricing({
      lines: [{ ...baseHoodie, garment: "TEE", gsm: 240, quantity: 55 }], // 22% tier
      promoCode: "FEST20", // 20% promo
    });

    expect(quote.tierDiscountPct).toBe(22);
    expect(quote.promoDiscountPct).toBe(20);
    expect(quote.appliedDiscountPct).toBe(22);
    expect(quote.lines[0].hsnCode).toBe("6109");
  });

  it("isolates non-India export orders into EXPORT_ZERO_RATED lane", () => {
    const quote = calculateBulkPricing({
      lines: [{ ...baseHoodie, quantity: 10 }],
      buyerState: "WA",
      buyerCountry: "AU",
    });

    expect(quote.taxLane).toBe("EXPORT_ZERO_RATED");
    expect(quote.currency).toBe("USD");
    expect(quote.totalTaxInr).toBe(0);
    expect(quote.lines[0].gstSlabPct).toBe(0);
  });
});
