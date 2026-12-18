import Link from "next/link";
import { brand } from "@/data/products";
import type { Appearance } from "@/data/theme";

interface LogoProps {
  showTagline?: boolean;
  href?: string;
  /** Uploaded logo image; empty = the built-in AURA mark */
  src?: string;
  /** Height of an uploaded logo, in px */
  height?: number;
  /** Show the store name beside an uploaded logo */
  showName?: boolean;
}

/** Logo settings for the header or the footer, from Admin → Appearance */
export function logoFor(a: Appearance | undefined, where: "header" | "footer"): Pick<LogoProps, "src" | "height" | "showName"> {
  if (!a) return {};
  return where === "footer"
    ? { src: a.footerLogo || a.headerLogo, height: a.footerLogoHeight, showName: a.showName }
    : { src: a.headerLogo, height: a.headerLogoHeight, showName: a.showName };
}

/** The store logo. It always links home: the shop's landing page, or the admin overview inside /admin. */
export default function Logo({ showTagline = true, href = "/", src, height = 40, showName = false }: LogoProps) {
  const name = (
    <span className="leading-none">
      <span className="block font-display text-[22px] font-extrabold tracking-[0.14em]">{brand.name}</span>
      {showTagline && <span className="mt-0.5 hidden text-[10px] font-medium text-white/60 sm:block">{brand.tagline}</span>}
    </span>
  );

  if (src)
    return (
      <Link href={href} className="flex min-w-0 items-center gap-2.5" aria-label={`${brand.name} home`}>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={src}
          alt={showName ? "" : brand.name}
          style={{ height }}
          className="w-auto max-w-[170px] shrink-0 object-contain sm:max-w-[240px]"
        />
        {showName && name}
      </Link>
    );

  return (
    <Link href={href} className="flex items-center gap-2.5" aria-label={`${brand.name} home`}>
      <span className="grid h-9 w-9 place-items-center rounded-xl bg-gradient-to-br from-[#ffd23f] to-[#ffb000] shadow-inner">
        <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" style={{ stroke: "var(--color-aura-deep)" }} strokeWidth={2} strokeLinecap="round">
          <path d="M5 15a7 7 0 0 1 14 0" />
          <path d="M3 18.5h18" />
          <path d="M12 4.5v1.8M6.2 7.2l1.2 1.2M17.8 7.2l-1.2 1.2" />
        </svg>
      </span>
      {name}
    </Link>
  );
}
