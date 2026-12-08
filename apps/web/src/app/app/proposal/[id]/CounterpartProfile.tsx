import {
  BadgeCheck,
  Briefcase,
  CalendarDays,
  CheckCircle2,
  Factory,
  Handshake,
  Info,
  MapPin,
  Package,
  Target,
} from "lucide-react";
import { NeedFacts, ProductFacts } from "@/components/koneksa/TradeDetails";
import { OrgAvatar } from "@/components/koneksa/OrgAvatar";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { COLLAB_TYPE_LABEL, PARTNER_KIND_LABEL } from "@/lib/domain";
import { formatDateId, formatRupiah } from "@/lib/format";
import type { ProposalDetailData } from "@/lib/query-cache";
import { cn } from "@/lib/utils";

export type Counterpart = NonNullable<ProposalDetailData["counterpart"]>;

/** Profil pihak lawan proposal: data publik (tanpa kontak) + rekam jejak kemitraan. */
export function CounterpartProfile({ org }: { org: Counterpart }) {
  const isUmkm = org.type === "umkm";
  const stats = [
    { label: "Kemitraan aktif", value: org.partnerships.active, icon: Handshake },
    { label: "Kemitraan selesai", value: org.partnerships.completed, icon: CheckCircle2 },
    ...(isUmkm
      ? [
          { label: "Produk aktif", value: org.products.length, icon: Package },
          { label: "Kebutuhan terbuka", value: org.needs.length, icon: Target },
        ]
      : [{ label: "Bentuk dukungan", value: org.supportTypes.length, icon: Briefcase }]),
  ];

  return (
    <div className="flex flex-col gap-6">
      <Card>
        <CardContent className="flex flex-col gap-5 sm:flex-row">
          <OrgAvatar name={org.name} logoUrl={org.logoUrl} size="xl" />
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="text-xl font-semibold text-ink">{org.name}</h2>
              {org.verifiedAt ? (
                <span className="inline-flex items-center gap-1 rounded-full bg-lightprimary px-2.5 py-1 text-xs font-semibold text-primary">
                  <BadgeCheck className="size-3.5" aria-hidden="true" /> Terverifikasi administratif
                </span>
              ) : null}
            </div>
            <div className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-sm text-ink-muted">
              <span className="font-medium text-ink">{isUmkm ? "UMKM" : "Mitra Industri"}</span>
              {org.partnerKind ? <span>{PARTNER_KIND_LABEL[org.partnerKind]}</span> : null}
              <span className="inline-flex items-center gap-1">
                <MapPin className="size-4" aria-hidden="true" /> {org.city}
              </span>
              <span>{org.category}</span>
              {org.foundedYear ? (
                <span className="inline-flex items-center gap-1">
                  <CalendarDays className="size-4" aria-hidden="true" /> Sejak {org.foundedYear}
                </span>
              ) : null}
            </div>
            <p className="mt-4 leading-relaxed whitespace-pre-line text-ink-muted">
              {org.description}
            </p>
          </div>
        </CardContent>
      </Card>

      <ul className={cn("grid grid-cols-2 gap-3", isUmkm ? "lg:grid-cols-4" : "lg:grid-cols-3")}>
        {stats.map((s) => (
          <li
            key={s.label}
            className="rounded-xl bg-card p-4 shadow-card dark:border dark:border-hairline"
          >
            <s.icon className="size-5 text-primary" aria-hidden="true" />
            <p className="mt-2 text-2xl font-semibold text-ink">{s.value}</p>
            <p className="text-xs text-ink-muted">{s.label}</p>
          </li>
        ))}
      </ul>

      {!isUmkm ? (
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Briefcase className="size-5 text-primary" aria-hidden="true" /> Dukungan yang
              ditawarkan
            </CardTitle>
          </CardHeader>
          <CardContent className="flex flex-col gap-3">
            <div className="flex flex-wrap gap-1.5">
              {org.supportTypes.length ? (
                org.supportTypes.map((t) => (
                  <span
                    key={t}
                    className="rounded-full bg-lightprimary px-2.5 py-1 text-xs font-semibold text-brand-ink"
                  >
                    {COLLAB_TYPE_LABEL[t]}
                  </span>
                ))
              ) : (
                <span className="text-sm text-ink-muted">Belum mencantumkan jenis dukungan.</span>
              )}
            </div>
            {org.supportOffered ? (
              <p className="rounded-xl bg-canvas p-4 text-sm leading-relaxed whitespace-pre-line text-ink">
                {org.supportOffered}
              </p>
            ) : null}
          </CardContent>
        </Card>
      ) : (
        <>
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Package className="size-5 text-primary" aria-hidden="true" /> Katalog produk
              </CardTitle>
            </CardHeader>
            <CardContent>
              {org.products.length ? (
                <ul className="grid gap-3 sm:grid-cols-2">
                  {org.products.map((p) => (
                    <li key={p.id} className="flex gap-3 rounded-xl border border-hairline p-3">
                      {p.imageUrl ? (
                        // eslint-disable-next-line @next/next/no-img-element -- URL gambar dari pemilik produk
                        <img
                          src={p.imageUrl}
                          alt=""
                          className="size-14 shrink-0 rounded-lg object-cover"
                        />
                      ) : (
                        <span className="flex size-14 shrink-0 items-center justify-center rounded-lg bg-lightprimary text-primary">
                          <Package className="size-5" aria-hidden="true" />
                        </span>
                      )}
                      <div className="min-w-0">
                        <p className="truncate font-medium text-ink">{p.name}</p>
                        <p className="text-sm font-semibold text-primary">
                          {formatRupiah(p.priceIdr)}{" "}
                          <span className="font-normal text-ink-subtle">/ {p.unit}</span>
                        </p>
                        {p.description ? (
                          <p className="mt-1 line-clamp-2 text-xs text-ink-muted">
                            {p.description}
                          </p>
                        ) : null}
                        <ProductFacts p={p} />
                      </div>
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="text-sm text-ink-muted">Belum ada produk aktif.</p>
              )}
            </CardContent>
          </Card>
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Target className="size-5 text-primary" aria-hidden="true" /> Kebutuhan kerja sama
              </CardTitle>
            </CardHeader>
            <CardContent>
              {org.needs.length ? (
                <ul className="grid gap-3 sm:grid-cols-2">
                  {org.needs.map((n) => (
                    <li key={n.id} className="rounded-xl bg-canvas p-4">
                      <span className="rounded-full bg-lightprimary px-2.5 py-1 text-xs font-semibold text-primary">
                        {COLLAB_TYPE_LABEL[n.type]}
                      </span>
                      <p className="mt-2.5 font-medium text-ink">{n.title}</p>
                      <p className="mt-1 line-clamp-3 text-sm text-ink-muted">{n.description}</p>
                      <NeedFacts n={n} />
                      <p className="mt-2 text-xs text-ink-subtle">
                        Dibuka {formatDateId(n.createdAt)}
                      </p>
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="text-sm text-ink-muted">Tidak ada kebutuhan terbuka saat ini.</p>
              )}
            </CardContent>
          </Card>
          {org.productionCapacity ? (
            <Card>
              <CardContent className="flex items-center gap-3">
                <span className="flex size-11 items-center justify-center rounded-full bg-lightsuccess text-success-emphasis">
                  <Factory className="size-5" aria-hidden="true" />
                </span>
                <div>
                  <p className="text-xs text-ink-muted">Kapasitas produksi</p>
                  <p className="font-semibold text-ink">{org.productionCapacity}</p>
                </div>
              </CardContent>
            </Card>
          ) : null}
        </>
      )}

      <p className="flex gap-2 rounded-xl bg-lightinfo p-4 text-xs leading-relaxed text-ink-muted">
        <Info className="size-4 shrink-0 text-info-emphasis" aria-hidden="true" />
        Kontak dan alamat lengkap tidak ditampilkan di profil. Badge terverifikasi menandakan
        pemeriksaan administratif oleh Pemda, bukan sertifikasi legal usaha.
      </p>
    </div>
  );
}
