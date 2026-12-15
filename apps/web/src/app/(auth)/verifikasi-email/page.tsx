"use client";

import { Suspense, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useQuery } from "@tanstack/react-query";
import { CheckCircle2, ExternalLink, MailWarning, RefreshCw } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { authClient, useSession } from "@/lib/auth/client";
import { formatDateTime } from "@/lib/format";
import { useTRPC } from "@/lib/trpc/client";

/** FR-01.1: status verifikasi + kirim ulang. Mode dev menampilkan outbox email milik user. */
export default function VerifyEmailPage() {
  return (
    <Suspense>
      <VerifyEmail />
    </Suspense>
  );
}

function VerifyEmail() {
  // Better Auth menambahkan ?error=... bila tautan rusak atau kedaluwarsa.
  const linkError = useSearchParams().get("error");
  const trpc = useTRPC();
  const session = useSession();
  const user = session.data?.user;
  const outbox = useQuery({ ...trpc.dev.outbox.queryOptions(), retry: false, enabled: !!user });
  const [busy, setBusy] = useState(false);
  const [checking, setChecking] = useState(false);

  async function resend() {
    if (!user) return;
    setBusy(true);
    const res = await authClient.sendVerificationEmail({
      email: user.email,
      callbackURL: "/verifikasi-email",
    });
    setBusy(false);
    if (res.error) {
      toast.error(
        res.error.status === 429
          ? "Tunggu sebentar sebelum mengirim ulang."
          : "Email gagal dikirim. Coba lagi beberapa saat lagi."
      );
      return;
    }
    toast.success("Tautan verifikasi baru telah dikirim.");
    outbox.refetch();
  }

  /** Tautan bisa dibuka di perangkat lain; cookie cache sesi dilewati agar status terbaru terbaca. */
  async function checkStatus() {
    setChecking(true);
    const res = await authClient.getSession({ query: { disableCookieCache: true } });
    if (res.data?.user.emailVerified) await session.refetch();
    else if (res.error) toast.error("Gagal memeriksa status. Coba lagi.");
    else toast.info("Email belum terverifikasi. Buka tautan di email Anda dahulu.");
    setChecking(false);
  }

  if (user?.emailVerified) {
    return (
      <div className="rounded-2xl bg-card p-6 text-center shadow-card sm:p-8 dark:border dark:border-hairline">
        <span className="mx-auto flex size-14 items-center justify-center rounded-full bg-lightsuccess text-success-emphasis">
          <CheckCircle2 className="size-7" aria-hidden="true" />
        </span>
        <h1 className="mt-5 text-2xl font-bold text-ink">Email sudah terverifikasi</h1>
        <Button className="mt-6" asChild>
          <Link href="/app">Lanjut ke dashboard</Link>
        </Button>
      </div>
    );
  }

  const links = (outbox.data ?? []).filter((m) => m.link && /verif/i.test(m.subject));

  return (
    <div className="rounded-2xl bg-card p-6 shadow-card sm:p-8 dark:border dark:border-hairline">
      <span className="flex size-14 items-center justify-center rounded-full bg-lightwarning text-warning-emphasis">
        <MailWarning className="size-7" aria-hidden="true" />
      </span>
      <h1 className="mt-5 text-2xl font-bold text-ink">Verifikasi email Anda</h1>
      <p className="mt-2 text-sm text-ink-muted">
        Kami mengirim tautan verifikasi ke{" "}
        <span className="font-semibold text-ink">{user?.email ?? "email Anda"}</span>. Tautan
        berlaku 24 jam. Jika belum masuk, periksa juga folder Spam.
      </p>
      {linkError ? (
        <p
          role="alert"
          className="mt-4 rounded-xl bg-lighterror px-4 py-3 text-sm font-medium text-error-emphasis"
        >
          {linkError === "TOKEN_EXPIRED"
            ? "Tautan verifikasi sudah kedaluwarsa. Kirim ulang untuk mendapatkan tautan baru."
            : "Tautan verifikasi tidak valid. Kirim ulang untuk mendapatkan tautan baru."}
        </p>
      ) : null}
      <div className="mt-5 flex flex-wrap gap-3">
        <Button onClick={checkStatus} loading={checking} disabled={!user}>
          Saya sudah verifikasi
        </Button>
        <Button variant="outline" onClick={resend} loading={busy} disabled={!user}>
          {!busy ? <RefreshCw /> : null} Kirim ulang tautan
        </Button>
      </div>

      {outbox.isSuccess ? (
        <div className="mt-7 rounded-xl border border-dashed border-warning/60 bg-lightwarning/50 p-4">
          <p className="text-xs font-bold tracking-wide text-warning-emphasis uppercase">
            Mode pengembangan · Outbox
          </p>
          <p className="mt-1 text-xs text-ink-muted">
            Email tidak dikirim sungguhan; tautan ditampilkan di sini dan di log server.
          </p>
          {links.length ? (
            <ul className="mt-3 flex flex-col gap-2">
              {links.slice(0, 3).map((m) => (
                <li key={m.id}>
                  <a
                    href={m.link}
                    className="flex items-center justify-between gap-3 rounded-lg bg-card px-3 py-2.5 text-sm font-medium text-primary hover:underline"
                  >
                    <span>Buka tautan verifikasi · {formatDateTime(m.createdAt)}</span>
                    <ExternalLink className="size-4 shrink-0" aria-hidden="true" />
                  </a>
                </li>
              ))}
            </ul>
          ) : (
            <p className="mt-3 text-sm text-ink-muted">
              Outbox kosong (server baru dimulai ulang). Klik “Kirim ulang tautan”.
            </p>
          )}
        </div>
      ) : null}

      <Link
        href="/app"
        className="mt-6 inline-block text-sm font-medium text-primary hover:underline"
      >
        Nanti saja, ke dashboard
      </Link>
    </div>
  );
}
