"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  AlertTriangle,
  Check,
  CheckCircle2,
  ClipboardCheck,
  Clock4,
  Eye,
  FileSignature,
  LineChart,
  Megaphone,
  PenLine,
  Plus,
  Trophy,
  X,
} from "lucide-react";
import { toast } from "sonner";
import { ConfirmDialog } from "@/components/koneksa/ConfirmDialog";
import { EmptyState } from "@/components/koneksa/EmptyState";
import { OrgAvatar } from "@/components/koneksa/OrgAvatar";
import { PageHeader } from "@/components/koneksa/PageHeader";
import { StatusBadge } from "@/components/koneksa/StatusBadge";
import { AgreementDialog, CompletionDialog, ProgressDialog } from "./components/forms";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { COLLAB_TYPE_LABEL, PARTNERSHIP_TONE, partnershipLabel } from "@/lib/domain";
import { errorMessage } from "@/lib/errors";
import { daysSince, formatDateId, timeAgo } from "@/lib/format";
import { usePartnershipSummary, type PartnershipSummary } from "./queries";
import { useTRPC } from "@/lib/trpc/client";
import { ActionBox, CancelButton, Row, Stepper } from "./components/parts";
import { PartnershipTabs } from "./components/PartnershipTabs";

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
  const currentApprovals = current
    ? p.approvals.filter((a) => a.subject === "agreement" && a.version === current.version)
    : [];
  const iApproved = me.orgId ? currentApprovals.some((a) => a.orgId === me.orgId) : false;
  const lastPct = p.progress[0]?.progressPct ?? 0;
  const iRequestedCompletion = p.completionRequestedBy === me.orgId;
  const orgName = (orgId: string | null | undefined) =>
    orgId === p.umkmOrgId ? p.umkm?.name : orgId === p.mitraOrgId ? p.mitra?.name : "Sistem";
  const canAct = !me.readOnly;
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

          <PartnershipTabs p={p} />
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
