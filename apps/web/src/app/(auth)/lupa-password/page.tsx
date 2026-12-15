"use client";

import { useState } from "react";
import Link from "next/link";
import { ArrowLeft, MailCheck } from "lucide-react";
import { toast } from "sonner";
import { Field } from "@/components/koneksa/Field";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { authClient } from "@/lib/auth/client";

export default function ForgotPasswordPage() {
  const [email, setEmail] = useState("");
  const [busy, setBusy] = useState(false);
  const [sent, setSent] = useState(false);

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    const res = await authClient.requestPasswordReset({
      email: email.trim().toLowerCase(),
      redirectTo: `${window.location.origin}/reset-password`,
    });
    setBusy(false);
    if (res.error) {
      toast.error(
        res.error.status === 429
          ? "Terlalu banyak permintaan. Coba lagi beberapa menit lagi."
          : "Permintaan gagal diproses. Coba lagi beberapa saat lagi."
      );
      return;
    }
    // Respons selalu sama agar keberadaan email tidak bocor.
    setSent(true);
  }

  return (
    <div className="rounded-2xl bg-card p-6 shadow-card sm:p-8 dark:border dark:border-hairline">
      {sent ? (
        <div className="text-center">
          <span className="mx-auto flex size-14 items-center justify-center rounded-full bg-lightsuccess text-success-emphasis">
            <MailCheck className="size-7" aria-hidden="true" />
          </span>
          <h1 className="mt-5 text-2xl font-bold text-ink">Periksa email Anda</h1>
          <p className="mt-2 text-sm text-ink-muted">
            Jika <span className="font-semibold text-ink">{email}</span> terdaftar, tautan atur
            ulang password (berlaku 1 jam) telah dikirim. Periksa juga folder Spam.
          </p>
          <Button variant="outline" className="mt-6" asChild>
            <Link href="/login">Kembali ke halaman masuk</Link>
          </Button>
        </div>
      ) : (
        <>
          <h1 className="text-2xl font-bold text-ink">Lupa password</h1>
          <p className="mt-1.5 text-sm text-ink-muted">
            Masukkan email akun Anda untuk menerima tautan atur ulang.
          </p>
          <form onSubmit={onSubmit} className="mt-7 flex flex-col gap-5">
            <Field id="email" label="Email" required>
              <Input
                id="email"
                type="email"
                inputMode="email"
                autoComplete="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
              />
            </Field>
            <Button type="submit" size="lg" loading={busy} disabled={!email}>
              Kirim tautan
            </Button>
          </form>
          <Link
            href="/login"
            className="mt-6 inline-flex items-center gap-1 text-sm font-medium text-primary hover:underline"
          >
            <ArrowLeft className="size-4" /> Kembali ke halaman masuk
          </Link>
        </>
      )}
    </div>
  );
}
