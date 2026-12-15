import type { Metadata } from "next";
import { loadUmkmProfile } from "@/modules/organization/server";
import { UmkmProfileView } from "@/modules/organization/UmkmProfileView";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Profil UMKM" };

/** Profil UMKM di dalam area Pemda (read-only) agar sidebar & breadcrumb tetap di /pemda. */
export default async function PemdaUmkmDetailPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const org = await loadUmkmProfile(slug);
  return (
    <UmkmProfileView
      org={org}
      crumbs={[
        { label: "Monitoring", href: "/pemda" },
        { label: "Direktori UMKM", href: "/pemda/direktori" },
        { label: org.name },
      ]}
    />
  );
}
