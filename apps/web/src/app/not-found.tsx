import Link from "next/link";
import { Compass } from "lucide-react";
import { Logo } from "@/components/koneksa/Logo";
import { Button } from "@/components/ui/button";

export default function NotFound() {
  return (
    <main className="flex min-h-dvh flex-col items-center justify-center gap-6 px-4 text-center">
      <Logo />
      <span className="flex size-20 items-center justify-center rounded-full bg-lightprimary text-primary">
        <Compass className="size-10" aria-hidden="true" />
      </span>
      <div>
        <h1 className="text-3xl font-bold text-ink">Halaman tidak ditemukan</h1>
        <p className="mt-2 text-ink-muted">Tautan mungkin salah, atau data ini bukan milik Anda.</p>
      </div>
      <Button asChild>
        <Link href="/">Kembali ke beranda</Link>
      </Button>
    </main>
  );
}
