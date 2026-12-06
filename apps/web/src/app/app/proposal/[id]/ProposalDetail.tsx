"use client";

import Link from "next/link";
import { useQuery } from "@tanstack/react-query";
import {
  AlertTriangle,
  ArrowRight,
  FileText,
  Handshake,
  MessageSquareQuote,
  Store,
} from "lucide-react";
import { EmptyState } from "@/components/koneksa/EmptyState";
import { OrgAvatar } from "@/components/koneksa/OrgAvatar";
import { PageHeader } from "@/components/koneksa/PageHeader";
import { PageSkeleton } from "@/components/koneksa/PageSkeleton";
import { ProposalActions } from "@/components/koneksa/ProposalActions";
import { StatusBadge } from "@/components/koneksa/StatusBadge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { COLLAB_TYPE_LABEL, PROPOSAL_TONE, proposalLabel } from "@/lib/domain";
import { formatDateId, formatDateTime } from "@/lib/format";
import { useProposalSummary } from "@/lib/query-cache";
import { useTRPC } from "@/lib/trpc/client";
import { CounterpartProfile } from "./CounterpartProfile";

/**
 * Detail proposal dirender di client: data dari daftar proposal (bila sudah di-cache)
 * langsung ditampilkan sebagai placeholder, lalu diperbarui oleh `proposal.get`.
 */
export function ProposalDetail({ id }: { id: string }) {
  const trpc = useTRPC();
  const summary = useProposalSummary(id);
  const q = useQuery({
    ...trpc.proposal.get.queryOptions({ id }),
    placeholderData: summary ? { ...summary, partnershipId: null, counterpart: null } : undefined,
    retry: false,
  });

  if (q.isLoading) return <PageSkeleton variant="detail" />;
  if (!q.data) {
    return (
      <EmptyState
        icon={AlertTriangle}
        title="Proposal tidak ditemukan"
        description="Proposal ini tidak ada atau Anda bukan pengirim maupun penerimanya."
        action={
          <Button variant="soft" asChild>
            <Link href="/app/proposal">Kembali ke daftar proposal</Link>
          </Button>
        }
      />
    );
  }
  const p = q.data;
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
        <Tabs defaultValue="proposal" className="min-w-0 gap-4">
          <TabsList className="w-full justify-start sm:w-auto">
            <TabsTrigger value="proposal">
              <FileText /> Proposal
            </TabsTrigger>
            <TabsTrigger value="profil" className="min-w-0">
              <Store />
              <span className="truncate">Profil {counterpart?.name ?? "pihak lain"}</span>
            </TabsTrigger>
          </TabsList>
          <TabsContent value="proposal">
            <Card>
              <CardHeader>
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <StatusBadge tone={PROPOSAL_TONE[p.status]}>
                      {proposalLabel(p.status)}
                    </StatusBadge>
                    <span className="rounded-full bg-lightprimary px-2.5 py-1 text-xs font-semibold text-primary">
                      {COLLAB_TYPE_LABEL[p.type]}
                    </span>
                  </div>
                  <CardTitle className="mt-3 text-xl">{p.title}</CardTitle>
                  <p className="mt-1 text-sm text-ink-muted">
                    Dikirim {formatDateTime(p.createdAt)}
                  </p>
                </div>
              </CardHeader>
              <CardContent className="flex flex-col gap-5">
                {p.needTitle ? (
                  <p className="rounded-xl bg-canvas px-4 py-3 text-sm text-ink-muted">
                    Terkait kebutuhan: <span className="font-semibold text-ink">{p.needTitle}</span>
                  </p>
                ) : null}
                {p.region || p.volume || p.pricingTerms || p.durationMonths || p.targetStart ? (
                  <dl className="grid gap-3 sm:grid-cols-2">
                    {p.region ? <Term label="Wilayah" value={p.region} /> : null}
                    {p.volume ? <Term label="Volume / target" value={p.volume} /> : null}
                    {p.pricingTerms ? (
                      <Term label="Skema harga / margin" value={p.pricingTerms} wide />
                    ) : null}
                    {p.durationMonths ? (
                      <Term label="Durasi" value={`${p.durationMonths} bulan`} />
                    ) : null}
                    {p.targetStart ? (
                      <Term label="Target mulai" value={formatDateId(p.targetStart)} />
                    ) : null}
                  </dl>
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
          </TabsContent>
          <TabsContent value="profil">
            {p.counterpart ? (
              <CounterpartProfile org={p.counterpart} />
            ) : q.isPlaceholderData ? (
              <div className="flex flex-col gap-4">
                <Skeleton className="h-40 rounded-xl" />
                <Skeleton className="h-24 rounded-xl" />
                <Skeleton className="h-56 rounded-xl" />
              </div>
            ) : (
              <EmptyState
                icon={Store}
                title="Profil tidak tersedia"
                description="Organisasi ini sudah tidak dapat ditampilkan."
              />
            )}
          </TabsContent>
        </Tabs>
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

function Term({ label, value, wide }: { label: string; value: string; wide?: boolean }) {
  return (
    <div className={`rounded-xl bg-canvas p-3.5 ${wide ? "sm:col-span-2" : ""}`}>
      <dt className="text-xs font-semibold text-ink-subtle">{label}</dt>
      <dd className="mt-0.5 text-sm text-ink">{value}</dd>
    </div>
  );
}
