import type { Metadata } from "next";
import { DirectoryView } from "@/modules/organization/DirectoryView";
import { PageHeader } from "@/components/koneksa/PageHeader";

export const metadata: Metadata = { title: "Direktori UMKM" };

/** Direktori UMKM di dalam area Pemda (read-only) agar sidebar & navigasi tetap di /pemda. */
export default async function PemdaDirectoryPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  return (
    <>
      <PageHeader
        title="Direktori UMKM"
        description="Telusuri UMKM yang sudah dipublikasikan berdasarkan kebutuhan kerja sama, kategori, dan lokasi."
        crumbs={[{ label: "Monitoring", href: "/pemda" }, { label: "Direktori UMKM" }]}
      />
      <DirectoryView
        searchParams={await searchParams}
        basePath="/pemda/direktori"
        detailBasePath="/pemda/direktori"
      />
    </>
  );
}
