"use client";

import { useDeferredValue, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { keepPreviousData } from "@tanstack/react-query";
import { BadgeCheck, ChevronRight, Handshake, MailWarning, Search, Users, X } from "lucide-react";
import { EmptyState } from "@/components/koneksa/EmptyState";
import { OrgAvatar } from "@/components/koneksa/OrgAvatar";
import { PageHeader } from "@/components/koneksa/PageHeader";
import { StatusBadge } from "@/components/koneksa/StatusBadge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import {
  ACCOUNT_STAGES,
  ACCOUNT_STAGE_LABEL,
  ACCOUNT_STAGE_TONE,
  ORG_TYPES,
  type AccountStage,
  type OrgType,
} from "@/lib/domain";
import { timeAgo } from "@/lib/format";
import { useTRPC } from "@/lib/trpc/client";
import { cn } from "@/lib/utils";
import { useHydratedQuery } from "@/lib/hydration";

const ROLE_LABEL: Record<OrgType, string> = { umkm: "UMKM", mitra: "Mitra Industri" };

/**
 * Semua akun UMKM & Mitra sejak detik registrasi, termasuk yang belum melengkapi profil.
 * Diperbarui berkala agar pendaftar baru langsung tampil.
 */
export function AccountsList() {
  const trpc = useTRPC();
  const router = useRouter();
  const pathname = usePathname();
  const params = useSearchParams();
  const [q, setQ] = useState(params.get("q") ?? "");
  const dq = useDeferredValue(q.trim());
  const role = ORG_TYPES.includes(params.get("role") as OrgType)
    ? (params.get("role") as OrgType)
    : undefined;
  const stage = ACCOUNT_STAGES.includes(params.get("stage") as AccountStage)
    ? (params.get("stage") as AccountStage)
    : undefined;

  const list = useHydratedQuery({
    ...trpc.monitoring.accounts.queryOptions({ q: dq || undefined, role, stage }),
    placeholderData: keepPreviousData,
    refetchInterval: 20_000,
  });
  // Hitungan tahap tanpa filter tahap, agar chip menunjukkan sebaran keseluruhan.
  const all = useHydratedQuery({
    ...trpc.monitoring.accounts.queryOptions({ q: dq || undefined, role }),
    placeholderData: keepPreviousData,
    enabled: Boolean(stage),
  });
  const stages = (stage ? all.data : list.data)?.stages ?? {};
  const totalAll = ACCOUNT_STAGES.reduce((a, s) => a + (stages[s] ?? 0), 0);

  const set = (k: string, v: string | null) => {
    const sp = new URLSearchParams(params.toString());
    if (v) sp.set(k, v);
    else sp.delete(k);
    router.replace(`${pathname}?${sp.toString()}`, { scroll: false });
  };
  const hasFilter = Boolean(dq || role || stage);

  return (
    <>
      <PageHeader
        title="Pelaku Usaha"
        description="Setiap akun UMKM dan Mitra Industri tercatat sejak mendaftar. Pantau kelengkapan profil, verifikasi, dan keterlibatan kemitraannya."
        crumbs={[{ label: "Monitoring", href: "/pemda" }, { label: "Pelaku Usaha" }]}
      />

      <div className="mb-5 rounded-xl bg-card p-4 shadow-card dark:border dark:border-hairline">
        <div className="grid gap-3 md:grid-cols-[2fr_1fr]">
          <div className="relative">
            <label htmlFor="acc-q" className="sr-only">
              Cari nama, email, atau organisasi
            </label>
            <Search
              className="pointer-events-none absolute top-1/2 left-3.5 size-4 -translate-y-1/2 text-ink-subtle"
              aria-hidden="true"
            />
            <Input
              id="acc-q"
              value={q}
              onChange={(e) => setQ(e.target.value)}
              placeholder="Cari nama, email, atau nama usaha…"
              className="pl-10"
            />
          </div>
          <Select
            aria-label="Jenis akun"
            value={role ?? ""}
            onValueChange={(v) => set("role", v || null)}
            options={[
              { value: "", label: "UMKM & Mitra" },
              ...ORG_TYPES.map((r) => ({ value: r, label: ROLE_LABEL[r] })),
            ]}
          />
        </div>
        <div
          className="mt-3 flex flex-wrap items-center gap-2"
          role="group"
          aria-label="Tahap akun"
        >
          <button
            type="button"
            aria-pressed={!stage}
            onClick={() => set("stage", null)}
            className={cn(
              "rounded-full px-3.5 py-1.5 text-xs font-semibold transition",
              !stage ? "bg-primary text-white" : "bg-lightprimary text-primary hover:bg-primary/15"
            )}
          >
            Semua · {totalAll}
          </button>
          {ACCOUNT_STAGES.map((s) => (
            <button
              key={s}
              type="button"
              aria-pressed={stage === s}
              onClick={() => set("stage", stage === s ? null : s)}
              className={cn(
                "rounded-full px-3.5 py-1.5 text-xs font-semibold transition",
                stage === s
                  ? "bg-primary text-white"
                  : "bg-muted text-ink-muted hover:bg-lightprimary hover:text-primary"
              )}
            >
              {ACCOUNT_STAGE_LABEL[s]} · {stages[s] ?? 0}
            </button>
          ))}
          {hasFilter ? (
            <Button
              variant="ghost"
              size="sm"
              onClick={() => {
                setQ("");
                router.replace(pathname, { scroll: false });
              }}
            >
              <X /> Hapus filter
            </Button>
          ) : null}
          <span className="ml-auto text-sm text-ink-muted" aria-live="polite">
            {list.data ? `${list.data.items.length} akun` : ""}
          </span>
        </div>
      </div>

      {list.isLoading ? (
        <div className="flex flex-col gap-3">
          {Array.from({ length: 6 }).map((_, i) => (
            <Skeleton key={i} className="h-20 rounded-xl" />
          ))}
        </div>
      ) : list.data?.items.length ? (
        <ul className="flex flex-col gap-3">
          {list.data.items.map((a) => (
            <li key={a.userId}>
              <Link
                href={`/pemda/pelaku-usaha/${a.userId}`}
                className="group flex flex-col gap-3 rounded-xl border border-hairline bg-card p-4 transition-all hover:-translate-y-0.5 hover:border-primary/40 hover:shadow-raised focus-visible:ring-[3px] focus-visible:ring-primary/25 focus-visible:outline-none md:flex-row md:items-center"
              >
                <div className="flex min-w-0 flex-1 items-center gap-3">
                  <OrgAvatar name={a.org?.name ?? a.name} logoUrl={a.org?.logoUrl} />
                  <div className="min-w-0">
                    <p className="flex items-center gap-1.5 truncate font-semibold text-ink group-hover:text-primary">
                      {a.org?.name ?? a.name}
                      {a.org?.verifiedAt ? (
                        <BadgeCheck
                          className="size-4 shrink-0 text-success"
                          aria-label="Terverifikasi"
                        />
                      ) : null}
                    </p>
                    <p className="truncate text-sm text-ink-muted">
                      {ROLE_LABEL[a.role as OrgType] ?? a.role}
                      {a.org ? ` · ${a.org.category} · ${a.org.city}` : ` · ${a.email}`}
                    </p>
                  </div>
                </div>
                <div className="flex flex-wrap items-center gap-2 md:justify-end">
                  {!a.emailVerified ? (
                    <StatusBadge tone="warning" dot={false}>
                      <MailWarning className="size-3.5" aria-hidden="true" /> Email belum
                      diverifikasi
                    </StatusBadge>
                  ) : null}
                  {a.accountStatus === "disabled" ? (
                    <StatusBadge tone="error">Nonaktif</StatusBadge>
                  ) : null}
                  {a.partnerships.total ? (
                    <StatusBadge tone="primary" dot={false}>
                      <Handshake className="size-3.5" aria-hidden="true" />
                      {a.partnerships.active} aktif · {a.partnerships.completed} selesai
                    </StatusBadge>
                  ) : null}
                  <StatusBadge tone={ACCOUNT_STAGE_TONE[a.stage]}>
                    {ACCOUNT_STAGE_LABEL[a.stage]}
                  </StatusBadge>
                  <span className="w-28 text-right text-xs text-ink-subtle">
                    Daftar {timeAgo(a.registeredAt)}
                  </span>
                  <ChevronRight
                    className="hidden size-5 shrink-0 text-ink-subtle transition group-hover:translate-x-0.5 group-hover:text-primary md:block"
                    aria-hidden="true"
                  />
                </div>
              </Link>
            </li>
          ))}
        </ul>
      ) : (
        <EmptyState
          icon={Users}
          title={hasFilter ? "Tidak ada akun yang cocok" : "Belum ada pelaku usaha terdaftar"}
          description={
            hasFilter
              ? "Ubah kata kunci, jenis akun, atau tahap."
              : "Akun UMKM dan Mitra Industri muncul di sini begitu mereka mendaftar."
          }
        />
      )}
    </>
  );
}
