import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { TRPCClientError } from "@trpc/client";
import { Send } from "lucide-react";
import { SendProposalDialog } from "@/components/koneksa/SendProposalDialog";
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
  const canPropose = me?.role === "mitra" && me.org?.status === "published";

  const proposalCta = canPropose ? (
    <SendProposalDialog
      receiver={{ id: org.id, name: org.name }}
      needs={org.needs.map((n) => ({
        id: n.id,
        type: n.type,
        title: n.title,
        region: n.region,
        volume: n.volume,
      }))}
      trigger={
        <Button>
          <Send /> Kirim proposal
        </Button>
      }
    />
  ) : me?.role === "mitra" ? (
    <Button variant="outline" asChild>
      <Link href="/app/profil">Publikasikan profil untuk mengirim proposal</Link>
    </Button>
  ) : !me ? (
    <Button asChild>
      <Link href={`/login?next=/umkm/${org.slug}`}>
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
