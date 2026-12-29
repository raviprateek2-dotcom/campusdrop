import pino from "pino";
import crypto from "crypto";

const PII_REDACT_PATHS = [
  "email",
  "phone",
  "address",
  "password",
  "token",
  "otp",
  "rollNumber",
  "secret",
  "authorization",
  "cookie",
  "*.email",
  "*.phone",
  "*.address",
  "*.password",
  "*.token",
  "*.otp",
  "*.rollNumber",
  "*.secret",
  "*.authorization",
  "*.cookie",
  "req.headers.authorization",
  "req.headers.cookie",
];

export const logger = pino({
  level: process.env.NODE_ENV === "test" ? "silent" : "info",
  redact: {
    paths: PII_REDACT_PATHS,
    censor: "[REDACTED_PII]",
  },
  formatters: {
    level(label) {
      return { level: label };
    },
  },
  base: {
    service: "campusdrop",
  },
});

export function createCorrelationId(incoming?: string | null): string {
  if (incoming && /^[a-zA-Z0-9_-]{8,64}$/.test(incoming)) {
    return incoming;
  }
  return `cd_${crypto.randomUUID()}`;
}

export function redactPiiString(input: string): string {
  return input
    .replace(/[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}/g, "[REDACTED_EMAIL]")
    .replace(/\+?\d[\d\s-]{8,14}\d/g, "[REDACTED_PHONE]");
}
