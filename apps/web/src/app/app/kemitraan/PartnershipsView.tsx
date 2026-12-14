"use client";

import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { CheckCircle2, FileSignature, Handshake, X, type LucideIcon } from "lucide-react";
import { EmptyState } from "@/components/koneksa/EmptyState";
import { PageHeader, type PageHeaderTone } from "@/components/koneksa/PageHeader";
import { PartnershipRow } from "@/components/koneksa/PartnershipRow";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { PARTNERSHIP_STATUSES, partnershipLabel, type PartnershipStatus } from "@/lib/domain";
import { useMyOrg } from "@/lib/me";
import { useTRPC } from "@/lib/trpc/client";
import { cn } from "@/lib/utils";
import { useHydratedQuery } from "@/lib/hydration";

type View = {
  title: string;
  emptyTitle: string;
  description: string;
  statuses: PartnershipStatus[];
  tone: PageHeaderTone;
  icon: LucideIcon;
};

/** Tampilan terfilter yang dibuka dari kartu statistik dashboard (warna kartu = warna halaman). */
const VIEWS: Record<string, View> = {
  berjalan: {
    title: "Kemitraan berjalan",
    emptyTitle: "Belum ada kemitraan berjalan",
    description: "Kemitraan yang sedang dikerjakan atau menunggu konfirmasi selesai.",
    statuses: ["ongoing", "completion_requested"],
    tone: "primary",
    icon: Handshake,
  },
  penyusunan: {
    title: "Dalam penyusunan",
    emptyTitle: "Tidak ada kesepakatan yang sedang disusun",
    description: "Kesepakatan yang masih disusun atau menunggu persetujuan kedua pihak.",
    statuses: ["drafting", "awaiting_approval"],
    tone: "warning",
    icon: FileSignature,
  },
  selesai: {
    title: "Kemitraan selesai",
    emptyTitle: "Belum ada kemitraan yang selesai",
    description: "Kemitraan yang sudah dikonfirmasi selesai oleh kedua pihak beserta hasilnya.",
    statuses: ["completed"],
    tone: "success",
    icon: CheckCircle2,
  },
};

const CHIP_ACTIVE: Record<PageHeaderTone, string> = {
  primary: "bg-primary text-white",
  secondary: "bg-secondary text-white",
  success: "bg-success text-white",
  warning: "bg-warning text-white",
};

export function PartnershipsView() {
  const orgId = useMyOrg().id;
  const trpc = useTRPC();
  const router = useRouter();
  const pathname = usePathname();
  const params = useSearchParams();

  const statusParam = params.get("status");
  const status = PARTNERSHIP_STATUSES.includes(statusParam as PartnershipStatus)
    ? (statusParam as PartnershipStatus)
    : undefined;
  // Status tunggal dari chip mengalahkan tampilan grup dari dashboard.
  const view = status ? undefined : VIEWS[params.get("tampilan") ?? ""];
  const active: readonly PartnershipStatus[] = status ? [status] : (view?.statuses ?? []);
  const tone: PageHeaderTone = view?.tone ?? "primary";

  const all = useHydratedQuery(trpc.partnership.list.queryOptions());
  const rows = (all.data ?? []).filter((p) => !active.length || active.includes(p.status));
  const count = (s: PartnershipStatus) => (all.data ?? []).filter((p) => p.status === s).length;

  const pick = (s?: PartnershipStatus) =>
    router.replace(s ? `${pathname}?status=${s}` : pathname, { scroll: false });

  return (
    <>
      <PageHeader
        key={view?.title ?? "all"}
        title={view?.title ?? "Kemitraan"}
        description={
          view?.description ??
          "Setiap kemitraan berasal dari proposal yang diterima. Buka untuk mengelola kesepakatan, progres, dan hasil."
        }
        tone={tone}
        icon={view?.icon}
        crumbs={[
          { label: "Dashboard", href: "/app" },
          ...(view
            ? [{ label: "Kemitraan", href: "/app/kemitraan" }, { label: view.title }]
            : [{ label: "Kemitraan" }]),
        ]}
        actions={
          view ? (
            <Button variant="outline" asChild>
              <Link href="/app/kemitraan" scroll={false}>
                <X /> Lihat semua
              </Link>
            </Button>
          ) : null
        }
      />
      <div
        className="mb-5 flex scrollbar-none gap-2 overflow-x-auto pb-1"
        role="group"
        aria-label="Filter status"
      >
        {[undefined, ...PARTNERSHIP_STATUSES].map((s) => {
          const on = s ? active.includes(s) : !active.length;
          return (
            <button
              key={s ?? "all"}
              onClick={() => pick(s)}
              aria-pressed={on}
              className={cn(
                "inline-flex shrink-0 items-center gap-2 rounded-full px-4 py-2 text-sm font-semibold transition",
                on ? CHIP_ACTIVE[tone] : "bg-card text-ink-muted shadow-card hover:text-primary"
              )}
            >
              {s ? partnershipLabel(s) : "Semua"}
              <span className={cn("rounded-full px-1.5 text-xs", on ? "bg-white/20" : "bg-muted")}>
                {s ? count(s) : (all.data?.length ?? 0)}
              </span>
            </button>
          );
        })}
      </div>
      {all.isLoading ? (
        <div className="flex flex-col gap-3">
          {Array.from({ length: 4 }).map((_, i) => (
            <Skeleton key={i} className="h-20 rounded-xl" />
          ))}
        </div>
      ) : rows.length ? (
        <div className="flex flex-col gap-3">
          {rows.map((p) => (
            <PartnershipRow key={p.id} p={p} href={`/app/kemitraan/${p.id}`} myOrgId={orgId} />
          ))}
        </div>
      ) : (
        <EmptyState
          icon={view?.icon ?? Handshake}
          title={
            view?.emptyTitle ??
            (status
              ? `Tidak ada kemitraan berstatus "${partnershipLabel(status)}"`
              : "Belum ada kemitraan")
          }
          description="Kemitraan dibuat otomatis ketika proposal diterima oleh pihak penerima."
        />
      )}
    </>
  );
}
