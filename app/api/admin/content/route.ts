import { readContent, writeContent } from "@/lib/content";
import { requireAdmin } from "@/lib/require-admin";

export const dynamic = "force-dynamic";

export async function GET() {
  const denied = await requireAdmin();
  if (denied) return denied;
  return Response.json(await readContent());
}

export async function PUT(req: Request) {
  const denied = await requireAdmin();
  if (denied) return denied;
  const body = await req.json().catch(() => null);
  if (!body || typeof body !== "object" || !Array.isArray((body as { products?: unknown }).products)) {
    return Response.json({ error: "Nothing was saved: the data looked incomplete." }, { status: 400 });
  }
  try {
    const saved = await writeContent(body);
    return Response.json(saved);
  } catch (e) {
    console.error("[admin] save failed", e);
    return Response.json({ error: "Couldn't write content/store.json. Check the folder isn't read-only." }, { status: 500 });
  }
}
