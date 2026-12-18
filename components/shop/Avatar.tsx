/* eslint-disable @next/next/no-img-element */

/** Round profile picture, or the first letter of the name when there's no photo. */
export default function Avatar({ name, src, className = "h-14 w-14 text-xl" }: { name: string; src?: string; className?: string }) {
  return src ? (
    <img src={src} alt="" className={`shrink-0 rounded-full object-cover ${className}`} />
  ) : (
    <span className={`grid shrink-0 place-items-center rounded-full bg-aura-terracotta font-bold text-white ${className}`} aria-hidden>
      {name.trim().charAt(0).toUpperCase() || "?"}
    </span>
  );
}
