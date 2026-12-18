import { randomBytes } from "crypto";
import { cookies } from "next/headers";
import { OAUTH_COOKIE, authProviders, authorizeUrl, safeNext, type Provider } from "@/lib/social-auth";
import { siteUrl } from "@/lib/order-email";

/** "Continue with Google / Facebook" → sends the shopper to the provider's sign-in page */
export async function GET(req: Request, { params }: { params: Promise<{ provider: string }> }) {
  const { provider } = await params;
  const next = safeNext(new URL(req.url).searchParams.get("next"));
  if (provider !== "google" && provider !== "facebook") return new Response("Not found", { status: 404 });
  if (!authProviders()[provider as Provider])
    return Response.redirect(`${siteUrl()}/account?error=${encodeURIComponent(`${provider === "google" ? "Google" : "Facebook"} sign-in isn't set up yet.`)}`, 302);

  const state = randomBytes(16).toString("hex");
  (await cookies()).set(OAUTH_COOKIE, JSON.stringify({ state, next, provider }), {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: 600,
  });
  return Response.redirect(authorizeUrl(provider as Provider, state), 302);
}
