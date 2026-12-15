import type { Metadata } from "next";
import { loadUmkmProfile } from "@/modules/organization/server";
import { UmkmProfileView } from "@/modules/organization/UmkmProfileView";
import { OrgTypeGate } from "@/lib/me";
import { ProposalCta } from "@/modules/proposal/ProposalCta";

export const metadata: Metadata = { title: "Profil UMKM" };

/** Profil UMKM di dalam panel Mitra: melihat profil & mengirim proposal tanpa keluar dari /app. */
export default async function MitraUmkmDetailPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const org = await loadUmkmProfile(slug);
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
