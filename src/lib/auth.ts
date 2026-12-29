import crypto from "crypto";
import { NextRequest, NextResponse } from "next/server";
import { getEnv } from "./env";

export type UserRole = "STUDENT" | "CAMPUS_REP" | "DESIGNER" | "VENDOR" | "ADMIN";

export interface SessionUser {
  id: string;
  email: string;
  name: string;
  role: UserRole;
  collegeId?: string;
}

export const SESSION_COOKIE_NAME = "cd_session";
export const CSRF_COOKIE_NAME = "cd_csrf";
export const GUEST_CART_COOKIE_NAME = "cd_guest_cart";

function base64UrlEncode(buf: Buffer | string): string {
  return Buffer.from(buf).toString("base64url");
}

function base64UrlDecode(str: string): string {
  return Buffer.from(str, "base64url").toString("utf8");
}

export function signSessionToken(user: SessionUser, expiresInSec = 60 * 60 * 24 * 7): string {
  const env = getEnv();
  const payload = {
    ...user,
    exp: Math.floor(Date.now() / 1000) + expiresInSec,
  };
  const encoded = base64UrlEncode(JSON.stringify(payload));
  const sig = crypto
    .createHmac("sha256", env.SESSION_SECRET)
    .update(encoded)
    .digest("base64url");
  return `${encoded}.${sig}`;
}

export function verifySessionToken(token: string | undefined | null): SessionUser | null {
  if (!token || !token.includes(".")) return null;
  const env = getEnv();
  const [encoded, sig] = token.split(".");
  if (!encoded || !sig) return null;

  const expectedSig = crypto
    .createHmac("sha256", env.SESSION_SECRET)
    .update(encoded)
    .digest("base64url");

  const sigBuf = Buffer.from(sig);
  const expectedBuf = Buffer.from(expectedSig);
  if (sigBuf.length !== expectedBuf.length || !crypto.timingSafeEqual(sigBuf, expectedBuf)) {
    return null;
  }

  try {
    const decoded = JSON.parse(base64UrlDecode(encoded)) as SessionUser & { exp: number };
    if (!decoded.exp || decoded.exp < Math.floor(Date.now() / 1000)) {
      return null;
    }
    return {
      id: decoded.id,
      email: decoded.email,
      name: decoded.name,
      role: decoded.role,
      collegeId: decoded.collegeId,
    };
  } catch {
    return null;
  }
}

export function generateCsrfToken(sessionId = "anon"): string {
  const env = getEnv();
  const nonce = crypto.randomBytes(16).toString("hex");
  const data = `${sessionId}.${nonce}`;
  const sig = crypto.createHmac("sha256", env.CSRF_SECRET).update(data).digest("base64url");
  return `${data}.${sig}`;
}

export function verifyCsrfToken(token: string | undefined | null): boolean {
  if (!token) return false;
  const parts = token.split(".");
  if (parts.length !== 3) return false;
  const [sessionId, nonce, sig] = parts;
  if (!sessionId || !nonce || !sig) return false;

  const env = getEnv();
  const expectedSig = crypto
    .createHmac("sha256", env.CSRF_SECRET)
    .update(`${sessionId}.${nonce}`)
    .digest("base64url");

  const sigBuf = Buffer.from(sig);
  const expectedBuf = Buffer.from(expectedSig);
  return sigBuf.length === expectedBuf.length && crypto.timingSafeEqual(sigBuf, expectedBuf);
}

export function getSessionFromRequest(req: NextRequest): SessionUser | null {
  const cookieToken = req.cookies.get(SESSION_COOKIE_NAME)?.value;
  if (cookieToken) {
    return verifySessionToken(cookieToken);
  }
  const authHeader = req.headers.get("authorization");
  if (authHeader?.startsWith("Bearer ")) {
    return verifySessionToken(authHeader.slice(7));
  }
  return null;
}

export function attachSessionCookie(res: NextResponse, user: SessionUser): NextResponse {
  const env = getEnv();
  const token = signSessionToken(user);
  res.cookies.set(SESSION_COOKIE_NAME, token, {
    httpOnly: true,
    sameSite: "lax",
    secure: env.NODE_ENV === "production",
    path: "/",
    maxAge: 60 * 60 * 24 * 7,
  });
  const csrf = generateCsrfToken(user.id);
  res.cookies.set(CSRF_COOKIE_NAME, csrf, {
    httpOnly: false,
    sameSite: "lax",
    secure: env.NODE_ENV === "production",
    path: "/",
    maxAge: 60 * 60 * 24 * 7,
  });
  return res;
}

export function unauthorizedResponse(message = "Authentication required"): NextResponse {
  return NextResponse.json({ error: message, code: "UNAUTHORIZED" }, { status: 401 });
}

export function forbiddenResponse(message = "Insufficient permissions"): NextResponse {
  return NextResponse.json({ error: message, code: "FORBIDDEN" }, { status: 403 });
}

export function requireRole(
  user: SessionUser | null,
  allowedRoles: UserRole[],
): { ok: true; user: SessionUser } | { ok: false; response: NextResponse } {
  if (!user) {
    return { ok: false, response: unauthorizedResponse() };
  }
  if (!allowedRoles.includes(user.role)) {
    return {
      ok: false,
      response: forbiddenResponse(`Role ${user.role} is not permitted for this action`),
    };
  }
  return { ok: true, user };
}

export function canAccessOwnedResource(
  user: SessionUser | null,
  ownerUserId: string,
  extraAllowedRoles: UserRole[] = ["ADMIN"],
): boolean {
  if (!user) return false;
  if (user.id === ownerUserId) return true;
  return extraAllowedRoles.includes(user.role);
}
