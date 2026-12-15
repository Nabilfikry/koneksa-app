"use client";

import { useCallback } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { useHydrated } from "@/lib/hydration";
import { findById } from "@/lib/query-cache";
import { useTRPC } from "@/lib/trpc/client";
import type { RouterOutputs } from "@/lib/trpc/types";

export type ProposalSummary = RouterOutputs["proposal"]["list"][number];
export type ProposalDetailData = RouterOutputs["proposal"]["get"];

/** Ringkasan dari cache daftar, ditampilkan seketika selagi detail dimuat. */
export function useProposalSummary(id: string): ProposalSummary | undefined {
  const trpc = useTRPC();
  const qc = useQueryClient();
  // Render hydration pertama harus sama dengan SSR (cache server kosong).
  const hydrated = useHydrated();
  if (!hydrated) return undefined;
  return findById<ProposalSummary>(qc, [trpc.proposal.list.queryKey()], id);
}

/** Prefetch detail saat pengguna berniat membuka (dipakai bersama `intentProps`). */
export function usePrefetchProposal() {
  const trpc = useTRPC();
  const qc = useQueryClient();
  return useCallback(
    (id: string) => void qc.prefetchQuery(trpc.proposal.get.queryOptions({ id })),
    [qc, trpc]
  );
}
