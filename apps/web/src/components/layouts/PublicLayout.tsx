"use client";

import { useState, type ReactNode } from "react";
import Link from "next/link";
import { Menu, X } from "lucide-react";
import { KoneksaLogo } from "@/components/KoneksaLogo";
import { EvaluationHeaderBar } from "@/components/EvaluationHeaderBar";
import { Button } from "@/components/ui/button";

export function PublicLayout({ children }: { children: ReactNode }) {
  const [mobileNavOpen, setMobileNavOpen] = useState(false);

  return (
    <div className="flex min-h-screen flex-col bg-canvas text-ink">
      <EvaluationHeaderBar />

      <header className="sticky top-0 z-40 border-b border-hairline bg-white/95 backdrop-blur">
        <div className="mx-auto flex h-14 max-w-7xl items-center justify-between gap-4 px-4 sm:px-6 lg:px-8">
          <Link
            href="/"
            className="rounded-md focus-visible:ring-2 focus-visible:ring-primary-500 focus-visible:outline-none"
          >
            <KoneksaLogo />
          </Link>

          <nav className="hidden items-center gap-6 md:flex" aria-label="Navigasi Utama">
            <a
              href="#ekosistem"
              className="text-[13px] font-medium text-ink-secondary transition hover:text-ink"
            >
              Ekosistem
            </a>
            <a
              href="#direktori"
              className="text-[13px] font-medium text-ink-secondary transition hover:text-ink"
            >
              Direktori UMKM
            </a>
            <a
              href="#program"
              className="text-[13px] font-medium text-ink-secondary transition hover:text-ink"
            >
              Program &amp; Solusi
            </a>
          </nav>

          <div className="hidden items-center gap-2 md:flex">
            <Button
              variant="outline"
              size="sm"
              asChild
              className="h-9 rounded-lg border-hairline bg-white px-3.5 text-[13px] font-medium text-ink-secondary hover:border-neutral-300 hover:bg-canvas hover:text-ink"
            >
              <Link href="/login">Masuk</Link>
            </Button>
            <Button
              size="sm"
              asChild
              className="h-9 rounded-lg bg-primary-600 px-3.5 text-[13px] font-medium text-white shadow-xs hover:bg-primary-500"
            >
              <Link href="/register">Daftar</Link>
            </Button>
          </div>

          <Button
            variant="outline"
            size="icon"
            className="h-9 w-9 border-hairline bg-white text-ink-secondary hover:bg-canvas hover:text-ink md:hidden"
            aria-expanded={mobileNavOpen}
            aria-label="Buka menu navigasi publik"
            onClick={() => setMobileNavOpen((prev) => !prev)}
          >
            {mobileNavOpen ? <X className="h-4 w-4" /> : <Menu className="h-4 w-4" />}
          </Button>
        </div>

        {mobileNavOpen ? (
          <div className="border-t border-hairline bg-white px-4 py-3 md:hidden">
            <nav className="flex flex-col gap-2" aria-label="Navigasi Mobile">
              <a
                href="#ekosistem"
                onClick={() => setMobileNavOpen(false)}
                className="rounded-lg px-3 py-2 text-sm font-medium text-ink-secondary hover:bg-canvas hover:text-ink"
              >
                Ekosistem
              </a>
              <a
                href="#direktori"
                onClick={() => setMobileNavOpen(false)}
                className="rounded-lg px-3 py-2 text-sm font-medium text-ink-secondary hover:bg-canvas hover:text-ink"
              >
                Direktori UMKM
              </a>
              <a
                href="#program"
                onClick={() => setMobileNavOpen(false)}
                className="rounded-lg px-3 py-2 text-sm font-medium text-ink-secondary hover:bg-canvas hover:text-ink"
              >
                Program &amp; Solusi
              </a>
              <div className="mt-2 flex gap-2">
                <Button variant="outline" size="sm" asChild className="flex-1">
                  <Link href="/login">Masuk</Link>
                </Button>
                <Button size="sm" asChild className="flex-1 bg-primary-600 hover:bg-primary-500">
                  <Link href="/register">Daftar</Link>
                </Button>
              </div>
            </nav>
          </div>
        ) : null}
      </header>

      <main className="flex-1">{children}</main>

      <footer className="border-t border-hairline bg-white">
        <div className="mx-auto flex max-w-7xl flex-col items-center justify-between gap-3 px-4 py-6 text-xs text-ink-muted sm:flex-row sm:px-6 lg:px-8">
          <p>&copy; 2026 KONEKSA Platform — Ekosistem Kolaborasi UMKM Kota Bandung.</p>
          <p className="font-mono text-[11px]">Next.js · NestJS · tRPC · Better Auth · Drizzle</p>
        </div>
      </footer>
    </div>
  );
}
