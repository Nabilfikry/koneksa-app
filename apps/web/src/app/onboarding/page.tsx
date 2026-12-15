import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { Building2, Store } from "lucide-react";
import { Logo } from "@/components/koneksa/Logo";
import { OrgProfileForm } from "@/modules/organization/OrgProfileForm";
import { ThemeToggle } from "@/components/koneksa/ThemeToggle";
import { Card, CardContent } from "@/components/ui/card";
import { homeFor, requireRole } from "@/lib/session";

export const metadata: Metadata = { title: "Lengkapi profil" };
export const dynamic = "force-dynamic";

/** Wajib mengisi profil organisasi sebelum fitur lain terbuka. */
export default async function OnboardingPage() {
  const me = await requireRole(["umkm", "mitra"], "/onboarding");
  if (me.org) redirect(homeFor(me));
  const type = me.role as "umkm" | "mitra";
  const Icon = type === "umkm" ? Store : Building2;

  return (
    <div className="min-h-dvh bg-canvas">
      <header className="flex h-16 items-center justify-between px-4 sm:px-8">
        <Logo />
        <ThemeToggle />
      </header>
      <main className="mx-auto max-w-3xl px-4 pt-4 pb-16">
        <div className="mb-6 flex items-start gap-4 rounded-xl bg-lightprimary p-5 sm:p-6">
          <span className="flex size-12 shrink-0 items-center justify-center rounded-full bg-primary text-white">
            <Icon className="size-6" aria-hidden="true" />
          </span>
          <div>
            <p className="text-sm font-semibold text-primary">Langkah 1 dari 1</p>
            <h1 className="mt-0.5 text-2xl font-bold text-ink">
              Halo {me.name.split(" ")[0]}, lengkapi profil{" "}
              {type === "umkm" ? "usaha" : "organisasi"} Anda
            </h1>
            <p className="mt-1.5 text-sm text-ink-muted">
              Profil disimpan sebagai draft. Anda bisa mempublikasikannya ke direktori setelah email
              terverifikasi
              {type === "umkm" ? " dan minimal satu produk ditambahkan" : ""}.
            </p>
          </div>
        </div>
        <Card>
          <CardContent>
            <OrgProfileForm type={type} redirectTo="/app" submitLabel="Simpan & lanjutkan" />
          </CardContent>
        </Card>
      </main>
    </div>
  );
}
