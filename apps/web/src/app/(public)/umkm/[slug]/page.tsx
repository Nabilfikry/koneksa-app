import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { TRPCClientError } from "@trpc/client";
import {
  BadgeCheck,
  CalendarDays,
  Factory,
  Info,
  MapPin,
  Package,
  Send,
  Target,
} from "lucide-react";
import { EmptyState } from "@/components/koneksa/EmptyState";
import { OrgAvatar } from "@/components/koneksa/OrgAvatar";
import { PageHeader } from "@/components/koneksa/PageHeader";
import { SendProposalDialog } from "@/components/koneksa/SendProposalDialog";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { COLLAB_TYPE_LABEL } from "@/lib/domain";
import { formatDateId, formatRupiah } from "@/lib/format";
import { getMe } from "@/lib/session";
import { createServerTrpcClient } from "@/lib/trpc/server";

export const dynamic = "force-dynamic";

async function load(slug: string) {
  const trpc = await createServerTrpcClient();
  try {
    return await trpc.directory.bySlug.query({ slug });
  } catch (err) {
    if (err instanceof TRPCClientError && err.data?.code === "NOT_FOUND") notFound();
    throw err;
  }
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  try {
    const trpc = await createServerTrpcClient();
    const org = await trpc.directory.bySlug.query({ slug });
    return { title: org.name, description: org.description.slice(0, 160) };
  } catch {
    return { title: "Profil UMKM" };
  }
}

export default async function UmkmDetailPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const [org, me] = await Promise.all([load(slug), getMe()]);
  const canPropose = me?.role === "mitra" && me.org?.status === "published";

  const proposalCta = canPropose ? (
    <SendProposalDialog
      receiver={{ id: org.id, name: org.name }}
      needs={org.needs.map((n) => ({ id: n.id, type: n.type, title: n.title }))}
      trigger={
        <Button>
          <Send /> Kirim proposal
        </Button>
      }
    />
  ) : me?.role === "mitra" ? (
    <Button variant="outline" asChild>
      <Link href="/app/profil">Publikasikan profil untuk mengirim proposal</Link>
    </Button>
  ) : !me ? (
    <Button asChild>
      <Link href={`/login?next=/umkm/${org.slug}`}>
        Masuk sebagai Mitra untuk mengajukan kerja sama
      </Link>
    </Button>
  ) : null;

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6">
      <PageHeader
        title={org.name}
        crumbs={[
          { label: "Beranda", href: "/" },
          { label: "Direktori UMKM", href: "/umkm" },
          { label: org.name },
        ]}
      />

      <div className="grid gap-6 lg:grid-cols-[1fr_340px]">
        <div className="flex flex-col gap-6">
          <Card>
            <CardContent className="flex flex-col gap-5 sm:flex-row sm:items-start">
              <OrgAvatar name={org.name} logoUrl={org.logoUrl} size="xl" />
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-2">
                  <h2 className="text-2xl font-semibold text-ink">{org.name}</h2>
                  {org.verifiedAt ? (
                    <span className="inline-flex items-center gap-1 rounded-full bg-lightprimary px-2.5 py-1 text-xs font-semibold text-primary">
                      <BadgeCheck className="size-3.5" aria-hidden="true" /> Terverifikasi
                      administratif
                    </span>
                  ) : null}
                </div>
                <div className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-sm text-ink-muted">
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
                <div className="mt-5 flex flex-wrap gap-2">{proposalCta}</div>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Package className="size-5 text-primary" aria-hidden="true" /> Katalog produk
              </CardTitle>
            </CardHeader>
            <CardContent>
              {org.products.length ? (
                <ul className="grid gap-4 sm:grid-cols-2">
                  {org.products.map((p) => (
                    <li
                      key={p.id}
                      className="flex gap-3 rounded-xl border border-hairline p-3 transition hover:border-primary/40"
                    >
                      {p.imageUrl ? (
                        // eslint-disable-next-line @next/next/no-img-element -- URL gambar dari pemilik produk
                        <img
                          src={p.imageUrl}
                          alt=""
                          className="size-16 shrink-0 rounded-lg object-cover"
                        />
                      ) : (
                        <span className="flex size-16 shrink-0 items-center justify-center rounded-lg bg-lightprimary text-primary">
                          <Package className="size-6" aria-hidden="true" />
                        </span>
                      )}
                      <div className="min-w-0">
                        <p className="font-medium text-ink">{p.name}</p>
                        <p className="text-sm font-semibold text-primary">
                          {formatRupiah(p.priceIdr)}{" "}
                          <span className="font-normal text-ink-subtle">/ {p.unit}</span>
                        </p>
                        {p.description ? (
                          <p className="mt-1 line-clamp-2 text-xs text-ink-muted">
                            {p.description}
                          </p>
                        ) : null}
                      </div>
                    </li>
                  ))}
                </ul>
              ) : (
                <EmptyState
                  icon={Package}
                  title="Belum ada produk"
                  description="UMKM ini belum menambahkan produk aktif."
                />
              )}
            </CardContent>
          </Card>
        </div>

        <aside className="flex flex-col gap-6">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Target className="size-5 text-primary" aria-hidden="true" /> Kebutuhan kerja sama
              </CardTitle>
            </CardHeader>
            <CardContent className="flex flex-col gap-3">
              {org.needs.length ? (
                org.needs.map((n) => (
                  <div key={n.id} className="rounded-xl bg-canvas p-4">
                    <span className="rounded-full bg-lightprimary px-2.5 py-1 text-xs font-semibold text-primary">
                      {COLLAB_TYPE_LABEL[n.type]}
                    </span>
                    <p className="mt-2.5 font-medium text-ink">{n.title}</p>
                    <p className="mt-1 text-sm text-ink-muted">{n.description}</p>
                    <p className="mt-2 text-xs text-ink-subtle">
                      Dibuka {formatDateId(n.createdAt)}
                    </p>
                  </div>
                ))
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
          <p className="flex gap-2 rounded-xl bg-lightinfo p-4 text-xs leading-relaxed text-ink-muted">
            <Info className="size-4 shrink-0 text-info-emphasis" aria-hidden="true" />
            Badge terverifikasi menandakan pemeriksaan administratif oleh Pemda, bukan sertifikasi
            legal usaha.
          </p>
        </aside>
      </div>
    </div>
  );
}
