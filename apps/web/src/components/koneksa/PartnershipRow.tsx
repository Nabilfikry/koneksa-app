"use client";

import Link from "next/link";
import { AlertTriangle, ChevronRight } from "lucide-react";
import { OrgAvatar } from "@/components/koneksa/OrgAvatar";
import { StatusBadge } from "@/components/koneksa/StatusBadge";
import { Progress } from "@/components/ui/progress";
import {
  COLLAB_TYPE_LABEL,
  PARTNERSHIP_TONE,
  partnershipLabel,
  type CollabType,
  type PartnershipStatus,
} from "@/lib/domain";
import { daysSince, timeAgo } from "@/lib/format";
import { intentProps, usePrefetchDetail } from "@/lib/query-cache";

export interface PartnershipRowData {
  id: string;
  title: string;
  type: CollabType;
  status: PartnershipStatus;
  progressPct: number;
  stalled: boolean;
  lastActivityAt: Date | string;
  umkm: { id: string; name: string; logoUrl: string | null } | null;
  mitra: { id: string; name: string; logoUrl: string | null } | null;
}

/** Baris kemitraan responsif: kartu bertumpuk di mobile, baris lebar di desktop. */
export function PartnershipRow({
  p,
  href,
  myOrgId,
}: {
  p: PartnershipRowData;
  href: string;
  myOrgId?: string;
}) {
  const counterpart = myOrgId ? (p.umkm?.id === myOrgId ? p.mitra : p.umkm) : null;
  const prefetch = usePrefetchDetail();
  return (
    <Link
      href={href}
      {...intentProps(() => prefetch.partnership(p.id))}
      className="group flex flex-col gap-4 rounded-xl border border-hairline bg-card p-4 transition-all hover:-translate-y-0.5 hover:border-primary/40 hover:shadow-raised focus-visible:ring-[3px] focus-visible:ring-primary/25 focus-visible:outline-none md:flex-row md:items-center"
    >
      <div className="flex min-w-0 flex-1 items-center gap-3">
        <div className="flex shrink-0 -space-x-3">
          <OrgAvatar
            name={p.umkm?.name ?? "?"}
            logoUrl={p.umkm?.logoUrl}
            size="sm"
            className="ring-2 ring-card"
          />
          <OrgAvatar
            name={p.mitra?.name ?? "?"}
            logoUrl={p.mitra?.logoUrl}
            size="sm"
            className="ring-2 ring-card"
          />
        </div>
        <div className="min-w-0">
          <p className="truncate font-semibold text-ink group-hover:text-primary">{p.title}</p>
          <p className="truncate text-sm text-ink-muted">
            {counterpart ? `dengan ${counterpart.name}` : `${p.umkm?.name} × ${p.mitra?.name}`} ·{" "}
            {COLLAB_TYPE_LABEL[p.type]}
          </p>
        </div>
      </div>
      <div className="flex items-center gap-4 md:w-[420px]">
        <div className="min-w-0 flex-1">
          <div className="mb-1.5 flex items-center justify-between text-xs">
            <span className="text-ink-subtle">
              {p.stalled ? (
                <span className="inline-flex items-center gap-1 font-semibold text-warning-emphasis">
                  <AlertTriangle className="size-3.5" aria-hidden="true" /> Tanpa aktivitas{" "}
                  {daysSince(p.lastActivityAt)} hari
                </span>
              ) : (
                `Aktivitas ${timeAgo(p.lastActivityAt)}`
              )}
            </span>
            <span className="font-semibold text-ink tabular-nums">{p.progressPct}%</span>
          </div>
          <Progress
            value={p.progressPct}
            indicatorClassName={
              p.status === "completed" ? "bg-success" : p.stalled ? "bg-warning" : undefined
            }
          />
        </div>
        <StatusBadge tone={PARTNERSHIP_TONE[p.status]} className="hidden sm:inline-flex">
          {partnershipLabel(p.status)}
        </StatusBadge>
        <ChevronRight
          className="size-5 shrink-0 text-ink-subtle transition group-hover:translate-x-0.5 group-hover:text-primary"
          aria-hidden="true"
        />
      </div>
      <StatusBadge tone={PARTNERSHIP_TONE[p.status]} className="self-start sm:hidden">
        {partnershipLabel(p.status)}
      </StatusBadge>
    </Link>
  );
}
