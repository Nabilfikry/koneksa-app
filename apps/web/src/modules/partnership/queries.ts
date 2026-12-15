"use client";

import { useCallback } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { useHydrated } from "@/lib/hydration";
import { findById } from "@/lib/query-cache";
import { useTRPC } from "@/lib/trpc/client";
import type { RouterOutputs } from "@/lib/trpc/types";

export type PartnershipSummary = RouterOutputs["partnership"]["list"][number];

/** Ringkasan dari cache daftar, ditampilkan seketika selagi detail dimuat. */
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

/** Prefetch detail saat pengguna berniat membuka (dipakai bersama `intentProps`). */
export function usePrefetchPartnership() {
  const trpc = useTRPC();
  const qc = useQueryClient();
  return useCallback(
    (id: string) => void qc.prefetchQuery(trpc.partnership.get.queryOptions({ id })),
    [qc, trpc]
  );
}
