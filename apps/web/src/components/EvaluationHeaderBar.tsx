"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { cn } from "@/lib/utils";

const mainRoutes = [
  { key: "landing", label: "Landing", href: "/" },
  { key: "umkm", label: "UMKM", href: "/dashboard/umkm" },
  { key: "mitra", label: "Mitra", href: "/dashboard/mitra" },
  { key: "pemda", label: "Pemda", href: "/dashboard/pemda" },
  { key: "admin", label: "Admin", href: "/dashboard/admin" },
];

const authRoutes = [
  { key: "login", label: "Masuk", href: "/login" },
  { key: "register", label: "Daftar", href: "/register" },
];

export function EvaluationHeaderBar() {
  const pathname = usePathname() || "/";

  const activeKey = pathname.startsWith("/dashboard/umkm")
    ? "umkm"
    : pathname.startsWith("/dashboard/mitra")
      ? "mitra"
      : pathname.startsWith("/dashboard/pemda")
        ? "pemda"
        : pathname.startsWith("/dashboard/admin")
          ? "admin"
          : pathname.startsWith("/login")
            ? "login"
            : pathname.startsWith("/register")
              ? "register"
              : "landing";

  return (
    <div
      className="border-b border-neutral-800 bg-neutral-900 text-neutral-100"
      role="region"
      aria-label="Navigasi Cepat Ekosistem KONEKSA"
    >
      <div className="mx-auto flex max-w-[1440px] flex-col gap-2 px-4 py-1.5 sm:px-6 lg:flex-row lg:items-center lg:justify-between">
        <div className="flex items-center gap-2.5">
          <span className="inline-flex items-center gap-1.5 rounded-full border border-primary-500/40 bg-primary-900/60 px-2.5 py-0.5 font-mono text-[11px] font-medium text-primary-200">
            <span className="h-1.5 w-1.5 rounded-full bg-secondary-500" aria-hidden="true" />
            KONEKSA WORKSPACE
          </span>
          <span className="hidden text-xs text-neutral-400 md:inline">
            Next.js + NestJS + tRPC · 4 Panel Role &amp; Auth
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          <nav className="flex flex-wrap items-center gap-1" aria-label="Pilih Halaman Utama">
            {mainRoutes.map((item) => (
              <Link
                key={item.key}
                href={item.href}
                aria-current={activeKey === item.key ? "page" : undefined}
                className={cn(
                  "inline-flex min-h-[28px] items-center rounded-md px-2.5 py-1 text-xs font-medium transition duration-150 focus-visible:ring-2 focus-visible:ring-primary-500 focus-visible:outline-none",
                  activeKey === item.key
                    ? "bg-primary-600 text-white shadow-xs"
                    : "text-neutral-300 hover:bg-neutral-800 hover:text-white"
                )}
              >
                {item.label}
              </Link>
            ))}
          </nav>

          <span
            className="mx-1 hidden h-4 w-px bg-neutral-800 sm:inline-block"
            aria-hidden="true"
          />

          <nav className="flex items-center gap-1" aria-label="Halaman Autentikasi">
            {authRoutes.map((auth) => (
              <Link
                key={auth.key}
                href={auth.href}
                aria-current={activeKey === auth.key ? "page" : undefined}
                className={cn(
                  "inline-flex min-h-[28px] items-center rounded-md border px-2.5 py-1 text-xs font-medium transition duration-150 focus-visible:ring-2 focus-visible:ring-primary-500 focus-visible:outline-none",
                  activeKey === auth.key
                    ? "border-primary-500 bg-primary-600 text-white"
                    : "border-neutral-700 bg-neutral-800/80 text-neutral-300 hover:border-neutral-600 hover:text-white"
                )}
              >
                {auth.label}
              </Link>
            ))}
          </nav>
        </div>
      </div>
    </div>
  );
}
