"use client";

import { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { LayoutDashboard, Menu } from "lucide-react";
import { Logo } from "@/components/koneksa/Logo";
import { ThemeToggle } from "@/components/koneksa/ThemeToggle";
import { Button } from "@/components/ui/button";
import { Sheet, SheetContent, SheetDescription, SheetTitle } from "@/components/ui/sheet";
import { publicFonts } from "@/lib/public-fonts";
import { cn } from "@/lib/utils";

const LINKS = [
  { href: "/#alur", label: "Cara kerja" },
  { href: "/#peran", label: "Untuk siapa" },
  { href: "/umkm", label: "Direktori UMKM" },
  { href: "/#tanya", label: "Tanya jawab" },
];

const SOLID = "bg-ink text-canvas shadow-none hover:bg-ink/85";
const QUIET = "hover:bg-muted hover:text-ink";

export function PublicHeader({ dashboardHref }: { dashboardHref: string | null }) {
  const pathname = usePathname() ?? "/";
  const [open, setOpen] = useState(false);
  const active = (href: string) => !href.includes("#") && pathname.startsWith(href);

  return (
    <header className={cn("public-surface sticky top-0 z-40 px-3 pt-3 sm:px-6", publicFonts)}>
      <div className="mx-auto flex h-16 max-w-6xl items-center gap-4 rounded-2xl border border-hairline bg-card/90 px-3 backdrop-blur-md sm:px-5">
        <Link href="/" aria-label="KONEKSA beranda" className="rounded-lg">
          <Logo />
        </Link>
        <nav aria-label="Navigasi publik" className="hidden items-center lg:flex">
          {LINKS.map((l) => (
            <Link
              key={l.href}
              href={l.href}
              className={cn(
                "rounded-full px-3.5 py-2 text-[15px] font-medium transition",
                active(l.href) ? "bg-muted text-ink" : "text-ink-muted hover:text-ink"
              )}
            >
              {l.label}
            </Link>
          ))}
        </nav>
        <div className="ml-auto flex items-center gap-2">
          <ThemeToggle />
          {dashboardHref ? (
            <Button asChild className={cn("hidden sm:inline-flex", SOLID)}>
              <Link href={dashboardHref}>
                <LayoutDashboard /> Dashboard
              </Link>
            </Button>
          ) : (
            <>
              <Button variant="ghost" asChild className={cn("hidden sm:inline-flex", QUIET)}>
                <Link href="/login">Masuk</Link>
              </Button>
              <Button asChild className={cn("hidden sm:inline-flex", SOLID)}>
                <Link href="/register">Daftar gratis</Link>
              </Button>
            </>
          )}
          <Button
            variant="ghost"
            size="icon"
            className={cn("lg:hidden", QUIET)}
            onClick={() => setOpen(true)}
            aria-label="Buka menu"
          >
            <Menu className="size-5" />
          </Button>
        </div>
      </div>
      <Sheet open={open} onOpenChange={setOpen}>
        <SheetContent side="right" className={cn("public-surface gap-2 bg-card p-5", publicFonts)}>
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
                active(l.href) ? "bg-muted text-ink" : "text-ink-muted"
              )}
            >
              {l.label}
            </Link>
          ))}
          <div className="mt-auto flex flex-col gap-2 pt-6">
            {dashboardHref ? (
              <Button asChild size="lg" className={SOLID}>
                <Link href={dashboardHref}>Buka Dashboard</Link>
              </Button>
            ) : (
              <>
                <Button asChild size="lg" className={SOLID}>
                  <Link href="/register">Daftar gratis</Link>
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
