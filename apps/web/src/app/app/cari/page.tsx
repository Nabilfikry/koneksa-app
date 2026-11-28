import type { Metadata } from "next";
import { DirectoryView } from "@/components/koneksa/DirectoryView";
import { PageHeader } from "@/components/koneksa/PageHeader";
import { requireOrgType } from "@/lib/org";

export const metadata: Metadata = { title: "Cari UMKM" };

/** Mitra mencari UMKM berdasarkan kebutuhan (FR-23.2); kirim proposal dari halaman detail. */
export default async function FindUmkmPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  await requireOrgType("mitra");
  return (
    <>
      <PageHeader
        title="Cari UMKM"
        description="Filter berdasarkan jenis kebutuhan yang dipublikasikan UMKM, lalu buka profil untuk mengirim proposal."
        crumbs={[{ label: "Dashboard", href: "/app" }, { label: "Cari UMKM" }]}
      />
      <DirectoryView searchParams={await searchParams} basePath="/app/cari" />
    </>
  );
}
