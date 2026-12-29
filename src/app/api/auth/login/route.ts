import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { dbQuery, dbTransaction } from "@/db/client";
import { ensureSeeded } from "@/db/seed";
import {
  attachSessionCookie,
  GUEST_CART_COOKIE_NAME,
  type SessionUser,
  type UserRole,
} from "@/lib/auth";
import { logger } from "@/lib/logger";

const loginSchema = z.object({
  email: z.string().email().optional(),
  role: z.enum(["STUDENT", "CAMPUS_REP", "DESIGNER", "VENDOR", "ADMIN"]).optional(),
});

const DEMO_USERS_BY_ROLE: Record<UserRole, SessionUser> = {
  STUDENT: {
    id: "usr_student_1",
    email: "aarav@iitb.ac.in",
    name: "Aarav Mehta",
    role: "STUDENT",
    collegeId: "col_iitb",
  },
  CAMPUS_REP: {
    id: "usr_rep_1",
    email: "diya.rep@srcc.du.ac.in",
    name: "Diya Kapoor (Campus Rep)",
    role: "CAMPUS_REP",
    collegeId: "col_srcc",
  },
  DESIGNER: {
    id: "usr_designer_1",
    email: "kabir@campusdrop.in",
    name: "Kabir Verma",
    role: "DESIGNER",
    collegeId: "col_iitd",
  },
  VENDOR: {
    id: "usr_vendor_1",
    email: "ops@tirupurknit.in",
    name: "Tirupur Knitwear Vendor",
    role: "VENDOR",
  },
  ADMIN: {
    id: "usr_admin_1",
    email: "admin@campusdrop.in",
    name: "CampusDrop Admin",
    role: "ADMIN",
  },
};

export async function POST(req: NextRequest) {
  await ensureSeeded();
  const body = await req.json().catch(() => ({}));
  const parsed = loginSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid login payload" }, { status: 400 });
  }

  let user: SessionUser | null = null;
  if (parsed.data.role) {
    user = DEMO_USERS_BY_ROLE[parsed.data.role];
  } else if (parsed.data.email) {
    const dbRes = await dbQuery<{
      id: string;
      email: string;
      name: string;
      role: UserRole;
      college_id: string | null;
    }>("SELECT id, email, name, role, college_id FROM users WHERE email = $1 LIMIT 1", [
      parsed.data.email.toLowerCase(),
    ]);
    if (dbRes.rows[0]) {
      const r = dbRes.rows[0];
      user = {
        id: r.id,
        email: r.email,
        name: r.name,
        role: r.role,
        collegeId: r.college_id ?? undefined,
      };
    }
  }

  if (!user) {
    user = DEMO_USERS_BY_ROLE.STUDENT;
  }

  // Merge guest cart into user cart if guest cookie exists
  const guestToken = req.cookies.get(GUEST_CART_COOKIE_NAME)?.value;
  if (guestToken) {
    await dbTransaction(async (tx) => {
      const guestCart = await tx.query<{ id: string }>(
        "SELECT id FROM carts WHERE guest_token = $1 LIMIT 1",
        [guestToken],
      );
      if (guestCart.rows[0]) {
        const guestCartId = guestCart.rows[0].id;
        const userCart = await tx.query<{ id: string }>(
          "SELECT id FROM carts WHERE user_id = $1 LIMIT 1",
          [user.id],
        );
        if (userCart.rows[0]) {
          await tx.query("UPDATE cart_lines SET cart_id = $1 WHERE cart_id = $2", [
            userCart.rows[0].id,
            guestCartId,
          ]);
          await tx.query("DELETE FROM carts WHERE id = $1", [guestCartId]);
        } else {
          await tx.query(
            "UPDATE carts SET user_id = $1, guest_token = NULL, updated_at = NOW() WHERE id = $2",
            [user.id, guestCartId],
          );
        }
      }
    });
  }

  logger.info({ userId: user.id, role: user.role }, "User logged in");
  const res = NextResponse.json({ user });
  return attachSessionCookie(res, user);
}
