"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Building2, Check, Store, UserPlus } from "lucide-react";
import { useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { Field } from "@/components/koneksa/Field";
import { PasswordInput } from "@/components/koneksa/PasswordInput";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { signUp } from "@/lib/auth/client";
import { cn } from "@/lib/utils";

const ROLES = [
  { value: "umkm", label: "UMKM", desc: "Pelaku usaha yang mencari mitra", icon: Store },
  {
    value: "mitra",
    label: "Mitra Industri",
    desc: "Distributor, ritel, investor, layanan",
    icon: Building2,
  },
] as const;

export function RegisterForm({ defaultRole }: { defaultRole: "umkm" | "mitra" }) {
  const router = useRouter();
  const queryClient = useQueryClient();
  const [role, setRole] = useState<"umkm" | "mitra">(defaultRole);
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [busy, setBusy] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    const errs: Record<string, string> = {};
    if (name.trim().length < 3) errs.name = "Nama minimal 3 karakter";
    if (!/^\S+@\S+\.\S+$/.test(email)) errs.email = "Format email tidak valid";
    if (password.length < 8) errs.password = "Password minimal 8 karakter";
    if (confirm !== password) errs.confirm = "Konfirmasi password tidak sama";
    setErrors(errs);
    if (Object.keys(errs).length) return;

    setBusy(true);
    const res = await signUp.email({
      name: name.trim(),
      email: email.trim().toLowerCase(),
      password,
      role,
      callbackURL: "/verifikasi-email",
    });
    setBusy(false);
    if (res.error) {
      const msg =
        res.error.status === 422 || /exist/i.test(res.error.message ?? "")
          ? "Email sudah terdaftar. Silakan masuk."
          : res.error.status === 429
            ? "Terlalu banyak percobaan. Coba lagi sebentar."
            : "Pendaftaran gagal. Periksa data Anda.";
      toast.error(msg);
      if (/terdaftar/.test(msg)) setErrors({ email: msg });
      return;
    }
    // Buang cache akun sebelumnya (jika ada) agar data lintas akun tidak tercampur.
    queryClient.clear();
    toast.success("Akun dibuat. Periksa email Anda untuk tautan verifikasi.");
    router.replace("/onboarding");
    router.refresh();
  }

  return (
    <div className="rounded-2xl bg-card p-6 shadow-card sm:p-8 dark:border dark:border-hairline">
      <h1 className="text-2xl font-bold text-ink">Buat akun KONEKSA</h1>
      <p className="mt-1.5 text-sm text-ink-muted">
        Akun Pemerintah Daerah dibuat oleh administrator.
      </p>
      <form onSubmit={onSubmit} className="mt-7 flex flex-col gap-5" noValidate>
        <fieldset>
          <legend className="mb-2 text-sm font-semibold text-ink">Saya mendaftar sebagai</legend>
          <div className="grid grid-cols-2 gap-3">
            {ROLES.map((r) => {
              const active = role === r.value;
              return (
                <label
                  key={r.value}
                  className={cn(
                    "relative flex cursor-pointer flex-col gap-2 rounded-xl border-2 p-4 transition focus-within:ring-[3px] focus-within:ring-primary/25",
                    active
                      ? "border-primary bg-lightprimary"
                      : "border-hairline hover:border-primary/40"
                  )}
                >
                  <input
                    type="radio"
                    name="role"
                    value={r.value}
                    checked={active}
                    onChange={() => setRole(r.value)}
                    className="sr-only"
                  />
                  <r.icon
                    className={cn("size-6", active ? "text-primary" : "text-ink-subtle")}
                    aria-hidden="true"
                  />
                  <span className="font-semibold text-ink">{r.label}</span>
                  <span className="text-xs leading-snug text-ink-muted">{r.desc}</span>
                  {active ? (
                    <span className="absolute top-3 right-3 flex size-5 items-center justify-center rounded-full bg-primary text-white">
                      <Check className="size-3.5" aria-hidden="true" />
                    </span>
                  ) : null}
                </label>
              );
            })}
          </div>
        </fieldset>
        <Field id="name" label="Nama penanggung jawab" required error={errors.name}>
          <Input
            id="name"
            autoComplete="name"
            value={name}
            onChange={(e) => setName(e.target.value)}
            aria-invalid={!!errors.name}
          />
        </Field>
        <Field id="email" label="Email" required error={errors.email}>
          <Input
            id="email"
            type="email"
            inputMode="email"
            autoComplete="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            aria-invalid={!!errors.email}
          />
        </Field>
        <div className="grid gap-5 sm:grid-cols-2">
          <Field
            id="password"
            label="Password"
            required
            error={errors.password}
            hint="Minimal 8 karakter"
          >
            <PasswordInput
              id="password"
              autoComplete="new-password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              aria-invalid={!!errors.password}
            />
          </Field>
          <Field id="confirm" label="Ulangi password" required error={errors.confirm}>
            <PasswordInput
              id="confirm"
              autoComplete="new-password"
              value={confirm}
              onChange={(e) => setConfirm(e.target.value)}
              aria-invalid={!!errors.confirm}
            />
          </Field>
        </div>
        <Button type="submit" size="lg" loading={busy}>
          {!busy ? <UserPlus /> : null} Daftar
        </Button>
      </form>
      <p className="mt-6 text-center text-sm text-ink-muted">
        Sudah punya akun?{" "}
        <Link href="/login" className="font-semibold text-primary hover:underline">
          Masuk
        </Link>
      </p>
    </div>
  );
}
