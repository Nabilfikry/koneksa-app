import Link from "next/link";
import {
  ArrowRight,
  BadgeCheck,
  Building2,
  ChartPie,
  CheckCircle2,
  ClipboardList,
  FileSignature,
  FileText,
  Handshake,
  Landmark,
  LineChart,
  Store,
  Target,
  Trophy,
} from "lucide-react";
import { UmkmCard } from "@/components/koneksa/UmkmCard";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { createServerTrpcClient } from "@/lib/trpc/server";

export const dynamic = "force-dynamic";

async function loadLanding() {
  try {
    const trpc = await createServerTrpcClient();
    const [stats, featured] = await Promise.all([
      trpc.monitoring.publicStats.query(),
      trpc.directory.search.query({ page: 1, pageSize: 3, verifiedOnly: true }),
    ]);
    return { stats, featured: featured.items };
  } catch {
    // Backend belum siap: halaman tetap tampil tanpa angka.
    return { stats: null, featured: [] };
  }
}

const FLOW = [
  {
    icon: Target,
    title: "Kebutuhan",
    text: "UMKM mempublikasikan kebutuhan: distribusi, reseller, private label, pendanaan, atau pendampingan.",
  },
  {
    icon: FileText,
    title: "Proposal",
    text: "UMKM atau Mitra mengirim proposal. Hanya penerima yang bisa menerima atau menolak.",
  },
  {
    icon: FileSignature,
    title: "Kesepakatan dua pihak",
    text: "Isi kesepakatan berversi. Kemitraan baru berjalan setelah kedua pihak menyetujui versi terbaru.",
  },
  {
    icon: LineChart,
    title: "Progres",
    text: "Kedua pihak mencatat aktivitas dan persentase progres secara kronologis.",
  },
  {
    icon: Trophy,
    title: "Hasil",
    text: "Penyelesaian dikonfirmasi pihak lain, lengkap dengan realisasi dan nilai deklaratif.",
  },
  {
    icon: ChartPie,
    title: "Dashboard Pemda",
    text: "Pemda melihat kemitraan mana yang benar-benar berjalan, selesai, atau macet.",
  },
];

const ROLES = [
  {
    icon: Store,
    tone: "bg-lightprimary text-primary",
    title: "UMKM",
    points: [
      "Profil usaha & katalog produk",
      "Publikasi kebutuhan kerja sama",
      "Kirim & terima proposal",
      "Catat kesepakatan dan progres",
    ],
  },
  {
    icon: Building2,
    tone: "bg-lightsecondary text-secondary",
    title: "Mitra Industri",
    points: [
      "Cari UMKM berdasarkan kebutuhan",
      "Tawarkan dukungan kerja sama",
      "Setujui kesepakatan bersama",
      "Konfirmasi hasil kolaborasi",
    ],
  },
  {
    icon: Landmark,
    tone: "bg-lightsuccess text-success-emphasis",
    title: "Pemerintah Daerah",
    points: [
      "Jumlah UMKM & kategori",
      "Proposal dan kemitraan per status",
      "Kemitraan macet > 14 hari",
      "Timeline progres read-only",
    ],
  },
];

export default async function LandingPage() {
  const { stats, featured } = await loadLanding();
  const statItems = [
    { label: "UMKM terpublikasi", value: stats?.umkm },
    { label: "Mitra Industri", value: stats?.mitra },
    { label: "Kemitraan berjalan", value: stats?.ongoing },
    { label: "Kemitraan selesai", value: stats?.completed },
  ];

  return (
    <>
      {/* Hero */}
      <section className="relative overflow-hidden">
        <div
          aria-hidden="true"
          className="absolute inset-x-0 top-0 -z-10 h-[520px] bg-gradient-to-b from-lightprimary to-transparent"
        />
        <div className="mx-auto grid max-w-7xl items-center gap-12 px-4 pt-12 pb-16 sm:px-6 lg:grid-cols-[1.1fr_1fr] lg:pt-20 lg:pb-24">
          <div>
            <span className="inline-flex items-center gap-2 rounded-full bg-card px-3.5 py-1.5 text-sm font-medium text-primary shadow-card">
              <Handshake className="size-4" aria-hidden="true" /> Pencatat siklus kemitraan UMKM
            </span>
            <h1 className="mt-5 text-4xl leading-[1.1] font-bold tracking-tight text-ink sm:text-5xl lg:text-[56px]">
              Kemitraan UMKM yang <span className="text-primary">tercatat</span> sampai hasilnya.
            </h1>
            <p className="mt-5 max-w-xl text-lg leading-relaxed text-ink-muted">
              Yang lain berhenti di pendataan atau pertemuan. KONEKSA mencatat kebutuhan, proposal,
              kesepakatan yang disetujui dua pihak, progres, dan hasil, sehingga Pemerintah Daerah
              tahu kemitraan mana yang benar-benar berjalan.
            </p>
            <div className="mt-8 flex flex-col gap-3 sm:flex-row">
              <Button size="lg" asChild>
                <Link href="/register">
                  Mulai sebagai UMKM atau Mitra <ArrowRight />
                </Link>
              </Button>
              <Button size="lg" variant="outline" asChild>
                <Link href="/umkm">Jelajahi direktori UMKM</Link>
              </Button>
            </div>
            <dl className="mt-10 grid grid-cols-2 gap-4 sm:grid-cols-4">
              {statItems.map((s) => (
                <div key={s.label}>
                  <dt className="text-xs font-medium text-ink-muted">{s.label}</dt>
                  <dd className="mt-1 text-2xl font-bold text-ink tabular-nums">
                    {s.value ?? "—"}
                  </dd>
                </div>
              ))}
            </dl>
          </div>

          {/* Pratinjau kartu kemitraan */}
          <div className="relative mx-auto w-full max-w-md lg:max-w-none">
            <div
              aria-hidden="true"
              className="absolute -top-6 -right-4 size-40 rounded-full bg-lightsecondary blur-2xl"
            />
            <div className="relative rounded-2xl bg-card p-6 shadow-raised dark:border dark:border-hairline">
              <div className="flex items-center justify-between">
                <p className="text-sm font-semibold text-ink">
                  Distribusi keripik ke 60 minimarket
                </p>
                <span className="rounded-full bg-lightprimary px-2.5 py-1 text-xs font-semibold text-primary">
                  Berjalan
                </span>
              </div>
              <p className="mt-1 text-xs text-ink-muted">
                Keripik Tempe Bu Sari × PT Distribusi Nusantara Jaya
              </p>
              <div className="mt-5 flex items-center justify-between text-xs text-ink-muted">
                <span>Progres</span>
                <span className="font-semibold text-ink">60%</span>
              </div>
              <Progress value={60} className="mt-2" />
              <ol className="mt-6 flex flex-col gap-4">
                {[
                  {
                    icon: FileSignature,
                    c: "bg-lightsuccess text-success-emphasis",
                    t: "Kesepakatan v2 disetujui kedua pihak",
                  },
                  {
                    icon: ClipboardList,
                    c: "bg-lightprimary text-primary",
                    t: "Produk tampil di 42 gerai",
                  },
                  {
                    icon: CheckCircle2,
                    c: "bg-lightsecondary text-secondary",
                    t: "Seluruh 60 gerai aktif, retur 1,8%",
                  },
                ].map((r) => (
                  <li key={r.t} className="flex items-center gap-3">
                    <span
                      className={`flex size-9 shrink-0 items-center justify-center rounded-full ${r.c}`}
                    >
                      <r.icon className="size-4" aria-hidden="true" />
                    </span>
                    <span className="text-sm text-ink">{r.t}</span>
                  </li>
                ))}
              </ol>
            </div>
            <div className="absolute -bottom-5 -left-3 hidden rounded-xl bg-card px-4 py-3 shadow-raised sm:flex sm:items-center sm:gap-3 dark:border dark:border-hairline">
              <span className="flex size-9 items-center justify-center rounded-full bg-warning text-white">
                <BadgeCheck className="size-5" aria-hidden="true" />
              </span>
              <div>
                <p className="text-xs text-ink-muted">Persetujuan</p>
                <p className="text-sm font-semibold text-ink">2 dari 2 pihak</p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Alur */}
      <section id="alur" className="scroll-mt-20 bg-card py-16 sm:py-20">
        <div className="mx-auto max-w-7xl px-4 sm:px-6">
          <div className="max-w-2xl">
            <p className="text-sm font-semibold text-primary">Cara kerja</p>
            <h2 className="mt-2 text-3xl font-bold tracking-tight text-ink sm:text-4xl">
              Dari kebutuhan sampai hasil, dalam satu catatan
            </h2>
            <p className="mt-3 text-ink-muted">
              Titik terpenting adalah persetujuan dua pihak: kemitraan tidak bisa berjalan sebelum
              keduanya setuju.
            </p>
          </div>
          <ol className="mt-10 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {FLOW.map((f, i) => (
              <li
                key={f.title}
                className="group relative rounded-xl border border-hairline bg-canvas/50 p-6 transition hover:-translate-y-1 hover:border-primary/40 hover:bg-card hover:shadow-raised"
              >
                <span className="absolute top-5 right-5 text-4xl font-bold text-primary/10 transition group-hover:text-primary/20">
                  {String(i + 1).padStart(2, "0")}
                </span>
                <span className="flex size-12 items-center justify-center rounded-full bg-lightprimary text-primary">
                  <f.icon className="size-5" aria-hidden="true" />
                </span>
                <h3 className="mt-4 text-lg font-semibold text-ink">{f.title}</h3>
                <p className="mt-1.5 text-sm leading-relaxed text-ink-muted">{f.text}</p>
              </li>
            ))}
          </ol>
        </div>
      </section>

      {/* Peran */}
      <section id="peran" className="scroll-mt-20 py-16 sm:py-20">
        <div className="mx-auto max-w-7xl px-4 sm:px-6">
          <div className="mx-auto max-w-2xl text-center">
            <p className="text-sm font-semibold text-primary">Untuk siapa</p>
            <h2 className="mt-2 text-3xl font-bold tracking-tight text-ink sm:text-4xl">
              Tiga pihak, satu sumber data
            </h2>
          </div>
          <div className="mt-10 grid gap-5 md:grid-cols-3">
            {ROLES.map((r) => (
              <div
                key={r.title}
                className="rounded-xl bg-card p-6 shadow-card dark:border dark:border-hairline"
              >
                <span className={`flex size-12 items-center justify-center rounded-xl ${r.tone}`}>
                  <r.icon className="size-6" aria-hidden="true" />
                </span>
                <h3 className="mt-4 text-xl font-semibold text-ink">{r.title}</h3>
                <ul className="mt-4 flex flex-col gap-2.5">
                  {r.points.map((p) => (
                    <li key={p} className="flex items-start gap-2 text-sm text-ink-muted">
                      <CheckCircle2
                        className="mt-0.5 size-4 shrink-0 text-success"
                        aria-hidden="true"
                      />{" "}
                      {p}
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* UMKM unggulan */}
      {featured.length ? (
        <section className="pb-16 sm:pb-20">
          <div className="mx-auto max-w-7xl px-4 sm:px-6">
            <div className="flex flex-wrap items-end justify-between gap-4">
              <div>
                <p className="text-sm font-semibold text-primary">Direktori</p>
                <h2 className="mt-2 text-3xl font-bold tracking-tight text-ink">
                  UMKM terverifikasi
                </h2>
              </div>
              <Button variant="outline" asChild>
                <Link href="/umkm">
                  Lihat semua <ArrowRight />
                </Link>
              </Button>
            </div>
            <div className="mt-8 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
              {featured.map((u) => (
                <UmkmCard key={u.id} umkm={u} href={`/umkm/${u.slug}`} />
              ))}
            </div>
          </div>
        </section>
      ) : null}

      {/* CTA */}
      <section className="px-4 pb-16 sm:px-6 sm:pb-20">
        <div className="relative mx-auto max-w-7xl overflow-hidden rounded-2xl bg-primary px-6 py-12 text-center sm:px-12">
          <div
            aria-hidden="true"
            className="absolute -top-16 -left-10 size-56 rounded-full bg-white/10"
          />
          <div
            aria-hidden="true"
            className="absolute -right-10 -bottom-20 size-64 rounded-full bg-white/10"
          />
          <h2 className="relative text-3xl font-bold text-white sm:text-4xl">
            Ubah pertemuan bisnis menjadi kemitraan yang tercatat
          </h2>
          <p className="relative mx-auto mt-3 max-w-xl text-white/85">
            Daftar gratis sebagai UMKM atau Mitra Industri. Akun Pemerintah Daerah dibuat oleh
            administrator.
          </p>
          <div className="relative mt-8 flex flex-col justify-center gap-3 sm:flex-row">
            <Button
              size="lg"
              className="bg-white text-primary shadow-none hover:bg-white/90"
              asChild
            >
              <Link href="/register">Daftar sekarang</Link>
            </Button>
            <Button
              size="lg"
              variant="outline"
              className="border-white/50 bg-transparent text-white hover:border-white hover:text-white"
              asChild
            >
              <Link href="/login">Saya sudah punya akun</Link>
            </Button>
          </div>
        </div>
      </section>
    </>
  );
}
