import { backend, forward } from "@/lib/server";
export async function POST(req: Request) { try { return forward(await backend("/api/chat", { method: "POST", headers: { "Content-Type": "application/json" }, body: await req.text() })); } catch { return Response.json({ detail: "Backend unavailable" }, { status: 503 }); } }
