import { ArrowRight } from "lucide-react";
import type { ReactNode } from "react";

export default function SectionHeader({
  title,
  subtitle,
  href = "/products",
  action,
}: {
  title: string;
  subtitle?: ReactNode;
  href?: string;
  action?: ReactNode;
}) {
  return (
    <div className="mb-4 flex items-end justify-between gap-4 sm:mb-5">
      <div>
        <h2 className="text-xl font-bold text-aura-ink sm:text-2xl">{title}</h2>
        {subtitle && <div className="mt-1 text-sm text-aura-muted">{subtitle}</div>}
      </div>
      {action ?? (
        <a
          href={href}
          className="group flex shrink-0 items-center gap-1 text-sm font-semibold text-aura-ink hover:text-aura-emerald"
        >
          View all <ArrowRight className="h-4 w-4 transition group-hover:translate-x-0.5" />
        </a>
      )}
    </div>
  );
}
