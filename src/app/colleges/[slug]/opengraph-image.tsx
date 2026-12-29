import { ImageResponse } from "next/og";
import { dbQuery } from "@/db/client";
import { ensureSeeded } from "@/db/seed";

export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default async function CollegeOpenGraphImage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  await ensureSeeded();
  const { slug } = await params;

  const res = await dbQuery<{
    name: string;
    short_name: string;
    city: string;
    country_code: string;
    mou_status: string;
  }>("SELECT name, short_name, city, country_code, mou_status FROM colleges WHERE slug = $1 LIMIT 1", [slug]);
  const col = res.rows[0];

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
          backgroundColor: "#F6F3EC",
          color: "#11141A",
          fontFamily: "serif",
          border: "2px solid #11141A",
        }}
      >
        <div style={{ display: "flex", justifyContent: "space-between", fontSize: 22, letterSpacing: 4 }}>
          <span>CAMPUSDROP DIRECTORY</span>
          <span>{col?.mou_status ?? "VERIFIED"}</span>
        </div>
        <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
          <div style={{ fontSize: 28, color: "#4A4843" }}>{col ? `${col.city}, ${col.country_code}` : "Campus Partner"}</div>
          <div style={{ fontSize: 64, fontWeight: 700, lineHeight: 1.05 }}>{col?.name ?? slug}</div>
        </div>
        <div style={{ display: "flex", justifyContent: "space-between", fontSize: 22 }}>
          <span>{col?.short_name ?? "CAMPUS"} ARCHIVE</span>
          <span>240–420 GSM • CUSTOMIZER &amp; DROPS</span>
        </div>
      </div>
    ),
    size,
  );
}
