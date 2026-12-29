export type GarmentType = "HOODIE" | "TEE" | "POLO" | "SWEATSHIRT";
export type FitType = "OVERSIZED_BOXY" | "REGULAR_UNISEX" | "FITTED_WOMENS";
export type StackingPolicy = "MAX_OF_TIER_OR_PROMO" | "TIER_ONLY";
export type TaxLane = "INDIA_GST" | "EXPORT_ZERO_RATED";

export interface CartLineInput {
  lineId: string;
  collegeId: string;
  collegeName?: string;
  garment: GarmentType;
  gsm: number;
  fit: FitType;
  colorName: string;
  colorHex: string;
  size: "XS" | "S" | "M" | "L" | "XL" | "XXL";
  quantity: number;
  zoneArtwork?: {
    frontChest?: string;
    backPrint?: string;
    leftSleeve?: string;
  };
  nickname?: string;
  rollNumber?: string;
  customizationSurchargeInr?: number;
}

export interface PricedLine {
  lineId: string;
  garment: GarmentType;
  hsnCode: "6109" | "6110";
  quantity: number;
  baseUnitPriceInr: number;
  tierDiscountPct: number;
  promoDiscountPct: number;
  appliedDiscountPct: number;
  discountedUnitPriceInr: number;
  lineTaxableInr: number;
  gstSlabPct: 0 | 5 | 18;
  cgstInr: number;
  sgstInr: number;
  igstInr: number;
  totalTaxInr: number;
  lineTotalInr: number;
}

export interface PricingQuote {
  currency: "INR" | "USD";
  taxLane: TaxLane;
  sellerState: string;
  buyerState: string;
  buyerCountry: string;
  stackingPolicy: StackingPolicy;
  promoCode: string | null;
  totalUnits: number;
  tierLabel: string;
  tierDiscountPct: number;
  promoDiscountPct: number;
  appliedDiscountPct: number;
  subtotalBeforeDiscountInr: number;
  totalDiscountInr: number;
  taxableAmountInr: number;
  cgstTotalInr: number;
  sgstTotalInr: number;
  igstTotalInr: number;
  totalTaxInr: number;
  shippingInr: number;
  grandTotalInr: number;
  grandTotalUsd: number;
  gatewayRecommendation: "RAZORPAY_INR" | "STRIPE_GLOBAL";
  codEligible: boolean;
  codIneligibleReason: string | null;
  priceLockHash: string;
  lines: PricedLine[];
}

export function validatePostalCode(countryCode: string, postalCode: string): boolean {
  const clean = postalCode.trim();
  if (countryCode.toUpperCase() === "IN") {
    return /^[1-9][0-9]{5}$/.test(clean);
  }
  return /^[A-Za-z0-9 -]{3,12}$/.test(clean);
}

export interface CommissionResult {
  status: "HELD_PENDING_HANDOVER" | "RELEASED" | "CLAWED_BACK";
  commissionInr: number;
  reason: string;
}

export function calculateAmbassadorCommission(params: {
  taxableAmountInr: number;
  paymentStatus: "PENDING" | "CAPTURED" | "REFUNDED";
  dropStatus: "OPEN" | "LOCKED" | "FULFILLING" | "DELIVERED" | "CANCELLED" | "MOQ_NOT_MET";
}): CommissionResult {
  if (params.paymentStatus === "REFUNDED" || params.dropStatus === "CANCELLED" || params.dropStatus === "MOQ_NOT_MET") {
    return {
      status: "CLAWED_BACK",
      commissionInr: 0,
      reason: `Commission clawed back (${params.paymentStatus === "REFUNDED" ? "order refunded" : params.dropStatus})`,
    };
  }
  const amount = round2(params.taxableAmountInr * 0.06);
  if (params.dropStatus === "DELIVERED" && params.paymentStatus === "CAPTURED") {
    return {
      status: "RELEASED",
      commissionInr: amount,
      reason: "Handover verified and payment captured",
    };
  }
  return {
    status: "HELD_PENDING_HANDOVER",
    commissionInr: amount,
    reason: "Held in escrow until Campus Rep handover & 48h window clear",
  };
}

const BASE_PRICE_INR: Record<GarmentType, number> = {
  TEE: 799,
  POLO: 1099,
  SWEATSHIRT: 1799,
  HOODIE: 2299,
};

const GSM_SURCHARGE_INR: Record<number, number> = {
  220: 0,
  240: 100,
  350: 200,
  400: 350,
  420: 450,
};

const PROMO_CODES: Record<string, number> = {
  CAMPUS10: 10,
  FEST20: 20,
  FIRST5: 5,
  REP15: 15,
};

export function getHsnCode(garment: GarmentType): "6109" | "6110" {
  return garment === "TEE" || garment === "POLO" ? "6109" : "6110";
}

export function getBulkTier(totalUnits: number): { label: string; discountPct: number } {
  if (totalUnits >= 50) return { label: "50+ Campus Bulk", discountPct: 22 };
  if (totalUnits >= 25) return { label: "25-49 Squad", discountPct: 15 };
  if (totalUnits >= 10) return { label: "10-24 Club", discountPct: 8 };
  return { label: "1-9 Individual", discountPct: 0 };
}

export function getIndiaApparelGstSlab(discountedUnitPriceInr: number): 5 | 18 {
  // India GST apparel rule: <= Rs 2,500 per piece -> 5%; > Rs 2,500 per piece -> 18%
  return discountedUnitPriceInr <= 2500 ? 5 : 18;
}

function round2(n: number): number {
  return Math.round(n * 100) / 100;
}

export function calculateBulkPricing(params: {
  lines: CartLineInput[];
  promoCode?: string | null;
  stackingPolicy?: StackingPolicy;
  sellerState?: string;
  buyerState?: string;
  buyerCountry?: string;
  splitFulfillmentCount?: number;
}): PricingQuote {
  const sellerState = (params.sellerState || "KA").toUpperCase();
  const buyerState = (params.buyerState || "KA").toUpperCase();
  const buyerCountry = (params.buyerCountry || "IN").toUpperCase();
  const stackingPolicy: StackingPolicy = params.stackingPolicy ?? "MAX_OF_TIER_OR_PROMO";

  const normalizedPromo = params.promoCode?.trim().toUpperCase() || null;
  const promoDiscountPct = normalizedPromo && PROMO_CODES[normalizedPromo] ? PROMO_CODES[normalizedPromo] : 0;

  const totalUnits = params.lines.reduce((acc, l) => acc + Math.max(0, Math.floor(l.quantity)), 0);
  const tier = getBulkTier(totalUnits);

  const appliedDiscountPct =
    stackingPolicy === "MAX_OF_TIER_OR_PROMO"
      ? Math.max(tier.discountPct, promoDiscountPct)
      : tier.discountPct;

  const taxLane: TaxLane = buyerCountry === "IN" ? "INDIA_GST" : "EXPORT_ZERO_RATED";
  const isIntraState = buyerCountry === "IN" && sellerState === buyerState;

  let subtotalBeforeDiscountInr = 0;
  let taxableAmountInr = 0;
  let cgstTotalInr = 0;
  let sgstTotalInr = 0;
  let igstTotalInr = 0;

  const pricedLines: PricedLine[] = params.lines.map((line) => {
    const qty = Math.max(1, Math.floor(line.quantity));
    const base = BASE_PRICE_INR[line.garment];
    const gsmExtra = GSM_SURCHARGE_INR[line.gsm] ?? 0;
    const customExtra = line.customizationSurchargeInr ?? (line.nickname || line.rollNumber ? 120 : 0);
    const baseUnitPriceInr = round2(base + gsmExtra + customExtra);

    const discountedUnitPriceInr = round2(baseUnitPriceInr * (1 - appliedDiscountPct / 100));
    const lineBefore = round2(baseUnitPriceInr * qty);
    const lineTaxableInr = round2(discountedUnitPriceInr * qty);

    const gstSlabPct: 0 | 5 | 18 =
      taxLane === "EXPORT_ZERO_RATED" ? 0 : getIndiaApparelGstSlab(discountedUnitPriceInr);

    const totalTaxInr = round2((lineTaxableInr * gstSlabPct) / 100);
    const cgstInr = isIntraState ? round2(totalTaxInr / 2) : 0;
    const sgstInr = isIntraState ? round2(totalTaxInr - cgstInr) : 0;
    const igstInr = taxLane === "INDIA_GST" && !isIntraState ? totalTaxInr : 0;

    subtotalBeforeDiscountInr = round2(subtotalBeforeDiscountInr + lineBefore);
    taxableAmountInr = round2(taxableAmountInr + lineTaxableInr);
    cgstTotalInr = round2(cgstTotalInr + cgstInr);
    sgstTotalInr = round2(sgstTotalInr + sgstInr);
    igstTotalInr = round2(igstTotalInr + igstInr);

    return {
      lineId: line.lineId,
      garment: line.garment,
      hsnCode: getHsnCode(line.garment),
      quantity: qty,
      baseUnitPriceInr,
      tierDiscountPct: tier.discountPct,
      promoDiscountPct,
      appliedDiscountPct,
      discountedUnitPriceInr,
      lineTaxableInr,
      gstSlabPct,
      cgstInr,
      sgstInr,
      igstInr,
      totalTaxInr,
      lineTotalInr: round2(lineTaxableInr + totalTaxInr),
    };
  });

  const totalDiscountInr = round2(subtotalBeforeDiscountInr - taxableAmountInr);
  const totalTaxInr = round2(cgstTotalInr + sgstTotalInr + igstTotalInr);

  // Free campus hub shipping for 10+ units in India; otherwise Rs 99 per fulfillment leg (or Rs 1,499 export)
  const legs = Math.max(1, params.splitFulfillmentCount ?? 1);
  const shippingInr =
    taxLane === "EXPORT_ZERO_RATED"
      ? round2(1499 * legs)
      : totalUnits >= 10
        ? round2((legs - 1) * 99)
        : round2(99 * legs);

  const grandTotalInr = round2(taxableAmountInr + totalTaxInr + shippingInr);
  const grandTotalUsd = round2(grandTotalInr * 0.012);
  const gatewayRecommendation: "RAZORPAY_INR" | "STRIPE_GLOBAL" =
    buyerCountry === "IN" ? "RAZORPAY_INR" : "STRIPE_GLOBAL";

  const hasPersonalized = params.lines.some((l) => Boolean(l.nickname?.trim() || l.rollNumber?.trim()));
  const codEligible = buyerCountry === "IN" && !hasPersonalized;
  const codIneligibleReason = !codEligible
    ? hasPersonalized
      ? "Cash on Delivery is disabled on personalized nickname/roll-number garments."
      : "Cash on Delivery is only available for domestic India orders."
    : null;

  // Deterministic price lock digest
  const lockPayload = JSON.stringify({
    totalUnits,
    appliedDiscountPct,
    taxableAmountInr,
    totalTaxInr,
    shippingInr,
    grandTotalInr,
    buyerState,
    buyerCountry,
  });
  let hash = 2166136261;
  for (let i = 0; i < lockPayload.length; i++) {
    hash ^= lockPayload.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  const priceLockHash = `pl_${(hash >>> 0).toString(16).padStart(8, "0")}`;

  return {
    currency: taxLane === "EXPORT_ZERO_RATED" ? "USD" : "INR",
    taxLane,
    sellerState,
    buyerState,
    buyerCountry,
    stackingPolicy,
    promoCode: promoDiscountPct > 0 ? normalizedPromo : null,
    totalUnits,
    tierLabel: tier.label,
    tierDiscountPct: tier.discountPct,
    promoDiscountPct,
    appliedDiscountPct,
    subtotalBeforeDiscountInr,
    totalDiscountInr,
    taxableAmountInr,
    cgstTotalInr,
    sgstTotalInr,
    igstTotalInr,
    totalTaxInr,
    shippingInr,
    grandTotalInr,
    grandTotalUsd,
    gatewayRecommendation,
    codEligible,
    codIneligibleReason,
    priceLockHash,
    lines: pricedLines,
  };
}
