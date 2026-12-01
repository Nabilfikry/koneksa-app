"use client";

import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Handshake } from "lucide-react";
import { EmptyState } from "@/components/koneksa/EmptyState";
import { PageHeader } from "@/components/koneksa/PageHeader";
import { PartnershipRow } from "@/components/koneksa/PartnershipRow";
import { Skeleton } from "@/components/ui/skeleton";
import { PARTNERSHIP_STATUSES, partnershipLabel, type PartnershipStatus } from "@/lib/domain";
import { useMyOrg } from "@/lib/me";
import { useTRPC } from "@/lib/trpc/client";
import { cn } from "@/lib/utils";

export function PartnershipsView() {
  const orgId = useMyOrg().id;
  const trpc = useTRPC();
  const [status, setStatus] = useState<PartnershipStatus | undefined>();
  const all = useQuery(trpc.partnership.list.queryOptions());
  const rows = (all.data ?? []).filter((p) => !status || p.status === status);
  const count = (s: PartnershipStatus) => (all.data ?? []).filter((p) => p.status === s).length;

  return (
    <>
      <PageHeader
        title="Kemitraan"
        description="Setiap kemitraan berasal dari proposal yang diterima. Buka untuk mengelola kesepakatan, progres, dan hasil."
        crumbs={[{ label: "Dashboard", href: "/app" }, { label: "Kemitraan" }]}
      />
      <div
        className="mb-5 flex scrollbar-none gap-2 overflow-x-auto pb-1"
        role="group"
        aria-label="Filter status"
      >
        {[undefined, ...PARTNERSHIP_STATUSES].map((s) => (
          <button
            key={s ?? "all"}
            onClick={() => setStatus(s)}
            aria-pressed={status === s}
            className={cn(
              "inline-flex shrink-0 items-center gap-2 rounded-full px-4 py-2 text-sm font-semibold transition",
              status === s
                ? "bg-primary text-white"
                : "bg-card text-ink-muted shadow-card hover:text-primary"
            )}
          >
            {s ? partnershipLabel(s) : "Semua"}
            <span
              className={cn(
                "rounded-full px-1.5 text-xs",
                status === s ? "bg-white/20" : "bg-muted"
              )}
            >
              {s ? count(s) : (all.data?.length ?? 0)}
            </span>
          </button>
        ))}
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
          icon={Handshake}
          title={
            status
              ? `Tidak ada kemitraan berstatus "${partnershipLabel(status)}"`
              : "Belum ada kemitraan"
          }
          description="Kemitraan dibuat otomatis ketika proposal diterima oleh pihak penerima."
        />
      )}
    </>
  );
}
