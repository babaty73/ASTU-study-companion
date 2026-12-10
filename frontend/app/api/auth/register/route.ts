import { NextRequest, NextResponse } from "next/server";
export async function POST(req: NextRequest) {
  const data = await req.json();
  const res = await fetch(`${process.env.BACKEND_API_URL}/api/auth/register`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(data), cache: "no-store" });
  const payload = await res.json();
  if (!res.ok) return NextResponse.json(payload, { status: res.status });
  const out = NextResponse.json({ user: payload.user });
  out.cookies.set("astu_session", payload.access_token, { httpOnly: true, secure: process.env.NODE_ENV === "production", sameSite: "lax", path: "/", maxAge: 60 * 60 });
  return out;
}
