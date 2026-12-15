# Stack aktif dan status integrasi

Dokumen ini memuat **stack final KONEKSA** dan status integrasinya di repo.
Sumber versi aktual: `bun.lock`; `package.json` tiap workspace menyatakan rentang terpasang.
Snapshot diperiksa 15 Desember 2026. Konfirmasi lagi sebelum memakai API sebuah paket.

## 1. Stack final (keputusan tim)

| No | Kebutuhan | Teknologi | Lokasi / catatan |
|---|---|---|---|
| 1 | Frontend | Next.js (App Router) + React + TypeScript | `apps/web` (`src/app/`) |
| 2 | Backend | NestJS + Node.js | `apps/server` (`src/modules/`) |
| 3 | HTTP Adapter | Fastify (`@nestjs/platform-fastify`) | Dipasang di `apps/server/src/app.bootstrap.ts` |
| 4 | API Communication | tRPC + TanStack Query | `@trpc/server`, `@trpc/client`, `@trpc/tanstack-react-query` |
| 5 | Database | PostgreSQL | Lokal (instalasi sendiri atau Docker); dev bersama & produksi di Neon |
| 6 | ORM | Drizzle ORM | Skema & migrasi di `apps/server` (`drizzle-kit`) |
| 7 | Authentication | Better Auth | Di-mount pada Fastify (`/api/auth/*`), adapter Drizzle (`provider: "pg"`) |
| 8 | Authorization | RBAC + Ownership (server-side) | tRPC middleware (`protectedProcedure`, `roleProcedure`, `orgProcedure`, dst.); service memfilter `org_id` milik pemanggil |
| 9 | UI Framework | Tailwind CSS | v4, konfigurasi CSS-first (`@theme`) di `apps/web/src/app/globals.css` |
| 10 | UI Components | shadcn/ui (`radix-ui`) | `apps/web/src/components/ui/` |
| 11 | Data Visualization | Recharts | Grafik responsif pada dashboard Bento |
| 12 | Advanced Charts | Apache ECharts (opsional) | Hanya jika Recharts tidak memadai |
| 13 | Data Tables | TanStack Table | `@tanstack/react-table` dengan pola `Table` shadcn/ui. Terpasang, belum dipakai |
| 14 | Animation | Motion (`motion/react`) | Dipakai di landing page (`modules/landing/components/`: `Reveal`, `LandingMotion`); layar lain memakai transisi CSS Tailwind. Semuanya menghormati `prefers-reduced-motion` |
| 15 | Advanced Animation | GSAP (opsional) | Hanya bila Motion & CSS tidak memadai |
| 16 | Icons | Lucide React | `lucide-react` |
| 17 | Monorepo | Bun Workspaces | Package manager & orkestrasi script (`bun install`, `bun run ...`) |
| 18 | Containerization | Docker (opsional) | Belum ada Dockerfile maupun Docker Compose di repo; diperlukan hanya untuk alternatif VPS |
| 19 | Deployment | Vercel Services (satu project, satu domain) · alternatif VPS | `vercel.json`: rewrites `/trpc/*`, `/api/auth/*`, `/api/uploads/*`, `/api/health` → service `api`; sisanya → `web`. Panduan: [DEPLOY-VERCEL.md](../guidelines/DEPLOY-VERCEL.md) |
| 20 | CI | GitHub Actions | `.github/workflows/ci.yml` (Postgres 17, Node 24, Bun `latest`) |
| 21 | Design & Management | Figma, Visual Paradigm, Jira (`KSA`) | Alat desain, pemodelan UML, dan pelacakan tugas |

Stack lama (Laravel, Inertia, Vue, PHP, MySQL, Breeze, PHPUnit, Pint, styled-components,
serta scaffold transisi SvelteKit, Elysia, Eden Treaty, LayerChart, shadcn-svelte) **bukan**
bagian kode aktif proyek ini lagi; rujukan ke stack lama hanya berlaku sebagai catatan historis
atau blueprint visual pada `docs/design-system/examples/`.

## 2. Struktur repo

```text
koneksa-app/
├── package.json        # Bun workspaces: apps/*
├── bun.lock
├── apps/
│   ├── web/            # Next.js App Router + React + Tailwind v4 + shadcn/ui
│   └── server/         # NestJS + Fastify + tRPC + Better Auth + Drizzle
└── docs/
```

## 3. Status integrasi saat ini

### Terpasang dan terverifikasi

| Komponen | Paket / Versi | Catatan |
|---|---|---|
| Node.js | v24 LTS | Runtime NestJS (`apps/server`) & Next.js (`apps/web`) |
| Bun | 1.4.x | Package manager & workspace runner |
| Next.js & React | `next@^16.4.6`, `react@^19.3.1` | App Router: publik, auth, `/onboarding`, `/app` (UMKM/Mitra), `/pemda`; `proxy.ts` cek cookie sesi |
| NestJS & Fastify | `@nestjs/core@^12.6.3`, `@nestjs/platform-fastify@^12.6.3`, `fastify@^5.12.8` | Modular Monolith foundation, CORS, `/api/health` |
| tRPC & TanStack Query | `@trpc/server@^11.32.2`, `@trpc/client@^11.32.2`, `@trpc/tanstack-react-query@^11.32.2`, `@tanstack/react-query@^5.108.4` | Type inference `AppRouter` teruji di web & server |
| Drizzle ORM & PostgreSQL | `drizzle-orm@^0.45.4`, `drizzle-kit@^0.31.11`, `postgres@^4.1.1` | 16 tabel KONEKSA Core, 6 migrasi (`drizzle/0000`–`0005`), seed demo; Neon (dev) |
| Better Auth | `better-auth@^1.7.28` | Mounted di `/api/auth/*`, `role` restriction `FR-01.1`, session & RBAC teruji di PostgreSQL |
| UI & Visualisasi | Tailwind CSS v4, `radix-ui`, `recharts`, `@tanstack/react-table`, `motion`, `lucide-react`, `sonner`, `react-day-picker` (`components/ui/date-picker.tsx`) | Token & komponen dasar terpasang |
| CI & Testing | `.github/workflows/ci.yml`, `bun test`, ESLint, Prettier | `bun run verify`; test integrasi PostgreSQL butuh `TEST_DATABASE_URL` (tersedia di CI) |
| Modul server | `account`, `audit`, `auth`, `health`, `mail`, `media`, `monitoring`, `notification`, `organization`, `partnership`, `proposal` | Lingkup MVP: [KONEKSA-CORE-MVP.md](../PRD/KONEKSA-CORE-MVP.md) |
| Email | `nodemailer@^10.6.7` (server), `MAIL_TRANSPORT=smtp` atau `log` | Verifikasi & reset password lengkap. `smtp`: kirim lewat Gmail + App Password (`SMTP_*`, `MAIL_FROM`); `log` (default): tautan ke log server + outbox dev |
| Object storage | S3-compatible (Neon Object Storage), tanpa SDK: `modules/media/media.storage.ts` | Aktif bila `S3_BUCKET` dan `AWS_*` diisi; jika kosong gambar disimpan di PostgreSQL. Gambar tidak terpakai dihapus setelah 24 jam, saat logo/foto berikutnya disimpan |

### Belum diimplementasikan (ruang lingkup pengembangan fitur berikutnya)

- F06–F09 (stok, kasir, laporan), F13–F15/F26–F27 (program & VIP), F18, F20, F22, F28, FR-32.2.
- Sebagian: F21 (keputusan verifikasi oleh Pemda ada, pengajuan oleh UMKM belum), F03 dan F31 (Admin hanya dapat menonaktifkan/mengaktifkan akun UMKM/Mitra; pembuatan akun Pemda belum ada).
- `must_change_password` tersimpan dan dikirim lewat `auth.me`, tetapi belum ditegakkan di server maupun UI.
- Dockerfile & `docker-compose.yml` untuk alternatif VPS.
- `neon.ts` dan `hello.ts` di root (paket `@neon/config`, `@neon/env`) hanya konfigurasi dan contoh Neon; tidak dipakai aplikasi.

## 4. Perintah yang tersedia

```bash
bun install                 # dari root repo
bun run dev                 # jalankan Next.js (:3000) & NestJS (:4000)
bun run dev:web             # Next.js dev server (apps/web)
bun run dev:server          # NestJS compile watch + bun --watch (apps/server)
bun run check               # build kontrak server + tsc --noEmit web
bun run lint                # prettier --check + eslint di server & web
bun run test                # automated tests server & web
bun run test:arch           # hanya test kepatuhan arsitektur (tanpa database)
bun run build               # build production server & web
bun run verify              # check + lint + test + build
bun run db:migrate   # terapkan migrasi ke DATABASE_URL
bun run db:seed      # data demo (hanya jika DB kosong)
```

## 5. Prasyarat runtime

- Node.js v22+ atau v24 LTS pada `PATH` untuk menjalankan NestJS dan Next.js.
- Bun 1.4.x untuk `bun install` dan orkestrasi workspace.
- PostgreSQL 15+ (disarankan PostgreSQL 17, sama seperti service CI).
