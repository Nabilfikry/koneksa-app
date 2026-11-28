import Link from "next/link";
import { Logo } from "@/components/koneksa/Logo";
import { PublicHeader } from "@/components/koneksa/PublicHeader";
import { getMe, homeFor } from "@/lib/session";

export default async function PublicLayout({ children }: { children: React.ReactNode }) {
  const me = await getMe();
  return (
    <div className="flex min-h-dvh flex-col">
      <PublicHeader dashboardHref={me ? homeFor(me) : null} />
      <main className="flex-1">{children}</main>
      <footer className="border-t border-hairline bg-card">
        <div className="mx-auto grid max-w-7xl gap-8 px-4 py-10 sm:px-6 md:grid-cols-[2fr_1fr_1fr]">
          <div className="max-w-sm">
            <Logo />
            <p className="mt-3 text-sm leading-relaxed text-ink-muted">
              Pencatat siklus hidup kemitraan UMKM dan Mitra Industri, dari kebutuhan sampai hasil,
              yang dapat dipantau Pemerintah Daerah.
            </p>
          </div>
          <div>
            <p className="text-sm font-semibold text-ink">Jelajahi</p>
            <ul className="mt-3 flex flex-col gap-2 text-sm text-ink-muted">
              <li>
                <Link className="hover:text-primary" href="/umkm">
                  Direktori UMKM
                </Link>
              </li>
              <li>
                <Link className="hover:text-primary" href="/#alur">
                  Cara kerja
                </Link>
              </li>
              <li>
                <Link className="hover:text-primary" href="/register">
                  Daftar akun
                </Link>
              </li>
            </ul>
          </div>
          <div>
            <p className="text-sm font-semibold text-ink">Catatan</p>
            <p className="mt-3 text-sm leading-relaxed text-ink-muted">
              KONEKSA tidak memproses pembayaran, transfer investasi, atau bagi hasil. Nilai hasil
              kemitraan bersifat deklaratif.
            </p>
          </div>
        </div>
        <div className="border-t border-hairline py-5 text-center text-xs text-ink-subtle">
          © {new Date().getFullYear()} KONEKSA · Techcomfest 2027
        </div>
      </footer>
    </div>
  );
}
