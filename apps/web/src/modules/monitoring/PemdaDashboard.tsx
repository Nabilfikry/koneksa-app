"use client";

import Link from "next/link";
import {
  AlertTriangle,
  ArrowRight,
  BadgeCheck,
  Building2,
  ChevronRight,
  FileText,
  Handshake,
  Store,
  Trophy,
  UserPlus,
  Users,
} from "lucide-react";
import { DonutChart, HBarChart, Legend, TrendChart, type Slice } from "@/components/koneksa/charts";
import { EmptyState } from "@/components/koneksa/EmptyState";
import { PageHeader } from "@/components/koneksa/PageHeader";
import { PartnershipRow } from "@/modules/partnership/PartnershipRow";
import { StatCard } from "@/components/koneksa/StatCard";
import { StatusBadge } from "@/components/koneksa/StatusBadge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import {
  ACCOUNT_STAGES,
  ACCOUNT_STAGE_LABEL,
  ACCOUNT_STAGE_TONE,
  COLLAB_TYPE_LABEL,
  PARTNERSHIP_CHART_COLOR,
  PARTNERSHIP_STATUSES,
  PROPOSAL_STATUSES,
  PROPOSAL_TONE,
  STALLED_DAYS,
  partnershipLabel,
  proposalLabel,
} from "@/lib/domain";
import { formatRupiahCompact, monthLabel, timeAgo } from "@/lib/format";
import { useTRPC } from "@/lib/trpc/client";
import { useHydratedQuery } from "@/lib/hydration";

/** FR-19: ringkasan agregat. Isi proposal tidak pernah ditampilkan, hanya hitungan. */
export function PemdaDashboard() {
  const trpc = useTRPC();
  // Disegarkan berkala: akun baru & aktivitas UMKM/Mitra langsung terlihat di sini.
  const q = useHydratedQuery({
    ...trpc.monitoring.summary.queryOptions(),
    refetchInterval: 20_000,
  });
  const d = q.data;

  const count = (s: string) => d?.partnerships.byStatus.find((x) => x.status === s)?.count ?? 0;
  const slices: Slice[] = PARTNERSHIP_STATUSES.map((s) => ({
    key: s,
    label: partnershipLabel(s),
    value: count(s),
    color: PARTNERSHIP_CHART_COLOR[s],
  }));
  const ongoing = count("ongoing") + count("completion_requested");
  const proposalTotal = d?.proposals.reduce((a, r) => a + r.count, 0) ?? 0;
  const stageCount = (role: "umkm" | "mitra", stage: string) =>
    d?.accounts.byStage.find((r) => r.role === role && r.stage === stage)?.count ?? 0;
  const accountsTotal = d?.accounts.byStage.reduce((a, r) => a + r.count, 0) ?? 0;
  const funnelMax = Math.max(
    1,
    ...ACCOUNT_STAGES.map((s) => stageCount("umkm", s) + stageCount("mitra", s))
  );

  // Lengkapi 6 bulan terakhir agar grafik tren tidak bolong.
  const months = Array.from({ length: 6 }).map((_, i) => {
    const dt = new Date();
    dt.setDate(1);
    dt.setMonth(dt.getMonth() - (5 - i));
    return `${dt.getFullYear()}-${String(dt.getMonth() + 1).padStart(2, "0")}`;
  });
  const trend = months.map((m) => ({
    label: monthLabel(m),
    value: d?.partnerships.monthly.find((x) => x.month === m)?.count ?? 0,
  }));

  return (
    <>
      <PageHeader
        title="Monitoring Kemitraan Daerah"
        description="Melihat kemitraan mana yang benar-benar berjalan. Data agregat; Pemda tidak dapat mengubah kemitraan."
        crumbs={[{ label: "Pemerintah Daerah" }, { label: "Dashboard" }]}
        actions={
          <Button asChild>
            <Link href="/pemda/kemitraan">
              Daftar kemitraan <ArrowRight />
            </Link>
          </Button>
        }
      />

      <div className="grid grid-cols-2 gap-4 lg:grid-cols-3 2xl:grid-cols-6">
        <StatCard
          tone="primary"
          icon={Store}
          label="UMKM terdaftar"
          value={d ? d.orgs.umkmTotal : "–"}
          hint={d ? `${d.orgs.umkmPublished} terpublikasi` : undefined}
          href="/pemda/pelaku-usaha?role=umkm"
        />
        <StatCard
          tone="info"
          icon={BadgeCheck}
          label="Terverifikasi"
          value={d ? d.orgs.umkmVerified + d.orgs.mitraVerified : "–"}
          hint={d ? `${d.orgs.umkmVerified} UMKM · ${d.orgs.mitraVerified} Mitra` : undefined}
        />
        <StatCard
          tone="secondary"
          icon={Building2}
          label="Mitra Industri"
          value={d ? d.orgs.mitraTotal : "–"}
          href="/pemda/pelaku-usaha?role=mitra"
        />
        <StatCard tone="warning" icon={FileText} label="Proposal" value={d ? proposalTotal : "–"} />
        <StatCard
          tone="success"
          icon={Handshake}
          label="Kemitraan berjalan"
          value={d ? ongoing : "–"}
          href="/pemda/kemitraan?status=ongoing"
        />
        <StatCard
          tone="error"
          icon={AlertTriangle}
          label={`Macet > ${STALLED_DAYS} hari`}
          value={d ? d.partnerships.stalledCount : "–"}
          href="/pemda/kemitraan?stalled=1"
        />
      </div>

      <div className="mt-6 grid gap-6 xl:grid-cols-[3fr_2fr]">
        <Card>
          <CardHeader>
            <div>
              <CardTitle className="flex items-center gap-2">
                <Users className="size-5 text-primary" aria-hidden="true" /> Pendaftaran pelaku
                usaha
              </CardTitle>
              <CardDescription>
                {d
                  ? `${accountsTotal} akun · ${d.accounts.newLast7Days} baru dalam 7 hari`
                  : "Akun UMKM & Mitra dari registrasi hingga terverifikasi"}
              </CardDescription>
            </div>
            <Button variant="ghost" size="sm" asChild>
              <Link href="/pemda/pelaku-usaha">
                Lihat semua <ArrowRight />
              </Link>
            </Button>
          </CardHeader>
          <CardContent className="flex flex-col gap-4">
            {q.isLoading ? (
              <Skeleton className="h-44 rounded-xl" />
            ) : (
              ACCOUNT_STAGES.map((s) => {
                const u = stageCount("umkm", s);
                const m = stageCount("mitra", s);
                return (
                  <Link
                    key={s}
                    href={`/pemda/pelaku-usaha?stage=${s}`}
                    className="group flex items-center gap-3 rounded-lg focus-visible:ring-[3px] focus-visible:ring-primary/25 focus-visible:outline-none"
                  >
                    <StatusBadge
                      tone={ACCOUNT_STAGE_TONE[s]}
                      className="w-32 justify-start transition group-hover:ring-2 group-hover:ring-primary/20"
                    >
                      {ACCOUNT_STAGE_LABEL[s]}
                    </StatusBadge>
                    <div className="flex h-2.5 flex-1 overflow-hidden rounded-full bg-muted">
                      <div
                        className="h-full bg-primary transition-all"
                        style={{ width: `${(u / funnelMax) * 100}%` }}
                        title={`UMKM: ${u}`}
                      />
                      <div
                        className="h-full bg-secondary transition-all"
                        style={{ width: `${(m / funnelMax) * 100}%` }}
                        title={`Mitra: ${m}`}
                      />
                    </div>
                    <span className="w-28 text-right text-xs text-ink-muted tabular-nums">
                      {u} UMKM · {m} Mitra
                    </span>
                  </Link>
                );
              })
            )}
            <div className="flex gap-4 text-xs text-ink-muted">
              <span className="flex items-center gap-1.5">
                <span className="size-2.5 rounded-full bg-primary" /> UMKM
              </span>
              <span className="flex items-center gap-1.5">
                <span className="size-2.5 rounded-full bg-secondary" /> Mitra Industri
              </span>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardHeader>
            <div>
              <CardTitle className="flex items-center gap-2">
                <UserPlus className="size-5 text-primary" aria-hidden="true" /> Pendaftar terbaru
              </CardTitle>
              <CardDescription>Langsung tercatat saat registrasi</CardDescription>
            </div>
          </CardHeader>
          <CardContent>
            {q.isLoading ? (
              <Skeleton className="h-44 rounded-xl" />
            ) : d?.accounts.latest.length ? (
              <ul className="-mx-3 flex flex-col divide-y divide-hairline">
                {d.accounts.latest.map((a) => (
                  <li key={a.userId}>
                    <Link
                      href={`/pemda/pelaku-usaha/${a.userId}`}
                      className="group relative flex items-center gap-3 rounded-lg px-3 py-2.5 transition-[background-color,box-shadow,transform] duration-200 ease-out hover:-translate-y-px hover:bg-accent/70 hover:shadow-sm focus-visible:bg-accent/70 focus-visible:ring-[3px] focus-visible:ring-primary/25 focus-visible:outline-none active:translate-y-0 motion-reduce:transition-none motion-reduce:hover:translate-y-0"
                    >
                      <span
                        aria-hidden="true"
                        className="absolute inset-y-2 left-0 w-0.5 origin-center scale-y-0 rounded-full bg-primary transition-transform duration-200 ease-out group-hover:scale-y-100 group-focus-visible:scale-y-100"
                      />
                      <span className="min-w-0 flex-1 transition-transform duration-200 ease-out group-hover:translate-x-1 motion-reduce:transition-none motion-reduce:group-hover:translate-x-0">
                        <span className="block truncate text-sm font-semibold text-ink transition-colors group-hover:text-primary">
                          {a.orgName ?? a.name}
                        </span>
                        <span className="text-xs text-ink-subtle">
                          {a.role === "umkm" ? "UMKM" : "Mitra Industri"} ·{" "}
                          {timeAgo(a.registeredAt)}
                        </span>
                      </span>
                      <StatusBadge tone={ACCOUNT_STAGE_TONE[a.stage]}>
                        {ACCOUNT_STAGE_LABEL[a.stage]}
                      </StatusBadge>
                      <ChevronRight
                        aria-hidden="true"
                        className="-ml-1 size-4 shrink-0 text-primary opacity-0 transition-[opacity,transform] duration-200 ease-out group-hover:translate-x-0.5 group-hover:opacity-100 group-focus-visible:opacity-100 motion-reduce:transition-none"
                      />
                    </Link>
                  </li>
                ))}
              </ul>
            ) : (
              <EmptyState
                icon={UserPlus}
                title="Belum ada pendaftar"
                description="Akun UMKM dan Mitra baru akan muncul di sini begitu mendaftar."
              />
            )}
          </CardContent>
        </Card>
      </div>

      <div className="mt-6 grid gap-6 xl:grid-cols-[2fr_1fr]">
        <Card>
          <CardHeader>
            <div>
              <CardTitle>Kemitraan baru per bulan</CardTitle>
              <CardDescription>6 bulan terakhir</CardDescription>
            </div>
            {d ? (
              <div className="flex gap-6">
                <div>
                  <p className="text-xs text-ink-muted">Selesai</p>
                  <p className="text-lg font-bold text-ink">{d.partnerships.completedCount}</p>
                </div>
                <div>
                  <p className="text-xs text-ink-muted">Nilai deklaratif</p>
                  <p className="text-lg font-bold text-ink">
                    {formatRupiahCompact(d.partnerships.declaredValueIdr)}
                  </p>
                </div>
              </div>
            ) : null}
          </CardHeader>
          <CardContent>
            {q.isLoading ? <Skeleton className="h-64 rounded-xl" /> : <TrendChart data={trend} />}
          </CardContent>
        </Card>
        <Card>
          <CardHeader>
            <div>
              <CardTitle>Kemitraan per status</CardTitle>
              <CardDescription>Seluruh kemitraan tercatat</CardDescription>
            </div>
          </CardHeader>
          <CardContent className="flex flex-col gap-5">
            {q.isLoading ? (
              <Skeleton className="mx-auto size-48 rounded-full" />
            ) : (
              <DonutChart data={slices} centerLabel="Kemitraan" />
            )}
            <Legend data={slices} />
          </CardContent>
        </Card>
      </div>

      <div className="mt-6 grid gap-6 lg:grid-cols-3">
        <Card>
          <CardHeader>
            <CardTitle>Jenis kerja sama</CardTitle>
          </CardHeader>
          <CardContent>
            {d?.partnerships.byType.length ? (
              <HBarChart
                data={d.partnerships.byType.map((t) => ({
                  label: COLLAB_TYPE_LABEL[t.type],
                  value: t.count,
                }))}
                height={220}
                color="var(--primary)"
              />
            ) : (
              <Skeleton className="h-52 rounded-xl" />
            )}
          </CardContent>
        </Card>
        <Card>
          <CardHeader>
            <CardTitle>UMKM per kategori</CardTitle>
          </CardHeader>
          <CardContent>
            {d?.orgs.umkmByCategory.length ? (
              <HBarChart
                data={d.orgs.umkmByCategory.map((c) => ({ label: c.category, value: c.count }))}
                height={220}
              />
            ) : (
              <Skeleton className="h-52 rounded-xl" />
            )}
          </CardContent>
        </Card>
        <Card>
          <CardHeader>
            <CardTitle>Proposal per status</CardTitle>
          </CardHeader>
          <CardContent className="flex flex-col gap-3">
            {PROPOSAL_STATUSES.map((s) => {
              const n = d?.proposals.find((r) => r.status === s)?.count ?? 0;
              const pct = proposalTotal ? Math.round((n / proposalTotal) * 100) : 0;
              return (
                <div key={s} className="flex items-center gap-3">
                  <StatusBadge tone={PROPOSAL_TONE[s]} className="w-36 justify-start">
                    {proposalLabel(s)}
                  </StatusBadge>
                  <div className="h-2 flex-1 overflow-hidden rounded-full bg-muted">
                    <div
                      className="h-full rounded-full bg-primary transition-all"
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                  <span className="w-8 text-right text-sm font-semibold text-ink tabular-nums">
                    {n}
                  </span>
                </div>
              );
            })}
          </CardContent>
        </Card>
      </div>

      <Card className="mt-6">
        <CardHeader>
          <div>
            <CardTitle className="flex items-center gap-2">
              <AlertTriangle className="size-5 text-warning" aria-hidden="true" /> Kemitraan macet
            </CardTitle>
            <CardDescription>
              Berjalan tetapi tanpa aktivitas lebih dari {STALLED_DAYS} hari — kandidat tindak
              lanjut pembinaan.
            </CardDescription>
          </div>
          <Button variant="ghost" size="sm" asChild>
            <Link href="/pemda/kemitraan?stalled=1">
              Lihat semua <ArrowRight />
            </Link>
          </Button>
        </CardHeader>
        <CardContent className="flex flex-col gap-3">
          {q.isLoading ? (
            <Skeleton className="h-20 rounded-xl" />
          ) : d?.stalled.length ? (
            d.stalled.map((p) => (
              <PartnershipRow key={p.id} p={p} href={`/pemda/kemitraan/${p.id}`} />
            ))
          ) : (
            <EmptyState
              icon={Trophy}
              title="Tidak ada kemitraan macet"
              description="Semua kemitraan yang berjalan memiliki aktivitas dalam 14 hari terakhir."
            />
          )}
        </CardContent>
      </Card>
    </>
  );
}
