import { NextRequest, NextResponse } from "next/server";
import { dbQuery } from "@/db/client";
import { ensureSeeded } from "@/db/seed";
import { getSessionFromRequest, requireRole } from "@/lib/auth";
import { buildPrintMasterBundle } from "@/lib/storage";

export async function GET(req: NextRequest) {
  await ensureSeeded();
  const user = getSessionFromRequest(req);
  const auth = requireRole(user, ["VENDOR", "ADMIN"]);
  if (!auth.ok) return auth.response;

  const ordersRes = await dbQuery<{
    id: string;
    college_id: string;
    status: string;
    grand_total_inr: string;
    lines_json: Array<{
      lineId: string;
      collegeName: string;
      garment: string;
      gsm: number;
      fit: string;
      colorName: string;
      size: string;
      quantity: number;
    }>;
  }>("SELECT id, college_id, status, grand_total_inr, lines_json FROM orders ORDER BY created_at DESC LIMIT 20");

  const purchaseOrders = ordersRes.rows.map((ord) => {
    const bundle = buildPrintMasterBundle({
      designId: ord.id,
      previewSlug: "iitb-powai-archive.svg",
      zone: "FRONT_CHEST",
    });
    return {
      orderId: ord.id,
      status: ord.status,
      grandTotalInr: Number(ord.grand_total_inr),
      sizeColorMatrix: ord.lines_json ?? [],
      printMasterSignedUrl: bundle.printMasterSignedUrl,
      formats: bundle.formats,
      pantoneCodes: bundle.pantoneCodes,
      threadCodes: bundle.threadCodes,
    };
  });

  return NextResponse.json({ purchaseOrders });
}
