import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { TRPCClientError } from "@trpc/client";
import { UmkmProfileView } from "@/components/koneksa/UmkmProfileView";
import { createServerTrpcClient } from "@/lib/trpc/server";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Profil UMKM" };

/** Profil UMKM di dalam area Pemda (read-only) agar sidebar & breadcrumb tetap di /pemda. */
export default async function PemdaUmkmDetailPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const trpc = await createServerTrpcClient();
  const org = await trpc.directory.bySlug.query({ slug }).catch((err: unknown) => {
    if (err instanceof TRPCClientError && err.data?.code === "NOT_FOUND") notFound();
    throw err;
  });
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
