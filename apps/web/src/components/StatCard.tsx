import { Card } from "@/components/ui/card";
import { cn } from "@/lib/utils";
import {
  AlertCircle,
  AlertTriangle,
  Bell,
  LayoutGrid,
  ShoppingBag,
  TrendingUp,
  type LucideIcon,
} from "lucide-react";

export type StatTone = "primary" | "secondary" | "success" | "warning" | "danger" | "info";

interface StatCardProps {
  label: string;
  value: string;
  delta?: string;
  badge?: string;
  tone?: StatTone;
  icon?: LucideIcon;
  className?: string;
}

const toneMap: Record<
  StatTone,
  { iconBg: string; pill: string; defaultBadge: string; defaultIcon: LucideIcon }
> = {
  primary: {
    iconBg: "border-primary-100 bg-primary-50 text-primary-600",
    pill: "bg-primary-50 text-primary-700",
    defaultBadge: "Aktif",
    defaultIcon: ShoppingBag,
  },
  secondary: {
    iconBg: "border-secondary-100 bg-secondary-50 text-secondary-600",
    pill: "bg-secondary-50 text-secondary-700",
    defaultBadge: "Stabil",
    defaultIcon: LayoutGrid,
  },
  success: {
    iconBg: "border-success/20 bg-success-light text-success-dark",
    pill: "bg-success-light text-success-dark",
    defaultBadge: "↑ Positif",
    defaultIcon: TrendingUp,
  },
  warning: {
    iconBg: "border-warning/25 bg-warning-light text-warning-dark",
    pill: "bg-warning-light text-warning-dark",
    defaultBadge: "Perhatian",
    defaultIcon: AlertTriangle,
  },
  danger: {
    iconBg: "border-danger/20 bg-danger-light text-danger-dark",
    pill: "bg-danger-light text-danger-dark",
    defaultBadge: "Prioritas",
    defaultIcon: AlertCircle,
  },
  info: {
    iconBg: "border-info/20 bg-info-light text-info-dark",
    pill: "bg-info-light text-info-dark",
    defaultBadge: "Baru",
    defaultIcon: Bell,
  },
};

export function StatCard({
  label,
  value,
  delta,
  badge,
  tone = "primary",
  icon,
  className,
}: StatCardProps) {
  const active = toneMap[tone];
  const IconComp = icon ?? active.defaultIcon;

  return (
    <Card
      className={cn(
        "gap-3 rounded-2xl border-hairline bg-white p-5 shadow-xs transition duration-150 hover:-translate-y-0.5 hover:border-neutral-300 hover:shadow-paas",
        className
      )}
    >
      <div className="flex items-start justify-between gap-3">
        <p className="text-[13px] font-medium text-ink-secondary">{label}</p>
        <span
          className={cn(
            "flex h-8 w-8 shrink-0 items-center justify-center rounded-full border",
            active.iconBg
          )}
          aria-hidden="true"
        >
          <IconComp className="h-4 w-4" />
        </span>
      </div>

      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <p className="text-2xl font-bold tracking-tight text-ink">{value}</p>
        <span
          className={cn(
            "inline-flex items-center rounded-full px-2.5 py-0.5 text-[11px] font-semibold",
            active.pill
          )}
        >
          {badge || active.defaultBadge}
        </span>
      </div>

      {delta ? <p className="text-xs text-ink-muted">{delta}</p> : null}
    </Card>
  );
}
