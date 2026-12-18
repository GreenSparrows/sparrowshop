import { randomBytes } from "crypto";
import { requireAdmin } from "@/lib/require-admin";
import { MAX_UPLOAD_BYTES, MIME } from "@/lib/media";
import { saveMedia } from "@/lib/content";
import { slugify } from "@/data/products";

export async function POST(req: Request) {
  const denied = await requireAdmin();
  if (denied) return denied;

  const form = await req.formData().catch(() => null);
  const file = form?.get("file");
  if (!file || typeof file === "string") return Response.json({ error: "No image received." }, { status: 400 });

  const ext = Object.keys(MIME).find((k) => MIME[k] === file.type);
  if (!ext) return Response.json({ error: "Use a JPG, PNG, WebP, GIF or AVIF image." }, { status: 415 });
  if (file.size > MAX_UPLOAD_BYTES) return Response.json({ error: "Images must be under 8 MB." }, { status: 413 });

  const base = slugify(file.name.replace(/\.[^.]+$/, "")).slice(0, 40);
  const name = `${base}-${randomBytes(4).toString("hex")}.${ext === "jpeg" ? "jpg" : ext}`;
  await saveMedia(name, file.type, Buffer.from(await file.arrayBuffer()));

  return Response.json({ url: `/api/media/${name}` });
}
