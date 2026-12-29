import crypto from "crypto";
import { getEnv } from "./env";

export type PaymentProvider = "razorpay" | "stripe";

export function verifyRazorpaySignature(rawBody: string, signature: string | null): boolean {
  if (!signature) return false;
  const env = getEnv();
  const expected = crypto
    .createHmac("sha256", env.RAZORPAY_WEBHOOK_SECRET)
    .update(rawBody)
    .digest("hex");
  const a = Buffer.from(signature);
  const b = Buffer.from(expected);
  return a.length === b.length && crypto.timingSafeEqual(a, b);
}

export function verifyStripeSignature(rawBody: string, signatureHeader: string | null): boolean {
  if (!signatureHeader) return false;
  const env = getEnv();
  // Format: t=timestamp,v1=hex
  const parts = Object.fromEntries(
    signatureHeader.split(",").map((kv) => {
      const [k, v] = kv.split("=");
      return [k?.trim(), v?.trim()];
    }),
  );
  const timestamp = parts["t"];
  const v1 = parts["v1"];
  if (!timestamp || !v1) return false;

  const expected = crypto
    .createHmac("sha256", env.STRIPE_WEBHOOK_SECRET)
    .update(`${timestamp}.${rawBody}`)
    .digest("hex");
  const a = Buffer.from(v1);
  const b = Buffer.from(expected);
  return a.length === b.length && crypto.timingSafeEqual(a, b);
}
