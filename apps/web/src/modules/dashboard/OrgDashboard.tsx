"use client";

import Link from "next/link";
import {
  ArrowRight,
  CheckCircle2,
  ClipboardCheck,
  Clock4,
  FileSignature,
  FileText,
  Handshake,
  Inbox,
  PenLine,
  Search,
  Target,
  TrendingUp,
} from "lucide-react";
import { DonutChart, Legend, type Slice } from "@/components/koneksa/charts";
import { EmptyState } from "@/components/koneksa/EmptyState";
import { OrgAvatar } from "@/components/koneksa/OrgAvatar";
import { PartnershipRow } from "@/modules/partnership/PartnershipRow";
import { StatCard } from "@/components/koneksa/StatCard";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { COLLAB_TYPE_LABEL, PARTNERSHIP_CHART_COLOR, partnershipLabel } from "@/lib/domain";
import { timeAgo } from "@/lib/format";
import { useMe, useMyOrg } from "@/lib/me";
import { intentProps } from "@/lib/query-cache";
import { usePrefetchPartnership } from "@/modules/partnership/queries";
import { usePrefetchProposal } from "@/modules/proposal/queries";
import { useTRPC } from "@/lib/trpc/client";
import { useHydratedQuery } from "@/lib/hydration";

const TASK_META = {
  approve_agreement: {
    icon: FileSignature,
    label: "Tinjau & setujui kesepakatan",
    tone: "bg-lightwarning text-warning-emphasis",
  },
  confirm_completion: {
    icon: ClipboardCheck,
    label: "Konfirmasi penyelesaian",
    tone: "bg-lightsecondary text-secondary",
  },
  draft_agreement: {
    icon: PenLine,
    label: "Susun kesepakatan",
    tone: "bg-lightinfo text-info-emphasis",
  },
  update_progress: {
    icon: Clock4,
    label: "Perbarui progres (macet)",
    tone: "bg-lighterror text-error-emphasis",
  },
} as const;

export function OrgDashboard() {
  const { name } = useMe();
  const org = useMyOrg();
  const trpc = useTRPC();
  const prefetchPartnership = usePrefetchPartnership();
  const prefetchProposal = usePrefetchProposal();
  const dash = useHydratedQuery(trpc.partnership.dashboard.queryOptions());
  const inbox = useHydratedQuery(
    trpc.proposal.list.queryOptions({ box: "inbox", status: "pending" })
  );

  const by = dash.data?.byStatus;
  const slices: Slice[] = by
    ? (
        [
          "drafting",
          "awaiting_approval",
          "ongoing",
          "completion_requested",
          "completed",
          "cancelled",
        ] as const
      ).map((s) => ({
        key: s,
        label: partnershipLabel(s),
        value: by[s],
        color: PARTNERSHIP_CHART_COLOR[s],
      }))
    : [];
  const ongoing = by ? by.ongoing + by.completion_requested : 0;
  const waiting = by ? by.drafting + by.awaiting_approval : 0;

  return (
    <div className="flex flex-col gap-6">
      {/* Baris atas: kartu sambutan + statistik pastel */}
      <div className="grid gap-6 xl:grid-cols-[1.25fr_2fr]">
        <div className="relative overflow-hidden rounded-xl bg-primary p-6 text-white">
          <div
            aria-hidden="true"
            className="absolute -top-10 -right-10 size-40 rounded-full bg-white/10"
          />
          <div
            aria-hidden="true"
            className="absolute right-16 -bottom-14 size-32 rounded-full bg-white/10"
          />
          <p className="relative text-lg font-semibold">Halo, {name.split(" ")[0]}!</p>
          <p className="relative mt-1 text-sm text-white/80">{org.name}</p>
          <div className="relative mt-6 flex flex-wrap gap-3">
            <div className="rounded-xl bg-white/15 px-4 py-3 backdrop-blur-sm">
              <p className="text-2xl font-bold tabular-nums">
                {dash.data ? dash.data.tasks.length : "–"}
              </p>
              <p className="text-xs text-white/80">Tugas menunggu</p>
            </div>
            <div className="rounded-xl bg-white/15 px-4 py-3 backdrop-blur-sm">
              <p className="text-2xl font-bold tabular-nums">
                {inbox.data ? inbox.data.length : "–"}
              </p>
              <p className="text-xs text-white/80">Proposal masuk</p>
            </div>
          </div>
          {org.status === "draft" ? (
            <Button
              asChild
              size="sm"
              className="relative mt-5 bg-white text-primary shadow-none hover:bg-white/90"
            >
              <Link href="/app/profil">
                Publikasikan profil <ArrowRight />
              </Link>
            </Button>
          ) : null}
        </div>
        <div className="grid grid-cols-2 gap-4 lg:grid-cols-4 xl:grid-cols-2 2xl:grid-cols-4">
          <StatCard
            tone="primary"
            icon={Handshake}
            label="Kemitraan berjalan"
            value={dash.data ? ongoing : "–"}
            href="/app/kemitraan?tampilan=berjalan"
          />
          <StatCard
            tone="warning"
            icon={FileSignature}
            label="Dalam penyusunan"
            value={dash.data ? waiting : "–"}
            href="/app/kemitraan?tampilan=penyusunan"
          />
          <StatCard
            tone="success"
            icon={CheckCircle2}
            label="Selesai"
            value={by ? by.completed : "–"}
            href="/app/kemitraan?tampilan=selesai"
          />
          <StatCard
            tone="secondary"
            icon={Inbox}
            label="Proposal menunggu"
            value={inbox.data ? inbox.data.length : "–"}
            href="/app/proposal?box=inbox&status=pending"
          />
        </div>
      </div>

      <div className="grid gap-6 xl:grid-cols-[2fr_1fr]">
        {/* Tugas */}
        <Card>
          <CardHeader>
            <div>
              <CardTitle>Perlu tindakan Anda</CardTitle>
              <CardDescription>
                Status penting butuh persetujuan dua pihak; jangan biarkan pihak lain menunggu.
              </CardDescription>
            </div>
          </CardHeader>
          <CardContent className="flex flex-col gap-3">
            {dash.isLoading ? (
              Array.from({ length: 3 }).map((_, i) => (
                <Skeleton key={i} className="h-16 rounded-xl" />
              ))
            ) : dash.data?.tasks.length ? (
              dash.data.tasks.slice(0, 6).map((t) => {
                const meta = TASK_META[t.kind];
                return (
                  <Link
                    key={`${t.kind}-${t.partnership.id}`}
                    href={`/app/kemitraan/${t.partnership.id}`}
                    {...intentProps(() => prefetchPartnership(t.partnership.id))}
                    className="group flex items-center gap-3 rounded-xl border border-hairline p-3.5 transition hover:border-primary/40 hover:bg-lightprimary/40"
                  >
                    <span
                      className={`flex size-11 shrink-0 items-center justify-center rounded-full ${meta.tone}`}
                    >
                      <meta.icon className="size-5" aria-hidden="true" />
                    </span>
                    <div className="min-w-0 flex-1">
                      <p className="text-sm font-semibold text-ink">{meta.label}</p>
                      <p className="truncate text-sm text-ink-muted">{t.partnership.title}</p>
                    </div>
                    <ArrowRight
                      className="size-4 shrink-0 text-ink-subtle transition group-hover:translate-x-0.5 group-hover:text-primary"
                      aria-hidden="true"
                    />
                  </Link>
                );
              })
            ) : (
              <EmptyState
                icon={CheckCircle2}
                title="Tidak ada tugas tertunda"
                description="Semua kesepakatan dan konfirmasi sudah ditindaklanjuti."
                action={
                  <Button variant="soft" asChild>
                    <Link href={org.type === "umkm" ? "/app/mitra" : "/app/cari"}>
                      <Search /> {org.type === "umkm" ? "Cari Mitra" : "Cari UMKM"}
                    </Link>
                  </Button>
                }
              />
            )}
          </CardContent>
        </Card>

        {/* Donut status */}
        <Card>
          <CardHeader>
            <div>
              <CardTitle>Status kemitraan</CardTitle>
              <CardDescription>
                Seluruh kemitraan {org.type === "umkm" ? "usaha" : "organisasi"} Anda
              </CardDescription>
            </div>
          </CardHeader>
          <CardContent className="flex flex-col gap-5">
            {dash.isLoading ? (
              <Skeleton className="mx-auto size-48 rounded-full" />
            ) : (
              <DonutChart data={slices} centerLabel="Kemitraan" />
            )}
            <Legend data={slices} />
          </CardContent>
        </Card>
      </div>

      <div className="grid gap-6 xl:grid-cols-[2fr_1fr]">
        <Card>
          <CardHeader>
            <div>
              <CardTitle>Aktivitas kemitraan terbaru</CardTitle>
              <CardDescription>Diurutkan dari aktivitas paling baru</CardDescription>
            </div>
            <Button variant="ghost" size="sm" asChild>
              <Link href="/app/kemitraan">
                Lihat semua <ArrowRight />
              </Link>
            </Button>
          </CardHeader>
          <CardContent className="flex flex-col gap-3">
            {dash.isLoading ? (
              Array.from({ length: 3 }).map((_, i) => (
                <Skeleton key={i} className="h-20 rounded-xl" />
              ))
            ) : dash.data?.recent.length ? (
              dash.data.recent.map((p) => (
                <PartnershipRow key={p.id} p={p} href={`/app/kemitraan/${p.id}`} myOrgId={org.id} />
              ))
            ) : (
              <EmptyState
                icon={Handshake}
                title="Belum ada kemitraan"
                description="Kemitraan terbentuk otomatis saat proposal diterima. Mulai dengan mempublikasikan kebutuhan atau mengirim proposal."
                action={
                  <Button asChild>
                    <Link href={org.type === "umkm" ? "/app/kebutuhan" : "/app/cari"}>
                      {org.type === "umkm" ? (
                        <>
                          <Target /> Publikasikan kebutuhan
                        </>
                      ) : (
                        <>
                          <Search /> Cari UMKM
                        </>
                      )}
                    </Link>
                  </Button>
                }
              />
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <div>
              <CardTitle>Proposal masuk</CardTitle>
              <CardDescription>Menunggu respons Anda</CardDescription>
            </div>
          </CardHeader>
          <CardContent className="flex flex-col gap-1">
            {inbox.isLoading ? (
              <Skeleton className="h-32 rounded-xl" />
            ) : inbox.data?.length ? (
              inbox.data.slice(0, 5).map((p) => (
                <Link
                  key={p.id}
                  href={`/app/proposal/${p.id}`}
                  {...intentProps(() => prefetchProposal(p.id))}
                  className="flex items-center gap-3 rounded-xl p-2.5 transition hover:bg-lightprimary/50"
                >
                  <OrgAvatar name={p.sender?.name ?? "?"} logoUrl={p.sender?.logoUrl} size="sm" />
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-semibold text-ink">{p.title}</p>
                    <p className="truncate text-xs text-ink-muted">
                      {p.sender?.name} · {COLLAB_TYPE_LABEL[p.type]} · {timeAgo(p.createdAt)}
                    </p>
                  </div>
                </Link>
              ))
            ) : (
              <div className="flex flex-col items-center gap-2 py-8 text-center">
                <FileText className="size-8 text-ink-subtle" aria-hidden="true" />
                <p className="text-sm text-ink-muted">Tidak ada proposal yang menunggu.</p>
              </div>
            )}
            <Button variant="soft" className="mt-3" asChild>
              <Link href="/app/proposal">
                <TrendingUp /> Kelola proposal
              </Link>
            </Button>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
