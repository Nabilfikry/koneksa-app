"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  BadgeCheck,
  Ban,
  Bell,
  BellRing,
  CheckCheck,
  CheckCircle2,
  ClipboardCheck,
  FileSignature,
  FileText,
  Handshake,
  LineChart,
  Megaphone,
  ShieldOff,
  Store,
  Undo2,
  UserPlus,
  XCircle,
  type LucideIcon,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import type { NotificationKind } from "@/lib/domain";
import { timeAgo } from "@/lib/format";
import { useTRPC } from "@/lib/trpc/client";
import { cn } from "@/lib/utils";

const KIND_META: Record<NotificationKind, { icon: LucideIcon; tone: string }> = {
  account_registered: { icon: UserPlus, tone: "bg-lightprimary text-primary" },
  org_onboarded: { icon: Store, tone: "bg-lightinfo text-info-emphasis" },
  org_published: { icon: Store, tone: "bg-lightsuccess text-success-emphasis" },
  partnership_created: { icon: Handshake, tone: "bg-lightinfo text-info-emphasis" },
  partnership_started: { icon: Handshake, tone: "bg-lightprimary text-primary" },
  partnership_completed: { icon: CheckCircle2, tone: "bg-lightsuccess text-success-emphasis" },
  partnership_cancelled: { icon: Ban, tone: "bg-muted text-ink-muted" },
  proposal_received: { icon: FileText, tone: "bg-lightwarning text-warning-emphasis" },
  proposal_accepted: { icon: CheckCircle2, tone: "bg-lightsuccess text-success-emphasis" },
  proposal_rejected: { icon: XCircle, tone: "bg-lighterror text-error-emphasis" },
  proposal_withdrawn: { icon: Undo2, tone: "bg-muted text-ink-muted" },
  agreement_proposed: { icon: FileSignature, tone: "bg-lightwarning text-warning-emphasis" },
  agreement_approved: { icon: FileSignature, tone: "bg-lightinfo text-info-emphasis" },
  progress_added: { icon: LineChart, tone: "bg-lightprimary text-primary" },
  completion_requested: { icon: ClipboardCheck, tone: "bg-lightsecondary text-secondary" },
  completion_approved: { icon: CheckCircle2, tone: "bg-lightsuccess text-success-emphasis" },
  completion_rejected: { icon: XCircle, tone: "bg-lighterror text-error-emphasis" },
  org_verified: { icon: BadgeCheck, tone: "bg-lightsuccess text-success-emphasis" },
  org_unverified: { icon: ShieldOff, tone: "bg-lighterror text-error-emphasis" },
  pemda_reminder: { icon: Megaphone, tone: "bg-lightwarning text-warning-emphasis" },
};

/** Interval cek notifikasi baru; cukup untuk demo lintas role tanpa websocket. */
const POLL_MS = 15_000;

/**
 * Lonceng notifikasi untuk semua role. Saat ada notifikasi baru, data domain yang
 * terkait (proposal, kemitraan, monitoring) di-invalidate sehingga halaman yang sedang
 * dibuka ikut terbarui tanpa reload — aktivitas satu role langsung terlihat role lain.
 */
export function NotificationBell() {
  const trpc = useTRPC();
  const qc = useQueryClient();
  const router = useRouter();
  const [open, setOpen] = useState(false);

  const unread = useQuery({
    ...trpc.notification.unreadCount.queryOptions(),
    refetchInterval: POLL_MS,
    refetchOnWindowFocus: true,
    staleTime: 0,
  });
  const list = useQuery({ ...trpc.notification.list.queryOptions({ limit: 15 }), staleTime: 0 });
  const markRead = useMutation(
    trpc.notification.markRead.mutationOptions({
      onSuccess: () => qc.invalidateQueries({ queryKey: trpc.notification.pathKey() }),
    })
  );

  const count = unread.data ?? 0;
  const prev = useRef<number | null>(null);
  useEffect(() => {
    if (unread.data === undefined) return;
    if (prev.current !== null && unread.data > prev.current) {
      for (const key of [
        trpc.notification.pathKey(),
        trpc.proposal.pathKey(),
        trpc.partnership.pathKey(),
        trpc.monitoring.pathKey(),
        trpc.organization.pathKey(),
      ]) {
        void qc.invalidateQueries({ queryKey: key });
      }
    }
    prev.current = unread.data;
  }, [unread.data, qc, trpc]);

  return (
    <DropdownMenu
      open={open}
      onOpenChange={(o) => {
        setOpen(o);
        if (o) void list.refetch();
      }}
    >
      <DropdownMenuTrigger asChild>
        <Button
          variant="ghost"
          size="icon"
          className="relative"
          aria-label={count ? `Notifikasi, ${count} belum dibaca` : "Notifikasi"}
        >
          {count > 0 ? <BellRing className="size-5" /> : <Bell className="size-5" />}
          {count > 0 ? (
            <span className="absolute top-1.5 right-1.5 flex size-4.5 items-center justify-center rounded-full bg-error text-[10px] font-bold text-white ring-2 ring-canvas">
              {count > 9 ? "9+" : count}
            </span>
          ) : null}
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-[min(92vw,380px)] p-0">
        <div className="flex items-center justify-between border-b border-hairline px-4 py-3">
          <div>
            <p className="text-sm font-semibold text-ink">Notifikasi</p>
            <p className="text-xs text-ink-muted">
              {count ? `${count} belum dibaca` : "Semua sudah dibaca"}
            </p>
          </div>
          <Button
            variant="ghost"
            size="sm"
            disabled={!count || markRead.isPending}
            onClick={() => markRead.mutate({})}
          >
            <CheckCheck /> Tandai dibaca
          </Button>
        </div>
        <div className="max-h-[420px] overflow-y-auto">
          {list.isLoading ? (
            <p className="px-4 py-8 text-center text-sm text-ink-muted">Memuat…</p>
          ) : list.data?.length ? (
            <ul>
              {list.data.map((n) => {
                const meta = KIND_META[n.kind] ?? KIND_META.pemda_reminder;
                const unreadItem = !n.readAt;
                return (
                  <li key={n.id}>
                    <button
                      type="button"
                      onClick={() => {
                        setOpen(false);
                        if (unreadItem) markRead.mutate({ ids: [n.id] });
                        if (n.link) router.push(n.link);
                      }}
                      className={cn(
                        "flex w-full gap-3 border-b border-hairline px-4 py-3 text-left transition last:border-0 hover:bg-lightprimary/50 focus-visible:bg-lightprimary/50 focus-visible:outline-none",
                        unreadItem && "bg-lightprimary/25"
                      )}
                    >
                      <span
                        className={cn(
                          "flex size-9 shrink-0 items-center justify-center rounded-full",
                          meta.tone
                        )}
                      >
                        <meta.icon className="size-4" aria-hidden="true" />
                      </span>
                      <span className="min-w-0 flex-1">
                        <span
                          className={cn(
                            "line-clamp-2 text-sm text-ink",
                            unreadItem ? "font-semibold" : "font-medium"
                          )}
                        >
                          {n.title}
                        </span>
                        {n.body ? (
                          <span className="mt-0.5 line-clamp-2 text-xs text-ink-muted">
                            {n.body}
                          </span>
                        ) : null}
                        <span className="mt-1 block text-[11px] text-ink-subtle">
                          {timeAgo(n.createdAt)}
                        </span>
                      </span>
                      {unreadItem ? (
                        <span
                          className="mt-1.5 size-2 shrink-0 rounded-full bg-primary"
                          aria-label="Belum dibaca"
                        />
                      ) : null}
                    </button>
                  </li>
                );
              })}
            </ul>
          ) : (
            <div className="flex flex-col items-center px-6 py-10 text-center">
              <span className="flex size-12 items-center justify-center rounded-2xl bg-lightprimary text-primary">
                <Bell className="size-6" aria-hidden="true" />
              </span>
              <p className="mt-3 text-sm font-semibold text-ink">Belum ada notifikasi</p>
              <p className="mt-1 text-xs text-ink-muted">
                Aktivitas pihak lain — proposal, kesepakatan, progres, dan pengingat Pemda — akan
                muncul di sini.
              </p>
            </div>
          )}
        </div>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
