import { redirect } from "next/navigation";
import { AppShell } from "@/components/koneksa/AppShell";
import { MeProvider } from "@/lib/me";
import { requireRole } from "@/lib/session";

export const dynamic = "force-dynamic";

/**
 * Area UMKM & Mitra. Sesi & role dicek sekali di layout (tidak dirender ulang saat pindah
 * halaman); data pengguna lalu dibagikan ke halaman lewat `MeProvider`.
 * tRPC tetap memeriksa role & kepemilikan pada setiap data.
 */
export default async function OrgAppLayout({ children }: { children: React.ReactNode }) {
  const me = await requireRole(["umkm", "mitra"], "/app");
  if (!me.org) redirect("/onboarding");
  return (
    <MeProvider initial={me}>
      <AppShell variant={me.org.type}>{children}</AppShell>
    </MeProvider>
  );
}
