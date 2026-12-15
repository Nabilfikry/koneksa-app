"use client";

import {
  CalendarRange,
  Check,
  CheckCircle2,
  Clock4,
  FileSignature,
  History,
  LineChart,
  Target,
  Trophy,
} from "lucide-react";
import { EmptyState } from "@/components/koneksa/EmptyState";
import { StatusBadge } from "@/components/koneksa/StatusBadge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { formatDateId, formatDateTime, formatRupiah } from "@/lib/format";
import { cn } from "@/lib/utils";

import type { RouterOutputs } from "@/lib/trpc/types";
import { Info } from "./parts";

type PartnershipData = RouterOutputs["partnership"]["get"];

const ACTION_LABEL: Record<string, string> = {
  "partnership.create": "Kemitraan dibuat dari proposal yang diterima",
  "agreement.propose": "Mengajukan kesepakatan",
  "agreement.approve": "Menyetujui kesepakatan",
  "partnership.start": "Kedua pihak setuju — kemitraan berjalan",
  "progress.add": "Mencatat progres",
  "completion.request": "Mengajukan penyelesaian",
  "completion.approve": "Mengonfirmasi penyelesaian — kemitraan selesai",
  "completion.reject": "Menolak klaim penyelesaian",
  "partnership.cancel": "Membatalkan kemitraan",
  "pemda.remind": "Mengirim pengingat ke kedua pihak",
};

/** Tab kesepakatan, progres, hasil, dan riwayat (baca-saja untuk semua peran). */
export function PartnershipTabs({ p }: { p: PartnershipData }) {
  const approvalsFor = (subject: "agreement" | "completion", version: number) =>
    p.approvals.filter((a) => a.subject === subject && a.version === version);
  const orgName = (orgId: string | null | undefined) =>
    orgId === p.umkmOrgId ? p.umkm?.name : orgId === p.mitraOrgId ? p.mitra?.name : "Sistem";
  const sideLabel = (orgId: string) => (orgId === p.umkmOrgId ? "UMKM" : "Mitra");
  const actorName = (e: { actorOrgId: string | null; actorRole: string | null }) =>
    e.actorRole === "pemda" ? "Pemda" : e.actorRole === "admin" ? "Admin" : orgName(e.actorOrgId);

  return (
    <Tabs
      defaultValue={
        p.status === "ongoing" || p.status === "completion_requested"
          ? "progres"
          : p.status === "completed"
            ? "hasil"
            : "kesepakatan"
      }
    >
      <TabsList>
        <TabsTrigger value="kesepakatan">
          <FileSignature /> Kesepakatan
        </TabsTrigger>
        <TabsTrigger value="progres">
          <LineChart /> Progres
        </TabsTrigger>
        <TabsTrigger value="hasil">
          <Trophy /> Hasil
        </TabsTrigger>
        <TabsTrigger value="riwayat">
          <History /> Riwayat
        </TabsTrigger>
      </TabsList>

      <TabsContent value="kesepakatan">
        {p.versions.length ? (
          <div className="flex flex-col gap-4">
            {p.versions.map((v) => {
              const ap = approvalsFor("agreement", v.version);
              const isCurrent = v.version === p.currentVersion;
              return (
                <Card key={v.id} className={cn(!isCurrent && "opacity-75")}>
                  <CardHeader>
                    <div>
                      <CardTitle className="flex flex-wrap items-center gap-2 text-base">
                        Versi {v.version}
                        {isCurrent ? (
                          <StatusBadge tone="primary" dot={false}>
                            Terkini
                          </StatusBadge>
                        ) : (
                          <StatusBadge tone="neutral" dot={false}>
                            Digantikan
                          </StatusBadge>
                        )}
                      </CardTitle>
                      <p className="mt-1 text-xs text-ink-subtle">
                        Diajukan {orgName(v.createdByOrgId)} · {formatDateTime(v.createdAt)}
                      </p>
                    </div>
                  </CardHeader>
                  <CardContent className="flex flex-col gap-4">
                    <p className="leading-relaxed text-ink">{v.summary}</p>
                    <dl className="grid gap-3 sm:grid-cols-2">
                      <Info icon={Target} label="Ruang lingkup" value={v.scope} />
                      <Info icon={CheckCircle2} label="Target" value={v.targets} />
                      <Info
                        icon={CalendarRange}
                        label="Periode"
                        value={`${formatDateId(v.startDate)} – ${formatDateId(v.endDate)}`}
                      />
                    </dl>
                    <div className="flex flex-wrap gap-2 border-t border-hairline pt-4">
                      {[p.umkmOrgId, p.mitraOrgId].map((orgId) => {
                        const a = ap.find((x) => x.orgId === orgId);
                        return (
                          <span
                            key={orgId}
                            className={cn(
                              "inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-medium",
                              a
                                ? "bg-lightsuccess text-success-emphasis"
                                : "bg-muted text-ink-muted"
                            )}
                          >
                            {a ? (
                              <Check className="size-3.5" aria-hidden="true" />
                            ) : (
                              <Clock4 className="size-3.5" aria-hidden="true" />
                            )}
                            {sideLabel(orgId)} ·{" "}
                            {a ? `setuju ${formatDateTime(a.createdAt)}` : "belum setuju"}
                          </span>
                        );
                      })}
                    </div>
                  </CardContent>
                </Card>
              );
            })}
          </div>
        ) : (
          <EmptyState
            icon={FileSignature}
            title="Kesepakatan belum disusun"
            description="Salah satu pihak menyusun versi pertama; pihak lain meninjau dan menyetujui."
          />
        )}
      </TabsContent>

      <TabsContent value="progres">
        <Card>
          <CardContent>
            <div className="mb-6 flex items-center gap-4">
              <div className="flex-1">
                <div className="mb-2 flex justify-between text-sm">
                  <span className="text-ink-muted">Progres terakhir</span>
                  <span className="font-semibold text-ink">{p.progressPct}%</span>
                </div>
                <Progress
                  value={p.progressPct}
                  indicatorClassName={p.status === "completed" ? "bg-success" : undefined}
                />
              </div>
            </div>
            {p.progress.length ? (
              <ol className="relative flex flex-col gap-6 border-l-2 border-hairline pl-6">
                {p.progress.map((u) => (
                  <li key={u.id} className="relative">
                    <span className="absolute top-1 -left-[33px] flex size-4 items-center justify-center rounded-full bg-card ring-2 ring-primary">
                      <span className="size-1.5 rounded-full bg-primary" />
                    </span>
                    <div className="flex flex-wrap items-baseline justify-between gap-2">
                      <p className="font-semibold text-ink">{u.title}</p>
                      <span className="rounded-full bg-lightprimary px-2 py-0.5 text-xs font-semibold text-primary">
                        {u.progressPct}%
                      </span>
                    </div>
                    <p className="mt-1 text-sm leading-relaxed text-ink-muted">{u.note}</p>
                    <p className="mt-1.5 text-xs text-ink-subtle">
                      {orgName(u.orgId)} · {formatDateTime(u.createdAt)}
                    </p>
                  </li>
                ))}
              </ol>
            ) : (
              <EmptyState
                icon={LineChart}
                title="Belum ada progres"
                description="Progres dapat dicatat setelah kedua pihak menyetujui kesepakatan."
              />
            )}
          </CardContent>
        </Card>
      </TabsContent>

      <TabsContent value="hasil">
        {p.result ? (
          <Card>
            <CardContent className="flex flex-col gap-5">
              <div className="grid gap-4 sm:grid-cols-2">
                <div className="rounded-xl bg-lightsuccess p-5">
                  <p className="text-sm text-ink-muted">Nilai kerja sama (deklaratif)</p>
                  <p className="mt-1 text-2xl font-bold text-ink">
                    {formatRupiah(p.result.declaredValueIdr)}
                  </p>
                </div>
                <div className="rounded-xl bg-lightsecondary p-5">
                  <p className="text-sm text-ink-muted">Status hasil</p>
                  <p className="mt-1 text-lg font-semibold text-ink">
                    {p.status === "completed" ? "Dikonfirmasi kedua pihak" : "Menunggu konfirmasi"}
                  </p>
                </div>
              </div>
              <Info icon={Trophy} label="Ringkasan hasil" value={p.result.summary} />
              <Info icon={CheckCircle2} label="Realisasi" value={p.result.realization} />
              <p className="text-xs text-ink-subtle">
                Nilai diisi para pihak dan tidak diverifikasi sistem. KONEKSA tidak memproses
                pembayaran atau transfer.
              </p>
            </CardContent>
          </Card>
        ) : (
          <EmptyState
            icon={Trophy}
            title="Hasil belum dicatat"
            description="Hasil dicatat saat salah satu pihak mengajukan penyelesaian."
          />
        )}
      </TabsContent>

      <TabsContent value="riwayat">
        <Card>
          <CardContent>
            <ol className="flex flex-col gap-4">
              {p.timeline.map((e) => (
                <li key={e.id} className="flex gap-3">
                  <span className="mt-0.5 flex size-8 shrink-0 items-center justify-center rounded-full bg-muted text-ink-muted">
                    <History className="size-4" aria-hidden="true" />
                  </span>
                  <div className="min-w-0">
                    <p className="text-sm text-ink">
                      <span className="font-semibold">{actorName(e)}</span> —{" "}
                      {ACTION_LABEL[e.action] ?? e.action}
                      {typeof e.meta?.version === "number" ? ` (versi ${e.meta.version})` : ""}
                      {typeof e.meta?.progressPct === "number" ? ` (${e.meta.progressPct}%)` : ""}
                    </p>
                    {typeof e.meta?.reason === "string" ? (
                      <p className="text-sm text-ink-muted">Alasan: {e.meta.reason}</p>
                    ) : null}
                    <p className="text-xs text-ink-subtle">{formatDateTime(e.createdAt)}</p>
                  </div>
                </li>
              ))}
            </ol>
          </CardContent>
        </Card>
      </TabsContent>
    </Tabs>
  );
}
