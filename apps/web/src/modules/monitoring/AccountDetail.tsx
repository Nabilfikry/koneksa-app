"use client";

import type { ReactNode } from "react";
import Link from "next/link";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  AlertTriangle,
  BadgeCheck,
  Check,
  ExternalLink,
  Handshake,
  History,
  Mail,
  MapPin,
  Package,
  Phone,
  ShieldOff,
  Target,
  UserCheck,
  UserX,
} from "lucide-react";
import { toast } from "sonner";
import { ConfirmDialog } from "@/components/koneksa/ConfirmDialog";
import { EmptyState } from "@/components/koneksa/EmptyState";
import { OrgAvatar } from "@/components/koneksa/OrgAvatar";
import { PageHeader } from "@/components/koneksa/PageHeader";
import { PartnershipRow } from "@/modules/partnership/PartnershipRow";
import { StatusBadge } from "@/components/koneksa/StatusBadge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import {
  ACCOUNT_STAGES,
  ACCOUNT_STAGE_LABEL,
  ACCOUNT_STAGE_TONE,
  COLLAB_TYPE_LABEL,
  PARTNER_KIND_LABEL,
  PROPOSAL_STATUSES,
  PROPOSAL_TONE,
  proposalLabel,
  type OrgType,
} from "@/lib/domain";
import { errorMessage } from "@/lib/errors";
import { formatDateId, formatDateTime, formatRupiah } from "@/lib/format";
import { useMe } from "@/lib/me";
import { useTRPC } from "@/lib/trpc/client";
import { cn } from "@/lib/utils";

const ROLE_LABEL: Record<OrgType, string> = { umkm: "UMKM", mitra: "Mitra Industri" };

const ACTION_LABEL: Record<string, string> = {
  "organization.create": "Membuat profil organisasi",
  "organization.update": "Memperbarui profil organisasi",
  "organization.publish": "Mempublikasikan profil",
  "organization.unpublish": "Menarik profil ke draf",
  "organization.verify": "Memverifikasi profil",
  "organization.unverify": "Mencabut verifikasi",
  "account.disable": "Menonaktifkan akun",
  "account.enable": "Mengaktifkan kembali akun",
};

const STAGE_HINT: Record<(typeof ACCOUNT_STAGES)[number], string> = {
  registered: "Akun dibuat",
  onboarded: "Profil diisi",
  published: "Tampil di direktori",
  verified: "Diverifikasi Pemda",
};

function StageStepper({ stage }: { stage: (typeof ACCOUNT_STAGES)[number] }) {
  const idx = ACCOUNT_STAGES.indexOf(stage);
  return (
    <ol className="grid grid-cols-4 gap-2" aria-label="Tahap pelaku usaha">
      {ACCOUNT_STAGES.map((s, i) => {
        const done = i <= idx;
        return (
          <li key={s} className="flex flex-col gap-2">
            <span
              className={cn("h-1.5 rounded-full transition", done ? "bg-primary" : "bg-muted")}
            />
            <span
              aria-current={i === idx ? "step" : undefined}
              className={cn(
                "text-xs font-semibold",
                i === idx ? "text-primary" : done ? "text-ink" : "text-ink-subtle"
              )}
            >
              {ACCOUNT_STAGE_LABEL[s]}
            </span>
            <span className="hidden text-[11px] text-ink-subtle sm:block">{STAGE_HINT[s]}</span>
          </li>
        );
      })}
    </ol>
  );
}

function Row({
  icon: Icon,
  label,
  value,
}: {
  icon?: typeof Mail;
  label: string;
  value: ReactNode;
}) {
  return (
    <div className="flex items-start gap-3 text-sm">
      {Icon ? <Icon className="mt-0.5 size-4 shrink-0 text-ink-subtle" aria-hidden="true" /> : null}
      <div className="min-w-0">
        <p className="text-xs text-ink-subtle">{label}</p>
        <div className="break-words text-ink">{value}</div>
      </div>
    </div>
  );
}

/** Detail pelaku usaha untuk Pemda: profil, aktivitas, kemitraan, verifikasi, dan riwayat. */
export function AccountDetail({ userId }: { userId: string }) {
  const trpc = useTRPC();
  const qc = useQueryClient();
  const me = useMe();
  const q = useQuery({
    ...trpc.monitoring.account.queryOptions({ userId }),
    refetchInterval: 30_000,
  });
  const refresh = () => qc.invalidateQueries({ queryKey: trpc.monitoring.pathKey() });
  const onError = (err: unknown) => toast.error(errorMessage(err));

  const verify = useMutation(
    trpc.monitoring.setVerified.mutationOptions({
      onSuccess: (_r, v) => {
        toast.success(
          v.verified
            ? "Profil terverifikasi. Pemilik akun sudah diberi tahu."
            : "Verifikasi dicabut. Pemilik akun sudah diberi tahu."
        );
        void refresh();
      },
      onError,
    })
  );
  const status = useMutation(
    trpc.monitoring.setAccountStatus.mutationOptions({
      onSuccess: (r) => {
        toast.success(r.accountStatus === "disabled" ? "Akun dinonaktifkan." : "Akun diaktifkan.");
        void refresh();
      },
      onError,
    })
  );

  const crumbs = [
    { label: "Monitoring", href: "/pemda" },
    { label: "Pelaku Usaha", href: "/pemda/pelaku-usaha" },
  ];

  if (q.isLoading) {
    return (
      <div className="flex flex-col gap-6">
        <Skeleton className="h-24 rounded-xl" />
        <div className="grid gap-6 xl:grid-cols-[1fr_340px]">
          <Skeleton className="h-96 rounded-xl" />
          <Skeleton className="h-72 rounded-xl" />
        </div>
      </div>
    );
  }
  if (q.error || !q.data) {
    return (
      <EmptyState
        icon={AlertTriangle}
        title="Pelaku usaha tidak ditemukan"
        description="Akun ini tidak ada atau bukan akun UMKM/Mitra."
        action={
          <Button asChild variant="outline">
            <Link href="/pemda/pelaku-usaha">Kembali ke daftar</Link>
          </Button>
        }
      />
    );
  }

  const a = q.data;
  const org = a.org;
  const role = a.role as OrgType;
  const isAdmin = me.role === "admin";
  const activeProducts = a.products.filter((p) => !p.archivedAt);
  const openNeeds = a.needs.filter((n) => n.status === "open");
  const proposalCount = (dir: "sent" | "received", s: string) =>
    a.proposals.find((p) => p.direction === dir && p.status === s)?.count ?? 0;

  return (
    <>
      <PageHeader
        title={org?.name ?? a.name}
        description={
          org
            ? `${ROLE_LABEL[role]} · ${org.category} · ${org.city}`
            : `${ROLE_LABEL[role]} · belum melengkapi profil organisasi`
        }
        crumbs={[...crumbs, { label: org?.name ?? a.name }]}
        actions={
          org?.status === "published" && role === "umkm" ? (
            <Button variant="outline" asChild>
              <Link href={`/umkm/${org.slug}`} target="_blank">
                Profil publik <ExternalLink />
              </Link>
            </Button>
          ) : undefined
        }
      />

      <div className="grid gap-6 xl:grid-cols-[1fr_340px]">
        <div className="flex min-w-0 flex-col gap-6">
          <Card>
            <CardContent className="flex flex-col gap-5">
              <div className="flex flex-wrap items-center gap-2">
                <StatusBadge tone={ACCOUNT_STAGE_TONE[a.stage]}>
                  {ACCOUNT_STAGE_LABEL[a.stage]}
                </StatusBadge>
                {a.accountStatus === "disabled" ? (
                  <StatusBadge tone="error">Akun nonaktif</StatusBadge>
                ) : null}
                {!a.emailVerified ? (
                  <StatusBadge tone="warning">Email belum diverifikasi</StatusBadge>
                ) : null}
                <span className="ml-auto text-xs text-ink-subtle">
                  Terdaftar {formatDateTime(a.registeredAt)}
                </span>
              </div>
              <StageStepper stage={a.stage} />
            </CardContent>
          </Card>

          {org ? (
            <Card>
              <CardHeader>
                <div className="flex items-center gap-3">
                  <OrgAvatar name={org.name} logoUrl={org.logoUrl} size="lg" />
                  <div>
                    <CardTitle>Profil organisasi</CardTitle>
                    <CardDescription>
                      {org.status === "published" ? "Terpublikasi" : "Masih draf"} · diperbarui{" "}
                      {formatDateId(org.updatedAt)}
                    </CardDescription>
                  </div>
                </div>
              </CardHeader>
              <CardContent className="flex flex-col gap-5">
                <p className="text-sm leading-relaxed text-ink-muted">
                  {org.description || "Belum ada deskripsi."}
                </p>
                <div className="grid gap-4 sm:grid-cols-2">
                  <Row icon={MapPin} label="Alamat" value={org.address || `${org.city}`} />
                  <Row icon={Phone} label="Kontak" value={org.contactPhone || "—"} />
                  {role === "umkm" ? (
                    <>
                      <Row label="Kapasitas produksi" value={org.productionCapacity || "—"} />
                      <Row label="Tahun berdiri" value={org.foundedYear ?? "—"} />
                    </>
                  ) : (
                    <>
                      <Row
                        label="Jenis Mitra"
                        value={org.partnerKind ? PARTNER_KIND_LABEL[org.partnerKind] : "—"}
                      />
                      <Row
                        label="Dukungan"
                        value={
                          org.supportTypes.length
                            ? org.supportTypes.map((t) => COLLAB_TYPE_LABEL[t]).join(", ")
                            : "—"
                        }
                      />
                    </>
                  )}
                </div>
              </CardContent>
            </Card>
          ) : (
            <EmptyState
              icon={UserCheck}
              title="Profil organisasi belum diisi"
              description="Akun sudah terdaftar tetapi pemilik belum menyelesaikan onboarding. Profil, produk, dan kebutuhan akan tampil di sini setelah diisi."
            />
          )}

          {org && role === "umkm" ? (
            <div className="grid gap-6 lg:grid-cols-2">
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <Package className="size-5 text-primary" aria-hidden="true" /> Produk
                  </CardTitle>
                  <CardDescription>{activeProducts.length} aktif</CardDescription>
                </CardHeader>
                <CardContent>
                  {activeProducts.length ? (
                    <ul className="flex flex-col divide-y divide-hairline">
                      {activeProducts.slice(0, 8).map((p) => (
                        <li key={p.id} className="flex justify-between gap-3 py-2 text-sm">
                          <span className="truncate text-ink">{p.name}</span>
                          <span className="shrink-0 text-ink-muted tabular-nums">
                            {formatRupiah(p.priceIdr)}/{p.unit}
                          </span>
                        </li>
                      ))}
                    </ul>
                  ) : (
                    <p className="text-sm text-ink-muted">Belum ada produk aktif.</p>
                  )}
                </CardContent>
              </Card>
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <Target className="size-5 text-primary" aria-hidden="true" /> Kebutuhan
                  </CardTitle>
                  <CardDescription>{openNeeds.length} terbuka</CardDescription>
                </CardHeader>
                <CardContent>
                  {a.needs.length ? (
                    <ul className="flex flex-col divide-y divide-hairline">
                      {a.needs.slice(0, 8).map((n) => (
                        <li key={n.id} className="flex items-center justify-between gap-3 py-2">
                          <span className="min-w-0">
                            <span className="block truncate text-sm text-ink">{n.title}</span>
                            <span className="text-xs text-ink-subtle">
                              {COLLAB_TYPE_LABEL[n.type]}
                            </span>
                          </span>
                          <StatusBadge tone={n.status === "open" ? "success" : "neutral"}>
                            {n.status === "open" ? "Terbuka" : "Ditutup"}
                          </StatusBadge>
                        </li>
                      ))}
                    </ul>
                  ) : (
                    <p className="text-sm text-ink-muted">Belum ada kebutuhan kerja sama.</p>
                  )}
                </CardContent>
              </Card>
            </div>
          ) : null}

          <Card>
            <CardHeader>
              <div>
                <CardTitle className="flex items-center gap-2">
                  <Handshake className="size-5 text-primary" aria-hidden="true" /> Kemitraan
                </CardTitle>
                <CardDescription>Seluruh kemitraan yang melibatkan organisasi ini</CardDescription>
              </div>
            </CardHeader>
            <CardContent className="flex flex-col gap-3">
              {a.partnerships.length ? (
                a.partnerships.map((p) => (
                  <PartnershipRow key={p.id} p={p} href={`/pemda/kemitraan/${p.id}`} />
                ))
              ) : (
                <p className="text-sm text-ink-muted">Belum terlibat dalam kemitraan.</p>
              )}
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <History className="size-5 text-primary" aria-hidden="true" /> Riwayat
              </CardTitle>
            </CardHeader>
            <CardContent>
              <ol className="flex flex-col gap-4">
                <li className="flex gap-3">
                  <span className="mt-0.5 flex size-8 shrink-0 items-center justify-center rounded-full bg-lightprimary text-primary">
                    <UserCheck className="size-4" aria-hidden="true" />
                  </span>
                  <div>
                    <p className="text-sm text-ink">
                      <span className="font-semibold">Pemilik akun</span> — Mendaftar sebagai{" "}
                      {ROLE_LABEL[role]}
                    </p>
                    <p className="text-xs text-ink-subtle">{formatDateTime(a.registeredAt)}</p>
                  </div>
                </li>
                {a.timeline.map((e) => (
                  <li key={e.id} className="flex gap-3">
                    <span className="mt-0.5 flex size-8 shrink-0 items-center justify-center rounded-full bg-muted text-ink-muted">
                      <History className="size-4" aria-hidden="true" />
                    </span>
                    <div className="min-w-0">
                      <p className="text-sm text-ink">
                        <span className="font-semibold">
                          {e.actorRole === "pemda"
                            ? "Pemda"
                            : e.actorRole === "admin"
                              ? "Admin"
                              : "Pemilik akun"}
                        </span>{" "}
                        — {ACTION_LABEL[e.action] ?? e.action}
                      </p>
                      {typeof e.meta?.reason === "string" ? (
                        <p className="text-sm text-ink-muted">Catatan: {e.meta.reason}</p>
                      ) : null}
                      <p className="text-xs text-ink-subtle">{formatDateTime(e.createdAt)}</p>
                    </div>
                  </li>
                ))}
              </ol>
            </CardContent>
          </Card>
        </div>

        <aside className="flex flex-col gap-4">
          <Card>
            <CardHeader>
              <CardTitle>Tindak lanjut Pemda</CardTitle>
            </CardHeader>
            <CardContent className="flex flex-col gap-3">
              {!org ? (
                <p className="text-sm text-ink-muted">
                  Verifikasi tersedia setelah pelaku usaha melengkapi dan mempublikasikan profil.
                </p>
              ) : org.verifiedAt ? (
                <>
                  <div className="flex items-start gap-3 rounded-xl bg-lightsuccess p-3 text-sm">
                    <BadgeCheck className="size-5 shrink-0 text-success" aria-hidden="true" />
                    <p className="text-ink">
                      Terverifikasi administratif sejak {formatDateId(org.verifiedAt)}.
                    </p>
                  </div>
                  <ConfirmDialog
                    key="unverify"
                    title="Cabut verifikasi?"
                    description="Badge terverifikasi hilang dari direktori. Pemilik akun menerima notifikasi beserta alasannya."
                    confirmLabel="Cabut verifikasi"
                    tone="destructive"
                    reasonLabel="Alasan pencabutan"
                    onConfirm={(note) =>
                      verify.mutateAsync({ orgId: org.id, verified: false, note })
                    }
                    trigger={
                      <Button variant="soft-error">
                        <ShieldOff /> Cabut verifikasi
                      </Button>
                    }
                  />
                </>
              ) : org.status === "published" ? (
                <>
                  <p className="text-sm text-ink-muted">
                    Verifikasi administratif menandai profil sudah ditinjau Pemda. Bukan sertifikasi
                    legal.
                  </p>
                  <ConfirmDialog
                    key="verify"
                    title={`Verifikasi ${org.name}?`}
                    description="Badge terverifikasi tampil di direktori dan profil publik. Pemilik akun menerima notifikasi."
                    confirmLabel="Verifikasi"
                    onConfirm={() => verify.mutateAsync({ orgId: org.id, verified: true })}
                    trigger={
                      <Button variant="success">
                        <Check /> Verifikasi profil
                      </Button>
                    }
                  />
                </>
              ) : (
                <p className="text-sm text-ink-muted">
                  Profil masih draf. Verifikasi tersedia setelah pemilik mempublikasikannya.
                </p>
              )}

              {isAdmin ? (
                <div className="mt-2 border-t border-hairline pt-4">
                  <p className="mb-2 text-xs font-semibold tracking-wide text-ink-subtle uppercase">
                    Admin
                  </p>
                  {a.accountStatus === "disabled" ? (
                    <ConfirmDialog
                      key="enable"
                      title="Aktifkan kembali akun?"
                      description="Pemilik dapat masuk lagi dan profilnya kembali tampil bila terpublikasi."
                      confirmLabel="Aktifkan"
                      onConfirm={() => status.mutateAsync({ userId, status: "enabled" })}
                      trigger={
                        <Button variant="outline" className="w-full">
                          <UserCheck /> Aktifkan akun
                        </Button>
                      }
                    />
                  ) : (
                    <ConfirmDialog
                      key="disable"
                      title="Nonaktifkan akun?"
                      description="Semua sesi dicabut dan profil disembunyikan dari direktori. Kemitraan yang ada tetap tercatat."
                      confirmLabel="Nonaktifkan"
                      tone="destructive"
                      onConfirm={() => status.mutateAsync({ userId, status: "disabled" })}
                      trigger={
                        <Button variant="soft-error" className="w-full">
                          <UserX /> Nonaktifkan akun
                        </Button>
                      }
                    />
                  )}
                </div>
              ) : null}
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Akun</CardTitle>
            </CardHeader>
            <CardContent className="flex flex-col gap-4">
              <Row icon={UserCheck} label="Nama pemilik" value={a.name} />
              <Row
                icon={Mail}
                label="Email"
                value={
                  <span className="flex flex-wrap items-center gap-2">
                    {a.email}
                    {a.emailVerified ? (
                      <StatusBadge tone="success">Terverifikasi</StatusBadge>
                    ) : (
                      <StatusBadge tone="warning">Belum</StatusBadge>
                    )}
                  </span>
                }
              />
              {a.phone ? <Row icon={Phone} label="Telepon akun" value={a.phone} /> : null}
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <div>
                <CardTitle>Proposal</CardTitle>
                <CardDescription>Hanya hitungan; isi proposal tidak ditampilkan.</CardDescription>
              </div>
            </CardHeader>
            <CardContent>
              <table className="w-full text-sm">
                <thead>
                  <tr className="text-xs text-ink-subtle">
                    <th className="pb-2 text-left font-medium">Status</th>
                    <th className="pb-2 text-right font-medium">Dikirim</th>
                    <th className="pb-2 text-right font-medium">Diterima</th>
                  </tr>
                </thead>
                <tbody>
                  {PROPOSAL_STATUSES.map((s) => (
                    <tr key={s} className="border-t border-hairline">
                      <td className="py-2">
                        <StatusBadge tone={PROPOSAL_TONE[s]}>{proposalLabel(s)}</StatusBadge>
                      </td>
                      <td className="py-2 text-right text-ink tabular-nums">
                        {proposalCount("sent", s)}
                      </td>
                      <td className="py-2 text-right text-ink tabular-nums">
                        {proposalCount("received", s)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </CardContent>
          </Card>
        </aside>
      </div>
    </>
  );
}
