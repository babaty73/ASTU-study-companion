import { backend, forward } from "@/lib/server";
export async function GET() { try { return forward(await backend("/api/documents")); } catch { return Response.json({ detail: "Backend unavailable" }, { status: 503 }); } }
export async function POST(req: Request) { const form = await req.formData(); try { return forward(await backend("/api/documents", { method: "POST", body: form })); } catch { return Response.json({ detail: "Backend unavailable" }, { status: 503 }); } }
