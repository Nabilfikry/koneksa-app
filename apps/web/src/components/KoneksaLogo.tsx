import { cn } from "@/lib/utils";

interface KoneksaLogoProps {
  showWordmark?: boolean;
  size?: "sm" | "md" | "lg";
  inverted?: boolean;
  className?: string;
}

export function KoneksaLogo({
  showWordmark = true,
  size = "md",
  inverted = false,
  className,
}: KoneksaLogoProps) {
  const iconSize = size === "sm" ? "h-7 w-7" : size === "lg" ? "h-9 w-9" : "h-8 w-8";
  const textSize = size === "sm" ? "text-sm" : size === "lg" ? "text-lg" : "text-[15px]";

  return (
    <div className={cn("inline-flex items-center gap-2.5 select-none", className)}>
      <svg
        className={cn("shrink-0 transition-transform duration-150 hover:scale-105", iconSize)}
        viewBox="0 0 32 32"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        aria-hidden="true"
      >
        <rect width="32" height="32" rx="8" fill={inverted ? "#FFFFFF" : "#4F46E5"} />
        <path
          d="M10.5 9.5V22.5M10.5 16L19.5 9.5M13.5 13.8L21.5 22.5"
          stroke={inverted ? "#4F46E5" : "#FFFFFF"}
          strokeWidth="2.2"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <circle cx="21.5" cy="9.5" r="2.2" fill="#06B6D4" />
      </svg>

      {showWordmark ? (
        <div className="flex items-center gap-2 leading-none">
          <span
            className={cn(
              "font-semibold tracking-tight",
              textSize,
              inverted ? "text-white" : "text-ink"
            )}
          >
            Koneksa
          </span>
          <span
            className={cn(
              "hidden rounded-full border px-1.5 py-0.5 font-mono text-[10px] font-medium sm:inline-block",
              inverted
                ? "border-neutral-700 bg-neutral-800 text-secondary-200"
                : "border-primary-200 bg-primary-50 text-primary-700"
            )}
          >
            Bandung
          </span>
        </div>
      ) : null}
    </div>
  );
}
