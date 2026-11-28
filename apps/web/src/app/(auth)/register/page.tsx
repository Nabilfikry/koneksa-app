"use client";

import { useState, type FormEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Building2, Eye, EyeOff, Loader2, Store, UserPlus } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { authClient } from "@/lib/auth/client";
import { cn } from "@/lib/utils";

const roleOptions = [
  {
    value: "umkm" as const,
    title: "Pelaku UMKM",
    description: "Kasir, stok, laporan & program",
    icon: Store,
  },
  {
    value: "mitra" as const,
    title: "Mitra Industri",
    description: "Proposal & solusi digital",
    icon: Building2,
  },
];

export default function RegisterPage() {
  const router = useRouter();
  const [role, setRole] = useState<"umkm" | "mitra">("umkm");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [passwordConfirmation, setPasswordConfirmation] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    if (password.length < 8) {
      toast.error("Password minimal harus terdiri dari 8 karakter.");
      return;
    }
    if (password !== passwordConfirmation) {
      toast.error("Konfirmasi password tidak cocok.");
      return;
    }

    setLoading(true);
    try {
      const signUpEmail = authClient.signUp.email as (payload: {
        name: string;
        email: string;
        password: string;
        role?: "umkm" | "mitra";
      }) => Promise<{ error?: { message?: string } | null }>;

      const result = await signUpEmail({
        name: name.trim(),
        email: email.trim(),
        password,
        role,
      });

      if (result.error) {
        toast.error(result.error.message || "Gagal mendaftarkan akun.");
        return;
      }

      toast.success("Akun berhasil dibuat!");
      router.push(role === "mitra" ? "/dashboard/mitra" : "/dashboard/umkm");
    } catch {
      toast.error("Gagal terhubung ke server autentikasi.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <Card className="gap-0 rounded-2xl border-hairline bg-white p-6 shadow-paas sm:p-8">
      <CardHeader className="space-y-1 px-0 pt-0 pb-5">
        <CardTitle className="text-xl font-bold tracking-tight text-ink">
          Buat Akun Koneksa
        </CardTitle>
        <CardDescription className="text-[13px] text-ink-secondary">
          Pilih peran ekosistem Anda dan mulai berkolaborasi di Kota Bandung.
        </CardDescription>
      </CardHeader>

      <form onSubmit={handleSubmit} className="space-y-4">
        <CardContent className="space-y-4 px-0">
          <fieldset className="space-y-1.5">
            <legend className="block text-[13px] font-medium text-ink-secondary">
              Daftar Sebagai
            </legend>
            <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
              {roleOptions.map((opt) => {
                const OptIcon = opt.icon;
                const active = role === opt.value;
                return (
                  <label
                    key={opt.value}
                    className={cn(
                      "relative flex cursor-pointer flex-col rounded-xl border p-3.5 transition duration-150 focus-within:ring-2 focus-within:ring-primary-500",
                      active
                        ? "border-primary-600 bg-primary-50/70 shadow-xs"
                        : "border-hairline bg-white hover:border-neutral-300"
                    )}
                  >
                    <input
                      type="radio"
                      name="role"
                      value={opt.value}
                      checked={active}
                      onChange={() => setRole(opt.value)}
                      className="sr-only"
                    />
                    <div className="flex items-center gap-2">
                      <OptIcon
                        className={cn("h-4 w-4", active ? "text-primary-600" : "text-ink-muted")}
                      />
                      <span className="text-sm font-semibold text-ink">{opt.title}</span>
                    </div>
                    <span className="mt-1 text-xs text-ink-muted">{opt.description}</span>
                  </label>
                );
              })}
            </div>
          </fieldset>

          <div className="space-y-1.5">
            <Label htmlFor="register-name" className="text-[13px] font-medium text-ink-secondary">
              Nama Lengkap / Penanggung Jawab
            </Label>
            <Input
              id="register-name"
              type="text"
              placeholder="Contoh: Budi Santoso"
              value={name}
              onChange={(e) => setName(e.target.value)}
              required
              className="h-10 rounded-xl"
            />
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="register-email" className="text-[13px] font-medium text-ink-secondary">
              Email
            </Label>
            <Input
              id="register-email"
              type="email"
              placeholder="nama@usaha.id"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
              autoComplete="email"
              className="h-10 rounded-xl"
            />
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label
                htmlFor="register-password"
                className="text-[13px] font-medium text-ink-secondary"
              >
                Password
              </Label>
              <div className="relative">
                <Input
                  id="register-password"
                  type={showPassword ? "text" : "password"}
                  placeholder="Min. 8 karakter"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  required
                  className="h-10 rounded-xl pr-9"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((prev) => !prev)}
                  className="absolute top-1/2 right-2.5 -translate-y-1/2 text-ink-muted hover:text-ink"
                  aria-label="Toggle tampilan password"
                >
                  {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>
            </div>

            <div className="space-y-1.5">
              <Label
                htmlFor="register-confirm"
                className="text-[13px] font-medium text-ink-secondary"
              >
                Konfirmasi Password
              </Label>
              <Input
                id="register-confirm"
                type={showPassword ? "text" : "password"}
                placeholder="Ulangi password"
                value={passwordConfirmation}
                onChange={(e) => setPasswordConfirmation(e.target.value)}
                required
                className="h-10 rounded-xl"
              />
            </div>
          </div>
        </CardContent>

        <CardFooter className="flex flex-col gap-3 px-0 pt-2 pb-0">
          <Button
            type="submit"
            disabled={loading}
            className="h-10 w-full rounded-xl bg-primary-600 text-sm font-semibold text-white hover:bg-primary-500"
          >
            {loading ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" />
                Mendaftarkan...
              </>
            ) : (
              <>
                <UserPlus className="h-4 w-4" />
                Buat Akun
              </>
            )}
          </Button>

          <p className="text-center text-xs text-ink-muted">
            Sudah memiliki akun?{" "}
            <Link href="/login" className="font-semibold text-primary-600 hover:underline">
              Masuk di sini
            </Link>
          </p>
        </CardFooter>
      </form>
    </Card>
  );
}
