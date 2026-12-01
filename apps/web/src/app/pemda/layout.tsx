import { AppShell } from "@/components/koneksa/AppShell";
import { MeProvider } from "@/lib/me";
import { requireRole } from "@/lib/session";

export const dynamic = "force-dynamic";

/** Area Pemda terpisah agar tombol aksi UMKM/Mitra tidak pernah muncul di sini. */
export default async function PemdaLayout({ children }: { children: React.ReactNode }) {
  const me = await requireRole(["pemda", "admin"], "/pemda");
  return (
    <MeProvider initial={me}>
      <AppShell variant="pemda">{children}</AppShell>
    </MeProvider>
  );
}
