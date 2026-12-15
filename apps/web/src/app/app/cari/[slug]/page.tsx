import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { TRPCClientError } from "@trpc/client";
import { UmkmProfileView } from "@/components/koneksa/UmkmProfileView";
import { OrgTypeGate } from "@/lib/me";
import { createServerTrpcClient } from "@/lib/trpc/server";
import { ProposalCta } from "./ProposalCta";

export const metadata: Metadata = { title: "Profil UMKM" };

/** Profil UMKM di dalam panel Mitra: melihat profil & mengirim proposal tanpa keluar dari /app. */
export default async function MitraUmkmDetailPage({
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
    <OrgTypeGate type="mitra">
      <UmkmProfileView
        org={org}
        cta={
          <ProposalCta
            receiver={{ id: org.id, name: org.name }}
            needs={org.needs.map((n) => ({
              id: n.id,
              type: n.type,
              title: n.title,
              region: n.region,
              volume: n.volume,
            }))}
          />
        }
        crumbs={[
          { label: "Dashboard", href: "/app" },
          { label: "Cari UMKM", href: "/app/cari" },
          { label: org.name },
        ]}
      />
    </OrgTypeGate>
  );
}
