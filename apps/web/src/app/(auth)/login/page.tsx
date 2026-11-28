"use client";

import { useState, type FormEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Eye, EyeOff, Loader2, LogIn } from "lucide-react";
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
import { signIn } from "@/lib/auth/client";

const roleDashboardMap: Record<string, string> = {
  umkm: "/dashboard/umkm",
  mitra: "/dashboard/mitra",
  pemda: "/dashboard/pemda",
  admin: "/dashboard/admin",
};

export default function LoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    if (!email.trim() || !password.trim()) {
      toast.error("Mohon lengkapi email dan password Anda.");
      return;
    }

    setLoading(true);
    try {
      const result = await signIn.email({
        email: email.trim(),
        password,
      });

      if (result.error) {
        toast.error(result.error.message || "Email atau password tidak valid.");
        return;
      }

      const role = (result.data?.user as { role?: string } | undefined)?.role ?? "umkm";
      toast.success("Berhasil masuk ke Koneksa.");
      router.push(roleDashboardMap[role] ?? "/dashboard/umkm");
    } catch {
      toast.error("Gagal terhubung ke server autentikasi.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="mx-auto w-full max-w-md">
      <Card className="gap-0 rounded-2xl border-hairline bg-white p-6 shadow-paas sm:p-8">
        <CardHeader className="space-y-1 px-0 pt-0 pb-5">
          <CardTitle className="text-xl font-bold tracking-tight text-ink">
            Masuk ke Koneksa
          </CardTitle>
          <CardDescription className="text-[13px] text-ink-secondary">
            Akses panel UMKM, Mitra Industri, Pemerintah Daerah, atau Superadmin.
          </CardDescription>
        </CardHeader>

        <form onSubmit={handleSubmit} className="space-y-4">
          <CardContent className="space-y-4 px-0">
            <div className="space-y-1.5">
              <Label htmlFor="login-email" className="text-[13px] font-medium text-ink-secondary">
                Email
              </Label>
              <Input
                id="login-email"
                type="email"
                placeholder="nama@instansi.id"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
                autoComplete="email"
                className="h-10 rounded-xl"
              />
            </div>

            <div className="space-y-1.5">
              <div className="flex items-center justify-between">
                <Label
                  htmlFor="login-password"
                  className="text-[13px] font-medium text-ink-secondary"
                >
                  Password
                </Label>
                <button
                  type="button"
                  className="text-xs font-medium text-primary-600 transition hover:text-primary-700 hover:underline"
                  onClick={() =>
                    toast.info("Hubungi Superadmin atau gunakan fitur pemulihan kata sandi.")
                  }
                >
                  Lupa password?
                </button>
              </div>
              <div className="relative">
                <Input
                  id="login-password"
                  type={showPassword ? "text" : "password"}
                  placeholder="••••••••"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  required
                  autoComplete="current-password"
                  className="h-10 rounded-xl pr-10"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((prev) => !prev)}
                  className="absolute top-1/2 right-3 -translate-y-1/2 text-ink-muted hover:text-ink"
                  aria-label={showPassword ? "Sembunyikan password" : "Tampilkan password"}
                >
                  {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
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
                  Memproses...
                </>
              ) : (
                <>
                  <LogIn className="h-4 w-4" />
                  Masuk
                </>
              )}
            </Button>

            <p className="text-center text-xs text-ink-muted">
              Belum memiliki akun?{" "}
              <Link href="/register" className="font-semibold text-primary-600 hover:underline">
                Daftar sebagai UMKM / Mitra
              </Link>
            </p>
          </CardFooter>
        </form>
      </Card>
    </div>
  );
}
