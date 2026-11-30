import crypto from "crypto";
import { NextResponse } from "next/server";
import { sessionCookie, secretConfigured } from "@/lib/auth";

// Same-length, constant-time compare so the password can't be guessed by timing.
function samePassword(a, b) {
  const ab = Buffer.from(String(a));
  const bb = Buffer.from(String(b));
  if (ab.length !== bb.length) return false;
  return crypto.timingSafeEqual(ab, bb);
}

export async function POST(req) {
  const { password } = await req.json();
  const expected = process.env.ADMIN_PASSWORD;
  if (!expected) {
    return NextResponse.json(
      { error: "ADMIN_PASSWORD is not set on the server." },
      { status: 500 }
    );
  }
  // Refuse to log anyone in until a real SESSION_SECRET is set, otherwise the
  // session cookie could be forged without the password.
  if (!secretConfigured()) {
    return NextResponse.json(
      { error: "SESSION_SECRET is not set on the server." },
      { status: 500 }
    );
  }
  if (!samePassword(password, expected)) {
    return NextResponse.json({ error: "Wrong password." }, { status: 401 });
  }
  const res = NextResponse.json({ ok: true });
  res.cookies.set(sessionCookie());
  return res;
}
