import { backend, forward } from "@/lib/server";
export async function GET() { try { return forward(await backend("/api/auth/me")); } catch { return Response.json({ detail: "Backend unavailable" }, { status: 503 }); } }
