import { z } from "zod";

const envSchema = z.object({
  NODE_ENV: z.enum(["development", "test", "production"]).default("development"),
  APP_URL: z.string().url().default("http://localhost:3000"),

  DB_ADAPTER: z.enum(["sandbox", "postgres"]).default("sandbox"),
  DATABASE_URL: z.string().min(1).default("postgres://campusdrop:campusdrop@localhost:5432/campusdrop"),

  REDIS_ADAPTER: z.enum(["sandbox", "redis"]).default("sandbox"),
  REDIS_URL: z.string().min(1).default("redis://localhost:6379"),

  STORAGE_ADAPTER: z.enum(["sandbox", "s3"]).default("sandbox"),
  STORAGE_BUCKET: z.string().min(1).default("campusdrop-assets"),
  STORAGE_PUBLIC_CDN_URL: z.string().default("http://localhost:3000/api/storage/public"),
  S3_ENDPOINT: z.string().optional().default(""),
  S3_ACCESS_KEY_ID: z.string().optional().default(""),
  S3_SECRET_ACCESS_KEY: z.string().optional().default(""),

  PAYMENT_ADAPTER: z.enum(["sandbox", "live"]).default("sandbox"),
  RAZORPAY_KEY_ID: z.string().default("rzp_test_sandbox"),
  RAZORPAY_KEY_SECRET: z.string().default("rzp_secret_sandbox"),
  RAZORPAY_WEBHOOK_SECRET: z.string().default("whsec_razorpay_sandbox"),
  STRIPE_SECRET_KEY: z.string().default("sk_test_sandbox"),
  STRIPE_WEBHOOK_SECRET: z.string().default("whsec_stripe_sandbox"),

  SESSION_SECRET: z.string().min(16).default("campusdrop_dev_session_secret_change_in_prod_32chars"),
  CSRF_SECRET: z.string().min(16).default("campusdrop_dev_csrf_secret_change_in_prod_32chars"),
  SIGNED_URL_SECRET: z.string().min(16).default("campusdrop_dev_signed_url_secret_change_in_prod"),

  NANO_BANANA_API_KEY: z.string().optional().default(""),

  GIT_AUTO_PUSH: z
    .enum(["true", "false"])
    .optional()
    .default("false")
    .transform((v) => v === "true"),
});

export type AppEnv = z.infer<typeof envSchema>;

let cachedEnv: AppEnv | null = null;

export function getEnv(raw: Record<string, string | undefined> = process.env): AppEnv {
  if (raw === process.env && cachedEnv) {
    return cachedEnv;
  }

  const parsed = envSchema.safeParse(raw);
  if (!parsed.success) {
    const issues = parsed.error.issues
      .map((i) => `${i.path.join(".")}: ${i.message}`)
      .join("; ");
    throw new Error(`Invalid environment configuration: ${issues}`);
  }

  if (parsed.data.NODE_ENV === "production") {
    if (parsed.data.SESSION_SECRET.includes("dev_session_secret")) {
      throw new Error("Production requires a non-default SESSION_SECRET");
    }
    if (parsed.data.PAYMENT_ADAPTER === "live" && parsed.data.RAZORPAY_WEBHOOK_SECRET.includes("sandbox")) {
      throw new Error("Live payment mode requires production webhook secrets");
    }
  }

  if (raw === process.env) {
    cachedEnv = parsed.data;
  }
  return parsed.data;
}

export function resetEnvCacheForTest(): void {
  cachedEnv = null;
}
