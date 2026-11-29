import Link from "next/link";
import type { LucideIcon } from "lucide-react";
import { cn } from "@/lib/utils";

type StatTone = "primary" | "secondary" | "success" | "warning" | "error" | "info";

const surface: Record<StatTone, string> = {
  primary: "bg-lightprimary",
  secondary: "bg-lightsecondary",
  success: "bg-lightsuccess",
  warning: "bg-lightwarning",
  error: "bg-lighterror",
  info: "bg-lightinfo",
};
const iconBg: Record<StatTone, string> = {
  primary: "bg-primary",
  secondary: "bg-secondary",
  success: "bg-success",
  warning: "bg-warning",
  error: "bg-error",
  info: "bg-info",
};

/** Kartu statistik pastel ala MaterialM (ikon bulat + angka + label). */
export function StatCard({
  label,
  value,
  hint,
  icon: Icon,
  tone = "primary",
  href,
  className,
}: {
  label: string;
  value: string | number;
  hint?: string;
  icon: LucideIcon;
  tone?: StatTone;
  href?: string;
  className?: string;
}) {
  const body = (
    <div
      className={cn(
        "group relative h-full overflow-hidden rounded-xl p-5 transition-all duration-200",
        surface[tone],
        href && "hover:-translate-y-0.5 hover:shadow-raised",
        className
      )}
    >
      <div
        aria-hidden="true"
        className="absolute -top-6 -right-6 size-24 rounded-full bg-white/40 dark:bg-white/5"
      />
      <span
        className={cn(
          "relative flex size-11 items-center justify-center rounded-full text-white shadow-sm transition-transform duration-200 group-hover:scale-105",
          iconBg[tone]
        )}
      >
        <Icon className="size-5" aria-hidden="true" />
      </span>
      <p className="relative mt-5 text-2xl font-semibold text-ink tabular-nums">{value}</p>
      <p className="relative mt-0.5 text-sm font-medium text-ink-muted">{label}</p>
      {hint ? <p className="relative mt-2 text-xs text-ink-subtle">{hint}</p> : null}
    </div>
  );
  return href ? (
    <Link
      href={href}
      className="block rounded-xl focus-visible:ring-[3px] focus-visible:ring-primary/30 focus-visible:outline-none"
    >
      {body}
    </Link>
  ) : (
    body
  );
}
