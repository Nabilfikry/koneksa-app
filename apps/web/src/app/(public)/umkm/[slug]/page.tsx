import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { TRPCClientError } from "@trpc/client";
import { Send } from "lucide-react";
import { Button } from "@/components/ui/button";
import { UmkmProfileView } from "@/components/koneksa/UmkmProfileView";
import { getMe } from "@/lib/session";
import { createServerTrpcClient } from "@/lib/trpc/server";

export const dynamic = "force-dynamic";

async function load(slug: string) {
  const trpc = await createServerTrpcClient();
  try {
    return await trpc.directory.bySlug.query({ slug });
  } catch (err) {
    if (err instanceof TRPCClientError && err.data?.code === "NOT_FOUND") notFound();
    throw err;
  }
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  try {
    const trpc = await createServerTrpcClient();
    const org = await trpc.directory.bySlug.query({ slug });
    return { title: org.name, description: org.description.slice(0, 160) };
  } catch {
    return { title: "Profil UMKM" };
  }
}

export default async function UmkmDetailPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const [org, me] = await Promise.all([load(slug), getMe()]);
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
