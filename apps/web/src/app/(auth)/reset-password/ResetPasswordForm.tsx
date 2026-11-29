"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { KeyRound } from "lucide-react";
import { toast } from "sonner";
import { Field } from "@/components/koneksa/Field";
import { PasswordInput } from "@/components/koneksa/PasswordInput";
import { Button } from "@/components/ui/button";
import { authClient } from "@/lib/auth/client";

export function ResetPasswordForm() {
  const router = useRouter();
  const params = useSearchParams();
  const token = params.get("token");
  const invalid = params.get("error") === "INVALID_TOKEN" || !token;
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (password.length < 8) return setError("Password minimal 8 karakter");
    if (password !== confirm) return setError("Konfirmasi password tidak sama");
    setBusy(true);
    const res = await authClient.resetPassword({ newPassword: password, token: token! });
    setBusy(false);
    if (res.error) {
      setError("Tautan tidak valid atau sudah kedaluwarsa. Minta tautan baru.");
      return;
    }
    toast.success("Password diperbarui. Semua sesi lama telah dicabut; silakan masuk kembali.");
    router.replace("/login");
  }

  if (invalid) {
    return (
      <div className="rounded-2xl bg-card p-6 text-center shadow-card sm:p-8 dark:border dark:border-hairline">
        <h1 className="text-2xl font-bold text-ink">Tautan tidak valid</h1>
        <p className="mt-2 text-sm text-ink-muted">
          Tautan atur ulang sudah kedaluwarsa atau pernah dipakai.
        </p>
        <Button className="mt-6" asChild>
          <Link href="/lupa-password">Minta tautan baru</Link>
        </Button>
      </div>
    );
  }

  return (
    <div className="rounded-2xl bg-card p-6 shadow-card sm:p-8 dark:border dark:border-hairline">
      <h1 className="text-2xl font-bold text-ink">Atur ulang password</h1>
      <p className="mt-1.5 text-sm text-ink-muted">Buat password baru untuk akun Anda.</p>
      <form onSubmit={onSubmit} className="mt-7 flex flex-col gap-5">
        <Field id="password" label="Password baru" required hint="Minimal 8 karakter">
          <PasswordInput
            id="password"
            autoComplete="new-password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
          />
        </Field>
        <Field id="confirm" label="Ulangi password baru" required>
          <PasswordInput
            id="confirm"
            autoComplete="new-password"
            value={confirm}
            onChange={(e) => setConfirm(e.target.value)}
          />
        </Field>
        {error ? (
          <p
            role="alert"
            className="rounded-lg bg-lighterror px-3.5 py-2.5 text-sm font-medium text-error-emphasis"
          >
            {error}
          </p>
        ) : null}
        <Button type="submit" size="lg" loading={busy}>
          {!busy ? <KeyRound /> : null} Simpan password
        </Button>
      </form>
    </div>
  );
}
