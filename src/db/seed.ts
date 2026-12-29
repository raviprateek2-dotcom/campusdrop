import { dbQuery, ensureSchema } from "./client";

let seededPromise: Promise<void> | null = null;

export async function ensureSeeded(): Promise<void> {
  if (seededPromise) return seededPromise;
  seededPromise = (async () => {
    await ensureSchema();

    const cutoffFuture = new Date(Date.now() + 1000 * 60 * 60 * 24 * 6).toISOString();

    const existing = await dbQuery<{ count: string }>("SELECT COUNT(*)::text AS count FROM colleges");
    if (Number(existing.rows[0]?.count ?? 0) > 0) {
      await dbQuery(
        `INSERT INTO drops (id, slug, title, college_id, garment, gsm, fit, base_price_inr, moq_target, current_orders, cutoff_at, status, takedown_active, preview_url, print_master_key, aesthetic, mou_badge)
         VALUES ('drp_e2e_sandbox', 'e2e-sandbox-drop', 'E2E Isolated Fixture Drop', 'col_iitb', 'TEE', 240, 'REGULAR_UNISEX', 799, 10, 2, $1, 'OPEN', false, '/media/plates/iitb-powai-archive.svg', 'masters/drp_e2e_sandbox/press.json', 'Heritage', 'CAMPUS_INSPIRED')
         ON CONFLICT (id) DO NOTHING`,
        [cutoffFuture],
      );
      return;
    }

    // Seed demo users across all 5 RBAC roles
    const users = [
      ["usr_student_1", "aarav@iitb.ac.in", "Aarav Mehta", "STUDENT", "col_iitb", "demo_hash"],
      ["usr_rep_1", "diya.rep@srcc.du.ac.in", "Diya Kapoor (Campus Rep)", "CAMPUS_REP", "col_srcc", "demo_hash"],
      ["usr_designer_1", "kabir@campusdrop.in", "Kabir Verma", "DESIGNER", "col_iitd", "demo_hash"],
      ["usr_vendor_1", "ops@tirupurknit.in", "Tirupur Knitwear Vendor", "VENDOR", null, "demo_hash"],
      ["usr_admin_1", "admin@campusdrop.in", "CampusDrop Admin", "ADMIN", null, "demo_hash"],
    ] as const;

    for (const [id, email, name, role, collegeId, hash] of users) {
      await dbQuery(
        `INSERT INTO users (id, email, name, role, college_id, password_hash)
         VALUES ($1, $2, $3, $4, $5, $6) ON CONFLICT (id) DO NOTHING`,
        [id, email, name, role, collegeId, hash],
      );
    }

    // Seed Universal College Directory (including DU parent-child hierarchy, IITs, NITs, IIM Kozhikode, UWA)
    const colleges = [
      ["col_du", "du", "University of Delhi", "DU", ["Delhi University", "DU North", "DU South"], null, "New Delhi", "DL", "IN", "TIER_1_PARTNER", "VERIFIED", "OFFICIAL_MOU", 18],
      ["col_srcc", "srcc-du", "Shri Ram College of Commerce", "SRCC", ["SRCC", "Shri Ram", "DU SRCC"], "col_du", "New Delhi", "DL", "IN", "TIER_1_PARTNER", "VERIFIED", "OFFICIAL_MOU", 9],
      ["col_hindu", "hindu-du", "Hindu College", "Hindu", ["Hindu College DU", "HC"], "col_du", "New Delhi", "DL", "IN", "TIER_1_PARTNER", "VERIFIED", "CAMPUS_INSPIRED", 6],
      ["col_miranda", "miranda-house-du", "Miranda House", "Miranda House", ["Miranda", "MH DU"], "col_du", "New Delhi", "DL", "IN", "TIER_1_PARTNER", "VERIFIED", "OFFICIAL_MOU", 7],
      ["col_stephens", "st-stephens-du", "St. Stephen's College", "St. Stephen's", ["Stephens", "SSC DU"], "col_du", "New Delhi", "DL", "IN", "TIER_1_PARTNER", "VERIFIED", "CAMPUS_INSPIRED", 5],
      ["col_lsr", "lsr-du", "Lady Shri Ram College", "LSR", ["LSR DU", "Lady Shri Ram"], "col_du", "New Delhi", "DL", "IN", "TIER_1_PARTNER", "VERIFIED", "OFFICIAL_MOU", 8],
      ["col_iitb", "iit-bombay", "IIT Bombay", "IITB", ["IITB", "Powai", "Mood Indigo"], null, "Mumbai", "MH", "IN", "TIER_1_PARTNER", "VERIFIED", "OFFICIAL_MOU", 14],
      ["col_iitd", "iit-delhi", "IIT Delhi", "IITD", ["IITD", "Hauz Khas", "Rendezvous"], null, "New Delhi", "DL", "IN", "TIER_1_PARTNER", "VERIFIED", "OFFICIAL_MOU", 11],
      ["col_iitm", "iit-madras", "IIT Madras", "IITM", ["IITM", "Saarang", "Shaastra"], null, "Chennai", "TN", "IN", "TIER_1_PARTNER", "VERIFIED", "CAMPUS_INSPIRED", 10],
      ["col_nitt", "nit-trichy", "NIT Tiruchirappalli", "NIT Trichy", ["NITT", "Festember", "Pragyan"], null, "Tiruchirappalli", "TN", "IN", "TIER_1_PARTNER", "VERIFIED", "OFFICIAL_MOU", 7],
      ["col_iimk", "iim-kozhikode", "IIM Kozhikode", "IIMK", ["IIMK", "Kampus", "Backwaters"], null, "Kozhikode", "KL", "IN", "TIER_1_PARTNER", "VERIFIED", "OFFICIAL_MOU", 6],
      ["col_iima", "iim-ahmedabad", "IIM Ahmedabad", "IIMA", ["IIMA", "WIMWI", "Chaos"], null, "Ahmedabad", "GJ", "IN", "TIER_1_PARTNER", "VERIFIED", "CAMPUS_INSPIRED", 9],
      ["col_nlsiu", "nlsiu-bangalore", "National Law School of India University", "NLSIU", ["NLSIU", "NLU Bangalore", "Strawberry Fields"], null, "Bengaluru", "KA", "IN", "TIER_1_PARTNER", "VERIFIED", "OFFICIAL_MOU", 5],
      ["col_uwa", "uwa-perth", "University of Western Australia", "UWA", ["UWA", "Crawley", "Perth"], null, "Perth", "WA", "AU", "TIER_1_PARTNER", "VERIFIED", "OFFICIAL_MOU", 4],
    ] as const;

    for (const c of colleges) {
      await dbQuery(
        `INSERT INTO colleges (id, slug, name, short_name, aliases, parent_id, city, state_code, country_code, tier, verification_status, mou_status, drop_count)
         VALUES ($1,$2,$3,$4,$5::jsonb,$6,$7,$8,$9,$10,$11,$12,$13) ON CONFLICT (id) DO NOTHING`,
        [c[0], c[1], c[2], c[3], JSON.stringify(c[4]), c[5], c[6], c[7], c[8], c[9], c[10], c[11], c[12]],
      );
    }

    const drops = [
      ["drp_iitb_420", "iitb-powai-420-hoodie", "Powai Heritage 420 GSM Boxy Hoodie", "col_iitb", "HOODIE", 420, "OVERSIZED_BOXY", 2299, 25, 21, cutoffFuture, "OPEN", false, "/media/plates/iitb-powai-archive.svg", "masters/drp_iitb_420/press.json", "Heritage", "OFFICIAL_MOU"],
      ["drp_srcc_240", "srcc-north-campus-tee", "North Campus Architectural 240 GSM Tee", "col_srcc", "TEE", 240, "OVERSIZED_BOXY", 899, 25, 24, cutoffFuture, "OPEN", false, "/media/plates/srcc-red-brick-atelier.svg", "masters/drp_srcc_240/press.json", "Architectural", "OFFICIAL_MOU"],
      ["drp_iimk_350", "iimk-gods-own-kampus-crew", "God's Own Kampus 350 GSM Sweatshirt", "col_iimk", "SWEATSHIRT", 350, "REGULAR_UNISEX", 1799, 25, 19, cutoffFuture, "OPEN", false, "/media/plates/iimk-gods-own-kampus.svg", "masters/drp_iimk_350/press.json", "Heritage", "OFFICIAL_MOU"],
      ["drp_uwa_polo", "uwa-crawley-varsity-polo", "Crawley Varsity Knit Polo", "col_uwa", "POLO", 240, "REGULAR_UNISEX", 1199, 20, 14, cutoffFuture, "OPEN", false, "/media/plates/uwa-campus-life-retro.svg", "masters/drp_uwa_polo/press.json", "Retro", "OFFICIAL_MOU"],
      ["drp_e2e_sandbox", "e2e-sandbox-drop", "E2E Isolated Fixture Drop", "col_iitb", "TEE", 240, "REGULAR_UNISEX", 799, 10, 2, cutoffFuture, "OPEN", false, "/media/plates/iitb-powai-archive.svg", "masters/drp_e2e_sandbox/press.json", "Heritage", "CAMPUS_INSPIRED"],
    ] as const;

    for (const d of drops) {
      await dbQuery(
        `INSERT INTO drops (id, slug, title, college_id, garment, gsm, fit, base_price_inr, moq_target, current_orders, cutoff_at, status, takedown_active, preview_url, print_master_key, aesthetic, mou_badge)
         VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15,$16,$17) ON CONFLICT (id) DO NOTHING`,
        [...d],
      );
    }

    const gallery = [
      ["gal_1", "uwa-crawley-heritage", "Crawley Heritage 420 GSM Hoodie", "col_uwa", "HOODIE", 420, "OVERSIZED_BOXY", "Crawley Navy", "#003087", "Heritage", "OFFICIAL_MOU", "/media/plates/uwa-crawley-heritage.svg", "masters/gal_1/press.json", "rel_2026_uwa_01", false, "gal_uwa_crawley"],
      ["gal_2", "uwa-winthrop-architectural", "Winthrop Architectural 240 GSM Tee", "col_uwa", "TEE", 240, "OVERSIZED_BOXY", "Limestone Ecru", "#F2EFE9", "Architectural", "OFFICIAL_MOU", "/media/plates/uwa-winthrop-architectural.svg", "masters/gal_2/press.json", "rel_2026_uwa_02", false, "gal_uwa_winthrop"],
      ["gal_3", "iimk-hilltop-heritage", "Hilltop Heritage 420 GSM Hoodie", "col_iimk", "HOODIE", 420, "OVERSIZED_BOXY", "Kampus Maroon", "#4A1822", "Heritage", "OFFICIAL_MOU", "/media/plates/iimk-hilltop-heritage.svg", "masters/gal_3/press.json", "rel_2026_iimk_01", false, "gal_iimk_hilltop"],
      ["gal_4", "iimk-gods-own-kampus", "God's Own Kampus 350 GSM Crew", "col_iimk", "SWEATSHIRT", 350, "REGULAR_UNISEX", "Malabar Forest", "#123524", "Heritage", "OFFICIAL_MOU", "/media/plates/iimk-gods-own-kampus.svg", "masters/gal_4/press.json", "rel_2026_iimk_02", false, "gal_iimk_kampus"],
      ["gal_5", "iimk-the-kampus-club", "The Kampus Club 240 GSM Tee", "col_iimk", "TEE", 240, "OVERSIZED_BOXY", "Bone Ivory", "#F4F0E8", "Architectural", "OFFICIAL_MOU", "/media/plates/iimk-the-kampus-club.svg", "masters/gal_5/press.json", "rel_2026_iimk_03", false, "gal_iimk_club"],
      ["gal_6", "iitb-powai-archive", "Powai Archive '26 Heavyweight", "col_iitb", "HOODIE", 420, "OVERSIZED_BOXY", "Obsidian Charcoal", "#14161B", "Heritage", "OFFICIAL_MOU", "/media/plates/iitb-powai-archive.svg", "masters/gal_6/press.json", "rel_2026_iitb_01", false, "gal_iitb"],
      ["gal_7", "srcc-red-brick-atelier", "Red Brick Atelier 240 GSM", "col_srcc", "TEE", 240, "OVERSIZED_BOXY", "Bone Ecru", "#F6F3EC", "Architectural", "OFFICIAL_MOU", "/media/plates/srcc-red-brick-atelier.svg", "masters/gal_7/press.json", "rel_2026_srcc_02", false, "gal_srcc"],
      ["gal_8", "nitt-festember-retro", "Festember '98 Synth Tee", "col_nitt", "TEE", 220, "REGULAR_UNISEX", "Midnight Navy", "#0F172A", "Fest", "OFFICIAL_MOU", "/media/plates/nitt-festember-retro.svg", "masters/gal_8/press.json", "rel_2026_nitt_03", false, "gal_nitt"],
      ["gal_9", "miranda-terrace-pique", "Miranda Terrace Pique Polo", "col_miranda", "POLO", 240, "FITTED_WOMENS", "Terracotta Clay", "#9A3412", "Retro", "CAMPUS_INSPIRED", "/media/plates/miranda-terrace-pique.svg", "masters/gal_9/press.json", "rel_2026_mh_05", false, "gal_mh"],
    ] as const;

    for (const g of gallery) {
      await dbQuery(
        `INSERT INTO gallery_items (id, slug, title, college_id, garment, gsm, fit, color_name, color_hex, aesthetic, mou_badge, preview_url, print_master_key, consent_release_id, takedown_active, utm_tag)
         VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15,$16) ON CONFLICT (id) DO NOTHING`,
        [...g],
      );
    }

    // Seed a sample order with split fulfillments for /orders/ord_demo_101/track
    await dbQuery(
      `INSERT INTO orders (id, user_id, college_id, status, currency, tax_lane, subtotal_inr, discount_inr, taxable_inr, cgst_inr, sgst_inr, igst_inr, shipping_inr, grand_total_inr, price_lock_hash, utm_source, ref_code, payment_status, lines_json)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15,$16,$17,$18,$19::jsonb)
       ON CONFLICT (id) DO NOTHING`,
      [
        "ord_demo_101",
        "usr_student_1",
        "col_srcc",
        "IN_PRODUCTION",
        "INR",
        "INDIA_GST",
        22990,
        1839.2,
        21150.8,
        528.77,
        528.77,
        0,
        99,
        22307.34,
        "pl_demo101",
        "campus_gallery",
        "SRCC_REP_26",
        "CAPTURED",
        JSON.stringify([
          {
            lineId: "ln_1",
            collegeId: "col_srcc",
            collegeName: "Shri Ram College of Commerce",
            garment: "HOODIE",
            gsm: 420,
            fit: "OVERSIZED_BOXY",
            colorName: "Obsidian Charcoal",
            colorHex: "#18181B",
            size: "L",
            quantity: 10,
            fulfillmentLeg: "BULK_CAMPUS_DROP",
          },
          {
            lineId: "ln_2",
            collegeId: "col_srcc",
            collegeName: "Shri Ram College of Commerce",
            garment: "TEE",
            gsm: 240,
            fit: "REGULAR_UNISEX",
            colorName: "Bone Ecru",
            colorHex: "#F5F2EB",
            size: "M",
            quantity: 2,
            nickname: "Aarav",
            rollNumber: "24BCOM088",
            fulfillmentLeg: "INDIVIDUAL_COURIER",
          },
        ]),
      ],
    );

    const milestonesBulk = [
      { stage: "ORDER_PLACED", label: "Order Placed", timestamp: new Date(Date.now() - 86400000 * 5).toISOString(), completed: true },
      { stage: "PROOF_LOCKED", label: "Proof Locked", timestamp: new Date(Date.now() - 86400000 * 4).toISOString(), completed: true },
      { stage: "BLANK_SOURCED", label: "Blank Sourced", timestamp: new Date(Date.now() - 86400000 * 3).toISOString(), completed: true },
      { stage: "PRINT_EMBROIDERY", label: "Print/Embroidery", timestamp: new Date(Date.now() - 86400000 * 2).toISOString(), completed: true },
      { stage: "QC_PASS", label: "QC Pass", timestamp: new Date(Date.now() - 86400000 * 1).toISOString(), completed: true },
      { stage: "DISPATCHED", label: "Dispatched", timestamp: new Date(Date.now() - 3600000 * 10).toISOString(), completed: true },
      { stage: "HUB_ARRIVAL", label: "Hub/Gate Arrival", timestamp: new Date(Date.now() - 3600000 * 2).toISOString(), completed: true },
      { stage: "DELIVERED", label: "Rep Handover / Delivered", timestamp: null, completed: false },
    ];

    const milestonesCourier = [
      { stage: "ORDER_PLACED", label: "Order Placed", timestamp: new Date(Date.now() - 86400000 * 5).toISOString(), completed: true },
      { stage: "PROOF_LOCKED", label: "Proof Locked", timestamp: new Date(Date.now() - 86400000 * 4).toISOString(), completed: true },
      { stage: "BLANK_SOURCED", label: "Blank Sourced", timestamp: new Date(Date.now() - 86400000 * 3).toISOString(), completed: true },
      { stage: "PRINT_EMBROIDERY", label: "Print/Embroidery", timestamp: new Date(Date.now() - 86400000 * 2).toISOString(), completed: true },
      { stage: "QC_PASS", label: "QC Pass", timestamp: null, completed: false },
      { stage: "DISPATCHED", label: "Dispatched", timestamp: null, completed: false },
      { stage: "HUB_ARRIVAL", label: "Hub/Gate Arrival", timestamp: null, completed: false },
      { stage: "DELIVERED", label: "Rep Handover / Delivered", timestamp: null, completed: false },
    ];

    const slaFuture = new Date(Date.now() + 1000 * 60 * 60 * 42).toISOString();

    await dbQuery(
      `INSERT INTO order_fulfillments (id, order_id, leg_type, stage, milestones_json, qc_photo_url, campus_drop_pin, pickup_otp, pickup_qr_token, unclaimed_sla_at, tracking_code)
       VALUES ($1,$2,$3,$4,$5::jsonb,$6,$7,$8,$9,$10,$11) ON CONFLICT (id) DO NOTHING`,
      [
        "ful_demo_bulk",
        "ord_demo_101",
        "BULK_CAMPUS_DROP",
        "HUB_ARRIVAL",
        JSON.stringify(milestonesBulk),
        "/api/storage/public/qc-batch-101.svg",
        "SRCC Main Gate Lawns • Slot 4:00 PM - 6:30 PM IST",
        "482910",
        "CDQR:ord_demo_101:ful_demo_bulk:482910",
        slaFuture,
        "CD-HUB-SRCC-901",
      ],
    );

    await dbQuery(
      `INSERT INTO order_fulfillments (id, order_id, leg_type, stage, milestones_json, qc_photo_url, campus_drop_pin, tracking_code)
       VALUES ($1,$2,$3,$4,$5::jsonb,$6,$7,$8) ON CONFLICT (id) DO NOTHING`,
      [
        "ful_demo_courier",
        "ord_demo_101",
        "INDIVIDUAL_COURIER",
        "PRINT_EMBROIDERY",
        JSON.stringify(milestonesCourier),
        "/api/storage/public/qc-batch-101.svg",
        "Direct Courier • Bluedart Air Express",
        "BD-IND-774210",
      ],
    );

    // Seed worker heartbeat
    await dbQuery(
      `INSERT INTO worker_heartbeats (worker_id, last_seen_at, jobs_processed)
       VALUES ('worker-primary', NOW(), 12) ON CONFLICT (worker_id) DO NOTHING`,
    );

    // Seed Campus Memory Wall entries
    const memories = [
      ["mem_uwa_1", "col_uwa", "Maya Chen", "2025", "Orientation", "First golden hour by Matilda Bay after picking up our Crawley Heritage hoodies."],
      ["mem_iimk_1", "col_iimk", "Rohan Nair", "2026", "Fest", "Backwaters midnight prep on the hilltop amphitheatre—350 GSM crewnecks saved us from the breeze."],
      ["mem_iitb_1", "col_iitb", "Aarav Mehta", "2026", "Mid-Sems", "2 AM filter coffee outside Hostel 4 during Mood Indigo design lock."],
      ["mem_srcc_1", "col_srcc", "Diya Kapoor", "2025", "Convocation", "Red brick colonnade group portrait in our custom-numbered batch tees."],
    ] as const;

    for (const [id, colId, author, batch, era, body] of memories) {
      await dbQuery(
        `INSERT INTO college_memories (id, college_id, author_name, batch_year, era, body)
         VALUES ($1,$2,$3,$4,$5,$6) ON CONFLICT (id) DO NOTHING`,
        [id, colId, author, batch, era, body],
      );
    }

    await dbQuery(
      `INSERT INTO schema_migrations (version) VALUES ('0001_v7_nostalgia') ON CONFLICT (version) DO NOTHING`,
    );
  })();
  return seededPromise;
}
