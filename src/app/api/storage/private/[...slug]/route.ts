import { NextRequest, NextResponse } from "next/server";
import { verifySignedPrintMasterUrl } from "@/lib/storage";
import { forbiddenResponse } from "@/lib/auth";

export async function GET(
  req: NextRequest,
  context: { params: Promise<{ slug: string[] }> },
) {
  const { slug } = await context.params;
  const objectKey = decodeURIComponent(slug.join("/"));
  const expires = Number(req.nextUrl.searchParams.get("expires") ?? "0");
  const sig = req.nextUrl.searchParams.get("sig") ?? "";

  if (!verifySignedPrintMasterUrl(objectKey, expires, sig)) {
    return forbiddenResponse("Invalid or expired print-master signed URL");
  }

  return NextResponse.json({
    objectKey,
    classification: "PRIVATE_PRINT_MASTER",
    formats: ["SVG", "PNG_300DPI", "DST"],
    pantoneCodes: ["PMS 282 C", "PMS Cool Gray 2 C"],
    verifiedAt: new Date().toISOString(),
  });
}
