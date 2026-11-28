"use client";

import { Building2, FileText, Handshake, Sparkles } from "lucide-react";
import { toast } from "sonner";
import { StatCard } from "@/components/StatCard";
import { EmptyState } from "@/components/EmptyState";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";

export default function MitraDashboardPage() {
  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-xl font-bold tracking-tight text-ink">Dashboard Mitra Industri</h1>
          <p className="text-sm text-ink-secondary">
            Template workspace siap untuk modul FR-10 s.d. FR-12, FR-16 s.d. FR-18, dan FR-24 s.d.
            FR-30.
          </p>
        </div>
        <Button
          onClick={() => toast.info("Form pengajuan proposal kolaborasi siap dihubungkan ke tRPC.")}
          className="rounded-xl bg-secondary-600 text-white hover:bg-secondary-700"
        >
          <FileText className="h-4 w-4" />
          Ajukan Proposal
        </Button>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          label="UMKM Terverifikasi"
          value="38 Usaha"
          delta="Siap kolaborasi lintas sektor"
          badge="Direktori"
          tone="secondary"
          icon={Building2}
        />
        <StatCard
          label="Proposal Aktif"
          value="4 Pengajuan"
          delta="2 menunggu respons UMKM"
          badge="Berjalan"
          tone="primary"
          icon={FileText}
        />
        <StatCard
          label="Kemitraan Berlangsung"
          value="6 Program"
          delta="Progres rata-rata 72%"
          badge="Aktif"
          tone="success"
          icon={Handshake}
        />
        <StatCard
          label="Solusi Digital"
          value="3 Layanan"
          delta="Dipublikasikan ke katalog"
          badge="Publik"
          tone="info"
          icon={Sparkles}
        />
      </div>

      <Card className="rounded-2xl border-hairline bg-white p-5">
        <CardHeader className="px-0 pt-0">
          <CardTitle className="text-base font-semibold text-ink">
            Direktori Peluang Kemitraan UMKM
          </CardTitle>
          <CardDescription className="text-xs text-ink-muted">
            Placeholder daftar UMKM terverifikasi untuk integrasi query tRPC.
          </CardDescription>
        </CardHeader>
        <CardContent className="px-0 pb-0">
          <EmptyState
            title="Direktori menunggu modul API bisnis"
            description="Endpoint tRPC untuk pencarian UMKM terverifikasi, filter kebutuhan kolaborasi, dan solusi digital akan dipasang di sini."
            actionLabel="Uji Toast Feedback"
            onAction={() => toast.success("Shell Mitra Industri berjalan normal.")}
          />
        </CardContent>
      </Card>
    </div>
  );
}
