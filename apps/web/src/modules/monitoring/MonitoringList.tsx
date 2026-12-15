"use client";

import { useDeferredValue, useState } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { keepPreviousData } from "@tanstack/react-query";
import { ListChecks, Search, X } from "lucide-react";
import { EmptyState } from "@/components/koneksa/EmptyState";
import { PageHeader } from "@/components/koneksa/PageHeader";
import { PartnershipRow } from "@/modules/partnership/PartnershipRow";
import { Button } from "@/components/ui/button";
import { DatePicker } from "@/components/ui/date-picker";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import {
  COLLAB_TYPES,
  COLLAB_TYPE_LABEL,
  PARTNERSHIP_STATUSES,
  STALLED_DAYS,
  partnershipLabel,
  type CollabType,
  type PartnershipStatus,
} from "@/lib/domain";
import { useTRPC } from "@/lib/trpc/client";
import { useHydratedQuery } from "@/lib/hydration";

/** FR-29.1: daftar kemitraan dengan filter pihak, jenis, status, dan periode (read-only). */
export function MonitoringList() {
  const trpc = useTRPC();
  const router = useRouter();
  const pathname = usePathname();
  const params = useSearchParams();
  const [q, setQ] = useState(params.get("q") ?? "");
  const dq = useDeferredValue(q.trim());
  const status = PARTNERSHIP_STATUSES.includes(params.get("status") as PartnershipStatus)
    ? (params.get("status") as PartnershipStatus)
    : undefined;
  const type = COLLAB_TYPES.includes(params.get("type") as CollabType)
    ? (params.get("type") as CollabType)
    : undefined;
  const stalledOnly = params.get("stalled") === "1";
  const from = params.get("from") ?? "";
  const to = params.get("to") ?? "";

  const list = useHydratedQuery({
    ...trpc.monitoring.partnerships.queryOptions({
      q: dq || undefined,
      status,
      type,
      stalledOnly: stalledOnly || undefined,
      from: from || undefined,
      to: to || undefined,
    }),
    placeholderData: keepPreviousData,
    refetchInterval: 30_000,
  });

  const set = (k: string, v: string | null) => {
    const sp = new URLSearchParams(params.toString());
    if (v) sp.set(k, v);
    else sp.delete(k);
    router.replace(`${pathname}?${sp.toString()}`, { scroll: false });
  };
  const hasFilter = Boolean(dq || status || type || stalledOnly || from || to);

  return (
    <>
      <PageHeader
        title="Daftar Kemitraan"
        description="Telusuri pihak, jenis, status, dan periode. Buka kemitraan untuk melihat kesepakatan, progres, dan hasil."
        crumbs={[{ label: "Monitoring", href: "/pemda" }, { label: "Daftar Kemitraan" }]}
      />
      <div className="mb-5 rounded-xl bg-card p-4 shadow-card dark:border dark:border-hairline">
        <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-[2fr_1fr_1fr_1fr_1fr]">
          <div className="relative">
            <label htmlFor="mon-q" className="sr-only">
              Cari pihak atau judul
            </label>
            <Search
              className="pointer-events-none absolute top-1/2 left-3.5 size-4 -translate-y-1/2 text-ink-subtle"
              aria-hidden="true"
            />
            <Input
              id="mon-q"
              value={q}
              onChange={(e) => setQ(e.target.value)}
              placeholder="Cari nama UMKM, Mitra, atau judul…"
              className="pl-10"
            />
          </div>
          <Select
            aria-label="Status"
            value={status ?? ""}
            onValueChange={(v) => set("status", v || null)}
            options={[
              { value: "", label: "Semua status" },
              ...PARTNERSHIP_STATUSES.map((s) => ({ value: s, label: partnershipLabel(s) })),
            ]}
          />
          <Select
            aria-label="Jenis"
            value={type ?? ""}
            onValueChange={(v) => set("type", v || null)}
            options={[
              { value: "", label: "Semua jenis" },
              ...COLLAB_TYPES.map((t) => ({ value: t, label: COLLAB_TYPE_LABEL[t] })),
            ]}
          />
          <DatePicker
            aria-label="Dibuat sejak"
            placeholder="Dibuat sejak"
            clearable
            value={from}
            onChange={(v) => set("from", v || null)}
          />
          <DatePicker
            aria-label="Dibuat sampai"
            placeholder="Dibuat sampai"
            clearable
            value={to}
            onChange={(v) => set("to", v || null)}
          />
        </div>
        <div className="mt-3 flex flex-wrap items-center gap-2">
          <button
            type="button"
            aria-pressed={stalledOnly}
            onClick={() => set("stalled", stalledOnly ? null : "1")}
            className={
              stalledOnly
                ? "rounded-full bg-error px-3.5 py-1.5 text-xs font-semibold text-white"
                : "rounded-full bg-lighterror px-3.5 py-1.5 text-xs font-semibold text-error-emphasis"
            }
          >
            Hanya macet &gt; {STALLED_DAYS} hari
          </button>
          {hasFilter ? (
            <Button
              variant="ghost"
              size="sm"
              onClick={() => {
                setQ("");
                router.replace(pathname, { scroll: false });
              }}
            >
              <X /> Hapus filter
            </Button>
          ) : null}
          <span className="ml-auto text-sm text-ink-muted" aria-live="polite">
            {list.data ? `${list.data.length} kemitraan` : ""}
          </span>
        </div>
      </div>

      {list.isLoading ? (
        <div className="flex flex-col gap-3">
          {Array.from({ length: 5 }).map((_, i) => (
            <Skeleton key={i} className="h-20 rounded-xl" />
          ))}
        </div>
      ) : list.data?.length ? (
        <div className="flex flex-col gap-3">
          {list.data.map((p) => (
            <PartnershipRow key={p.id} p={p} href={`/pemda/kemitraan/${p.id}`} />
          ))}
        </div>
      ) : (
        <EmptyState
          icon={ListChecks}
          title="Tidak ada kemitraan yang cocok"
          description="Ubah kata kunci atau filter status, jenis, dan periode."
        />
      )}
    </>
  );
}
