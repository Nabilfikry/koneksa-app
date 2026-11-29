import { AppShell } from "@/components/koneksa/AppShell";
import { requireRole } from "@/lib/session";

export const dynamic = "force-dynamic";

/** Area Pemda terpisah agar tombol aksi UMKM/Mitra tidak pernah muncul di sini. */
export default async function PemdaLayout({ children }: { children: React.ReactNode }) {
  const me = await requireRole(["pemda", "admin"], "/pemda");
  return (
    <AppShell
      variant="pemda"
      user={{ name: me.name, email: me.email, emailVerified: true, orgName: me.name }}
    >
      {children}
    </AppShell>
  );
}
