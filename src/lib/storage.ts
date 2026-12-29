import crypto from "crypto";
import fs from "fs";
import os from "os";
import path from "path";
import { getEnv } from "./env";

export type AllowedMime = "image/png" | "image/jpeg" | "image/svg+xml";

export interface UploadValidationResult {
  valid: boolean;
  mime?: AllowedMime;
  reason?: string;
  sanitizedBuffer?: Buffer;
  quarantined: boolean;
}

export interface PrintMasterBundle {
  bundleId: string;
  previewUrl: string;
  printMasterSignedUrl: string;
  formats: Array<"SVG" | "PNG_300DPI" | "DST">;
  placementCoords: {
    zone: "FRONT_CHEST" | "BACK_PRINT" | "LEFT_SLEEVE";
    xMm: number;
    yMm: number;
    widthMm: number;
    heightMm: number;
  };
  pantoneCodes: string[];
  threadCodes: string[];
}

const PNG_MAGIC = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
const JPEG_MAGIC = Buffer.from([0xff, 0xd8, 0xff]);
const MAX_UPLOAD_BYTES = 10 * 1024 * 1024; // 10 MB

export function validateUploadBytes(
  buffer: Buffer,
  declaredMime: string,
): UploadValidationResult {
  if (buffer.length === 0) {
    return { valid: false, reason: "Empty file buffer", quarantined: true };
  }
  if (buffer.length > MAX_UPLOAD_BYTES) {
    return { valid: false, reason: "File exceeds 10MB limit", quarantined: true };
  }

  if (declaredMime === "image/png") {
    if (buffer.subarray(0, 8).equals(PNG_MAGIC)) {
      return { valid: true, mime: "image/png", sanitizedBuffer: buffer, quarantined: false };
    }
    return { valid: false, reason: "PNG magic bytes mismatch", quarantined: true };
  }

  if (declaredMime === "image/jpeg") {
    if (buffer.subarray(0, 3).equals(JPEG_MAGIC)) {
      return { valid: true, mime: "image/jpeg", sanitizedBuffer: buffer, quarantined: false };
    }
    return { valid: false, reason: "JPEG magic bytes mismatch", quarantined: true };
  }

  if (declaredMime === "image/svg+xml") {
    const text = buffer.toString("utf8").trim();
    if (!text.includes("<svg")) {
      return { valid: false, reason: "Invalid SVG root element", quarantined: true };
    }
    // Reject active script payloads & event handlers
    const hasUnsafe =
      /<script[\s>]/i.test(text) ||
      /\son[a-z]+\s*=/i.test(text) ||
      /javascript:/i.test(text) ||
      /<foreignObject[\s>]/i.test(text);
    if (hasUnsafe) {
      return {
        valid: false,
        reason: "SVG contains disallowed script/event handler payload",
        quarantined: true,
      };
    }
    return {
      valid: true,
      mime: "image/svg+xml",
      sanitizedBuffer: Buffer.from(text, "utf8"),
      quarantined: false,
    };
  }

  return { valid: false, reason: `Unsupported MIME type: ${declaredMime}`, quarantined: true };
}

export function createSignedPrintMasterUrl(objectKey: string, ttlSeconds = 900): string {
  const env = getEnv();
  const expires = Math.floor(Date.now() / 1000) + ttlSeconds;
  const payload = `${objectKey}:${expires}`;
  const sig = crypto
    .createHmac("sha256", env.SIGNED_URL_SECRET)
    .update(payload)
    .digest("hex");
  return `${env.APP_URL}/api/storage/private/${encodeURIComponent(objectKey)}?expires=${expires}&sig=${sig}`;
}

export function verifySignedPrintMasterUrl(
  objectKey: string,
  expires: number,
  sig: string,
): boolean {
  if (!expires || expires < Math.floor(Date.now() / 1000)) return false;
  const env = getEnv();
  const expected = crypto
    .createHmac("sha256", env.SIGNED_URL_SECRET)
    .update(`${objectKey}:${expires}`)
    .digest("hex");
  const a = Buffer.from(sig);
  const b = Buffer.from(expected);
  return a.length === b.length && crypto.timingSafeEqual(a, b);
}

export function saveSandboxObject(
  visibility: "public" | "private",
  key: string,
  data: Buffer,
): string {
  const baseRoot = process.env.VERCEL === "1" ? os.tmpdir() : process.cwd();
  const baseDir = path.resolve(baseRoot, ".sandbox-data", "storage", visibility);
  const safeKey = key.replace(/[^a-zA-Z0-9._/-]/g, "_");
  const fullPath = path.join(baseDir, safeKey);
  fs.mkdirSync(path.dirname(fullPath), { recursive: true });
  fs.writeFileSync(fullPath, data);
  return fullPath;
}

export function buildPrintMasterBundle(params: {
  designId: string;
  previewSlug: string;
  zone: "FRONT_CHEST" | "BACK_PRINT" | "LEFT_SLEEVE";
  pantoneCodes?: string[];
  threadCodes?: string[];
}): PrintMasterBundle {
  const env = getEnv();
  const masterKey = `masters/${params.designId}/press-bundle.json`;
  return {
    bundleId: `pm_${params.designId}`,
    previewUrl: `${env.STORAGE_PUBLIC_CDN_URL}/${params.previewSlug}`,
    printMasterSignedUrl: createSignedPrintMasterUrl(masterKey, 900),
    formats: ["SVG", "PNG_300DPI", "DST"],
    placementCoords: {
      zone: params.zone,
      xMm: params.zone === "FRONT_CHEST" ? 85 : 0,
      yMm: params.zone === "FRONT_CHEST" ? 95 : 110,
      widthMm: params.zone === "BACK_PRINT" ? 280 : 95,
      heightMm: params.zone === "BACK_PRINT" ? 340 : 95,
    },
    pantoneCodes: params.pantoneCodes ?? ["PMS 282 C", "PMS Cool Gray 2 C"],
    threadCodes: params.threadCodes ?? ["Madeira 1043", "Madeira 1001"],
  };
}
