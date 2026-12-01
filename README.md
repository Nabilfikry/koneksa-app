# KONEKSA Platform

> Platform Kolaborasi UMKM dan Mitra Industri dengan Dukungan Pengelolaan Program serta Monitoring Pemerintah Daerah.

## Tim Pengembang (Techcomfest 2027)

- **Hilmiyah Nafisah** — Project Manager
- **Nabil Fikry Khaidar** — Fullstack Developer
- **Raissa Athaya Putri** — UI/UX Designer

---

## Tech Stack

| Layer | Teknologi |
|---|---|
| **Monorepo** | Bun Workspaces (package manager) |
| **Frontend** | Next.js (App Router), React, TypeScript |
| **Backend** | NestJS, Node.js (HTTP Adapter: Fastify) |
| **API Communication** | tRPC + TanStack Query |
| **Database** | PostgreSQL |
| **ORM** | Drizzle ORM |
| **Authentication** | Better Auth |
| **Authorization** | Server-side RBAC + Ownership |
| **Styling** | Tailwind CSS v4 |
| **UI Components** | shadcn/ui (`radix-ui`) |
| **Charts** | Recharts |
| **Data Tables** | TanStack Table |
| **Animation** | Motion (`motion/react`) |
| **Icons** | Lucide React |
| **Testing & Lint** | `node --test`, `tsc`, ESLint, Prettier |
| **Deployment** | Docker, VPS |

---

## Struktur Monorepo

```text
koneksa-app/
├── .github/
│   └── workflows/
│       └── ci.yml               # GitHub Actions CI Quality Gate (Postgres + Node 24 + Bun)
├── apps/
│   ├── server/                  # Backend API (NestJS + Fastify + tRPC + Drizzle + Better Auth)
│   │   ├── src/
│   │   │   ├── auth/            # Better Auth service & RBAC/ownership helpers
│   │   │   ├── config/          # Zod-validated environment configuration
│   │   │   ├── db/              # DbService & Drizzle schemas
│   │   │   ├── modules/         # Domain-based NestJS modules (health, ping, etc.)
│   │   │   ├── trpc/            # tRPC setup, context, procedures, and AppRouter
│   │   │   ├── app.bootstrap.ts # NestJS + Fastify + Better Auth + tRPC bootstrapper
│   │   │   ├── app.module.ts    # Root NestJS module
│   │   │   ├── index.ts         # Type-only AppRouter export for apps/web
│   │   │   └── main.ts          # Server entrypoint
│   │   ├── test/                # Backend automated unit & integration tests
│   │   └── drizzle.config.ts    # Drizzle Kit configuration
│   └── web/                     # Frontend App (Next.js App Router + React + shadcn/ui)
│       ├── src/
│       │   ├── app/             # Next.js route groups: (public), (auth), (dashboard)
│       │   ├── components/      # UI primitives (ui/), layouts/, domain components
│       │   └── lib/             # tRPC client/server, Better Auth client, formatters
│       └── test/                # Frontend contract tests
├── docs/                        # Dokumentasi arsitektur, PRD (64 FR), ERD, Panduan tim
├── package/                     # Folder paket lokal (dipertahankan untuk kebutuhan modul lokal)
├── package.json                 # Monorepo root scripts & workspaces config
├── bun.lock                     # Unified Bun lockfile
└── README.md
```

---

## Prasyarat Environment

- **Node.js**: v22+ atau v24 LTS (runtime untuk NestJS & Next.js)
- **Bun**: v1.2+ (direkomendasikan v1.4.x, package manager & workspace runner)
- **PostgreSQL**: v15+ (lokal atau Docker; `postgres:17` pada CI)

---

## Panduan Setup Awal

1. **Install dependensi dari root repository**:
   ```bash
   bun install
   ```

2. **Konfigurasi Environment Variables**:
   - Backend: salin `apps/server/.env.example` ke `apps/server/.env`, isi `DATABASE_URL` (Neon: gunakan koneksi langsung/unpooled), `BETTER_AUTH_SECRET` (min. 32 karakter), `BETTER_AUTH_URL` (`http://localhost:4000`), `CORS_ORIGIN` dan `APP_URL` (`http://localhost:3000`).
   - Frontend: salin `apps/web/.env.example` ke `apps/web/.env`; `NEXT_PUBLIC_API_URL` dan `BACKEND_INTERNAL_URL` = `http://localhost:4000`.

3. **Siapkan database** (dari `apps/server`):
   ```bash
   bun run db:migrate   # terapkan migrasi drizzle/ ke DATABASE_URL
   bun run db:seed      # isi data demo (dilewati bila tabel users sudah berisi)
   ```

### Akun demo (hasil `db:seed`)

Semua akun memakai password `Koneksa123!` (hanya untuk data demo lokal/dev).

| Role | Email | Isi demo |
|---|---|---|
| UMKM | `umkm@koneksa.id` | Keripik Tempe Bu Sari: 1 kemitraan berjalan, 1 kesepakatan menunggu persetujuan |
| Mitra Industri | `mitra@koneksa.id` | PT Distribusi Nusantara Jaya: proposal masuk, kemitraan berjalan, 1 kemitraan macet, 1 penyusunan |
| Pemerintah Daerah | `pemda@koneksa.id` | Dashboard monitoring & daftar kemitraan read-only |
| Admin | `admin@koneksa.id` | Akses area monitoring |

Email (verifikasi & reset password) berjalan dalam **mode dev**: tautan dicetak di log server dan
ditampilkan di halaman `/verifikasi-email` untuk user yang sedang login.

---

## Menjalankan Aplikasi

Jalankan perintah dari **root folder** repository:

| Kebutuhan | Perintah | Keterangan |
|---|---|---|
| **Frontend + Backend** | `bun run dev` | Menjalankan Next.js (:3000) & NestJS (:4000) bersamaan |
| **Frontend saja** | `bun run dev:web` | Menjalankan Next.js di `http://localhost:3000` |
| **Backend saja** | `bun run dev:server` | Menjalankan NestJS Fastify di `http://localhost:4000` |

Next.js meneruskan `/api/auth/*`, `/trpc/*`, dan `/api/health` secara dinamis di runtime melalui Route Handler proxy ke server NestJS agar cookie sesi Better Auth bekerja same-origin di lokal.

---

## Quality Gate & Testing

Sebelum membuka Pull Request (PR), jalankan:

```bash
bun run verify
```

Perintah `verify` menjalankan seluruh rantai verifikasi kualitas secara berurutan:
1. `bun run check`: Compile kontrak server (`apps/server`) dan `tsc --noEmit` pada `apps/web`.
2. `bun run lint`: Pengecekan formatting Prettier dan linting ESLint pada server & web.
3. `bun run test`: Eksekusi automated test server & contract test frontend via `bun test`.
4. `bun run build`: Build production server (`tsc`) dan frontend (`next build`).

Perintah satuan:
- `bun run check` — Build tipe server & typecheck web
- `bun run lint` — Prettier check & ESLint
- `bun run format` — Auto-format source code
- `bun run test` — Menjalankan test server & web (set `TEST_DATABASE_URL` untuk integrasi Postgres)
- `bun run build` — Build production server & web

---

## Panduan Pengembangan Developer

### 1. Di mana Menambahkan Page Baru?
Lokasi: `apps/web/src/app/` — peta lengkap ada di [`docs/PRD/KONEKSA-CORE-MVP.md`](docs/PRD/KONEKSA-CORE-MVP.md#4-peta-halaman).
- **Halaman Publik**: route group `(public)/` (landing `/`, direktori `/umkm`, detail `/umkm/[slug]`).
- **Autentikasi**: route group `(auth)/` (`/login`, `/register`, `/lupa-password`, `/reset-password`, `/verifikasi-email`).
- **UMKM & Mitra Industri**: `app/` (route `/app/...`, layout `app/layout.tsx` memakai `AppShell`; halaman khusus satu tipe memanggil `requireOrgType`).
- **Pemerintah Daerah**: `pemda/` (route `/pemda/...`, read-only).

### 2. Di mana Menambahkan Reusable Component Baru?
Lokasi: `apps/web/src/components/`
- Komponen domain/aplikasi: `apps/web/src/components/koneksa/` (misal: `AppShell.tsx`, `StatCard.tsx`, `StatusBadge.tsx`, `EmptyState.tsx`, `partnership/PartnershipDetail.tsx`).
- Komponen UI dasar shadcn/ui: Simpan di `apps/web/src/components/ui/`.
- Import komponen menggunakan alias `@/components/...`.

### 3. Di mana Menambahkan Fitur / Endpoint tRPC Baru?
Lokasi: `apps/server/src/modules/`
- Buat folder domain baru di `apps/server/src/modules/<nama-fitur>/` (`<fitur>.module.ts`, `<fitur>.service.ts`, `<fitur>.router.ts`).
- Daftarkan modul ke `AppModule` (`apps/server/src/app.module.ts`) dan gabungkan router-nya di `TrpcService` (`apps/server/src/trpc/trpc.service.ts`).
- Tipe `AppRouter` di `apps/server/src/index.ts` otomatis dibaca secara end-to-end type-safe oleh Next.js via `@/lib/trpc/client` dan `@/lib/trpc/server`.

### 4. Di mana Menambahkan Test Baru?
- **Backend Tests**: Tambahkan file `*.test.ts` di `apps/server/test/` atau di modul terkait.
- **Frontend / Contract Tests**: Tambahkan file `*.test.ts` di `apps/web/test/`.

---

## Kebijakan & Aturan Tim

1. **Prinsip Ponytail**: Utamakan solusi paling sederhana yang menyelesaikan masalah, hindari overengineering dan wrapper yang tidak dibutuhkan.
2. **Database Migrations**: Jangan menjalankan migrasi langsung ke production atau mengubah schema tanpa persetujuan Project Manager (PM) dan analisis ERD kanonis.
3. **Git Workflow**: Jangan melakukan direct commit atau push ke branch `main` tanpa otorisasi. Gunakan feature branch (`feat/nama-fitur`) dan pastikan CI lolos (`bun run verify`).
