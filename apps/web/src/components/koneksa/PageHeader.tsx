import Link from "next/link";
import type { ReactNode } from "react";
import { ChevronRight } from "lucide-react";
import { cn } from "@/lib/utils";

/**
 * Kartu judul halaman gaya MaterialM: latar biru muda, breadcrumb, dan ornamen di kanan.
 */
export function PageHeader({
  title,
  description,
  crumbs = [],
  actions,
  className,
}: {
  title: string;
  description?: string;
  crumbs?: { label: string; href?: string }[];
  actions?: ReactNode;
  className?: string;
}) {
  return (
    <div
      className={cn(
        "relative mb-6 overflow-hidden rounded-xl bg-lightprimary px-5 py-5 sm:px-7 sm:py-6",
        className
      )}
    >
      <div className="relative z-10 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="min-w-0">
          <h1 className="text-xl font-semibold text-ink sm:text-2xl">{title}</h1>
          {crumbs.length ? (
            <nav
              aria-label="Breadcrumb"
              className="mt-1.5 flex flex-wrap items-center gap-1 text-sm"
            >
              {crumbs.map((c, i) => (
                <span key={`${c.label}-${i}`} className="inline-flex items-center gap-1">
                  {i > 0 ? (
                    <ChevronRight className="size-3.5 text-ink-subtle" aria-hidden="true" />
                  ) : null}
                  {c.href ? (
                    <Link href={c.href} className="text-ink-muted transition hover:text-primary">
                      {c.label}
                    </Link>
                  ) : (
                    <span className="font-medium text-primary">{c.label}</span>
                  )}
                </span>
              ))}
            </nav>
          ) : null}
          {description ? (
            <p className="mt-2 max-w-2xl text-sm text-ink-muted">{description}</p>
          ) : null}
        </div>
        {actions ? <div className="flex shrink-0 flex-wrap gap-2">{actions}</div> : null}
      </div>
      <svg
        aria-hidden="true"
        viewBox="0 0 200 120"
        className="pointer-events-none absolute -right-6 -bottom-8 hidden h-36 w-60 text-primary opacity-[0.14] md:block"
      >
        <circle cx="150" cy="60" r="58" fill="currentColor" />
        <circle cx="70" cy="95" r="30" fill="currentColor" />
        <circle cx="185" cy="12" r="14" fill="currentColor" />
      </svg>
    </div>
  );
}
