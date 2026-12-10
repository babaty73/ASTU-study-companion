import { backend, forward } from "@/lib/server";

const MAX_UPLOAD_BYTES = 4 * 1024 * 1024;

export async function GET() {
  try {
    return forward(await backend("/api/documents"));
  } catch (error) {
    console.error("[documents] list proxy failed", error);
    return Response.json({ detail: "Backend unavailable while loading documents." }, { status: 503 });
  }
}

export async function POST(req: Request) {
  try {
    const form = await req.formData();
    const file = form.get("file");

    if (!(file instanceof File)) {
      return Response.json({ detail: "Choose a PDF file to upload." }, { status: 400 });
    }
    if (file.size > MAX_UPLOAD_BYTES) {
      return Response.json(
        { detail: "PDF uploads through the current Vercel route are limited to 4 MiB. Use a smaller PDF." },
        { status: 413 },
      );
    }

    return forward(await backend("/api/documents", { method: "POST", body: form }));
  } catch (error) {
    console.error("[documents] upload proxy failed", error);
    return Response.json(
      { detail: "The upload request could not reach the backend. Check Vercel and Render runtime logs." },
      { status: 503 },
    );
  }
}
