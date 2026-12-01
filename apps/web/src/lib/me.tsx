"use client";

import { createContext, useContext, useEffect, type ReactNode } from "react";
import { useRouter } from "next/navigation";
import { useQuery } from "@tanstack/react-query";
import type { inferRouterOutputs } from "@trpc/server";
import type { AppRouter } from "server/contract";
import { useTRPC } from "@/lib/trpc/client";

export type MeData = inferRouterOutputs<AppRouter>["auth"]["me"];

const MeContext = createContext<MeData | null>(null);

/**
 * Data pengguna login diambil sekali di layout server lalu disimpan di cache TanStack Query.
 * Halaman tidak perlu memanggil `getMe()` lagi di setiap navigasi, dan perubahan profil
 * cukup `invalidateQueries(trpc.auth.pathKey())` tanpa `router.refresh()`.
 */
export function MeProvider({ initial, children }: { initial: MeData; children: ReactNode }) {
  const trpc = useTRPC();
  // initialData dari server mengisi cache tanpa request ganda saat halaman pertama dimuat.
  const me = useQuery({
    ...trpc.auth.me.queryOptions(),
    initialData: initial,
    staleTime: 5 * 60 * 1000,
  });
  return <MeContext.Provider value={me.data ?? initial}>{children}</MeContext.Provider>;
}

export function useMe(): MeData {
  const me = useContext(MeContext);
  if (!me) throw new Error("useMe harus dipakai di dalam <MeProvider>");
  return me;
}

/** Organisasi milik pengguna. Hanya dipakai di area /app (layout menjamin org ada). */
export function useMyOrg() {
  const org = useMe().org;
  if (!org) throw new Error("Organisasi belum dibuat");
  return org;
}

/**
 * Guard tampilan untuk halaman khusus satu tipe organisasi. Keamanan tetap dijaga
 * tRPC (`umkmProcedure` dsb.); guard ini hanya mengalihkan UI tanpa round-trip server.
 */
export function OrgTypeGate({ type, children }: { type: "umkm" | "mitra"; children: ReactNode }) {
  const org = useMe().org;
  const router = useRouter();
  const allowed = org?.type === type;
  useEffect(() => {
    if (!org) router.replace("/onboarding");
    else if (!allowed) router.replace("/app");
  }, [org, allowed, router]);
  return allowed ? <>{children}</> : null;
}
