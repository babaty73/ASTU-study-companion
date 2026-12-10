import { cookies } from "next/headers";
import { NextResponse } from "next/server";
const base = process.env.BACKEND_API_URL;
export async function backend(path: string, init: RequestInit = {}) {
  if (!base) throw new Error("BACKEND_API_URL is not configured");
  const jar = await cookies(); const token = jar.get("astu_session")?.value;
  const headers = new Headers(init.headers);
  if (token) headers.set("Authorization", `Bearer ${token}`);
  return fetch(`${base}${path}`, { ...init, headers, cache: "no-store" });
}
export function unauthorized() { return NextResponse.json({ detail: "Authentication required" }, { status: 401 }); }
export async function forward(response: Response) {
  const body = await response.text();
  return new NextResponse(body, { status: response.status, headers: { "Content-Type": response.headers.get("content-type") || "application/json" } });
}
