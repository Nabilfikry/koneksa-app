import Link from "next/link";
import type { ReactNode } from "react";
import { ChevronRight, type LucideIcon } from "lucide-react";
import { cn } from "@/lib/utils";

export type PageHeaderTone = "primary" | "secondary" | "success" | "warning";

const TONE: Record<PageHeaderTone, { surface: string; text: string; icon: string }> = {
  primary: { surface: "bg-lightprimary", text: "text-primary", icon: "bg-primary" },
  secondary: { surface: "bg-lightsecondary", text: "text-secondary", icon: "bg-secondary" },
  success: { surface: "bg-lightsuccess", text: "text-success", icon: "bg-success" },
  warning: { surface: "bg-lightwarning", text: "text-warning", icon: "bg-warning" },
};

/**
 * Kartu judul halaman gaya MaterialM: latar warna muda, breadcrumb, dan ornamen di kanan.
 * `tone` + `icon` menandai tampilan terfilter (mis. dibuka dari kartu statistik dashboard).
 */
export function PageHeader({
  title,
  description,
  crumbs = [],
  actions,
  tone = "primary",
  icon: Icon,
  className,
}: {
  title: string;
  description?: string;
  crumbs?: { label: string; href?: string }[];
  actions?: ReactNode;
  tone?: PageHeaderTone;
  icon?: LucideIcon;
  className?: string;
}) {
  const t = TONE[tone];
  return (
    <div
      className={cn(
        "relative mb-6 overflow-hidden rounded-xl px-5 py-5 transition-colors duration-300 sm:px-7 sm:py-6",
        t.surface,
        className
      )}
    >
      <div className="relative z-10 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex min-w-0 items-start gap-4">
          {Icon ? (
            <span
              className={cn(
                "flex size-12 shrink-0 animate-in items-center justify-center rounded-full text-white shadow-sm fade-in-0 zoom-in-75",
                t.icon
              )}
            >
              <Icon className="size-5" aria-hidden="true" />
            </span>
          ) : null}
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
                      <span className={cn("font-medium", t.text)}>{c.label}</span>
                    )}
                  </span>
                ))}
              </nav>
            ) : null}
            {description ? (
              <p className="mt-2 max-w-2xl text-sm text-ink-muted">{description}</p>
            ) : null}
          </div>
        </div>
        {actions ? <div className="flex shrink-0 flex-wrap gap-2">{actions}</div> : null}
      </div>
      <svg
        aria-hidden="true"
        viewBox="0 0 200 120"
        className={cn(
          "pointer-events-none absolute -right-6 -bottom-8 hidden h-36 w-60 opacity-[0.14] md:block",
          t.text
        )}
      >
        <circle cx="150" cy="60" r="58" fill="currentColor" />
        <circle cx="70" cy="95" r="30" fill="currentColor" />
        <circle cx="185" cy="12" r="14" fill="currentColor" />
      </svg>
    </div>
  );
}
