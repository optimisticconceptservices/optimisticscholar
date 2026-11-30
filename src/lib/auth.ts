import "server-only";
import { createHash, createHmac, timingSafeEqual } from "node:crypto";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";

/**
 * Single-admin login. The password lives in ADMIN_PASSWORD; a successful login
 * sets a signed, HTTP-only cookie that expires after 7 days.
 */
const COOKIE = "os_admin";
const MAX_AGE = 7 * 24 * 3600;

function secret() {
  const s = process.env.SESSION_SECRET;
  if (!s || s.length < 32) throw new Error("SESSION_SECRET must be set (32+ characters).");
  return s;
}

const sign = (payload: string) => createHmac("sha256", secret()).update(payload).digest("base64url");

function safeEqual(a: string, b: string) {
  // Hash first so lengths always match and nothing leaks through timing.
  const ha = createHash("sha256").update(a).digest();
  const hb = createHash("sha256").update(b).digest();
  return timingSafeEqual(ha, hb);
}

export function passwordMatches(given: string) {
  const real = process.env.ADMIN_PASSWORD;
  if (!real || real.length < 12) throw new Error("ADMIN_PASSWORD must be set (12+ characters).");
  return safeEqual(given, real);
}

export async function startSession() {
  const exp = Math.floor(Date.now() / 1000) + MAX_AGE;
  // Tie the session to the current password: changing ADMIN_PASSWORD logs everyone out.
  const pw = createHash("sha256").update(process.env.ADMIN_PASSWORD ?? "").digest("base64url").slice(0, 16);
  const payload = `${exp}.${pw}`;
  (await cookies()).set(COOKIE, `${payload}.${sign(payload)}`, {
    httpOnly: true, sameSite: "lax", secure: process.env.NODE_ENV === "production", path: "/", maxAge: MAX_AGE,
  });
}

export async function endSession() {
  (await cookies()).delete(COOKIE);
}

export async function isAdmin() {
  const value = (await cookies()).get(COOKIE)?.value;
  if (!value) return false;
  const [exp, pw, sig] = value.split(".");
  if (!exp || !pw || !sig) return false;
  const payload = `${exp}.${pw}`;
  if (!safeEqual(sig, sign(payload))) return false;
  if (Number(exp) < Date.now() / 1000) return false;
  const current = createHash("sha256").update(process.env.ADMIN_PASSWORD ?? "").digest("base64url").slice(0, 16);
  return pw === current;
}

/** Use at the top of every admin page and server action. */
export async function requireAdmin() {
  if (!(await isAdmin())) redirect("/admin/login");
}
