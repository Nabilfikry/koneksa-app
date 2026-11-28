import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { Inbox, type LucideIcon } from "lucide-react";

interface EmptyStateProps {
  title: string;
  description: string;
  actionLabel?: string;
  onAction?: () => void;
  icon?: LucideIcon;
  className?: string;
}

export function EmptyState({
  title,
  description,
  actionLabel,
  onAction,
  icon: IconComp = Inbox,
  className,
}: EmptyStateProps) {
  return (
    <div
      className={cn(
        "flex flex-col items-center justify-center rounded-2xl border border-dashed border-neutral-300 bg-canvas/60 px-6 py-10 text-center",
        className
      )}
    >
      <div
        className="mb-3 flex h-11 w-11 items-center justify-center rounded-full border border-hairline bg-white text-ink-muted shadow-xs"
        aria-hidden="true"
      >
        <IconComp className="h-5 w-5" />
      </div>
      <p className="text-sm font-semibold text-ink">{title}</p>
      <p className="mt-1 max-w-sm text-xs leading-relaxed text-ink-muted">{description}</p>
      {actionLabel && onAction ? (
        <Button
          size="sm"
          variant="outline"
          className="mt-4 rounded-full border-hairline bg-white text-xs font-medium text-ink hover:border-primary-300 hover:bg-primary-50 hover:text-primary-700"
          onClick={onAction}
        >
          {actionLabel}
        </Button>
      ) : null}
    </div>
  );
}
