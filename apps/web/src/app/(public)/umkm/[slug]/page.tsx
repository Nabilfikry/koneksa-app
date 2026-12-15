import type { Metadata } from "next";
import Link from "next/link";
import { Send } from "lucide-react";
import { Button } from "@/components/ui/button";
import { loadUmkmProfile } from "@/modules/organization/server";
import { UmkmProfileView } from "@/modules/organization/UmkmProfileView";
import { getMe } from "@/lib/session";

export const dynamic = "force-dynamic";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  try {
    const org = await loadUmkmProfile(slug);
    return { title: org.name, description: org.description.slice(0, 160) };
  } catch {
    return { title: "Profil UMKM" };
  }
}

export default async function UmkmDetailPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const [org, me] = await Promise.all([loadUmkmProfile(slug), getMe()]);
  // Proposal hanya dikirim dari panel Mitra; halaman publik cukup mengantar ke sana.
  const panelHref = `/app/cari/${org.slug}`;

  const proposalCta =
    me?.role === "mitra" ? (
      <Button asChild>
        <Link href={panelHref}>
          <Send /> Ajukan proposal di panel Mitra
        </Link>
      </Button>
    ) : !me ? (
      <Button asChild>
        <Link href={`/login?next=${panelHref}`}>
          Masuk sebagai Mitra untuk mengajukan kerja sama
        </Link>
      </Button>
    ) : null;

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6">
      <UmkmProfileView
        org={org}
        cta={proposalCta}
        crumbs={[
          { label: "Beranda", href: "/" },
          { label: "Direktori UMKM", href: "/umkm" },
          { label: org.name },
        ]}
      />
    </div>
  );
}
