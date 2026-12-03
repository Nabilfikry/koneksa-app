"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  AlertTriangle,
  Ban,
  CalendarRange,
  Check,
  CheckCircle2,
  ClipboardCheck,
  Clock4,
  Eye,
  FileSignature,
  History,
  LineChart,
  Megaphone,
  PenLine,
  Plus,
  Target,
  Trophy,
  X,
} from "lucide-react";
import { toast } from "sonner";
import { ConfirmDialog } from "@/components/koneksa/ConfirmDialog";
import { EmptyState } from "@/components/koneksa/EmptyState";
import { OrgAvatar } from "@/components/koneksa/OrgAvatar";
import { PageHeader } from "@/components/koneksa/PageHeader";
import { StatusBadge } from "@/components/koneksa/StatusBadge";
import {
  AgreementDialog,
  CompletionDialog,
  ProgressDialog,
} from "@/components/koneksa/partnership/forms";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { Skeleton } from "@/components/ui/skeleton";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { COLLAB_TYPE_LABEL, PARTNERSHIP_TONE, partnershipLabel } from "@/lib/domain";
import { errorMessage } from "@/lib/errors";
import { daysSince, formatDateId, formatDateTime, formatRupiah, timeAgo } from "@/lib/format";
import { usePartnershipSummary, type PartnershipSummary } from "@/lib/query-cache";
import { useTRPC } from "@/lib/trpc/client";
import { cn } from "@/lib/utils";

const STEPS = [
  { key: "drafting", label: "Penyusunan" },
  { key: "awaiting_approval", label: "Persetujuan" },
  { key: "ongoing", label: "Berjalan" },
  { key: "completion_requested", label: "Konfirmasi" },
  { key: "completed", label: "Selesai" },
] as const;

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

function Stepper({ status }: { status: string }) {
  if (status === "cancelled") {
    return (
      <div className="flex items-center gap-2 rounded-xl bg-muted px-4 py-3 text-sm text-ink-muted">
        <Ban className="size-4" aria-hidden="true" /> Kemitraan dibatalkan sebelum berjalan.
      </div>
    );
  }
  const idx = STEPS.findIndex((s) => s.key === status);
  return (
    <ol className="flex items-center" aria-label="Tahapan kemitraan">
      {STEPS.map((s, i) => {
        const done = i < idx || status === "completed";
        const current = i === idx && status !== "completed";
        return (
          <li key={s.key} className={cn("flex items-center", i < STEPS.length - 1 && "flex-1")}>
            <div className="flex flex-col items-center gap-1.5">
              <span
                aria-current={current ? "step" : undefined}
                className={cn(
                  "flex size-8 items-center justify-center rounded-full text-xs font-bold transition",
                  done && "bg-success text-white",
                  current && "bg-primary text-white ring-4 ring-lightprimary",
                  !done && !current && "bg-muted text-ink-subtle"
                )}
              >
                {done ? <Check className="size-4" aria-hidden="true" /> : i + 1}
              </span>
              <span
                className={cn(
                  "hidden text-xs font-medium sm:block",
                  current ? "text-primary" : "text-ink-muted"
                )}
              >
                {s.label}
              </span>
            </div>
            {i < STEPS.length - 1 ? (
              <span
                className={cn(
                  "mx-1 mb-0 h-0.5 flex-1 rounded sm:mb-5",
                  i < idx || status === "completed" ? "bg-success" : "bg-muted"
                )}
              />
            ) : null}
          </li>
        );
      })}
    </ol>
  );
}

/**
 * Ringkasan yang sudah ada di cache daftar/dashboard ditampilkan seketika (judul, status,
 * tahapan) sementara detail lengkap (kesepakatan, progres, riwayat) masih dimuat.
 * Panel aksi sengaja tidak ditampilkan sampai data lengkap tiba agar tombol selalu akurat.
 */
function DetailPreview({
  p,
  crumbs,
}: {
  p: PartnershipSummary;
  crumbs: { label: string; href?: string }[];
}) {
  return (
    <>
      <PageHeader title={p.title} crumbs={[...crumbs, { label: p.title }]} />
      <div className="grid gap-6 xl:grid-cols-[1fr_340px]" aria-busy="true">
        <div className="flex min-w-0 flex-col gap-6">
          <Card>
            <CardContent className="flex flex-col gap-6">
              <div className="flex flex-wrap items-center gap-2">
                <StatusBadge tone={PARTNERSHIP_TONE[p.status]}>
                  {partnershipLabel(p.status)}
                </StatusBadge>
                <span className="rounded-full bg-lightprimary px-2.5 py-1 text-xs font-semibold text-primary">
                  {COLLAB_TYPE_LABEL[p.type]}
                </span>
                <span className="ml-auto text-xs text-ink-subtle">
                  Aktivitas terakhir {timeAgo(p.lastActivityAt)}
                </span>
              </div>
              <Stepper status={p.status} />
              <Skeleton className="h-24 rounded-xl" />
            </CardContent>
          </Card>
          <Skeleton className="h-72 rounded-xl" />
        </div>
        <Skeleton className="h-64 rounded-xl" />
      </div>
    </>
  );
}

export function PartnershipDetail({ id, basePath }: { id: string; basePath: "/app" | "/pemda" }) {
  const trpc = useTRPC();
  const qc = useQueryClient();
  const q = useQuery(trpc.partnership.get.queryOptions({ id }));
  const summary = usePartnershipSummary(id);
  const invalidate = () => qc.invalidateQueries({ queryKey: trpc.partnership.pathKey() });
  const onError = (err: unknown) => toast.error(errorMessage(err));

  const approve = useMutation(
    trpc.partnership.approveAgreement.mutationOptions({
      onSuccess: (r) => {
        toast.success(
          r.status === "ongoing"
            ? "Kedua pihak setuju. Kemitraan kini berjalan!"
            : "Persetujuan Anda tercatat."
        );
        invalidate();
      },
      onError,
    })
  );
  const approveCompletion = useMutation(
    trpc.partnership.approveCompletion.mutationOptions({
      onSuccess: () => {
        toast.success("Penyelesaian dikonfirmasi. Kemitraan selesai.");
        invalidate();
      },
      onError,
    })
  );
  const rejectCompletion = useMutation(
    trpc.partnership.rejectCompletion.mutationOptions({
      onSuccess: () => {
        toast.success("Klaim penyelesaian ditolak; kemitraan kembali berjalan.");
        invalidate();
      },
      onError,
    })
  );
  const remind = useMutation(
    trpc.monitoring.remind.mutationOptions({
      onSuccess: () => {
        toast.success("Pengingat terkirim ke UMKM dan Mitra.");
        invalidate();
      },
      onError,
    })
  );
  const cancel = useMutation(
    trpc.partnership.cancel.mutationOptions({
      onSuccess: () => {
        toast.success("Kemitraan dibatalkan.");
        invalidate();
      },
      onError,
    })
  );

  const crumbsBase =
    basePath === "/pemda"
      ? [
          { label: "Monitoring", href: "/pemda" },
          { label: "Daftar Kemitraan", href: "/pemda/kemitraan" },
        ]
      : [
          { label: "Dashboard", href: "/app" },
          { label: "Kemitraan", href: "/app/kemitraan" },
        ];

  if (q.isLoading) {
    if (summary) return <DetailPreview p={summary} crumbs={crumbsBase} />;
    return (
      <div className="flex flex-col gap-6">
        <Skeleton className="h-24 rounded-xl" />
        <Skeleton className="h-48 rounded-xl" />
        <Skeleton className="h-72 rounded-xl" />
      </div>
    );
  }
  if (q.error || !q.data) {
    return (
      <EmptyState
        icon={AlertTriangle}
        title="Kemitraan tidak ditemukan"
        description="Kemitraan ini tidak ada atau Anda bukan pihak yang terlibat."
      />
    );
  }

  const p = q.data;
  const me = p.viewer;
  const current = p.versions.find((v) => v.version === p.currentVersion) ?? null;
  const approvalsFor = (subject: "agreement" | "completion", version: number) =>
    p.approvals.filter((a) => a.subject === subject && a.version === version);
  const currentApprovals = current ? approvalsFor("agreement", current.version) : [];
  const iApproved = me.orgId ? currentApprovals.some((a) => a.orgId === me.orgId) : false;
  const lastPct = p.progress[0]?.progressPct ?? 0;
  const iRequestedCompletion = p.completionRequestedBy === me.orgId;
  const orgName = (orgId: string | null | undefined) =>
    orgId === p.umkmOrgId ? p.umkm?.name : orgId === p.mitraOrgId ? p.mitra?.name : "Sistem";
  const sideLabel = (orgId: string) => (orgId === p.umkmOrgId ? "UMKM" : "Mitra");
  const canAct = !me.readOnly;
  const actorName = (e: { actorOrgId: string | null; actorRole: string | null }) =>
    e.actorRole === "pemda" ? "Pemda" : e.actorRole === "admin" ? "Admin" : orgName(e.actorOrgId);
  const lastReminder = [...p.timeline].reverse().find((e) => e.action === "pemda.remind");

  /* ---------- Panel aksi sesuai status ---------- */
  let action: React.ReactNode = null;
  if (canAct) {
    if (p.status === "drafting") {
      action = (
        <ActionBox
          tone="info"
          icon={PenLine}
          title="Susun kesepakatan"
          text="Tuliskan ringkasan, ruang lingkup, periode, dan target. Pihak lain akan meninjau dan menyetujuinya."
        >
          <AgreementDialog
            partnershipId={p.id}
            nextVersion={1}
            trigger={
              <Button>
                <FileSignature /> Susun kesepakatan
              </Button>
            }
          />
          <CancelButton onConfirm={(reason) => cancel.mutateAsync({ id: p.id, reason })} />
        </ActionBox>
      );
    } else if (p.status === "awaiting_approval" && current) {
      action = iApproved ? (
        <ActionBox
          tone="warning"
          icon={Clock4}
          title={`Menunggu persetujuan ${orgName(me.side === "umkm" ? p.mitraOrgId : p.umkmOrgId)}`}
          text={`Anda sudah menyetujui versi ${current.version}. Kemitraan berjalan otomatis setelah pihak lain menyetujui versi yang sama.`}
        >
          <AgreementDialog
            partnershipId={p.id}
            nextVersion={p.currentVersion + 1}
            initial={toForm(current)}
            trigger={
              <Button variant="outline">
                <PenLine /> Revisi
              </Button>
            }
          />
          <CancelButton onConfirm={(reason) => cancel.mutateAsync({ id: p.id, reason })} />
        </ActionBox>
      ) : (
        <ActionBox
          tone="warning"
          icon={FileSignature}
          title={`Tinjau kesepakatan versi ${current.version}`}
          text="Setujui jika isi sudah sesuai, atau ajukan revisi (versi baru; persetujuan lama tidak berlaku)."
        >
          <ConfirmDialog
            title={`Setujui kesepakatan versi ${current.version}?`}
            description="Persetujuan dicatat dengan identitas dan waktu Anda. Jika pihak lain sudah setuju, kemitraan langsung berjalan."
            confirmLabel="Setujui"
            onConfirm={() => approve.mutateAsync({ id: p.id, version: current.version })}
            trigger={
              <Button variant="success">
                <Check /> Setujui versi {current.version}
              </Button>
            }
          />
          <AgreementDialog
            partnershipId={p.id}
            nextVersion={p.currentVersion + 1}
            initial={toForm(current)}
            trigger={
              <Button variant="outline">
                <PenLine /> Ajukan revisi
              </Button>
            }
          />
          <CancelButton onConfirm={(reason) => cancel.mutateAsync({ id: p.id, reason })} />
        </ActionBox>
      );
    } else if (p.status === "ongoing") {
      action = (
        <ActionBox
          tone={p.stalled ? "error" : "primary"}
          icon={p.stalled ? AlertTriangle : LineChart}
          title={
            p.stalled ? `Tanpa aktivitas ${daysSince(p.lastActivityAt)} hari` : "Kemitraan berjalan"
          }
          text={
            p.stalled
              ? "Pemda menandai kemitraan ini macet. Catat progres terbaru."
              : "Catat progres secara berkala. Ajukan penyelesaian setelah target tercapai."
          }
        >
          <ProgressDialog
            partnershipId={p.id}
            lastPct={lastPct}
            trigger={
              <Button>
                <Plus /> Catat progres
              </Button>
            }
          />
          <CompletionDialog
            partnershipId={p.id}
            initial={p.result}
            trigger={
              <Button variant="outline">
                <Trophy /> Ajukan penyelesaian
              </Button>
            }
          />
        </ActionBox>
      );
    } else if (p.status === "completion_requested") {
      action = iRequestedCompletion ? (
        <ActionBox
          tone="secondary"
          icon={Clock4}
          title="Menunggu konfirmasi penyelesaian"
          text="Pihak lain perlu mengonfirmasi hasil. Satu pihak tidak dapat menyelesaikan kemitraan secara sepihak."
        />
      ) : (
        <ActionBox
          tone="secondary"
          icon={ClipboardCheck}
          title="Konfirmasi penyelesaian"
          text={`${orgName(p.completionRequestedBy)} mengajukan penyelesaian. Tinjau tab Hasil sebelum mengonfirmasi.`}
        >
          <ConfirmDialog
            title="Konfirmasi kemitraan selesai?"
            description="Status akan menjadi selesai dan tidak dapat diubah lagi."
            confirmLabel="Konfirmasi selesai"
            onConfirm={() => approveCompletion.mutateAsync({ id: p.id })}
            trigger={
              <Button variant="success">
                <CheckCircle2 /> Konfirmasi selesai
              </Button>
            }
          />
          <ConfirmDialog
            title="Tolak klaim penyelesaian?"
            description="Kemitraan kembali berstatus berjalan. Jelaskan apa yang belum tercapai."
            confirmLabel="Tolak"
            tone="destructive"
            reasonLabel="Alasan"
            onConfirm={(reason) => rejectCompletion.mutateAsync({ id: p.id, reason })}
            trigger={
              <Button variant="soft-error">
                <X /> Tolak
              </Button>
            }
          />
        </ActionBox>
      );
    } else if (p.status === "completed") {
      action = (
        <ActionBox
          tone="success"
          icon={Trophy}
          title="Kemitraan selesai"
          text={`Dikonfirmasi kedua pihak pada ${p.completedAt ? formatDateId(p.completedAt) : "-"}.`}
        />
      );
    }
  } else if (p.status === "completed" || p.status === "cancelled") {
    action = (
      <ActionBox
        tone="info"
        icon={Eye}
        title="Mode pemantauan (read-only)"
        text="Petugas Pemda dapat melihat kesepakatan, progres, dan hasil, tetapi tidak dapat mengubah kemitraan."
      />
    );
  } else {
    action = (
      <ActionBox
        tone={p.stalled ? "error" : "info"}
        icon={p.stalled ? AlertTriangle : Eye}
        title={
          p.stalled
            ? `Kemitraan macet ${daysSince(p.lastActivityAt)} hari`
            : "Mode pemantauan (read-only)"
        }
        text={
          lastReminder
            ? `Pengingat terakhir dikirim ${timeAgo(lastReminder.createdAt)}. Pemda tidak dapat mengubah kemitraan, tetapi dapat mengirim pengingat ke kedua pihak.`
            : "Pemda tidak dapat mengubah kemitraan, tetapi dapat mengirim pengingat ke UMKM dan Mitra untuk menindaklanjuti."
        }
      >
        <ConfirmDialog
          title="Kirim pengingat ke kedua pihak?"
          description={`${p.umkm?.name} dan ${p.mitra?.name} menerima notifikasi berisi pesan ini. Status kemitraan tidak berubah; maksimal satu pengingat per 24 jam.`}
          confirmLabel="Kirim pengingat"
          reasonLabel="Pesan untuk UMKM & Mitra"
          onConfirm={(message) => remind.mutateAsync({ partnershipId: p.id, message })}
          trigger={
            <Button variant={p.stalled ? "default" : "outline"}>
              <Megaphone /> Kirim pengingat
            </Button>
          }
        />
      </ActionBox>
    );
  }

  return (
    <>
      <PageHeader title={p.title} crumbs={[...crumbsBase, { label: p.title }]} />

      <div className="grid gap-6 xl:grid-cols-[1fr_340px]">
        <div className="flex min-w-0 flex-col gap-6">
          <Card>
            <CardContent className="flex flex-col gap-6">
              <div className="flex flex-wrap items-center gap-2">
                <StatusBadge tone={PARTNERSHIP_TONE[p.status]}>
                  {partnershipLabel(p.status)}
                </StatusBadge>
                <span className="rounded-full bg-lightprimary px-2.5 py-1 text-xs font-semibold text-primary">
                  {COLLAB_TYPE_LABEL[p.type]}
                </span>
                {p.stalled ? (
                  <StatusBadge tone="error">Macet {daysSince(p.lastActivityAt)} hari</StatusBadge>
                ) : null}
                <span className="ml-auto text-xs text-ink-subtle">
                  Aktivitas terakhir {timeAgo(p.lastActivityAt)}
                </span>
              </div>
              <Stepper status={p.status} />
              {action}
            </CardContent>
          </Card>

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
                          {p.status === "completed"
                            ? "Dikonfirmasi kedua pihak"
                            : "Menunggu konfirmasi"}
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
                            {typeof e.meta?.version === "number"
                              ? ` (versi ${e.meta.version})`
                              : ""}
                            {typeof e.meta?.progressPct === "number"
                              ? ` (${e.meta.progressPct}%)`
                              : ""}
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
        </div>

        <aside className="flex flex-col gap-4">
          {[
            { label: "UMKM", org: p.umkm, id: p.umkmOrgId },
            { label: "Mitra Industri", org: p.mitra, id: p.mitraOrgId },
          ].map(({ label, org, id: oid }) => (
            <Card key={label}>
              <CardContent className="flex items-center gap-3">
                <OrgAvatar name={org?.name ?? "?"} logoUrl={org?.logoUrl} size="lg" />
                <div className="min-w-0">
                  <p className="text-xs font-semibold text-ink-subtle uppercase">
                    {label}
                    {me.orgId === oid ? " · Anda" : ""}
                  </p>
                  <p className="truncate font-semibold text-ink">{org?.name}</p>
                  <p className="text-sm text-ink-muted">{org?.city}</p>
                </div>
              </CardContent>
            </Card>
          ))}
          <Card>
            <CardContent className="flex flex-col gap-3 text-sm">
              <Row label="Dibuat" value={formatDateId(p.createdAt)} />
              {p.startedAt ? (
                <Row label="Mulai berjalan" value={formatDateId(p.startedAt)} />
              ) : null}
              {p.completedAt ? <Row label="Selesai" value={formatDateId(p.completedAt)} /> : null}
              {p.cancelledAt ? (
                <Row label="Dibatalkan" value={formatDateId(p.cancelledAt)} />
              ) : null}
              <Row
                label="Versi kesepakatan"
                value={p.currentVersion ? `v${p.currentVersion}` : "—"}
              />
            </CardContent>
          </Card>
        </aside>
      </div>
    </>
  );
}

function toForm(v: {
  summary: string;
  scope: string;
  targets: string;
  startDate: string;
  endDate: string;
}) {
  return {
    summary: v.summary,
    scope: v.scope,
    targets: v.targets,
    startDate: v.startDate,
    endDate: v.endDate,
  };
}

function Row({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex justify-between gap-3">
      <span className="text-ink-muted">{label}</span>
      <span className="font-semibold text-ink">{value}</span>
    </div>
  );
}

function Info({ icon: Icon, label, value }: { icon: typeof Target; label: string; value: string }) {
  return (
    <div className="flex gap-3 rounded-xl bg-canvas p-3.5">
      <Icon className="mt-0.5 size-4 shrink-0 text-primary" aria-hidden="true" />
      <div className="min-w-0">
        <dt className="text-xs font-semibold text-ink-subtle">{label}</dt>
        <dd className="mt-0.5 text-sm whitespace-pre-line text-ink">{value}</dd>
      </div>
    </div>
  );
}

const boxTone = {
  primary: "bg-lightprimary",
  secondary: "bg-lightsecondary",
  success: "bg-lightsuccess",
  warning: "bg-lightwarning",
  error: "bg-lighterror",
  info: "bg-lightinfo",
} as const;
const iconTone = {
  primary: "bg-primary",
  secondary: "bg-secondary",
  success: "bg-success",
  warning: "bg-warning",
  error: "bg-error",
  info: "bg-info",
} as const;

function ActionBox({
  tone,
  icon: Icon,
  title,
  text,
  children,
}: {
  tone: keyof typeof boxTone;
  icon: typeof Target;
  title: string;
  text: string;
  children?: React.ReactNode;
}) {
  return (
    <div
      className={cn(
        "flex flex-col gap-4 rounded-xl p-4 sm:flex-row sm:items-center sm:p-5",
        boxTone[tone]
      )}
    >
      <span
        className={cn(
          "flex size-11 shrink-0 items-center justify-center rounded-full text-white",
          iconTone[tone]
        )}
      >
        <Icon className="size-5" aria-hidden="true" />
      </span>
      <div className="min-w-0 flex-1">
        <p className="font-semibold text-ink">{title}</p>
        <p className="mt-0.5 text-sm text-ink-muted">{text}</p>
      </div>
      {children ? <div className="flex flex-wrap gap-2">{children}</div> : null}
    </div>
  );
}

function CancelButton({ onConfirm }: { onConfirm: (reason: string) => Promise<unknown> }) {
  return (
    <ConfirmDialog
      title="Batalkan kemitraan?"
      description="Pembatalan hanya dapat dilakukan sebelum kemitraan berjalan dan tidak dapat diurungkan."
      confirmLabel="Batalkan kemitraan"
      tone="destructive"
      reasonLabel="Alasan pembatalan"
      onConfirm={onConfirm}
      trigger={
        <Button variant="ghost" className="text-error hover:bg-lighterror hover:text-error">
          <Ban /> Batalkan
        </Button>
      }
    />
  );
}
