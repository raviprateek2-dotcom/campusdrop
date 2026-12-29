import { ImageResponse } from "next/og";
import { dbQuery } from "@/db/client";
import { ensureSeeded } from "@/db/seed";

export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default async function DropOpenGraphImage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  await ensureSeeded();
  const { slug } = await params;

  const res = await dbQuery<{
    title: string;
    garment: string;
    gsm: number;
    mou_badge: string;
    college_name: string;
  }>(
    `SELECT d.title, d.garment, d.gsm, d.mou_badge, c.name AS college_name
     FROM drops d JOIN colleges c ON c.id = d.college_id
     WHERE d.slug = $1 LIMIT 1`,
    [slug],
  );
  const drop = res.rows[0];

  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          padding: "64px",
          backgroundColor: "#090B0F",
          color: "#F5F2EB",
          fontFamily: "serif",
          border: "2px solid #C5A059",
        }}
      >
        <div style={{ display: "flex", justifyContent: "space-between", fontSize: 22, letterSpacing: 4, color: "#C5A059" }}>
          <span>CAMPUSDROP ATELIER</span>
          <span>{drop?.mou_badge ?? "OFFICIAL_MOU"}</span>
        </div>
        <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
          <div style={{ fontSize: 28, color: "#A9B0BE" }}>{drop?.college_name ?? "Partner Institution"}</div>
          <div style={{ fontSize: 58, fontWeight: 700, lineHeight: 1.1 }}>{drop?.title ?? slug}</div>
        </div>
        <div style={{ display: "flex", justifyContent: "space-between", fontSize: 22, color: "#C5A059" }}>
          <span>{drop ? `${drop.garment} • ${drop.gsm} GSM` : "HEAVYWEIGHT DROP"}</span>
          <span>SERVER-LOCKED BULK TIERS &amp; GST</span>
        </div>
      </div>
    ),
    size,
  );
}
