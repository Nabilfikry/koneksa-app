import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";
import type { ReactNode } from "react";

export type StatusTone =
  "primary" | "secondary" | "success" | "warning" | "danger" | "info" | "neutral";

interface StatusBadgeProps {
  tone?: StatusTone;
  size?: "sm" | "md";
  dot?: boolean;
  className?: string;
  children?: ReactNode;
}

const toneMap: Record<StatusTone, { badge: string; dot: string }> = {
  primary: {
    badge: "border-primary-200 bg-primary-50 text-primary-700",
    dot: "bg-primary-600",
  },
  secondary: {
    badge: "border-secondary-200 bg-secondary-50 text-secondary-700",
    dot: "bg-secondary-500",
  },
  success: {
    badge: "border-success/25 bg-success-light text-success-dark",
    dot: "bg-success",
  },
  warning: {
    badge: "border-warning/30 bg-warning-light text-warning-dark",
    dot: "bg-warning",
  },
  danger: {
    badge: "border-danger/25 bg-danger-light text-danger-dark",
    dot: "bg-danger",
  },
  info: {
    badge: "border-info/25 bg-info-light text-info-dark",
    dot: "bg-accent-500",
  },
  neutral: {
    badge: "border-hairline bg-neutral-100 text-ink-secondary",
    dot: "bg-ink-muted",
  },
};

export function StatusBadge({
  tone = "neutral",
  size = "sm",
  dot = false,
  className,
  children,
}: StatusBadgeProps) {
  const activeTone = toneMap[tone] ?? toneMap.neutral;

  return (
    <Badge
      variant="outline"
      className={cn(
        "inline-flex items-center gap-1.5 rounded-full leading-tight font-medium",
        size === "md" ? "h-6 px-2.5 py-0.5 text-xs" : "h-5 px-2 py-0.5 text-[11px]",
        activeTone.badge,
        className
      )}
    >
      {dot ? (
        <span
          className={cn("h-1.5 w-1.5 shrink-0 rounded-full", activeTone.dot)}
          aria-hidden="true"
        />
      ) : null}
      {children}
    </Badge>
  );
}
