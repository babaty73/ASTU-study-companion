import { backend, forward } from "@/lib/server";
export async function DELETE(_req: Request, { params }: { params: Promise<{ id: string }> }) { const { id } = await params; try { return forward(await backend(`/api/documents/${encodeURIComponent(id)}`, { method: "DELETE" })); } catch { return Response.json({ detail: "Backend unavailable" }, { status: 503 }); } }
