"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  Building2,
  ChevronRight,
  ClipboardCheck,
  FileText,
  GraduationCap,
  HelpCircle,
  Home,
  Landmark,
  LayoutDashboard,
  LogOut,
  Menu,
  Package,
  PanelLeftClose,
  PanelLeftOpen,
  PieChart,
  Search,
  ShieldAlert,
  ShieldCheck,
  ShoppingBag,
  Sparkles,
  Store,
  UserCog,
  Users,
  X,
  type LucideIcon,
} from "lucide-react";
import { toast } from "sonner";
import { KoneksaLogo } from "@/components/KoneksaLogo";
import { StatusBadge, type StatusTone } from "@/components/StatusBadge";
import { EvaluationHeaderBar } from "@/components/EvaluationHeaderBar";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { signOut, useSession } from "@/lib/auth/client";
import { cn } from "@/lib/utils";

export type RoleKey = "umkm" | "mitra" | "pemda" | "admin";

interface NavItem {
  key: string;
  label: string;
  href: string;
  badge?: string;
  icon: LucideIcon;
}

interface RoleConfig {
  name: string;
  badge: string;
  tone: StatusTone;
  avatarClass: string;
  actorName: string;
  actorSubtitle: string;
  menu: NavItem[];
  guideSteps: Array<{ title: string; desc: string }>;
}

const roleConfigs: Record<RoleKey, RoleConfig> = {
  umkm: {
    name: "Pelaku UMKM",
    badge: "UMKM",
    tone: "primary",
    avatarClass: "bg-primary-100 text-primary-700",
    actorName: "Kopi Puntang Sejahtera",
    actorSubtitle: "Pelaku Usaha Kuliner",
    menu: [
      {
        key: "ringkasan",
        label: "Ringkasan Usaha",
        href: "/dashboard/umkm",
        icon: LayoutDashboard,
      },
      { key: "produk", label: "Produk & Stok", href: "/dashboard/umkm#produk", icon: Package },
      { key: "kasir", label: "Catat Kasir", href: "/dashboard/umkm#kasir", icon: ShoppingBag },
      {
        key: "kemitraan",
        label: "Tawaran Mitra",
        href: "/dashboard/umkm#kemitraan",
        badge: "2",
        icon: Sparkles,
      },
      {
        key: "program",
        label: "Program Pemda",
        href: "/dashboard/umkm#program",
        icon: GraduationCap,
      },
    ],
    guideSteps: [
      { title: "1. Lengkapi Profil Usaha", desc: "Isi identitas usaha dan kategori produk Anda." },
      {
        title: "2. Kelola Produk & Kasir",
        desc: "Catat varian produk, restock, dan penjualan harian.",
      },
      {
        title: "3. Ajukan Verifikasi & Program",
        desc: "Ikuti program Pemda dan terima tawaran Mitra.",
      },
    ],
  },
  mitra: {
    name: "Mitra Industri",
    badge: "MITRA",
    tone: "secondary",
    avatarClass: "bg-secondary-100 text-secondary-700",
    actorName: "PT Akselerasi Nusantara",
    actorSubtitle: "Mitra Solusi & Distribusi",
    menu: [
      {
        key: "ringkasan",
        label: "Ringkasan Mitra",
        href: "/dashboard/mitra",
        icon: LayoutDashboard,
      },
      {
        key: "direktori",
        label: "Direktori UMKM",
        href: "/dashboard/mitra#direktori",
        icon: Store,
      },
      {
        key: "proposal",
        label: "Proposal Kolaborasi",
        href: "/dashboard/mitra#proposal",
        icon: FileText,
      },
      { key: "solusi", label: "Solusi Digital", href: "/dashboard/mitra#solusi", icon: Building2 },
    ],
    guideSteps: [
      { title: "1. Lengkapi Profil Organisasi", desc: "Tentukan jenis dukungan kerja sama mitra." },
      {
        title: "2. Cari UMKM Terverifikasi",
        desc: "Filter direktori berdasarkan sektor dan kebutuhan.",
      },
      {
        title: "3. Kirim Proposal & Pantau",
        desc: "Ajukan kolaborasi dan catat progres kemitraan.",
      },
    ],
  },
  pemda: {
    name: "Pemerintah Daerah",
    badge: "PEMDA",
    tone: "success",
    avatarClass: "bg-success-light text-success-dark",
    actorName: "Dinas KUKM Kota Bandung",
    actorSubtitle: "Petugas Pembinaan Daerah",
    menu: [
      { key: "monitoring", label: "Monitoring Daerah", href: "/dashboard/pemda", icon: PieChart },
      {
        key: "verifikasi",
        label: "Verifikasi UMKM",
        href: "/dashboard/pemda#verifikasi",
        badge: "5",
        icon: ClipboardCheck,
      },
      { key: "program", label: "Kelola Program", href: "/dashboard/pemda#program", icon: Landmark },
      {
        key: "mediasi",
        label: "Fasilitasi & Mediasi",
        href: "/dashboard/pemda#mediasi",
        icon: ShieldCheck,
      },
    ],
    guideSteps: [
      {
        title: "1. Tinjau Antrean Verifikasi",
        desc: "Verifikasi kelayakan administratif profil UMKM.",
      },
      { title: "2. Terbitkan Program & Kuota", desc: "Buka pendaftaran serta kirim undangan VIP." },
      {
        title: "3. Pantau Kemitraan & Ekspor",
        desc: "Tindak lanjuti mediasi dan ekspor rekap CSV.",
      },
    ],
  },
  admin: {
    name: "Superadmin",
    badge: "ADMIN",
    tone: "info",
    avatarClass: "bg-info-light text-info-dark",
    actorName: "Admin Sistem KONEKSA",
    actorSubtitle: "Pengelola Teknis Platform",
    menu: [
      {
        key: "overview",
        label: "Ringkasan Sistem",
        href: "/dashboard/admin",
        icon: LayoutDashboard,
      },
      { key: "pengguna", label: "Manajemen Akun", href: "/dashboard/admin#pengguna", icon: Users },
      { key: "pemda", label: "Buat Akun Pemda", href: "/dashboard/admin#pemda", icon: UserCog },
      { key: "audit", label: "Audit Trail", href: "/dashboard/admin#audit", icon: ShieldAlert },
    ],
    guideSteps: [
      { title: "1. Kelola Status Pengguna", desc: "Aktifkan atau nonaktifkan akun secara aman." },
      {
        title: "2. Provision Akun Pemda",
        desc: "Buat akun petugas dinas dengan wajib ganti sandi.",
      },
      { title: "3. Audit Aktivitas Kritis", desc: "Telusuri log administratif lintas role." },
    ],
  },
};

export function DashboardShell({ children }: { children: ReactNode }) {
  const pathname = usePathname() || "/dashboard/umkm";
  const router = useRouter();
  const { data: session } = useSession();
  const [collapsed, setCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [showGuide, setShowGuide] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const searchInputRef = useRef<HTMLInputElement>(null);

  const activeRole: RoleKey = pathname.includes("/dashboard/mitra")
    ? "mitra"
    : pathname.includes("/dashboard/pemda")
      ? "pemda"
      : pathname.includes("/dashboard/admin")
        ? "admin"
        : "umkm";

  const config = roleConfigs[activeRole];
  const displayName = session?.user?.name || config.actorName;
  const displayEmail = session?.user?.email || "pratinjau@koneksa.id";
  const initials = displayName
    .split(" ")
    .slice(0, 2)
    .map((w) => w[0])
    .join("")
    .toUpperCase();

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "b") {
        e.preventDefault();
        setCollapsed((prev) => !prev);
      }
      if (
        e.key === "/" &&
        document.activeElement?.tagName !== "INPUT" &&
        document.activeElement?.tagName !== "TEXTAREA"
      ) {
        e.preventDefault();
        searchInputRef.current?.focus();
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);

  async function handleLogout() {
    try {
      await signOut();
      toast.success("Sesi berhasil diakhiri.");
      router.push("/login");
    } catch {
      toast.error("Gagal mengakhiri sesi.");
    }
  }

  return (
    <div className="flex min-h-screen flex-col bg-canvas text-ink">
      <EvaluationHeaderBar />

      <div className="flex flex-1">
        {/* Desktop Sidebar */}
        <aside
          className={cn(
            "hidden shrink-0 flex-col border-r border-sidebar-border bg-sidebar transition-all duration-200 lg:flex",
            collapsed ? "w-[72px]" : "w-64"
          )}
        >
          <div className="flex h-14 items-center justify-between border-b border-sidebar-border px-4">
            <Link href="/" className="overflow-hidden">
              <KoneksaLogo showWordmark={!collapsed} size="sm" />
            </Link>
            <Button
              variant="ghost"
              size="icon"
              className="h-8 w-8 text-ink-muted hover:text-ink"
              onClick={() => setCollapsed((prev) => !prev)}
              aria-label={collapsed ? "Perluas sidebar" : "Lipat sidebar"}
              title="Toggle Sidebar (Ctrl+B)"
            >
              {collapsed ? (
                <PanelLeftOpen className="h-4 w-4" />
              ) : (
                <PanelLeftClose className="h-4 w-4" />
              )}
            </Button>
          </div>

          <div className="flex-1 overflow-y-auto px-3 py-4">
            {!collapsed ? (
              <p className="mb-2 px-2 text-[11px] font-semibold tracking-wider text-ink-muted uppercase">
                Menu {config.badge}
              </p>
            ) : null}

            <nav className="space-y-1" aria-label="Menu Panel">
              {config.menu.map((item, idx) => {
                const Icon = item.icon;
                const isActive = idx === 0 && pathname === item.href;
                return (
                  <Link
                    key={item.key}
                    href={item.href}
                    className={cn(
                      "flex items-center justify-between rounded-xl px-3 py-2 text-sm transition duration-150",
                      isActive
                        ? "bg-primary-600 font-medium text-white shadow-xs"
                        : "text-ink-secondary hover:bg-neutral-100 hover:text-ink"
                    )}
                  >
                    <span className="flex items-center gap-2.5 truncate">
                      <Icon className="h-4 w-4 shrink-0" />
                      {!collapsed ? <span className="truncate">{item.label}</span> : null}
                    </span>
                    {!collapsed && item.badge ? (
                      <span
                        className={cn(
                          "rounded-full px-2 py-0.5 text-[11px] font-semibold",
                          isActive ? "bg-white/20 text-white" : "bg-primary-50 text-primary-700"
                        )}
                      >
                        {item.badge}
                      </span>
                    ) : null}
                  </Link>
                );
              })}
            </nav>

            <div className="mt-6 border-t border-sidebar-border pt-4">
              {!collapsed ? (
                <p className="mb-2 px-2 text-[11px] font-semibold tracking-wider text-ink-muted uppercase">
                  Umum
                </p>
              ) : null}
              <Link
                href="/"
                className="flex items-center gap-2.5 rounded-xl px-3 py-2 text-sm text-ink-secondary transition hover:bg-neutral-100 hover:text-ink"
              >
                <Home className="h-4 w-4 shrink-0" />
                {!collapsed ? <span>Beranda Publik</span> : null}
              </Link>
            </div>
          </div>

          {!collapsed ? (
            <div className="border-t border-sidebar-border p-3">
              <div className="rounded-xl border border-hairline bg-canvas p-3">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-semibold text-ink">{config.name}</span>
                  <StatusBadge tone={config.tone} dot>
                    {config.badge}
                  </StatusBadge>
                </div>
                <p className="mt-1 truncate text-[11px] text-ink-muted">{config.actorSubtitle}</p>
              </div>
            </div>
          ) : null}
        </aside>

        {/* Mobile Drawer */}
        {mobileOpen ? (
          <div className="fixed inset-0 z-50 flex lg:hidden">
            <div
              className="fixed inset-0 bg-ink-deep/40 backdrop-blur-[2px]"
              onClick={() => setMobileOpen(false)}
            />
            <aside className="relative z-10 flex w-72 flex-col bg-sidebar shadow-paas">
              <div className="flex h-14 items-center justify-between border-b border-sidebar-border px-4">
                <KoneksaLogo size="sm" />
                <Button
                  variant="ghost"
                  size="icon"
                  onClick={() => setMobileOpen(false)}
                  aria-label="Tutup menu"
                >
                  <X className="h-4 w-4" />
                </Button>
              </div>
              <nav className="flex-1 space-y-1 p-3">
                {config.menu.map((item) => {
                  const Icon = item.icon;
                  return (
                    <Link
                      key={item.key}
                      href={item.href}
                      onClick={() => setMobileOpen(false)}
                      className="flex items-center gap-2.5 rounded-xl px-3 py-2 text-sm text-ink-secondary hover:bg-neutral-100 hover:text-ink"
                    >
                      <Icon className="h-4 w-4 shrink-0" />
                      <span>{item.label}</span>
                    </Link>
                  );
                })}
              </nav>
            </aside>
          </div>
        ) : null}

        {/* Main Content Area */}
        <div className="flex min-w-0 flex-1 flex-col">
          <header className="sticky top-0 z-30 flex h-14 items-center justify-between gap-3 border-b border-hairline bg-white/95 px-4 backdrop-blur sm:px-6">
            <div className="flex items-center gap-2">
              <Button
                variant="outline"
                size="icon"
                className="h-9 w-9 border-hairline bg-white lg:hidden"
                onClick={() => setMobileOpen(true)}
                aria-label="Buka navigasi sidebar"
              >
                <Menu className="h-4 w-4" />
              </Button>
              <nav
                className="hidden items-center gap-1.5 text-xs text-ink-muted sm:flex"
                aria-label="Breadcrumb"
              >
                <Link href="/" className="hover:text-ink">
                  Koneksa
                </Link>
                <ChevronRight className="h-3.5 w-3.5" />
                <span className="font-medium text-ink">{config.name}</span>
              </nav>
            </div>

            <div className="relative hidden w-full max-w-sm md:block">
              <Search className="pointer-events-none absolute top-1/2 left-3.5 h-3.5 w-3.5 -translate-y-1/2 text-ink-muted" />
              <input
                ref={searchInputRef}
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Cari fitur, data, atau dokumentasi..."
                className="h-9 w-full rounded-full border border-hairline bg-canvas pr-10 pl-9 text-xs text-ink placeholder:text-neutral-400 focus:border-primary-500 focus:bg-white focus:ring-2 focus:ring-primary-500/20 focus:outline-none"
              />
              <kbd className="pointer-events-none absolute top-1/2 right-3 -translate-y-1/2 rounded border border-hairline bg-white px-1.5 py-0.5 font-mono text-[10px] text-ink-muted">
                /
              </kbd>
            </div>

            <div className="flex items-center gap-2">
              <Button
                variant="outline"
                size="sm"
                onClick={() => setShowGuide((prev) => !prev)}
                className="h-8 gap-1.5 rounded-full border-hairline bg-canvas px-3 text-xs text-ink-secondary hover:bg-primary-50 hover:text-primary-700"
              >
                <HelpCircle className="h-3.5 w-3.5" />
                <span className="hidden sm:inline">Panduan</span>
              </Button>

              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <button
                    type="button"
                    className="flex items-center gap-2 rounded-full border border-hairline bg-canvas py-1 pr-3 pl-1 text-left transition hover:border-neutral-300 focus-visible:ring-2 focus-visible:ring-primary-500 focus-visible:outline-none"
                  >
                    <Avatar className="h-7 w-7">
                      <AvatarFallback className={config.avatarClass}>{initials}</AvatarFallback>
                    </Avatar>
                    <div className="hidden text-left sm:block">
                      <p className="max-w-[140px] truncate text-xs font-semibold text-ink">
                        {displayName}
                      </p>
                    </div>
                  </button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end" className="w-56">
                  <DropdownMenuLabel>
                    <p className="text-xs font-semibold text-ink">{displayName}</p>
                    <p className="truncate text-[11px] font-normal text-ink-muted">
                      {displayEmail}
                    </p>
                  </DropdownMenuLabel>
                  <DropdownMenuSeparator />
                  <DropdownMenuItem asChild>
                    <Link href="/login">Ganti Akun / Masuk</Link>
                  </DropdownMenuItem>
                  <DropdownMenuItem onClick={handleLogout} className="text-danger">
                    <LogOut className="h-4 w-4" />
                    <span>Keluar</span>
                  </DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
            </div>
          </header>

          {showGuide ? (
            <div className="border-b border-primary-100 bg-primary-50/70 px-4 py-4 sm:px-6">
              <div className="mx-auto max-w-6xl">
                <div className="mb-3 flex items-center justify-between">
                  <p className="text-xs font-semibold text-primary-900">
                    Panduan Langkah Awal — {config.name}
                  </p>
                  <button
                    type="button"
                    onClick={() => setShowGuide(false)}
                    className="text-xs font-medium text-primary-700 hover:underline"
                  >
                    Tutup
                  </button>
                </div>
                <div className="grid grid-cols-1 gap-3 md:grid-cols-3">
                  {config.guideSteps.map((step) => (
                    <div
                      key={step.title}
                      className="rounded-xl border border-primary-100 bg-white p-3 shadow-xs"
                    >
                      <p className="text-xs font-semibold text-ink">{step.title}</p>
                      <p className="mt-1 text-xs text-ink-muted">{step.desc}</p>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          ) : null}

          <main className="mx-auto w-full max-w-7xl flex-1 px-4 py-6 sm:px-6 lg:px-8">
            {children}
          </main>
        </div>
      </div>
    </div>
  );
}
