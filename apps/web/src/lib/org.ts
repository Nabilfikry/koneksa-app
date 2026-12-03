import "server-only";

import { redirect } from "next/navigation";
import { getMe } from "@/lib/session";

/** Guard halaman khusus satu tipe organisasi (mis. Produk hanya UMKM). */
export async function requireOrgType(type: "umkm" | "mitra") {
  const me = await getMe();
  if (!me?.org) redirect("/onboarding");
  if (me.org.type !== type) redirect("/app");
  return me;
}
