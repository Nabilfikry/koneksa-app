"use client";

import { useCallback } from "react";
import { useQueryClient, type QueryClient, type QueryKey } from "@tanstack/react-query";
import type { inferRouterOutputs } from "@trpc/server";
import type { AppRouter } from "server/contract";
import { useHydrated } from "@/lib/hydration";
import { useTRPC } from "@/lib/trpc/client";

type Outputs = inferRouterOutputs<AppRouter>;
export type PartnershipSummary = Outputs["partnership"]["list"][number];
export type ProposalSummary = Outputs["proposal"]["list"][number];
export type ProposalDetailData = Outputs["proposal"]["get"];

/**
 * Mencari satu entitas (berdasarkan `id`) di semua cache yang sudah dimuat, misalnya di
 * daftar kemitraan, dashboard (`recent`, `tasks[].partnership`), atau monitoring Pemda.
 * Dipakai untuk menampilkan ringkasan seketika saat halaman detail belum selesai dimuat.
 */
function findById<T>(qc: QueryClient, keys: QueryKey[], id: string): T | undefined {
  const visit = (value: unknown, depth: number): T | undefined => {
    if (!value || typeof value !== "object" || depth > 3) return undefined;
    if (Array.isArray(value)) {
      for (const item of value) {
        const hit = visit(item, depth + 1);
        if (hit) return hit;
      }
      return undefined;
    }
    const record = value as Record<string, unknown>;
    if (record.id === id && typeof record.title === "string") return record as T;
    for (const child of Object.values(record)) {
      if (child && typeof child === "object") {
        const hit = visit(child, depth + 1);
        if (hit) return hit;
      }
    }
    return undefined;
  };
  for (const key of keys) {
    for (const [, data] of qc.getQueriesData({ queryKey: key })) {
      const hit = visit(data, 0);
      if (hit) return hit;
    }
  }
  return undefined;
}

export function usePartnershipSummary(id: string): PartnershipSummary | undefined {
  const trpc = useTRPC();
  const qc = useQueryClient();
  // Render hydration pertama harus sama dengan SSR (cache server kosong).
  const hydrated = useHydrated();
  if (!hydrated) return undefined;
  return findById<PartnershipSummary>(
    qc,
    [
      trpc.partnership.list.queryKey(),
      trpc.partnership.dashboard.queryKey(),
      trpc.monitoring.pathKey(),
    ],
    id
  );
}

export function useProposalSummary(id: string): ProposalSummary | undefined {
  const trpc = useTRPC();
  const qc = useQueryClient();
  const hydrated = useHydrated();
  if (!hydrated) return undefined;
  return findById<ProposalSummary>(qc, [trpc.proposal.list.queryKey()], id);
}

/**
 * Prefetch detail saat pengguna menunjukkan niat membuka (hover/fokus/sentuh link),
 * sehingga data biasanya sudah ada di cache ketika halaman detail dibuka.
 */
export function usePrefetchDetail() {
  const trpc = useTRPC();
  const qc = useQueryClient();
  const partnership = useCallback(
    (id: string) => void qc.prefetchQuery(trpc.partnership.get.queryOptions({ id })),
    [qc, trpc]
  );
  const proposal = useCallback(
    (id: string) => void qc.prefetchQuery(trpc.proposal.get.queryOptions({ id })),
    [qc, trpc]
  );
  return { partnership, proposal };
}

/** Props handler untuk `<Link>`: memicu prefetch di hover, fokus keyboard, dan sentuhan. */
export function intentProps(run: () => void) {
  return { onMouseEnter: run, onFocus: run, onTouchStart: run };
}
