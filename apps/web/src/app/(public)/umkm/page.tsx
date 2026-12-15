import type { Metadata } from "next";
import { DirectoryView } from "@/modules/organization/DirectoryView";
import { PageHeader } from "@/components/koneksa/PageHeader";

export const metadata: Metadata = { title: "Direktori UMKM" };
export const dynamic = "force-dynamic";

export default async function DirectoryPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6">
      <PageHeader
        title="Direktori UMKM"
        description="Temukan UMKM berdasarkan kebutuhan kerja sama, kategori, dan lokasi. Data transaksi dan proposal tidak pernah ditampilkan di sini."
        crumbs={[{ label: "Beranda", href: "/" }, { label: "Direktori UMKM" }]}
      />
      <DirectoryView searchParams={await searchParams} basePath="/umkm" />
    </div>
  );
}
