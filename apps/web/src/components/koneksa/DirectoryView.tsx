import Link from "next/link";
import { SearchX } from "lucide-react";
import { DirectoryFilters } from "@/components/koneksa/DirectoryFilters";
import { EmptyState } from "@/components/koneksa/EmptyState";
import { UmkmCard } from "@/components/koneksa/UmkmCard";
import { Button } from "@/components/ui/button";
import { CATEGORIES, COLLAB_TYPES, type Category, type CollabType } from "@/lib/domain";
import { createServerTrpcClient } from "@/lib/trpc/server";

export type DirectorySearchParams = Record<string, string | string[] | undefined>;

const one = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v);

/** Hasil direktori UMKM (server-rendered). Dipakai halaman publik & "Cari UMKM" Mitra. */
export async function DirectoryView({
  searchParams,
  basePath,
  detailBasePath = "/umkm",
}: {
  searchParams: DirectorySearchParams;
  basePath: string;
  /** Awalan tautan profil UMKM; area Pemda & Mitra memakai profil di dalam shell-nya. */
  detailBasePath?: string;
}) {
  const q = one(searchParams.q)?.slice(0, 100);
  const category = one(searchParams.category);
  const needType = one(searchParams.needType);
  const city = one(searchParams.city);
  const page = Math.max(1, Number(one(searchParams.page)) || 1);

  const trpc = await createServerTrpcClient();
  const [facets, result] = await Promise.all([
    trpc.directory.facets.query(),
    trpc.directory.search.query({
      q: q || undefined,
      category: CATEGORIES.includes(category as Category) ? (category as Category) : undefined,
      needType: COLLAB_TYPES.includes(needType as CollabType)
        ? (needType as CollabType)
        : undefined,
      city: city || undefined,
      verifiedOnly: one(searchParams.verified) === "1" || undefined,
      page,
      pageSize: 12,
    }),
  ]);
  const totalPages = Math.max(1, Math.ceil(result.total / result.pageSize));
  const pageHref = (p: number) => {
    const sp = new URLSearchParams();
    for (const [k, v] of Object.entries(searchParams)) {
      const val = one(v);
      if (val && k !== "page") sp.set(k, val);
    }
    if (p > 1) sp.set("page", String(p));
    const s = sp.toString();
    return s ? `${basePath}?${s}` : basePath;
  };

  return (
    <div className="flex flex-col gap-6">
      <DirectoryFilters categories={facets.categories} cities={facets.cities} />
      <p className="text-sm text-ink-muted" aria-live="polite">
        Menampilkan <span className="font-semibold text-ink">{result.items.length}</span> dari{" "}
        <span className="font-semibold text-ink">{result.total}</span> UMKM
      </p>
      {result.items.length ? (
        <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-3">
          {result.items.map((u) => (
            <UmkmCard key={u.id} umkm={u} href={`${detailBasePath}/${u.slug}`} />
          ))}
        </div>
      ) : (
        <EmptyState
          icon={SearchX}
          title="Tidak ada UMKM yang cocok"
          description="Coba kata kunci lain atau hapus beberapa filter. Hanya profil yang sudah dipublikasikan pemiliknya yang tampil di sini."
          action={
            <Button variant="outline" asChild>
              <Link href={basePath}>Reset pencarian</Link>
            </Button>
          }
        />
      )}
      {totalPages > 1 ? (
        <nav aria-label="Halaman" className="flex items-center justify-center gap-2">
          <Button variant="outline" size="sm" asChild disabled={page <= 1}>
            <Link
              href={pageHref(page - 1)}
              aria-disabled={page <= 1}
              className={page <= 1 ? "pointer-events-none opacity-50" : ""}
            >
              Sebelumnya
            </Link>
          </Button>
          <span className="text-sm text-ink-muted">
            {page} / {totalPages}
          </span>
          <Button variant="outline" size="sm" asChild>
            <Link
              href={pageHref(page + 1)}
              aria-disabled={page >= totalPages}
              className={page >= totalPages ? "pointer-events-none opacity-50" : ""}
            >
              Berikutnya
            </Link>
          </Button>
        </nav>
      ) : null}
    </div>
  );
}
