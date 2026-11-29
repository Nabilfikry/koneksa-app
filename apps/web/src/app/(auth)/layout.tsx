import Link from "next/link";
import { CheckCircle2 } from "lucide-react";
import { Logo } from "@/components/koneksa/Logo";

/** Layout autentikasi ala MaterialM: panel ilustrasi biru muda + kartu form. */
export default function AuthLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="grid min-h-dvh lg:grid-cols-[1.1fr_1fr]">
      <aside className="relative hidden overflow-hidden bg-lightprimary lg:flex lg:flex-col lg:justify-between lg:p-12">
        <Link href="/" aria-label="KONEKSA beranda">
          <Logo />
        </Link>
        <div className="relative z-10 max-w-md">
          <h2 className="text-4xl leading-tight font-bold text-ink">
            Dari pertemuan bisnis menjadi{" "}
            <span className="text-primary">kemitraan yang tercatat</span>.
          </h2>
          <ul className="mt-8 flex flex-col gap-4">
            {[
              "Kesepakatan berversi yang disetujui kedua pihak",
              "Progres dan hasil tercatat kronologis",
              "Dipantau Pemerintah Daerah secara agregat",
            ].map((t) => (
              <li key={t} className="flex items-center gap-3 text-ink-muted">
                <CheckCircle2 className="size-5 shrink-0 text-primary" aria-hidden="true" /> {t}
              </li>
            ))}
          </ul>
        </div>
        <p className="relative z-10 text-sm text-ink-subtle">Techcomfest 2027 · KONEKSA Core</p>
        <svg
          aria-hidden="true"
          viewBox="0 0 400 400"
          className="absolute -right-24 -bottom-24 size-[460px] text-primary opacity-15"
        >
          <circle cx="200" cy="200" r="190" fill="none" stroke="currentColor" strokeWidth="2" />
          <circle cx="200" cy="200" r="130" fill="none" stroke="currentColor" strokeWidth="2" />
          <circle cx="200" cy="200" r="70" fill="currentColor" />
        </svg>
      </aside>
      <main className="flex flex-col items-center justify-center px-4 py-10 sm:px-8">
        <Link href="/" className="mb-8 lg:hidden" aria-label="KONEKSA beranda">
          <Logo />
        </Link>
        <div className="w-full max-w-md">{children}</div>
      </main>
    </div>
  );
}
