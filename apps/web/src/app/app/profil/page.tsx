import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { OrgProfileForm } from "@/components/koneksa/OrgProfileForm";
import { PageHeader } from "@/components/koneksa/PageHeader";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { getMe } from "@/lib/session";
import { createServerTrpcClient } from "@/lib/trpc/server";
import { PublishCard } from "./PublishCard";

export const metadata: Metadata = { title: "Profil organisasi" };

export default async function ProfilePage() {
  const me = await getMe();
  const trpc = await createServerTrpcClient();
  const org = await trpc.organization.mine.query();
  if (!me || !org) redirect("/onboarding");
  const isUmkm = org.type === "umkm";

  return (
    <>
      <PageHeader
        title={isUmkm ? "Profil Usaha" : "Profil Organisasi"}
        crumbs={[
          { label: "Dashboard", href: "/app" },
          { label: isUmkm ? "Profil Usaha" : "Profil Organisasi" },
        ]}
      />
      <div className="grid gap-6 xl:grid-cols-[1fr_360px]">
        <Card className="order-2 xl:order-1">
          <CardHeader>
            <div>
              <CardTitle>Informasi {isUmkm ? "usaha" : "organisasi"}</CardTitle>
              <CardDescription>
                Satu akun hanya memiliki satu profil. Kontak dan alamat tidak ditampilkan ke publik.
              </CardDescription>
            </div>
          </CardHeader>
          <CardContent>
            <OrgProfileForm type={org.type} initial={org} />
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
    </>
  );
}
