"use client";

import { useEffect, useState, type ReactNode } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import {
  Bell,
  Building2,
  ChartPie,
  ChevronsLeft,
  FileText,
  Handshake,
  LayoutDashboard,
  ListChecks,
  LogOut,
  Mail,
  Menu,
  Package,
  Search,
  Store,
  Target,
  UserCog,
  type LucideIcon,
} from "lucide-react";
import { toast } from "sonner";
import { Logo } from "@/components/koneksa/Logo";
import { ThemeToggle } from "@/components/koneksa/ThemeToggle";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Sheet, SheetContent, SheetDescription, SheetTitle } from "@/components/ui/sheet";
import { signOut } from "@/lib/auth/client";
import { initials } from "@/lib/format";
import { useMe } from "@/lib/me";
import { useTRPC } from "@/lib/trpc/client";
import { cn } from "@/lib/utils";

export type ShellVariant = "umkm" | "mitra" | "pemda";

type NavItem = {
  href: string;
  label: string;
  icon: LucideIcon;
  badge?: "proposal" | "tasks";
  /** Tampil di navigasi bawah (mobile). */
  mobile?: boolean;
  exact?: boolean;
};
type NavGroup = { title: string; items: NavItem[] };

const NAV: Record<ShellVariant, NavGroup[]> = {
  umkm: [
    {
      title: "Utama",
      items: [
        {
          href: "/app",
          label: "Dashboard",
          icon: LayoutDashboard,
          mobile: true,
          exact: true,
          badge: "tasks",
        },
        { href: "/app/profil", label: "Profil Usaha", icon: Store },
        { href: "/app/produk", label: "Produk", icon: Package },
        { href: "/app/kebutuhan", label: "Kebutuhan Kerja Sama", icon: Target, mobile: true },
      ],
    },
    {
      title: "Kolaborasi",
      items: [
        { href: "/app/mitra", label: "Cari Mitra", icon: Search },
        {
          href: "/app/proposal",
          label: "Proposal",
          icon: FileText,
          mobile: true,
          badge: "proposal",
        },
        { href: "/app/kemitraan", label: "Kemitraan", icon: Handshake, mobile: true },
      ],
    },
    { title: "Akun", items: [{ href: "/app/akun", label: "Pengaturan Akun", icon: UserCog }] },
  ],
  mitra: [
    {
      title: "Utama",
      items: [
        {
          href: "/app",
          label: "Dashboard",
          icon: LayoutDashboard,
          mobile: true,
          exact: true,
          badge: "tasks",
        },
        { href: "/app/profil", label: "Profil Organisasi", icon: Building2 },
      ],
    },
    {
      title: "Kolaborasi",
      items: [
        { href: "/app/cari", label: "Cari UMKM", icon: Search, mobile: true },
        {
          href: "/app/proposal",
          label: "Proposal",
          icon: FileText,
          mobile: true,
          badge: "proposal",
        },
        { href: "/app/kemitraan", label: "Kemitraan", icon: Handshake, mobile: true },
      ],
    },
    { title: "Akun", items: [{ href: "/app/akun", label: "Pengaturan Akun", icon: UserCog }] },
  ],
  pemda: [
    {
      title: "Monitoring",
      items: [
        { href: "/pemda", label: "Dashboard", icon: ChartPie, mobile: true, exact: true },
        { href: "/pemda/kemitraan", label: "Daftar Kemitraan", icon: ListChecks, mobile: true },
        { href: "/umkm", label: "Direktori UMKM", icon: Store, mobile: true },
      ],
    },
    { title: "Akun", items: [{ href: "/pemda/akun", label: "Pengaturan Akun", icon: UserCog }] },
  ],
};

const ROLE_LABEL: Record<ShellVariant, string> = {
  umkm: "UMKM",
  mitra: "Mitra Industri",
  pemda: "Pemerintah Daerah",
};

interface ShellUser {
  name: string;
  email: string;
  emailVerified: boolean;
  orgName?: string | null;
}

/** Identitas di shell dibaca dari cache `auth.me` sehingga ikut terbarui tanpa reload. */
function useShellUser(variant: ShellVariant): ShellUser {
  const me = useMe();
  return variant === "pemda"
    ? { name: me.name, email: me.email, emailVerified: true, orgName: me.name }
    : { name: me.name, email: me.email, emailVerified: me.emailVerified, orgName: me.org?.name };
}

function isActive(pathname: string, item: NavItem) {
  return item.exact
    ? pathname === item.href
    : pathname === item.href || pathname.startsWith(`${item.href}/`);
}

function useBadges(variant: ShellVariant) {
  const trpc = useTRPC();
  const enabled = variant !== "pemda";
  const proposal = useQuery({ ...trpc.proposal.pendingCount.queryOptions(), enabled });
  const dash = useQuery({ ...trpc.partnership.dashboard.queryOptions(), enabled });
  const tasks = dash.data?.tasks.filter((t) => t.kind !== "update_progress").length ?? 0;
  return { proposal: proposal.data ?? 0, tasks };
}

function NavLinks({
  variant,
  collapsed = false,
  onNavigate,
}: {
  variant: ShellVariant;
  collapsed?: boolean;
  onNavigate?: () => void;
}) {
  const pathname = usePathname() ?? "";
  const badges = useBadges(variant);
  return (
    <nav aria-label="Navigasi utama" className="flex flex-col gap-5">
      {NAV[variant].map((group) => (
        <div key={group.title}>
          <p
            className={cn(
              "mb-2 px-4 text-[11px] font-bold tracking-[0.12em] text-ink-subtle uppercase",
              collapsed && "sr-only"
            )}
          >
            {group.title}
          </p>
          <ul className="flex flex-col gap-1">
            {group.items.map((item) => {
              const active = isActive(pathname, item);
              const count = item.badge ? badges[item.badge] : 0;
              return (
                <li key={item.href}>
                  <Link
                    href={item.href}
                    onClick={onNavigate}
                    title={collapsed ? item.label : undefined}
                    aria-current={active ? "page" : undefined}
                    className={cn(
                      "group relative flex h-11 items-center gap-3 rounded-full px-4 text-[15px] font-medium transition-all duration-150 focus-visible:ring-[3px] focus-visible:ring-primary/25 focus-visible:outline-none",
                      active
                        ? "bg-lightprimary text-primary"
                        : "text-ink-muted hover:translate-x-0.5 hover:bg-lightprimary/60 hover:text-primary",
                      collapsed && "justify-center px-0 hover:translate-x-0"
                    )}
                  >
                    <item.icon className="size-5 shrink-0" aria-hidden="true" />
                    <span className={cn("truncate", collapsed && "sr-only")}>{item.label}</span>
                    {count > 0 ? (
                      <span
                        className={cn(
                          "ml-auto flex h-5 min-w-5 items-center justify-center rounded-full bg-primary px-1.5 text-[11px] font-semibold text-white",
                          collapsed && "absolute top-1 right-2 ml-0"
                        )}
                      >
                        {count}
                      </span>
                    ) : null}
                  </Link>
                </li>
              );
            })}
          </ul>
        </div>
      ))}
    </nav>
  );
}

function useLogout() {
  const router = useRouter();
  const qc = useQueryClient();
  return async () => {
    const res = await signOut();
    if (res.error) {
      toast.error("Gagal keluar. Coba lagi.");
      return;
    }
    // Cache berisi data milik akun ini; wajib dibuang sebelum akun lain masuk.
    qc.clear();
    toast.success("Anda telah keluar.");
    router.replace("/login");
    router.refresh();
  };
}

/**
 * Setelah shell tampil, data daftar utama diambil bertahap di background sehingga
 * pindah menu berikutnya langsung membaca cache. Data yang masih segar tidak di-fetch ulang.
 */
function useBackgroundPrefetch(variant: ShellVariant) {
  const trpc = useTRPC();
  const qc = useQueryClient();
  useEffect(() => {
    const tasks: (() => Promise<void>)[] =
      variant === "pemda"
        ? [
            () => qc.prefetchQuery(trpc.monitoring.summary.queryOptions()),
            () => qc.prefetchQuery(trpc.monitoring.partnerships.queryOptions({})),
          ]
        : [
            () => qc.prefetchQuery(trpc.partnership.list.queryOptions()),
            () => qc.prefetchQuery(trpc.proposal.list.queryOptions({ box: "all" })),
            () =>
              qc.prefetchQuery(
                trpc.proposal.list.queryOptions({ box: "inbox", status: "pending" })
              ),
            () => qc.prefetchQuery(trpc.organization.mine.queryOptions()),
            ...(variant === "umkm"
              ? [
                  () => qc.prefetchQuery(trpc.need.list.queryOptions()),
                  () => qc.prefetchQuery(trpc.product.list.queryOptions({ status: "active" })),
                ]
              : []),
          ];
    // Ditunda sedikit agar tidak berebut koneksi dengan data halaman yang sedang dibuka.
    const timer = setTimeout(() => tasks.forEach((run) => void run()), 800);
    return () => clearTimeout(timer);
  }, [variant, trpc, qc]);
}

function ProfileCard({
  user,
  variant,
  collapsed,
}: {
  user: ShellUser;
  variant: ShellVariant;
  collapsed: boolean;
}) {
  const logout = useLogout();
  if (collapsed) {
    return (
      <Button variant="ghost" size="icon" className="mx-auto" onClick={logout} aria-label="Keluar">
        <LogOut className="size-5" />
      </Button>
    );
  }
  return (
    <div className="flex items-center gap-3 rounded-xl bg-lightsecondary p-3">
      <span className="flex size-10 shrink-0 items-center justify-center rounded-full bg-secondary text-sm font-bold text-white">
        {initials(user.name)}
      </span>
      <div className="min-w-0 flex-1">
        <p className="truncate text-sm font-semibold text-ink">{user.orgName ?? user.name}</p>
        <p className="truncate text-xs text-ink-muted">{ROLE_LABEL[variant]}</p>
      </div>
      <Button
        variant="ghost"
        size="icon-sm"
        onClick={logout}
        aria-label="Keluar"
        className="text-secondary hover:bg-secondary hover:text-white"
      >
        <LogOut className="size-4" />
      </Button>
    </div>
  );
}

export function AppShell({ variant, children }: { variant: ShellVariant; children: ReactNode }) {
  const user = useShellUser(variant);
  useBackgroundPrefetch(variant);
  const [collapsed, setCollapsed] = useState(false);
  const [drawer, setDrawer] = useState(false);
  const pathname = usePathname() ?? "";
  const logout = useLogout();
  const badges = useBadges(variant);
  const accountHref = variant === "pemda" ? "/pemda/akun" : "/app/akun";
  const mobileItems = NAV[variant]
    .flatMap((g) => g.items)
    .filter((i) => i.mobile)
    .slice(0, 4);
  const notif = badges.proposal + badges.tasks;

  return (
    <div className="min-h-dvh bg-canvas">
      {/* Sidebar desktop */}
      <aside
        className={cn(
          "fixed inset-y-0 left-0 z-40 hidden flex-col border-r border-hairline bg-sidebar transition-[width] duration-200 lg:flex",
          collapsed ? "w-[84px]" : "w-[270px]"
        )}
      >
        <div className={cn("flex h-[72px] items-center px-6", collapsed && "justify-center px-0")}>
          <Link href={variant === "pemda" ? "/pemda" : "/app"} aria-label="Beranda dashboard">
            <Logo showWordmark={!collapsed} />
          </Link>
        </div>
        <div className="flex-1 scrollbar-none overflow-y-auto px-4 pb-4">
          <NavLinks variant={variant} collapsed={collapsed} />
        </div>
        <div className="border-t border-hairline p-4">
          <ProfileCard user={user} variant={variant} collapsed={collapsed} />
        </div>
      </aside>

      {/* Drawer mobile */}
      <Sheet open={drawer} onOpenChange={setDrawer}>
        <SheetContent side="left" className="px-4 pb-6">
          <SheetTitle className="flex h-[72px] items-center px-2">
            <Logo />
          </SheetTitle>
          <SheetDescription className="sr-only">
            Menu navigasi {ROLE_LABEL[variant]}
          </SheetDescription>
          <div className="flex-1 scrollbar-none overflow-y-auto">
            <NavLinks variant={variant} onNavigate={() => setDrawer(false)} />
          </div>
          <div className="pt-4">
            <ProfileCard user={user} variant={variant} collapsed={false} />
          </div>
        </SheetContent>
      </Sheet>

      <div
        className={cn(
          "flex min-h-dvh flex-col transition-[padding] duration-200",
          collapsed ? "lg:pl-[84px]" : "lg:pl-[270px]"
        )}
      >
        <header className="sticky top-0 z-30 border-b border-transparent bg-canvas/85 backdrop-blur-md supports-[backdrop-filter]:bg-canvas/70">
          <div className="mx-auto flex h-16 w-full max-w-[1400px] items-center gap-2 px-4 sm:h-[72px] sm:px-6">
            <Button
              variant="ghost"
              size="icon"
              className="lg:hidden"
              onClick={() => setDrawer(true)}
              aria-label="Buka menu"
            >
              <Menu className="size-5" />
            </Button>
            <Button
              variant="ghost"
              size="icon"
              className="hidden lg:inline-flex"
              onClick={() => setCollapsed((c) => !c)}
              aria-label={collapsed ? "Perluas sidebar" : "Ciutkan sidebar"}
            >
              {collapsed ? <Menu className="size-5" /> : <ChevronsLeft className="size-5" />}
            </Button>
            <Link
              href={variant === "pemda" ? "/pemda" : "/app"}
              className="lg:hidden"
              aria-label="Beranda dashboard"
            >
              <Logo size={30} />
            </Link>
            <div className="ml-auto flex items-center gap-1">
              <ThemeToggle />
              {variant !== "pemda" ? (
                <Button variant="ghost" size="icon" asChild className="relative">
                  <Link
                    href={badges.proposal > 0 ? "/app/proposal?box=inbox" : "/app"}
                    aria-label={`Notifikasi: ${notif} tugas menunggu`}
                  >
                    <Bell className="size-5" />
                    {notif > 0 ? (
                      <span className="absolute top-1.5 right-1.5 flex size-4.5 items-center justify-center rounded-full bg-error text-[10px] font-bold text-white ring-2 ring-canvas">
                        {notif > 9 ? "9+" : notif}
                      </span>
                    ) : null}
                  </Link>
                </Button>
              ) : null}
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <button
                    className="ml-1 flex size-10 items-center justify-center rounded-full bg-primary text-sm font-bold text-white transition hover:ring-4 hover:ring-lightprimary focus-visible:ring-4 focus-visible:ring-primary/30 focus-visible:outline-none"
                    aria-label="Menu akun"
                  >
                    {initials(user.name)}
                  </button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end" className="w-64">
                  <DropdownMenuLabel className="flex flex-col gap-0.5 py-2">
                    <span className="truncate text-sm font-semibold text-ink">{user.name}</span>
                    <span className="truncate text-xs font-normal">{user.email}</span>
                  </DropdownMenuLabel>
                  <DropdownMenuSeparator />
                  <DropdownMenuItem asChild>
                    <Link href={accountHref}>
                      <UserCog className="size-4" /> Pengaturan akun
                    </Link>
                  </DropdownMenuItem>
                  {variant !== "pemda" ? (
                    <DropdownMenuItem asChild>
                      <Link href="/app/profil">
                        <Building2 className="size-4" /> Profil organisasi
                      </Link>
                    </DropdownMenuItem>
                  ) : null}
                  <DropdownMenuSeparator />
                  <DropdownMenuItem
                    onSelect={logout}
                    className="text-error focus:bg-lighterror focus:text-error"
                  >
                    <LogOut className="size-4" /> Keluar
                  </DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
            </div>
          </div>
        </header>

        {!user.emailVerified && variant !== "pemda" ? (
          <div className="mx-auto w-full max-w-[1400px] px-4 pt-2 sm:px-6">
            <div className="flex flex-col gap-3 rounded-xl bg-lightwarning px-4 py-3 text-sm text-ink sm:flex-row sm:items-center">
              <Mail className="size-5 shrink-0 text-warning-emphasis" aria-hidden="true" />
              <p className="flex-1">
                <span className="font-semibold">Verifikasi email Anda.</span> Publikasi profil dan
                pengiriman proposal terbuka setelah email terverifikasi.
              </p>
              <Button size="sm" variant="outline" asChild>
                <Link href="/verifikasi-email">Lihat tautan verifikasi</Link>
              </Button>
            </div>
          </div>
        ) : null}

        <main className="mx-auto w-full max-w-[1400px] flex-1 px-4 pt-4 pb-28 sm:px-6 sm:pt-6 lg:pb-10">
          {children}
        </main>
      </div>

      {/* Navigasi bawah mobile */}
      <nav
        aria-label="Navigasi cepat"
        className="pb-safe fixed inset-x-0 bottom-0 z-30 border-t border-hairline bg-card/95 backdrop-blur lg:hidden"
      >
        <ul className="mx-auto grid max-w-lg auto-cols-fr grid-flow-col">
          {mobileItems.map((item) => {
            const active = isActive(pathname, item);
            const count = item.badge ? badges[item.badge] : 0;
            return (
              <li key={item.href}>
                <Link
                  href={item.href}
                  aria-current={active ? "page" : undefined}
                  className={cn(
                    "relative flex h-16 flex-col items-center justify-center gap-1 text-[11px] font-medium transition",
                    active ? "text-primary" : "text-ink-subtle hover:text-ink"
                  )}
                >
                  <span
                    className={cn(
                      "flex h-7 w-12 items-center justify-center rounded-full transition",
                      active && "bg-lightprimary"
                    )}
                  >
                    <item.icon className="size-5" aria-hidden="true" />
                  </span>
                  <span className="max-w-full truncate px-1">{item.label.split(" ")[0]}</span>
                  {count > 0 ? (
                    <span className="absolute top-1.5 left-1/2 ml-2 flex h-4 min-w-4 items-center justify-center rounded-full bg-error px-1 text-[10px] font-bold text-white">
                      {count}
                    </span>
                  ) : null}
                </Link>
              </li>
            );
          })}
          <li>
            <button
              onClick={() => setDrawer(true)}
              className="flex h-16 w-full flex-col items-center justify-center gap-1 text-[11px] font-medium text-ink-subtle transition hover:text-ink"
            >
              <span className="flex h-7 w-12 items-center justify-center rounded-full">
                <Menu className="size-5" aria-hidden="true" />
              </span>
              Menu
            </button>
          </li>
        </ul>
      </nav>
    </div>
  );
}
