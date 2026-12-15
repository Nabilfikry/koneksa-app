"use client";

import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import {
  ArrowDownLeft,
  ArrowRight,
  ArrowUpRight,
  BadgeCheck,
  Clock,
  FileText,
  Inbox,
  MapPin,
  Search,
  Send,
  Target,
  X,
} from "lucide-react";
import { EmptyState } from "@/components/koneksa/EmptyState";
import { OrgAvatar } from "@/components/koneksa/OrgAvatar";
import { PageHeader } from "@/components/koneksa/PageHeader";
import { ProposalActions } from "./components/ProposalActions";
import { StatusBadge } from "@/components/koneksa/StatusBadge";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  COLLAB_TYPE_LABEL,
  PROPOSAL_STATUSES,
  PROPOSAL_TONE,
  proposalLabel,
  type ProposalStatus,
} from "@/lib/domain";
import { timeAgo } from "@/lib/format";
import { useMyOrg } from "@/lib/me";
import { intentProps } from "@/lib/query-cache";
import { usePrefetchProposal, type ProposalSummary } from "./queries";
import { useTRPC } from "@/lib/trpc/client";
import { cn } from "@/lib/utils";
import { useHydratedQuery } from "@/lib/hydration";

type Box = "inbox" | "outbox" | "all";

export function ProposalsView() {
  const orgType = useMyOrg().type;
  const trpc = useTRPC();
  const prefetch = usePrefetchProposal();
  const router = useRouter();
  const pathname = usePathname();
  const params = useSearchParams();
  const box = (
    ["inbox", "outbox", "all"].includes(params.get("box") ?? "") ? params.get("box") : "all"
  ) as Box;
  const statusParam = params.get("status");
  const status = PROPOSAL_STATUSES.includes(statusParam as ProposalStatus)
    ? (statusParam as ProposalStatus)
    : undefined;
  const list = useHydratedQuery(trpc.proposal.list.queryOptions({ box, status }));

  const setParam = (k: string, v: string | null) => {
    const sp = new URLSearchParams(params.toString());
    if (v) sp.set(k, v);
    else sp.delete(k);
    router.replace(`${pathname}?${sp.toString()}`, { scroll: false });
  };

  // Dibuka dari kartu ungu "Proposal menunggu" di dashboard: tampilan antrean keputusan.
  const awaiting = box === "inbox" && status === "pending";

  return (
    <>
      <PageHeader
        key={awaiting ? "awaiting" : "all"}
        title={awaiting ? "Proposal menunggu keputusan" : "Proposal Kolaborasi"}
        description={
          awaiting
            ? "Proposal masuk yang belum Anda jawab. Tinjau lalu terima atau tolak agar pengirim tidak menunggu lama."
            : "Hanya penerima yang dapat menerima atau menolak; pengirim dapat menarik proposal yang masih menunggu."
        }
        tone={awaiting ? "secondary" : "primary"}
        icon={awaiting ? Inbox : undefined}
        crumbs={[
          { label: "Dashboard", href: "/app" },
          ...(awaiting
            ? [{ label: "Proposal", href: "/app/proposal" }, { label: "Menunggu keputusan" }]
            : [{ label: "Proposal" }]),
        ]}
        actions={
          awaiting ? (
            <Button variant="outline" asChild>
              <Link href="/app/proposal" scroll={false}>
                <X /> Lihat semua
              </Link>
            </Button>
          ) : (
            <Button asChild>
              <Link href={orgType === "umkm" ? "/app/mitra" : "/app/cari"}>
                <Send /> Kirim proposal baru
              </Link>
            </Button>
          )
        }
      />
      <div className="mb-5 flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
        <Tabs value={box} onValueChange={(v) => setParam("box", v === "all" ? null : v)}>
          <TabsList>
            <TabsTrigger value="all">Semua</TabsTrigger>
            <TabsTrigger value="inbox">
              <ArrowDownLeft /> Masuk
            </TabsTrigger>
            <TabsTrigger value="outbox">
              <ArrowUpRight /> Keluar
            </TabsTrigger>
          </TabsList>
        </Tabs>
        <div
          className="flex scrollbar-none gap-2 overflow-x-auto"
          role="group"
          aria-label="Filter status"
        >
          {[undefined, ...PROPOSAL_STATUSES].map((s) => (
            <button
              key={s ?? "all"}
              onClick={() => setParam("status", s ?? null)}
              aria-pressed={status === s}
              className={cn(
                "shrink-0 rounded-full px-3.5 py-1.5 text-xs font-semibold transition",
                status === s
                  ? awaiting
                    ? "bg-secondary text-white"
                    : "bg-primary text-white"
                  : "bg-card text-ink-muted shadow-card hover:text-primary"
              )}
            >
              {s ? proposalLabel(s) : "Semua status"}
            </button>
          ))}
        </div>
      </div>

      {list.isLoading ? (
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          {Array.from({ length: 6 }).map((_, i) => (
            <Skeleton key={i} className="h-64 rounded-xl" />
          ))}
        </div>
      ) : list.data?.length ? (
        <ul className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          {list.data.map((p) => (
            <li key={p.id} className="min-w-0">
              <ProposalCard p={p} {...intentProps(() => prefetch(p.id))} />
            </li>
          ))}
        </ul>
      ) : (
        <EmptyState
          icon={box === "inbox" ? Inbox : FileText}
          title={
            box === "inbox"
              ? "Belum ada proposal masuk"
              : box === "outbox"
                ? "Belum ada proposal terkirim"
                : "Belum ada proposal"
          }
          description={
            orgType === "umkm"
              ? "Publikasikan kebutuhan agar Mitra menemukan Anda, atau kirim proposal langsung ke Mitra."
              : "Cari UMKM berdasarkan kebutuhannya, lalu kirim proposal dari halaman profilnya."
          }
          action={
            <Button asChild variant="soft">
              <Link href={orgType === "umkm" ? "/app/mitra" : "/app/cari"}>
                <Search /> {orgType === "umkm" ? "Cari Mitra" : "Cari UMKM"}
              </Link>
            </Button>
          }
        />
      )}
    </>
  );
}

/**
 * Kartu proposal: siapa pihak lawannya, arah & status, jenis kolaborasi, kebutuhan terkait,
 * dan cuplikan pesan — cukup untuk memutuskan tanpa membuka detail.
 */
function ProposalCard({
  p,
  ...linkProps
}: { p: ProposalSummary } & ReturnType<typeof intentProps>) {
  const counterpart = p.direction === "inbox" ? p.sender : p.receiver;
  const inbox = p.direction === "inbox";
  const needsReply = inbox && p.status === "pending";
  return (
    <article
      className={cn(
        "group relative flex h-full flex-col rounded-xl bg-card p-5 shadow-card transition-all duration-200 hover:-translate-y-1 hover:shadow-raised dark:border dark:border-hairline",
        needsReply && "ring-2 ring-warning/50"
      )}
    >
      <div className="flex items-center justify-between gap-2">
        <span
          className={cn(
            "inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-xs font-semibold",
            inbox ? "bg-lightsuccess text-success-emphasis" : "bg-lightprimary text-primary"
          )}
        >
          {inbox ? (
            <ArrowDownLeft className="size-3.5" aria-hidden="true" />
          ) : (
            <ArrowUpRight className="size-3.5" aria-hidden="true" />
          )}
          {inbox ? "Masuk" : "Terkirim"}
        </span>
        <StatusBadge tone={PROPOSAL_TONE[p.status]}>{proposalLabel(p.status)}</StatusBadge>
      </div>

      <div className="mt-4 flex items-center gap-3">
        <OrgAvatar name={counterpart?.name ?? "?"} logoUrl={counterpart?.logoUrl} />
        <div className="min-w-0">
          <p className="text-[11px] font-semibold tracking-wide text-ink-subtle uppercase">
            {inbox ? "Dari" : "Kepada"} {counterpart?.type === "umkm" ? "UMKM" : "Mitra"}
          </p>
          <p className="flex items-center gap-1 font-semibold text-ink">
            <span className="truncate">{counterpart?.name ?? "Organisasi"}</span>
            {counterpart?.verifiedAt ? (
              <BadgeCheck
                className="size-4 shrink-0 text-primary"
                aria-label="Terverifikasi administratif"
              />
            ) : null}
          </p>
          <p className="flex items-center gap-1 truncate text-xs text-ink-muted">
            <MapPin className="size-3 shrink-0" aria-hidden="true" />
            {counterpart?.city}
            {counterpart?.category ? ` · ${counterpart.category}` : ""}
          </p>
        </div>
      </div>

      <h3 className="mt-4 line-clamp-2 leading-snug font-semibold text-ink">
        <Link
          href={`/app/proposal/${p.id}`}
          {...linkProps}
          className="transition group-hover:text-primary after:absolute after:inset-0 after:rounded-xl focus-visible:outline-none"
        >
          {p.title}
        </Link>
      </h3>
      <p className="mt-1.5 line-clamp-3 text-sm leading-relaxed text-ink-muted">{p.message}</p>

      <div className="mt-4 mb-5 flex flex-wrap gap-1.5">
        <span className="rounded-full bg-lightprimary px-2.5 py-1 text-xs font-semibold text-brand-ink">
          {COLLAB_TYPE_LABEL[p.type]}
        </span>
        {p.region ? (
          <span className="inline-flex max-w-full items-center gap-1 rounded-full bg-muted px-2.5 py-1 text-xs font-medium text-ink-muted">
            <MapPin className="size-3 shrink-0" aria-hidden="true" />
            <span className="truncate">{p.region}</span>
          </span>
        ) : null}
        {p.durationMonths ? (
          <span className="rounded-full bg-muted px-2.5 py-1 text-xs font-medium text-ink-muted">
            {p.durationMonths} bulan
          </span>
        ) : null}
        {p.needTitle ? (
          <span className="inline-flex max-w-full items-center gap-1 rounded-full bg-muted px-2.5 py-1 text-xs font-medium text-ink-muted">
            <Target className="size-3 shrink-0" aria-hidden="true" />
            <span className="truncate">{p.needTitle}</span>
          </span>
        ) : null}
      </div>

      <div className="mt-auto flex items-center justify-between gap-3 border-t border-hairline pt-4">
        <span className="inline-flex items-center gap-1 text-xs text-ink-subtle">
          <Clock className="size-3.5" aria-hidden="true" /> {timeAgo(p.createdAt)}
        </span>
        <div className="relative z-10 flex flex-wrap items-center justify-end gap-2">
          {p.status === "pending" ? (
            <ProposalActions
              id={p.id}
              direction={p.direction}
              status={p.status}
              counterpartName={counterpart?.name ?? "pihak lain"}
            />
          ) : (
            <span className="inline-flex items-center gap-1 text-xs font-semibold text-primary">
              Lihat detail <ArrowRight className="size-3.5" aria-hidden="true" />
            </span>
          )}
        </div>
      </div>
    </article>
  );
}
