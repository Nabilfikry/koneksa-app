"use client";

import Link from "next/link";
import { motion } from "motion/react";
import { useQuery } from "@tanstack/react-query";
import {
  ArrowRight,
  Building2,
  Landmark,
  ShieldCheck,
  Sparkles,
  Store,
  UserCog,
} from "lucide-react";
import { useTRPC } from "@/lib/trpc/client";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { StatusBadge } from "@/components/StatusBadge";

const roles = [
  {
    key: "umkm",
    title: "Pelaku UMKM",
    desc: "Kelola katalog produk, stok varian, kasir atomik, serta ajukan verifikasi dan program Pemda.",
    href: "/dashboard/umkm",
    icon: Store,
    tone: "primary" as const,
  },
  {
    key: "mitra",
    title: "Mitra Industri",
    desc: "Temukan UMKM terverifikasi, kirim proposal kemitraan, dan publikasikan solusi digital.",
    href: "/dashboard/mitra",
    icon: Building2,
    tone: "secondary" as const,
  },
  {
    key: "pemda",
    title: "Pemerintah Daerah",
    desc: "Verifikasi legalitas UMKM, kelola program pemberdayaan berkuota, dan pantau ekosistem.",
    href: "/dashboard/pemda",
    icon: Landmark,
    tone: "success" as const,
  },
  {
    key: "admin",
    title: "Superadmin",
    desc: "Kelola status akun, buat akun petugas Pemda, dan telusuri audit trail keamanan.",
    href: "/dashboard/admin",
    icon: UserCog,
    tone: "info" as const,
  },
];

export default function LandingPage() {
  const trpc = useTRPC();
  const pingQuery = useQuery(trpc.ping.hello.queryOptions({ name: "KONEKSA" }));

  return (
    <div className="mx-auto max-w-7xl space-y-14 px-4 py-12 sm:px-6 lg:px-8">
      {/* Hero */}
      <motion.section
        id="ekosistem"
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.35 }}
        className="grid grid-cols-1 items-center gap-8 lg:grid-cols-12"
      >
        <div className="space-y-5 lg:col-span-7">
          <StatusBadge tone="primary" size="md" dot>
            Ekosistem Kolaborasi UMKM Kota Bandung
          </StatusBadge>
          <h1 className="text-3xl font-bold tracking-tight text-ink sm:text-4xl lg:text-5xl">
            Hubungkan UMKM, Mitra Industri, dan Pemda dalam Satu Platform Terintegrasi.
          </h1>
          <p className="max-w-2xl text-base leading-relaxed text-ink-secondary">
            KONEKSA menghadirkan pencatatan usaha atomik, pencocokan kemitraan berbasis performa,
            serta monitoring program pemberdayaan daerah secara transparan.
          </p>
          <div className="flex flex-wrap items-center gap-3">
            <Button
              size="lg"
              asChild
              className="rounded-xl bg-primary-600 text-white hover:bg-primary-500"
            >
              <Link href="/register">
                Mulai Kolaborasi
                <ArrowRight className="h-4 w-4" />
              </Link>
            </Button>
            <Button
              size="lg"
              variant="outline"
              asChild
              className="rounded-xl border-hairline bg-white text-ink hover:bg-canvas"
            >
              <Link href="/login">Masuk ke Panel</Link>
            </Button>
          </div>
        </div>

        <Card className="rounded-2xl border-hairline bg-white p-6 shadow-paas lg:col-span-5">
          <CardHeader className="px-0 pt-0">
            <div className="flex items-center justify-between gap-2">
              <CardTitle className="text-base font-semibold text-ink">
                Status Koneksi API (tRPC)
              </CardTitle>
              {pingQuery.isLoading ? (
                <StatusBadge tone="warning" dot>
                  Memeriksa...
                </StatusBadge>
              ) : pingQuery.isError ? (
                <StatusBadge tone="danger" dot>
                  Offline
                </StatusBadge>
              ) : (
                <StatusBadge tone="success" dot>
                  Terhubung
                </StatusBadge>
              )}
            </div>
          </CardHeader>
          <CardContent className="space-y-3 px-0 pb-0 text-sm">
            <div className="rounded-xl border border-hairline bg-canvas p-4">
              <p className="text-xs text-ink-muted">Respons tRPC Backend (NestJS + Fastify)</p>
              <p className="mt-1 font-mono text-xs font-medium text-ink">
                {pingQuery.data
                  ? pingQuery.data.message
                  : pingQuery.isError
                    ? "Backend belum dijalankan pada port 4000"
                    : "Menghubungi NestJS tRPC router..."}
              </p>
            </div>
            <div className="grid grid-cols-2 gap-3 text-xs">
              <div className="rounded-xl border border-hairline bg-white p-3">
                <p className="text-ink-muted">Cakupan Spesifikasi</p>
                <p className="mt-1 text-base font-bold text-ink">64 FR / 32 Fitur</p>
              </div>
              <div className="rounded-xl border border-hairline bg-white p-3">
                <p className="text-ink-muted">Aktor Terautentikasi</p>
                <p className="mt-1 text-base font-bold text-ink">4 Role RBAC</p>
              </div>
            </div>
          </CardContent>
        </Card>
      </motion.section>

      {/* Role Cards */}
      <section id="direktori" className="space-y-5">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <h2 className="text-xl font-bold tracking-tight text-ink">Panel Peran Ekosistem</h2>
            <p className="mt-1 text-sm text-ink-secondary">
              Pilih panel workspace sesuai peran atau gunakan mode pratinjau developer.
            </p>
          </div>
          <StatusBadge tone="info" size="md">
            <Sparkles className="h-3 w-3" />
            End-to-End Type-Safe tRPC
          </StatusBadge>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {roles.map((role) => {
            const Icon = role.icon;
            return (
              <Link key={role.key} href={role.href} className="group block">
                <Card className="h-full gap-4 rounded-2xl border-hairline bg-white p-5 shadow-xs transition duration-150 group-hover:-translate-y-0.5 group-hover:border-primary-200 group-hover:shadow-paas">
                  <div className="flex items-center justify-between">
                    <span className="flex h-10 w-10 items-center justify-center rounded-xl border border-hairline bg-canvas text-primary-600 transition group-hover:bg-primary-50">
                      <Icon className="h-5 w-5" />
                    </span>
                    <StatusBadge tone={role.tone}>{role.key.toUpperCase()}</StatusBadge>
                  </div>
                  <div className="space-y-1.5">
                    <h3 className="text-base font-semibold text-ink">{role.title}</h3>
                    <p className="text-xs leading-relaxed text-ink-muted">{role.desc}</p>
                  </div>
                </Card>
              </Link>
            );
          })}
        </div>
      </section>

      {/* Program & Capability Summary */}
      <section id="program" className="rounded-2xl border border-hairline bg-white p-6 shadow-xs">
        <div className="flex flex-col justify-between gap-4 md:flex-row md:items-center">
          <div className="space-y-1">
            <div className="flex items-center gap-2 text-xs font-semibold text-primary-600">
              <ShieldCheck className="h-4 w-4" />
              <span>Fondasi Developer-Ready</span>
            </div>
            <h2 className="text-lg font-bold text-ink">
              Siap untuk Pengembangan Modul Fitur F01&ndash;F32
            </h2>
            <p className="text-sm text-ink-secondary">
              Arsitektur Next.js App Router, NestJS Fastify, tRPC, Better Auth, dan Drizzle ORM
              telah siap pakai.
            </p>
          </div>
          <Button variant="outline" asChild className="shrink-0 rounded-xl border-hairline">
            <Link href="/dashboard/umkm">Buka Workspace UMKM</Link>
          </Button>
        </div>
      </section>
    </div>
  );
}
