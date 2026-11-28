import { initials } from "@/lib/format";
import { cn } from "@/lib/utils";

const palettes = [
  "bg-lightprimary text-primary",
  "bg-lightsecondary text-secondary",
  "bg-lightsuccess text-success-emphasis",
  "bg-lightwarning text-warning-emphasis",
  "bg-lighterror text-error-emphasis",
  "bg-lightinfo text-info-emphasis",
];

function hash(s: string) {
  let h = 0;
  for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) | 0;
  return Math.abs(h);
}

/** Avatar organisasi: logo jika ada, inisial berwarna konsisten jika tidak. */
export function OrgAvatar({
  name,
  logoUrl,
  size = "md",
  className,
}: {
  name: string;
  logoUrl?: string | null;
  size?: "sm" | "md" | "lg" | "xl";
  className?: string;
}) {
  const dim = {
    sm: "size-9 text-xs",
    md: "size-11 text-sm",
    lg: "size-14 text-base",
    xl: "size-20 text-xl",
  }[size];
  if (logoUrl) {
    return (
      // eslint-disable-next-line @next/next/no-img-element -- URL logo eksternal milik pengguna
      <img
        src={logoUrl}
        alt=""
        className={cn("shrink-0 rounded-xl object-cover", dim, className)}
      />
    );
  }
  return (
    <span
      aria-hidden="true"
      className={cn(
        "flex shrink-0 items-center justify-center rounded-xl font-bold",
        dim,
        palettes[hash(name) % palettes.length],
        className
      )}
    >
      {initials(name) || "?"}
    </span>
  );
}
