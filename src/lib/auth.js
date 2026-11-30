import crypto from "crypto";
import { cookies } from "next/headers";

const COOKIE = "bhawana_admin";
const MAX_AGE = 60 * 60 * 24 * 7; // one week

// The session secret signs the login cookie. If it is weak or public, anyone
// could forge an admin cookie and skip the password, so in production we refuse
// to run with the old guessable default: no secret means no valid session, and
// the login route reports it instead of letting someone in. Locally (not
// production) a fixed dev secret is fine so `npm run dev` just works.
function secret() {
  const s = process.env.SESSION_SECRET;
  if (s && s.length >= 16) return s;
  if (process.env.NODE_ENV !== "production") return "dev-secret-change-me";
  return null;
}

// True only when a strong SESSION_SECRET is in place (always true in dev).
export function secretConfigured() {
  return secret() !== null;
}

function sign(payload) {
  return crypto.createHmac("sha256", secret()).update(payload).digest("hex");
}

export function createToken() {
  if (!secretConfigured()) return null;
  const exp = Date.now() + MAX_AGE * 1000;
  const payload = `admin.${exp}`;
  return `${payload}.${sign(payload)}`;
}

export function verifyToken(token) {
  if (!token || !secretConfigured()) return false;
  const parts = token.split(".");
  if (parts.length !== 3) return false;
  const [role, exp, sig] = parts;
  const payload = `${role}.${exp}`;
  const expected = sign(payload);
  if (sig.length !== expected.length) return false;
  if (!crypto.timingSafeEqual(Buffer.from(sig), Buffer.from(expected))) return false;
  return role === "admin" && Number(exp) > Date.now();
}

export async function isLoggedIn() {
  const store = await cookies();
  return verifyToken(store.get(COOKIE)?.value);
}

export function sessionCookie() {
  return {
    name: COOKIE,
    value: createToken(),
    httpOnly: true,
    secure: process.env.NODE_ENV === "production", // HTTPS-only on the live site
    sameSite: "lax",
    path: "/",
    maxAge: MAX_AGE,
  };
}

export const COOKIE_NAME = COOKIE;
