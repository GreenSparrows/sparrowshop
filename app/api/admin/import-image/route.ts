import { randomBytes } from "crypto";
import { requireAdmin } from "@/lib/require-admin";
import { MAX_UPLOAD_BYTES, MIME } from "@/lib/media";
import { saveMedia } from "@/lib/content";
import { slugify } from "@/data/products";

/** Hosts we never fetch from (this computer and private networks) */
const PRIVATE = /^(localhost|.*\.local|.*\.internal|0\.0\.0\.0|127\.\d+\.\d+\.\d+|10\.\d+\.\d+\.\d+|192\.168\.\d+\.\d+|172\.(1[6-9]|2\d|3[01])\.\d+\.\d+|169\.254\.\d+\.\d+|\[.*\])$/i;

/**
 * Copies a product photo from a marketplace link (Amazon, Shopify, Flipkart …)
 * into the store's own media, so the shop doesn't depend on the other site.
 */
export async function POST(req: Request) {
  const denied = await requireAdmin();
  if (denied) return denied;

  const { url } = ((await req.json().catch(() => ({}))) ?? {}) as { url?: unknown };
  let src: URL;
  try {
    src = new URL(String(url ?? ""));
  } catch {
    return Response.json({ error: "Not a link." }, { status: 400 });
  }
  if (!/^https?:$/.test(src.protocol) || PRIVATE.test(src.hostname)) return Response.json({ error: "That link can't be used." }, { status: 400 });

  let res: Response;
  try {
    res = await fetch(src, {
      redirect: "follow",
      signal: AbortSignal.timeout(20_000),
      headers: { "user-agent": "Mozilla/5.0 (compatible; AURA-store-import/1.0)", accept: "image/avif,image/webp,image/png,image/jpeg,image/*" },
    });
  } catch {
    return Response.json({ error: "Couldn't download the photo." }, { status: 502 });
  }
  if (!res.ok) return Response.json({ error: `The other site answered ${res.status}.` }, { status: 502 });
  if (PRIVATE.test(new URL(res.url || src.href).hostname)) return Response.json({ error: "That link can't be used." }, { status: 400 });

  const type = (res.headers.get("content-type") ?? "").split(";")[0].trim().toLowerCase();
  const ext = Object.keys(MIME).find((k) => MIME[k] === type);
  if (!ext) return Response.json({ error: "The link isn't a JPG, PNG, WebP, GIF or AVIF photo." }, { status: 415 });
  if (Number(res.headers.get("content-length") ?? 0) > MAX_UPLOAD_BYTES) return Response.json({ error: "Photo is over 8 MB." }, { status: 413 });
  const buf = Buffer.from(await res.arrayBuffer());
  if (buf.length > MAX_UPLOAD_BYTES) return Response.json({ error: "Photo is over 8 MB." }, { status: 413 });

  const base = slugify(decodeURIComponent(src.pathname.split("/").pop() ?? "").replace(/\.[^.]+$/, "")).slice(0, 40) || "photo";
  const name = `${base}-${randomBytes(4).toString("hex")}.${ext === "jpeg" ? "jpg" : ext}`;
  await saveMedia(name, type, buf);
  return Response.json({ url: `/api/media/${name}` });
}
