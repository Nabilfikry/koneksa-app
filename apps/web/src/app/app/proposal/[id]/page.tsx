import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { TRPCClientError } from "@trpc/client";
import { ArrowRight, Handshake, MessageSquareQuote } from "lucide-react";
import { OrgAvatar } from "@/components/koneksa/OrgAvatar";
import { PageHeader } from "@/components/koneksa/PageHeader";
import { ProposalActions } from "@/components/koneksa/ProposalActions";
import { StatusBadge } from "@/components/koneksa/StatusBadge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { COLLAB_TYPE_LABEL, PROPOSAL_TONE, proposalLabel } from "@/lib/domain";
import { formatDateTime } from "@/lib/format";
import { createServerTrpcClient } from "@/lib/trpc/server";

export const metadata: Metadata = { title: "Detail proposal" };

export default async function ProposalDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const trpc = await createServerTrpcClient();
  let p;
  try {
    p = await trpc.proposal.get.query({ id });
  } catch (err) {
    if (err instanceof TRPCClientError && ["NOT_FOUND", "BAD_REQUEST"].includes(err.data?.code))
      notFound();
    throw err;
  }
  const counterpart = p.direction === "inbox" ? p.sender : p.receiver;

  return (
    <>
      <PageHeader
        title="Detail Proposal"
        crumbs={[
          { label: "Dashboard", href: "/app" },
          { label: "Proposal", href: "/app/proposal" },
          { label: p.title },
        ]}
      />
      <div className="grid gap-6 lg:grid-cols-[1fr_340px]">
        <Card>
          <CardHeader>
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <StatusBadge tone={PROPOSAL_TONE[p.status]}>{proposalLabel(p.status)}</StatusBadge>
                <span className="rounded-full bg-lightprimary px-2.5 py-1 text-xs font-semibold text-primary">
                  {COLLAB_TYPE_LABEL[p.type]}
                </span>
              </div>
              <CardTitle className="mt-3 text-xl">{p.title}</CardTitle>
              <p className="mt-1 text-sm text-ink-muted">Dikirim {formatDateTime(p.createdAt)}</p>
            </div>
          </CardHeader>
          <CardContent className="flex flex-col gap-5">
            {p.needTitle ? (
              <p className="rounded-xl bg-canvas px-4 py-3 text-sm text-ink-muted">
                Terkait kebutuhan: <span className="font-semibold text-ink">{p.needTitle}</span>
              </p>
            ) : null}
            <p className="leading-relaxed whitespace-pre-line text-ink">{p.message}</p>
            {p.responseNote ? (
              <div className="flex gap-3 rounded-xl bg-lighterror/60 p-4">
                <MessageSquareQuote className="size-5 shrink-0 text-error" aria-hidden="true" />
                <div>
                  <p className="text-sm font-semibold text-ink">Catatan penolakan</p>
                  <p className="text-sm text-ink-muted">{p.responseNote}</p>
                </div>
              </div>
            ) : null}
            <div className="flex flex-wrap gap-2 border-t border-hairline pt-5">
              <ProposalActions
                id={p.id}
                direction={p.direction}
                status={p.status}
                counterpartName={counterpart?.name ?? "pihak lain"}
                size="default"
              />
              {p.partnershipId ? (
                <Button asChild>
                  <Link href={`/app/kemitraan/${p.partnershipId}`}>
                    <Handshake /> Buka kemitraan <ArrowRight />
                  </Link>
                </Button>
              ) : null}
            </div>
          </CardContent>
        </Card>
        <aside className="flex flex-col gap-4">
          {[
            { label: "Pengirim", org: p.sender },
            { label: "Penerima", org: p.receiver },
          ].map(({ label, org }) => (
            <Card key={label}>
              <CardContent className="flex items-center gap-3">
                <OrgAvatar name={org?.name ?? "?"} logoUrl={org?.logoUrl} />
                <div className="min-w-0">
                  <p className="text-xs font-semibold text-ink-subtle uppercase">{label}</p>
                  <p className="truncate font-semibold text-ink">{org?.name}</p>
                  <p className="text-sm text-ink-muted">
                    {org?.type === "umkm" ? "UMKM" : "Mitra Industri"} · {org?.city}
                  </p>
                </div>
              </CardContent>
            </Card>
          ))}
          {p.respondedAt ? (
            <p className="text-center text-xs text-ink-subtle">
              Direspons {formatDateTime(p.respondedAt)}
            </p>
          ) : null}
        </aside>
      </div>
    </>
  );
}
