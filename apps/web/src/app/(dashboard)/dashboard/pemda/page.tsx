"use client";

import { ClipboardCheck, GraduationCap, Landmark, ShieldCheck } from "lucide-react";
import { toast } from "sonner";
import { StatCard } from "@/components/StatCard";
import { EmptyState } from "@/components/EmptyState";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";

export default function PemdaDashboardPage() {
  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-xl font-bold tracking-tight text-ink">Dashboard Pemerintah Daerah</h1>
          <p className="text-sm text-ink-secondary">
            Template workspace siap untuk modul FR-13 s.d. FR-15, FR-19 s.d. FR-21, dan FR-26 s.d.
            FR-29.
          </p>
        </div>
        <Button
          onClick={() => toast.info("Form pembuatan program Pemda siap dihubungkan ke tRPC.")}
          className="rounded-xl bg-primary-600 text-white hover:bg-primary-500"
        >
          <GraduationCap className="h-4 w-4" />
          Buat Program Baru
        </Button>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          label="Antrean Verifikasi"
          value="5 Berkas"
          delta="Menunggu review administratif"
          badge="Prioritas"
          tone="warning"
          icon={ClipboardCheck}
        />
        <StatCard
          label="Program Berjalan"
          value="4 Kegiatan"
          delta="Total 142 pendaftar"
          badge="Published"
          tone="primary"
          icon={Landmark}
        />
        <StatCard
          label="UMKM Terverifikasi"
          value="128 Usaha"
          delta="Kota Bandung (30 Kecamatan)"
          badge="↑ 18%"
          tone="success"
          icon={ShieldCheck}
        />
        <StatCard
          label="Permintaan Mediasi"
          value="1 Kasus"
          delta="Dalam fasilitasi dinas"
          badge="Aktif"
          tone="info"
        />
      </div>

      <Card className="rounded-2xl border-hairline bg-white p-5">
        <CardHeader className="px-0 pt-0">
          <CardTitle className="text-base font-semibold text-ink">
            Antrean Verifikasi &amp; Seleksi Peserta Program
          </CardTitle>
          <CardDescription className="text-xs text-ink-muted">
            Placeholder untuk TanStack Table dengan server-side pagination dan audit trail.
          </CardDescription>
        </CardHeader>
        <CardContent className="px-0 pb-0">
          <EmptyState
            title="Siap dihubungkan ke NestJS PemdaModule"
            description="Verifikasi NIB, seleksi kuota atomik, undangan VIP, dan ekspor CSV daerah akan dipasang pada tahap pengembangan fitur."
            actionLabel="Verifikasi Workspace"
            onAction={() => toast.success("Shell Pemerintah Daerah siap digunakan.")}
          />
        </CardContent>
      </Card>
    </div>
  );
}
