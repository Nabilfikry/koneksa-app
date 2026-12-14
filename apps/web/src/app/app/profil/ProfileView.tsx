"use client";

import { OrgProfileForm } from "@/components/koneksa/OrgProfileForm";
import { PageHeader } from "@/components/koneksa/PageHeader";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { useMe, useMyOrg } from "@/lib/me";
import { useTRPC } from "@/lib/trpc/client";
import { PublishCard } from "./PublishCard";
import { useHydratedQuery } from "@/lib/hydration";

export function ProfileView() {
  const trpc = useTRPC();
  const me = useMe();
  const isUmkm = useMyOrg().type === "umkm";
  const q = useHydratedQuery(trpc.organization.mine.queryOptions());
  const org = q.data;
  const label = isUmkm ? "Profil Usaha" : "Profil Organisasi";

  return (
    <>
      <PageHeader title={label} crumbs={[{ label: "Dashboard", href: "/app" }, { label }]} />
      {!org ? (
        <div className="grid gap-6 xl:grid-cols-[1fr_360px]">
          <Skeleton className="order-2 h-[640px] rounded-xl xl:order-1" />
          <Skeleton className="order-1 h-72 rounded-xl xl:order-2" />
        </div>
      ) : (
        <div className="grid gap-6 xl:grid-cols-[1fr_360px]">
          <Card className="order-2 xl:order-1">
            <CardHeader>
              <div>
                <CardTitle>Informasi {isUmkm ? "usaha" : "organisasi"}</CardTitle>
                <CardDescription>
                  Satu akun hanya memiliki satu profil. Kontak dan alamat tidak ditampilkan ke
                  publik.
                </CardDescription>
              </div>
            </CardHeader>
            <CardContent>
              {/* key: form diinisialisasi ulang bila profil di-cache berganti versi */}
              <OrgProfileForm key={String(org.updatedAt)} type={org.type} initial={org} />
            </CardContent>
          </Card>
          <div className="order-1 xl:order-2">
            <PublishCard
              type={org.type}
              status={org.status}
              slug={org.slug}
              emailVerified={me.emailVerified}
              descriptionOk={org.description.length >= 20}
              verifiedAt={org.verifiedAt}
            />
          </div>
        </div>
      )}
    </>
  );
}
