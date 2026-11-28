import "server-only";

import { cache } from "react";
import { redirect } from "next/navigation";
import { TRPCClientError } from "@trpc/client";
import { createServerTrpcClient } from "@/lib/trpc/server";

/** Pengguna login + ringkasan organisasinya; null jika tidak ada sesi. Di-cache per request. */
export const getMe = cache(async () => {
  const trpc = await createServerTrpcClient();
  try {
    return await trpc.auth.me.query();
  } catch (err) {
    if (err instanceof TRPCClientError) return null;
    throw err;
  }
});

export type Me = NonNullable<Awaited<ReturnType<typeof getMe>>>;

/** Tujuan default setelah login sesuai role dan status onboarding. */
export function homeFor(me: Me): string {
  if (me.role === "pemda" || me.role === "admin") return "/pemda";
  if (!me.org) return "/onboarding";
  return "/app";
}

/** Guard server untuk layout: memastikan sesi & role, mengalihkan bila tidak sesuai. */
export async function requireRole(roles: readonly string[], next: string) {
  const me = await getMe();
  if (!me) redirect(`/login?next=${encodeURIComponent(next)}`);
  if (!roles.includes(me.role)) redirect(homeFor(me));
  return me;
}
