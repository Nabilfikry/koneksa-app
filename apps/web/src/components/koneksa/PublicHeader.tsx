"use client";

import { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { LayoutDashboard, Menu } from "lucide-react";
import { Logo } from "@/components/koneksa/Logo";
import { ThemeToggle } from "@/components/koneksa/ThemeToggle";
import { Button } from "@/components/ui/button";
import { Sheet, SheetContent, SheetDescription, SheetTitle } from "@/components/ui/sheet";
import { cn } from "@/lib/utils";

const LINKS = [
  { href: "/", label: "Beranda" },
  { href: "/umkm", label: "Direktori UMKM" },
  { href: "/#alur", label: "Cara Kerja" },
  { href: "/#peran", label: "Untuk Siapa" },
];

export function PublicHeader({ dashboardHref }: { dashboardHref: string | null }) {
  const pathname = usePathname() ?? "/";
  const [open, setOpen] = useState(false);
  const active = (href: string) =>
    href === "/" ? pathname === "/" : pathname.startsWith(href) && !href.includes("#");

  return (
    <header className="sticky top-0 z-40 border-b border-hairline/70 bg-card/85 backdrop-blur-md">
      <div className="mx-auto flex h-16 max-w-7xl items-center gap-6 px-4 sm:h-[72px] sm:px-6">
        <Link href="/" aria-label="KONEKSA beranda">
          <Logo />
        </Link>
        <nav aria-label="Navigasi publik" className="hidden items-center gap-1 md:flex">
          {LINKS.map((l) => (
            <Link
              key={l.href}
              href={l.href}
              className={cn(
                "rounded-full px-4 py-2 text-[15px] font-medium transition",
                active(l.href)
                  ? "bg-lightprimary text-primary"
                  : "text-ink-muted hover:text-primary"
              )}
            >
              {l.label}
            </Link>
          ))}
        </nav>
        <div className="ml-auto flex items-center gap-2">
          <ThemeToggle />
          {dashboardHref ? (
            <Button asChild className="hidden sm:inline-flex">
              <Link href={dashboardHref}>
                <LayoutDashboard /> Dashboard
              </Link>
            </Button>
          ) : (
            <>
              <Button variant="ghost" asChild className="hidden sm:inline-flex">
                <Link href="/login">Masuk</Link>
              </Button>
              <Button asChild className="hidden sm:inline-flex">
                <Link href="/register">Daftar Gratis</Link>
              </Button>
            </>
          )}
          <Button
            variant="ghost"
            size="icon"
            className="md:hidden"
            onClick={() => setOpen(true)}
            aria-label="Buka menu"
          >
            <Menu className="size-5" />
          </Button>
        </div>
      </div>
      <Sheet open={open} onOpenChange={setOpen}>
        <SheetContent side="right" className="gap-2 p-5">
          <SheetTitle className="mb-4">
            <Logo />
          </SheetTitle>
          <SheetDescription className="sr-only">Menu navigasi</SheetDescription>
          {LINKS.map((l) => (
            <Link
              key={l.href}
              href={l.href}
              onClick={() => setOpen(false)}
              className={cn(
                "rounded-full px-4 py-3 text-base font-medium",
                active(l.href) ? "bg-lightprimary text-primary" : "text-ink-muted"
              )}
            >
              {l.label}
            </Link>
          ))}
          <div className="mt-auto flex flex-col gap-2 pt-6">
            {dashboardHref ? (
              <Button asChild size="lg">
                <Link href={dashboardHref}>Buka Dashboard</Link>
              </Button>
            ) : (
              <>
                <Button asChild size="lg">
                  <Link href="/register">Daftar Gratis</Link>
                </Button>
                <Button asChild size="lg" variant="outline">
                  <Link href="/login">Masuk</Link>
                </Button>
              </>
            )}
          </div>
        </SheetContent>
      </Sheet>
    </header>
  );
}
