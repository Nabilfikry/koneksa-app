import { cn } from "@/lib/utils";

/** Logo KONEKSA: dua simpul yang terhubung (UMKM ↔ Mitra), warna primer MaterialM. */
export function Logo({
  className,
  showWordmark = true,
  size = 34,
}: {
  className?: string;
  showWordmark?: boolean;
  size?: number;
}) {
  return (
    <span className={cn("inline-flex items-center gap-2.5 select-none", className)}>
      <svg width={size} height={size} viewBox="0 0 36 36" fill="none" aria-hidden="true">
        <rect width="36" height="36" rx="11" fill="var(--primary)" />
        <path
          d="M11 9.5v17M11 18l9.5-8.5M14.6 14.8 24 26.5"
          stroke="#fff"
          strokeWidth="2.6"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <circle cx="25.5" cy="10" r="3.2" fill="#fff" opacity="0.55" />
        <circle cx="25.5" cy="10" r="1.6" fill="#fff" />
      </svg>
      {showWordmark ? (
        <span className="text-xl font-bold tracking-tight text-ink">Koneksa</span>
      ) : (
        <span className="sr-only">Koneksa</span>
      )}
    </span>
  );
}
