import { redirect } from "next/navigation";
import { AppShell } from "@/components/koneksa/AppShell";
import { requireRole } from "@/lib/session";

export const dynamic = "force-dynamic";

/** Area UMKM & Mitra. Role dicek lagi di server; tRPC tetap memeriksa kepemilikan per data. */
export default async function OrgAppLayout({ children }: { children: React.ReactNode }) {
  const me = await requireRole(["umkm", "mitra"], "/app");
  if (!me.org) redirect("/onboarding");
  return (
    <AppShell
      variant={me.org.type}
      user={{
        name: me.name,
        email: me.email,
        emailVerified: me.emailVerified,
        orgName: me.org.name,
      }}
    >
      {children}
    </AppShell>
  );
}
