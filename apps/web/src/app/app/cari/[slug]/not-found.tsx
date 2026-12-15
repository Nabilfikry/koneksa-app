import Link from "next/link";
import { SearchX } from "lucide-react";
import { EmptyState } from "@/components/koneksa/EmptyState";
import { Button } from "@/components/ui/button";

/** Profil tidak tersedia: tetap di panel Mitra, bukan halaman 404 publik. */
export default function UmkmNotFound() {
  return (
    <EmptyState
      icon={SearchX}
      title="Profil UMKM tidak ditemukan"
      description="Tautan mungkin salah, atau profil ini sudah tidak dipublikasikan oleh pemiliknya."
      action={
        <Button asChild>
          <Link href="/app/cari">Kembali ke Cari UMKM</Link>
        </Button>
      }
    />
  );
}
