import crypto from "crypto";
import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { getSessionFromRequest, unauthorizedResponse } from "@/lib/auth";
import {
  buildPrintMasterBundle,
  saveSandboxObject,
  validateUploadBytes,
} from "@/lib/storage";

const presignSchema = z.object({
  filename: z.string().min(1).max(120),
  mimeType: z.string().min(3),
  base64Content: z.string().optional(),
  zone: z.enum(["FRONT_CHEST", "BACK_PRINT", "LEFT_SLEEVE"]).default("FRONT_CHEST"),
});

export async function POST(req: NextRequest) {
  const user = getSessionFromRequest(req);
  if (!user) {
    return unauthorizedResponse("Sign in to upload artwork");
  }

  const body = await req.json().catch(() => ({}));
  const parsed = presignSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid upload payload" }, { status: 400 });
  }

  const designId = `dsn_${crypto.randomUUID().slice(0, 10)}`;
  const previewSlug = `uploads/${designId}-preview.svg`;

  if (parsed.data.base64Content) {
    const buf = Buffer.from(parsed.data.base64Content, "base64");
    const validation = validateUploadBytes(buf, parsed.data.mimeType);
    if (!validation.valid || !validation.sanitizedBuffer) {
      return NextResponse.json(
        {
          error: validation.reason ?? "Upload rejected",
          quarantined: validation.quarantined,
        },
        { status: 422 },
      );
    }

    saveSandboxObject("private", `masters/${designId}/${parsed.data.filename}`, validation.sanitizedBuffer);
    saveSandboxObject("public", previewSlug, validation.sanitizedBuffer);
  }

  const bundle = buildPrintMasterBundle({
    designId,
    previewSlug,
    zone: parsed.data.zone,
  });

  return NextResponse.json({
    designId,
    quarantined: false,
    previewUrl: bundle.previewUrl,
    printMasterSignedUrl: bundle.printMasterSignedUrl,
    printMasterBundle: bundle,
  });
}
