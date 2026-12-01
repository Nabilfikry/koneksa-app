import Link from "next/link";
import { Logo } from "@/components/koneksa/Logo";
import { PublicHeader } from "@/components/koneksa/PublicHeader";
import { publicFonts } from "@/lib/public-fonts";
import { getMe, homeFor } from "@/lib/session";
import { cn } from "@/lib/utils";

export default async function PublicLayout({ children }: { children: React.ReactNode }) {
  const me = await getMe();
  return (
    <div className="flex min-h-dvh flex-col">
      <PublicHeader dashboardHref={me ? homeFor(me) : null} />
      <main className="flex-1">{children}</main>
      <footer className={cn("public-surface border-t border-hairline bg-card", publicFonts)}>
        <div className="mx-auto flex max-w-6xl flex-col gap-6 px-4 py-10 sm:px-6 md:flex-row md:items-center md:justify-between">
          <div>
            <Logo />
            <p className="mt-3 max-w-sm text-sm text-ink-muted">
              Catatan kemitraan UMKM dan Mitra Industri, dari kebutuhan sampai hasil.
            </p>
          </div>
          <ul className="flex flex-wrap gap-x-6 gap-y-2 text-sm text-ink-muted">
            <li>
              <Link className="hover:text-ink" href="/umkm">
                Direktori UMKM
              </Link>
            </li>
            <li>
              <Link className="hover:text-ink" href="/#alur">
                Cara kerja
              </Link>
            </li>
            <li>
              <Link className="hover:text-ink" href="/register">
                Daftar akun
              </Link>
            </li>
          </ul>
        </div>
        <div className="border-t border-hairline px-4 py-5 text-center text-xs text-ink-subtle">
          © {new Date().getFullYear()} KONEKSA · Techcomfest 2027
        </div>
      </footer>
    </div>
  );
}
