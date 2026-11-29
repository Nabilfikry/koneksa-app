import type { ReactNode } from "react";
import type { Tone } from "@/lib/domain";
import { cn } from "@/lib/utils";

const toneClass: Record<Tone, string> = {
  primary: "bg-lightprimary text-primary",
  secondary: "bg-lightsecondary text-secondary",
  success: "bg-lightsuccess text-success-emphasis",
  warning: "bg-lightwarning text-warning-emphasis",
  error: "bg-lighterror text-error-emphasis",
  info: "bg-lightinfo text-info-emphasis",
  neutral: "bg-muted text-ink-muted",
};

const dotClass: Record<Tone, string> = {
  primary: "bg-primary",
  secondary: "bg-secondary",
  success: "bg-success",
  warning: "bg-warning",
  error: "bg-error",
  info: "bg-info",
  neutral: "bg-ink-subtle",
};

export function StatusBadge({
  tone = "neutral",
  dot = true,
  className,
  children,
}: {
  tone?: Tone;
  dot?: boolean;
  className?: string;
  children: ReactNode;
}) {
  return (
    <span
      className={cn(
        "inline-flex h-6 shrink-0 items-center gap-1.5 rounded-full px-2.5 text-xs font-semibold whitespace-nowrap",
        toneClass[tone],
        className
      )}
    >
      {dot ? (
        <span className={cn("size-1.5 rounded-full", dotClass[tone])} aria-hidden="true" />
      ) : null}
      {children}
    </span>
  );
}
