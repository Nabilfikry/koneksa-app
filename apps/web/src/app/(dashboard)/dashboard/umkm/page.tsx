"use client";

import { useState } from "react";
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { Package, ShoppingBag, Sparkles, TrendingUp } from "lucide-react";
import { toast } from "sonner";
import { StatCard } from "@/components/StatCard";
import { StatusBadge } from "@/components/StatusBadge";
import { EmptyState } from "@/components/EmptyState";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { formatRupiah } from "@/lib/format";

const revenueSeries = [
  { day: "Sen", omzet: 1250000 },
  { day: "Sel", omzet: 1620000 },
  { day: "Rab", omzet: 1410000 },
  { day: "Kam", omzet: 1980000 },
  { day: "Jum", omzet: 2340000 },
  { day: "Sab", omzet: 2890000 },
  { day: "Min", omzet: 2150000 },
];

const sampleProducts = [
  { sku: "KPS-ARB-250", name: "Kopi Arabika Puntang 250g", price: 65000, stock: 45, min: 15 },
  { sku: "KPS-DRP-010", name: "Paket Drip Bag Puntang", price: 55000, stock: 8, min: 10 },
  { sku: "KPS-TMP-150", name: "Keripik Tempe Renyah 150g", price: 18000, stock: 12, min: 10 },
];

export default function UmkmDashboardPage() {
  const [expandedSku, setExpandedSku] = useState<string | null>(null);

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-xl font-bold tracking-tight text-ink">Dashboard Pelaku UMKM</h1>
          <p className="text-sm text-ink-secondary">
            Template workspace siap untuk implementasi modul FR-04 s.d. FR-09, FR-22, dan FR-23.
          </p>
        </div>
        <Button
          onClick={() => toast.info("Modul Kasir & Produk siap dihubungkan ke tRPC router.")}
          className="rounded-xl bg-primary-600 text-white hover:bg-primary-500"
        >
          <ShoppingBag className="h-4 w-4" />
          Catat Transaksi
        </Button>
      </div>

      {/* Baris 1: 4 Kartu KPI */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          label="Omzet 7 Hari"
          value={formatRupiah(13640000)}
          delta="Data pratinjau baseline"
          badge="↑ 12,4%"
          tone="success"
          icon={TrendingUp}
        />
        <StatCard
          label="Produk Aktif"
          value="14 Varian"
          delta="2 varian perlu restock"
          badge="Katalog"
          tone="primary"
          icon={Package}
        />
        <StatCard
          label="Tawaran Kemitraan"
          value="2 Masuk"
          delta="Menunggu keputusan UMKM"
          badge="Prioritas"
          tone="warning"
          icon={Sparkles}
        />
        <StatCard
          label="Status Verifikasi"
          value="Terverifikasi"
          delta="Dinas KUKM Kota Bandung"
          badge="Resmi"
          tone="secondary"
        />
      </div>

      {/* Baris 2: Bento Grid 7 + 5 */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <Card className="rounded-2xl border-hairline bg-white p-5 lg:col-span-7">
          <CardHeader className="px-0 pt-0">
            <CardTitle className="text-base font-semibold text-ink">
              Analitik Omzet Harian (Recharts)
            </CardTitle>
            <CardDescription className="text-xs text-ink-muted">
              Contoh grafik responsif menggunakan Recharts sesuai design tokens KONEKSA.
            </CardDescription>
          </CardHeader>
          <CardContent className="h-64 px-0 pb-0">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={revenueSeries}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
                <XAxis dataKey="day" stroke="#64748b" fontSize={12} tickLine={false} />
                <YAxis
                  stroke="#64748b"
                  fontSize={11}
                  tickLine={false}
                  tickFormatter={(v: number) => `${Math.round(v / 1000)}k`}
                />
                <Tooltip formatter={(val) => formatRupiah(Number(val ?? 0))} />
                <Bar dataKey="omzet" fill="#4f46e5" radius={[8, 8, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>

        <Card className="rounded-2xl border-hairline bg-white p-5 lg:col-span-5">
          <CardHeader className="px-0 pt-0">
            <CardTitle className="text-base font-semibold text-ink">
              Ringkasan Program &amp; Kemitraan
            </CardTitle>
            <CardDescription className="text-xs text-ink-muted">
              Slot widget aksi cepat dan status pendaftaran.
            </CardDescription>
          </CardHeader>
          <CardContent className="px-0 pb-0">
            <EmptyState
              title="Belum ada aktivitas terbaru"
              description="Saat modul FR-12 dan FR-14 diimplementasikan, tawaran proposal serta undangan VIP akan tampil di sini."
              actionLabel="Cek Kesiapan Modul"
              onAction={() => toast.success("Placeholder UMKM siap dikembangkan.")}
            />
          </CardContent>
        </Card>
      </div>

      {/* Baris 3: Tabel Progressive Disclosure */}
      <Card id="produk" className="rounded-2xl border-hairline bg-white p-5">
        <CardHeader className="px-0 pt-0">
          <CardTitle className="text-base font-semibold text-ink">
            Daftar Produk &amp; Stok (Pratinjau)
          </CardTitle>
          <CardDescription className="text-xs text-ink-muted">
            Mengikuti pola progressive disclosure dengan tombol rincian per baris.
          </CardDescription>
        </CardHeader>
        <CardContent className="px-0 pb-0">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Produk</TableHead>
                <TableHead>Harga</TableHead>
                <TableHead>Stok</TableHead>
                <TableHead>Status</TableHead>
                <TableHead className="text-right">Aksi</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {sampleProducts.map((item) => {
                const isLow = item.stock <= item.min;
                const open = expandedSku === item.sku;
                return (
                  <TableRow key={item.sku}>
                    <TableCell className="font-medium text-ink">
                      {item.name}
                      {open ? (
                        <p className="mt-1 font-mono text-[11px] text-ink-muted">
                          SKU: {item.sku} · Batas minimum: {item.min} unit
                        </p>
                      ) : null}
                    </TableCell>
                    <TableCell>{formatRupiah(item.price)}</TableCell>
                    <TableCell>{item.stock}</TableCell>
                    <TableCell>
                      <StatusBadge tone={isLow ? "warning" : "success"} dot>
                        {isLow ? "Stok Menipis" : "Aman"}
                      </StatusBadge>
                    </TableCell>
                    <TableCell className="text-right">
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => setExpandedSku(open ? null : item.sku)}
                      >
                        {open ? "Tutup ▴" : "Rincian ▾"}
                      </Button>
                    </TableCell>
                  </TableRow>
                );
              })}
            </TableBody>
          </Table>
        </CardContent>
      </Card>
    </div>
  );
}
