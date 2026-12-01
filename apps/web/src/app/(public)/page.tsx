import Link from "next/link";
import type { ReactNode } from "react";
import {
  ArrowRight,
  Building2,
  ChevronRight,
  ClipboardCheck,
  Handshake,
  Landmark,
  Plus,
  Search,
  Send,
  Store,
} from "lucide-react";
import { PartnershipPreview } from "@/components/koneksa/landing/PartnershipPreview";
import { UmkmCard } from "@/components/koneksa/UmkmCard";
import { Button } from "@/components/ui/button";
import { COLLAB_TYPES, COLLAB_TYPE_LABEL } from "@/lib/domain";
import { publicFonts } from "@/lib/public-fonts";
import { createServerTrpcClient } from "@/lib/trpc/server";
import { cn } from "@/lib/utils";

export const dynamic = "force-dynamic";

async function loadLanding() {
  try {
    const trpc = await createServerTrpcClient();
    const [stats, directory] = await Promise.all([
      trpc.monitoring.publicStats.query(),
      trpc.directory.search.query({ page: 1, pageSize: 12 }),
    ]);
    const featured = directory.items.filter((u) => u.openNeedTypes.length).slice(0, 3);
    return { stats, featured };
  } catch {
    // Backend belum siap: halaman tetap tampil tanpa angka dan daftar UMKM.
    return { stats: null, featured: [] };
  }
}

const STEPS = [
  {
    icon: Search,
    tone: "bg-pop-yellow",
    title: "Cari",
    text: "Temukan mitra dari kebutuhan atau jenis dukungannya.",
  },
  {
    icon: Send,
    tone: "bg-pop-sky",
    title: "Ajukan",
    text: "Kirim proposal. Penerima memilih terima atau tolak.",
  },
  {
    icon: Handshake,
    tone: "bg-pop-lilac",
    title: "Sepakati",
    text: "Kemitraan berjalan setelah kedua pihak setuju.",
  },
  {
    icon: ClipboardCheck,
    tone: "bg-pop-lime",
    title: "Catat",
    text: "Tulis progres, lalu konfirmasi hasilnya bersama.",
  },
];

const ROLES = [
  {
    icon: Store,
    tone: "bg-pop-yellow",
    title: "UMKM",
    text: "Publikasikan kebutuhan dan temukan mitra yang bisa membantu.",
    sample: ["Butuh distribusi", "Butuh private label"],
    cta: { href: "/register?peran=umkm", label: "Daftar sebagai UMKM" },
  },
  {
    icon: Building2,
    tone: "bg-pop-sky",
    title: "Mitra Industri",
    text: "Cari UMKM sesuai kebutuhan, lalu tawarkan kerja sama.",
    sample: ["Kuliner · Kota Bandung", "Fesyen · Kota Cimahi"],
    cta: { href: "/register?peran=mitra", label: "Daftar sebagai Mitra" },
  },
  {
    icon: Landmark,
    tone: "bg-pop-lime",
    title: "Pemerintah Daerah",
    text: "Pantau kemitraan yang berjalan, selesai, atau macet.",
    sample: ["Macet: tanpa aktivitas > 14 hari", "Akses hanya baca"],
    cta: { href: "/login", label: "Masuk sebagai Pemda" },
  },
];

const FAQ = [
  {
    q: "Berapa biaya mendaftar?",
    a: "Gratis untuk UMKM dan Mitra Industri.",
  },
  {
    q: "Apa syarat UMKM tampil di direktori?",
    a: "Email terverifikasi, deskripsi usaha minimal 20 karakter, dan minimal satu produk aktif.",
  },
  {
    q: "Apakah kontak saya terlihat publik?",
    a: "Tidak. Kontak dan alamat tidak ditampilkan di halaman publik.",
  },
  {
    q: "Apakah pembayaran dilakukan lewat KONEKSA?",
    a: "Tidak. KONEKSA tidak memproses pembayaran, investasi, atau bagi hasil. Nilai hasil kemitraan diisi sendiri oleh para pihak.",
  },
  {
    q: "Bagaimana Pemerintah Daerah mendapat akun?",
    a: "Akun Pemerintah Daerah dibuat oleh administrator.",
  },
];

const SOLID = "bg-ink text-canvas shadow-none hover:bg-ink/85";
const PLAIN = "border-hairline bg-card text-ink hover:border-ink hover:text-ink";
const SECTION = "mx-auto max-w-6xl scroll-mt-24 px-4 py-10 sm:px-6 sm:py-20";

function SectionHeading({ title, children }: { title: string; children?: ReactNode }) {
  return (
    <div className="mx-auto max-w-2xl text-center">
      <h2 className="font-display text-3xl font-semibold tracking-tight text-balance text-ink sm:text-4xl">
        {title}
      </h2>
      {children ? <p className="mt-3 text-lg text-ink-muted">{children}</p> : null}
    </div>
  );
}

export default async function LandingPage() {
  const { stats, featured } = await loadLanding();
  const statItems = stats
    ? [
        { label: "UMKM terpublikasi", value: stats.umkm },
        { label: "Mitra Industri", value: stats.mitra },
        { label: "Kemitraan berjalan", value: stats.ongoing },
        { label: "Kemitraan selesai", value: stats.completed },
      ]
    : [];

  return (
    <div data-landing className={cn("public-surface bg-canvas", publicFonts)}>
      {/* Hero */}
      <section className="mx-auto max-w-5xl px-4 pt-14 pb-14 text-center duration-700 motion-safe:animate-in motion-safe:slide-in-from-bottom-3 sm:px-6 sm:pt-20">
        <h1 className="mx-auto max-w-3xl font-display text-4xl leading-[1.15] font-semibold tracking-tight text-balance text-ink sm:text-6xl">
          Kemitraan UMKM, tercatat{" "}
          <span className="rounded-full bg-pop-yellow box-decoration-clone px-3 text-pop-ink">
            sampai hasilnya
          </span>
        </h1>
        <p className="mx-auto mt-5 max-w-xl text-lg text-balance text-ink-muted">
          Cari mitra, sepakati berdua, dan pantau progres sampai selesai.
        </p>
        <div className="mt-8 flex flex-col justify-center gap-3 sm:flex-row">
          <Button size="lg" className={SOLID} asChild>
            <Link href="/register?peran=umkm">
              Daftar sebagai UMKM <ArrowRight />
            </Link>
          </Button>
          <Button size="lg" variant="outline" className={PLAIN} asChild>
            <Link href="/register?peran=mitra">Daftar sebagai Mitra</Link>
          </Button>
        </div>
        <div className="mt-12">
          <PartnershipPreview />
        </div>
        {statItems.length ? (
          <dl className="mt-10 grid grid-cols-2 gap-6 sm:grid-cols-4">
            {statItems.map((s) => (
              <div key={s.label} className="flex flex-col-reverse">
                <dt className="text-sm text-ink-muted">{s.label}</dt>
                <dd className="font-display text-3xl font-semibold text-ink tabular-nums">
                  {s.value}
                </dd>
              </div>
            ))}
          </dl>
        ) : null}
      </section>

      {/* Cara kerja */}
      <section id="alur" className={SECTION}>
        <SectionHeading title="Empat langkah, satu catatan">
          Dari mencari mitra sampai hasil yang disetujui bersama.
        </SectionHeading>
        <ol className="mt-12 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {STEPS.map((s, i) => (
            <li
              key={s.title}
              className="group relative flex flex-col rounded-3xl border border-hairline bg-card p-6 transition duration-200 hover:-translate-y-1 hover:border-ink/30 hover:shadow-raised"
            >
              <div className="flex items-start justify-between gap-3">
                <span
                  className={cn(
                    "flex size-12 items-center justify-center rounded-2xl text-pop-ink transition group-hover:-rotate-6",
                    s.tone
                  )}
                >
                  <s.icon className="size-6" aria-hidden="true" />
                </span>
                <span
                  aria-hidden="true"
                  className="font-display text-5xl leading-none font-semibold text-hairline tabular-nums transition group-hover:text-ink-subtle"
                >
                  {String(i + 1).padStart(2, "0")}
                </span>
              </div>
              <p className="mt-6 text-xs font-semibold tracking-wider text-ink-subtle uppercase">
                Langkah {i + 1}
              </p>
              <h3 className="mt-1 font-display text-2xl font-semibold text-ink">{s.title}</h3>
              <p className="mt-2 leading-relaxed text-ink-muted">{s.text}</p>
              {i < STEPS.length - 1 ? (
                <span
                  aria-hidden="true"
                  className="absolute top-1/2 -right-6 z-10 hidden size-8 -translate-y-1/2 items-center justify-center rounded-full border border-hairline bg-canvas text-ink-muted lg:flex"
                >
                  <ChevronRight className="size-4" />
                </span>
              ) : null}
            </li>
          ))}
        </ol>
      </section>

      {/* Peran */}
      <section id="peran" className={SECTION}>
        <SectionHeading title="Pilih peran Anda" />
        <div className="mt-10 grid gap-5 md:grid-cols-3">
          {ROLES.map((r) => (
            <article
              key={r.title}
              className="flex flex-col rounded-3xl border border-hairline bg-card p-6"
            >
              <span
                className={`flex size-12 items-center justify-center rounded-2xl text-pop-ink ${r.tone}`}
              >
                <r.icon className="size-6" aria-hidden="true" />
              </span>
              <h3 className="mt-5 font-display text-2xl font-semibold text-ink">{r.title}</h3>
              <p className="mt-2 text-ink-muted">{r.text}</p>
              <ul className="mt-5 mb-6 hidden flex-col gap-2 rounded-2xl bg-muted p-3 md:flex">
                {r.sample.map((item) => (
                  <li key={item} className="rounded-xl bg-card px-3 py-2 text-sm text-ink">
                    {item}
                  </li>
                ))}
              </ul>
              <Button variant="outline" className={cn("mt-5 md:mt-auto", PLAIN)} asChild>
                <Link href={r.cta.href}>
                  {r.cta.label} <ArrowRight />
                </Link>
              </Button>
            </article>
          ))}
        </div>
      </section>

      {/* Direktori */}
      <section className={SECTION}>
        <SectionHeading title="UMKM yang mencari mitra">
          Pilih jenis kerja sama untuk menyaring direktori.
        </SectionHeading>
        <ul className="mt-6 flex flex-wrap justify-center gap-2">
          {COLLAB_TYPES.filter((t) => t !== "lainnya").map((t) => (
            <li key={t}>
              <Link
                href={`/umkm?needType=${t}`}
                className="block rounded-full border border-hairline bg-card px-4 py-2 text-sm font-medium text-ink transition outline-none hover:-translate-y-0.5 hover:border-ink focus-visible:ring-[3px] focus-visible:ring-ring/40"
              >
                {COLLAB_TYPE_LABEL[t]}
              </Link>
            </li>
          ))}
        </ul>
        {featured.length ? (
          <div className="mt-8 grid gap-5 sm:grid-cols-2 lg:grid-cols-3 max-sm:[&>*:nth-child(n+2)]:hidden">
            {featured.map((u) => (
              <UmkmCard key={u.id} umkm={u} href={`/umkm/${u.slug}`} />
            ))}
          </div>
        ) : null}
        <div className="mt-8 text-center">
          <Button variant="outline" className={PLAIN} asChild>
            <Link href="/umkm">
              Lihat semua UMKM <ArrowRight />
            </Link>
          </Button>
        </div>
      </section>

      {/* Tanya jawab */}
      <section id="tanya" className={cn(SECTION, "max-w-3xl")}>
        <SectionHeading title="Tanya jawab" />
        <div className="mt-8 flex flex-col gap-3">
          {FAQ.map((f) => (
            <details key={f.q} className="group rounded-2xl border border-hairline bg-card">
              <summary className="flex cursor-pointer list-none items-center justify-between gap-4 rounded-2xl px-5 py-4 font-semibold text-ink outline-none focus-visible:ring-[3px] focus-visible:ring-ring/40 [&::-webkit-details-marker]:hidden">
                {f.q}
                <Plus
                  className="size-5 shrink-0 transition group-open:rotate-45"
                  aria-hidden="true"
                />
              </summary>
              <p className="px-5 pb-4 text-ink-muted">{f.a}</p>
            </details>
          ))}
        </div>
      </section>

      {/* Ajakan penutup */}
      <section className="px-4 pb-16 sm:px-6 sm:pb-20">
        <div className="mx-auto max-w-6xl rounded-3xl bg-ink px-6 py-12 text-center sm:px-12 dark:border dark:border-hairline dark:bg-card dark:bg-[radial-gradient(ellipse_at_top,rgb(242_201_76/0.14),transparent_65%)]">
          <h2 className="font-display text-3xl font-semibold text-balance text-canvas sm:text-4xl dark:text-ink">
            Mulai kemitraan pertama Anda
          </h2>
          <div className="mt-7 flex flex-col justify-center gap-3 sm:flex-row">
            <Button
              size="lg"
              className="bg-canvas text-ink shadow-none hover:bg-canvas/85 dark:bg-pop-yellow dark:text-pop-ink dark:hover:bg-pop-yellow/85"
              asChild
            >
              <Link href="/register?peran=umkm">Daftar sebagai UMKM</Link>
            </Button>
            <Button
              size="lg"
              variant="outline"
              className="border-canvas/40 bg-transparent text-canvas hover:border-canvas hover:text-canvas dark:border-hairline dark:bg-transparent dark:text-ink dark:hover:border-ink dark:hover:bg-transparent dark:hover:text-ink"
              asChild
            >
              <Link href="/register?peran=mitra">Daftar sebagai Mitra</Link>
            </Button>
          </div>
        </div>
      </section>
    </div>
  );
}
