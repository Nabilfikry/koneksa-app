"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { LogIn } from "lucide-react";
import { useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { Field } from "@/components/koneksa/Field";
import { PasswordInput } from "@/components/koneksa/PasswordInput";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { signIn } from "@/lib/auth/client";

/** Hanya izinkan redirect internal untuk mencegah open redirect. */
function safeNext(next: string | null) {
  return next && next.startsWith("/") && !next.startsWith("//") ? next : null;
}

export function LoginForm() {
  const router = useRouter();
  const queryClient = useQueryClient();
  const params = useSearchParams();
  const next = safeNext(params.get("next"));
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    // Baca dari DOM: autofill sebelum hydration mengisi kolom tanpa memperbarui state.
    const fields = e.currentTarget.elements;
    const emailValue = (fields.namedItem("email") as HTMLInputElement).value.trim();
    const passwordValue = (fields.namedItem("password") as HTMLInputElement).value;
    if (!emailValue || !passwordValue) {
      setError("Isi email dan password terlebih dahulu.");
      return;
    }
    setBusy(true);
    setError(null);
    const res = await signIn.email({ email: emailValue, password: passwordValue });
    if (res.error) {
      setBusy(false);
      const msg =
        res.error.status === 429
          ? "Terlalu banyak percobaan. Tunggu sebentar lalu coba lagi."
          : "Email atau password salah.";
      setError(msg);
      toast.error(msg);
      return;
    }
    const role = (res.data?.user as { role?: string } | undefined)?.role;
    // Buang cache akun sebelumnya (jika ada) agar data lintas akun tidak tercampur.
    queryClient.clear();
    toast.success("Berhasil masuk. Selamat datang kembali!");
    router.replace(next ?? (role === "pemda" || role === "admin" ? "/pemda" : "/app"));
    router.refresh();
  }

  return (
    <div className="rounded-2xl bg-card p-6 shadow-card sm:p-8 dark:border dark:border-hairline">
      <h1 className="text-2xl font-bold text-ink">Masuk ke KONEKSA</h1>
      <p className="mt-1.5 text-sm text-ink-muted">Kelola profil, proposal, dan kemitraan Anda.</p>
      <form onSubmit={onSubmit} className="mt-7 flex flex-col gap-5" noValidate>
        <Field id="email" label="Email" required>
          <Input
            id="email"
            type="email"
            autoComplete="email"
            inputMode="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            required
            aria-invalid={!!error}
          />
        </Field>
        <Field id="password" label="Password" required>
          <PasswordInput
            id="password"
            autoComplete="current-password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            required
            aria-invalid={!!error}
          />
        </Field>
        <div className="-mt-2 flex justify-end">
          <Link href="/lupa-password" className="text-sm font-medium text-primary hover:underline">
            Lupa password?
          </Link>
        </div>
        {error ? (
          <p
            role="alert"
            className="rounded-lg bg-lighterror px-3.5 py-2.5 text-sm font-medium text-error-emphasis"
          >
            {error}
          </p>
        ) : null}
        <Button type="submit" size="lg" loading={busy}>
          {!busy ? <LogIn /> : null} Masuk
        </Button>
      </form>
      <p className="mt-6 text-center text-sm text-ink-muted">
        Belum punya akun?{" "}
        <Link href="/register" className="font-semibold text-primary hover:underline">
          Daftar sebagai UMKM atau Mitra
        </Link>
      </p>
    </div>
  );
}
