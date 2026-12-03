import Link from "next/link";
import type { ReactNode } from "react";
import { BadgeCheck, MapPin, Package } from "lucide-react";
import { OrgAvatar } from "@/components/koneksa/OrgAvatar";
import { COLLAB_TYPE_LABEL, type CollabType } from "@/lib/domain";
import { initials } from "@/lib/format";
import { cn } from "@/lib/utils";

export interface UmkmCardData {
  name: string;
  slug: string;
  category: string;
  city: string;
  description: string;
  logoUrl: string | null;
  verifiedAt: Date | string | null;
  openNeedTypes: CollabType[];
  productCount: number;
  coverUrl?: string | null;
}

const COVER_TONES = [
  "from-lightprimary to-lightinfo text-primary",
  "from-lightsecondary to-lightprimary text-secondary",
  "from-lightsuccess to-lightinfo text-success-emphasis",
  "from-lightwarning to-lightsecondary text-warning-emphasis",
];

function coverTone(name: string) {
  let h = 0;
  for (let i = 0; i < name.length; i++) h = (h * 31 + name.charCodeAt(i)) | 0;
  return COVER_TONES[Math.abs(h) % COVER_TONES.length];
}

/** Banner foto kartu: foto produk/logo bila ada, jika tidak gradien berinisial. */
function CardCover({ umkm }: { umkm: UmkmCardData }) {
  const src = umkm.coverUrl ?? umkm.logoUrl;
  return (
    <div className="relative aspect-[16/9] overflow-hidden bg-muted">
      {src ? (
        // eslint-disable-next-line @next/next/no-img-element -- URL gambar eksternal milik pengguna
        <img
          src={src}
          alt=""
          loading="lazy"
          className="size-full object-cover transition-transform duration-500 group-hover:scale-105 motion-reduce:transition-none"
        />
      ) : (
        <div
          aria-hidden="true"
          className={cn(
            "flex size-full items-center justify-center bg-gradient-to-br text-5xl font-bold tracking-tight",
            coverTone(umkm.name)
          )}
        >
          <span className="opacity-40">{initials(umkm.name) || "?"}</span>
        </div>
      )}
    </div>
  );
}

/** Kartu UMKM di direktori: identitas, lokasi, badge verifikasi, dan kebutuhan terbuka. */
export function UmkmCard({
  umkm,
  href,
  footer,
  className,
}: {
  umkm: UmkmCardData;
  href: string;
  footer?: ReactNode;
  className?: string;
}) {
  return (
    <article
      className={cn(
        "group relative flex h-full min-w-0 flex-col overflow-hidden rounded-xl bg-card shadow-card transition-all duration-200 hover:-translate-y-1 hover:shadow-raised dark:border dark:border-hairline",
        className
      )}
    >
      <CardCover umkm={umkm} />
      <div className="flex flex-1 flex-col p-5">
        <div className="flex items-start gap-3.5">
          <OrgAvatar name={umkm.name} logoUrl={umkm.logoUrl} />
          <div className="min-w-0 flex-1">
            <h3 className="flex items-center gap-1.5 font-semibold text-ink">
              <Link
                href={href}
                className="truncate transition group-hover:text-primary after:absolute after:inset-0 after:rounded-xl focus-visible:outline-none"
              >
                {umkm.name}
              </Link>
              {umkm.verifiedAt ? (
                <BadgeCheck
                  className="size-4.5 shrink-0 text-primary"
                  aria-label="Terverifikasi administratif"
                />
              ) : null}
            </h3>
            <p className="mt-0.5 flex items-center gap-1 text-sm text-ink-muted">
              <MapPin className="size-3.5" aria-hidden="true" /> {umkm.city}
            </p>
          </div>
          <span className="shrink-0 rounded-full bg-muted px-2.5 py-1 text-xs font-medium text-ink-muted">
            {umkm.category}
          </span>
        </div>
        <p className="mt-4 line-clamp-2 text-sm leading-relaxed text-ink-muted">
          {umkm.description}
        </p>
        <div className="mt-4 flex flex-wrap gap-1.5">
          {umkm.openNeedTypes.length ? (
            umkm.openNeedTypes.map((t) => (
              <span
                key={t}
                className="rounded-full bg-lightprimary px-2.5 py-1 text-xs font-semibold text-brand-ink"
              >
                Butuh {COLLAB_TYPE_LABEL[t].toLowerCase()}
              </span>
            ))
          ) : (
            <span className="text-xs text-ink-subtle">Belum ada kebutuhan terbuka</span>
          )}
        </div>
        <div className="mt-auto flex items-center justify-between gap-3 pt-5 text-xs text-ink-subtle">
          <span className="inline-flex items-center gap-1">
            <Package className="size-3.5" aria-hidden="true" /> {umkm.productCount} produk aktif
          </span>
          {footer ? <div className="relative z-10">{footer}</div> : null}
        </div>
      </div>
    </article>
  );
}
