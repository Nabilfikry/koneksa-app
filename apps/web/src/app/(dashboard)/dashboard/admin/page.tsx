"use client";

import { useQuery } from "@tanstack/react-query";
import { ShieldAlert, ShieldCheck, UserCog, Users } from "lucide-react";
import { toast } from "sonner";
import { useTRPC } from "@/lib/trpc/client";
import { StatCard } from "@/components/StatCard";
import { StatusBadge } from "@/components/StatusBadge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";

export default function AdminDashboardPage() {
  const trpc = useTRPC();
  const sessionQuery = useQuery({
    ...trpc.auth.me.queryOptions(),
    retry: false,
  });

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-xl font-bold tracking-tight text-ink">Dashboard Superadmin</h1>
          <p className="text-sm text-ink-secondary">
            Template workspace siap untuk modul FR-03, FR-31, dan FR-32 (Manajemen Akun &amp; Audit
            Trail).
          </p>
        </div>
        <Button
          onClick={() => toast.info("Form pembuatan akun Pemda siap dihubungkan ke tRPC.")}
          className="rounded-xl bg-primary-600 text-white hover:bg-primary-500"
        >
          <UserCog className="h-4 w-4" />
          Tambah Akun Pemda
        </Button>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          label="Total Pengguna"
          value="214 Akun"
          delta="UMKM, Mitra, dan Pemda"
          badge="Aktif"
          tone="primary"
          icon={Users}
        />
        <StatCard
          label="Petugas Pemda"
          value="12 Akun"
          delta="Wajib ganti sandi awal aktif"
          badge="Terverifikasi"
          tone="success"
          icon={ShieldCheck}
        />
        <StatCard
          label="Akun Dinonaktifkan"
          value="3 Akun"
          delta="Diblokir oleh server guard"
          badge="Disabled"
          tone="danger"
          icon={ShieldAlert}
        />
        <StatCard
          label="Audit Log 24 Jam"
          value="42 Event"
          delta="Append-only audit trail"
          badge="Tercatat"
          tone="info"
        />
      </div>

      <Card className="rounded-2xl border-hairline bg-white p-5">
        <CardHeader className="px-0 pt-0">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <CardTitle className="text-base font-semibold text-ink">
                Verifikasi Sesi &amp; RBAC tRPC (`auth.me`)
              </CardTitle>
              <CardDescription className="text-xs text-ink-muted">
                Membuktikan protected procedure membaca sesi Better Auth dari cookie HTTP-only.
              </CardDescription>
            </div>
            <StatusBadge
              tone={sessionQuery.isSuccess ? "success" : sessionQuery.isError ? "warning" : "info"}
              dot
            >
              {sessionQuery.isSuccess
                ? "Terautentikasi"
                : sessionQuery.isError
                  ? "Belum Login"
                  : "Memeriksa..."}
            </StatusBadge>
          </div>
        </CardHeader>
        <CardContent className="px-0 pb-0">
          <div className="rounded-xl border border-hairline bg-canvas p-4 font-mono text-xs text-ink-secondary">
            {sessionQuery.isSuccess
              ? JSON.stringify(sessionQuery.data, null, 2)
              : sessionQuery.isError
                ? `Protected procedure menolak akses tanpa sesi: ${sessionQuery.error.message}`
                : "Memuat status sesi dari NestJS tRPC..."}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
