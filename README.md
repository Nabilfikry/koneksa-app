# KONEKSA Platform

> Platform Kolaborasi UMKM dan Mitra Industri dengan Dukungan Pengelolaan Program serta Monitoring Pemerintah Daerah.

**Yang sudah berjalan (KONEKSA Core):** akun dan verifikasi email, profil dan direktori UMKM, produk dan kebutuhan kerja sama, proposal dua arah, kesepakatan berversi yang disetujui dua pihak, progres, hasil, notifikasi, serta monitoring Pemda. Stok, kasir, laporan penjualan, program pemerintah, undangan VIP, dan mediasi **belum dibangun**. Status per FR: [KONEKSA Core MVP](docs/PRD/KONEKSA-CORE-MVP.md).

## Tim Pengembang: Nafisasa

- **Hilmiyah Nafisah** - Project Manager
- **Nabil Fikry Khaidar** - Fullstack Developer
- **Raissa Athaya Putri** - UI/UX Designer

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
| **Object Storage** | S3-compatible (Neon Object Storage) untuk gambar unggahan; opsional |
| **Authentication** | Better Auth |
| **Authorization** | Server-side RBAC + Ownership |
| **Styling** | Tailwind CSS v4 |
| **UI Components** | shadcn/ui (`radix-ui`) |
| **Charts** | Recharts |
| **Data Tables** | TanStack Table (terpasang, belum dipakai di layar mana pun) |
| **Animation** | Transisi CSS Tailwind dan Motion (`motion/react`, dipakai di landing page) |
| **Icons** | Lucide React |
| **Testing & Lint** | `bun test`, `tsc`, ESLint, Prettier |
| **Deployment** | Vercel Services (web + API satu domain), PostgreSQL di Neon |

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
│   │   │   ├── config/          # Environment tervalidasi Zod
│   │   │   ├── db/              # DbService, skema Drizzle per modul, seed demo
│   │   │   ├── modules/         # account, audit, auth, health, mail, media, monitoring,
│   │   │   │                    # notification, organization, partnership, proposal
│   │   │   ├── shared/          # Konstanta domain, role, error, validasi bersama
│   │   │   ├── trpc/            # Context, procedure RBAC, dan penggabung AppRouter
│   │   │   ├── app.bootstrap.ts # Perakit NestJS + Fastify + Better Auth + tRPC
│   │   │   ├── app.module.ts    # Root module NestJS
│   │   │   ├── contract.ts      # Kontrak untuk apps/web: tipe AppRouter + konstanta domain
│   │   │   └── main.ts          # Entrypoint server
│   │   ├── drizzle/             # Migrasi SQL
│   │   ├── test/                # Test unit, integrasi, dan kepatuhan arsitektur
│   │   └── drizzle.config.ts    # Konfigurasi Drizzle Kit
│   └── web/                     # Frontend App (Next.js App Router + React + shadcn/ui)
│       ├── src/
│       │   ├── app/             # Rute: (public), (auth), onboarding, app (UMKM/Mitra), pemda
│       │   ├── modules/         # Satu folder per fitur (view, form, hook query)
│       │   ├── components/      # ui/ (shadcn/ui) dan koneksa/ (UI generik)
│       │   ├── lib/             # Klien tRPC, Better Auth, sesi, formatter
│       │   └── proxy.ts         # Cek cookie sesi sebelum masuk area login
│       └── test/                # Test kontrak tRPC dan kepatuhan arsitektur
├── docs/                        # Dokumentasi arsitektur, PRD (64 FR), ERD, Panduan tim
├── neon.ts, hello.ts            # Konfigurasi Neon dan contoh function; tidak dipakai aplikasi
├── vercel.json                  # Deploy web + API sebagai Vercel Services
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
   - Frontend: salin `apps/web/.env.example` ke `apps/web/.env`; `NEXT_PUBLIC_API_URL` = `http://localhost:4000`, `BACKEND_INTERNAL_URL` = `http://127.0.0.1:4000` (bukan `localhost`, yang di Windows mencoba IPv6 dulu), `NEXT_PUBLIC_APP_URL` = `http://localhost:3000`.

3. **Siapkan database** (dari root repository):
   ```bash
   bun run db:setup     # migrate lalu seed
   ```
   Atau jalankan terpisah:
   ```bash
   bun run db:migrate   # terapkan migrasi yang belum ada ke DATABASE_URL
   bun run db:seed      # isi data demo (dilewati bila tabel users sudah berisi)
   ```
   Keduanya aman diulang. Periksa hasilnya dengan `bun run test:db`.

### Akun demo (hasil `db:seed`)

Semua akun memakai password `Koneksa123!` (hanya untuk data demo lokal/dev).

| Role | Email | Isi demo |
|---|---|---|
| UMKM | `umkm@koneksa.id` | Keripik Tempe Bu Sari: 1 kemitraan berjalan, 1 kesepakatan menunggu persetujuan |
| Mitra Industri | `mitra@koneksa.id` | PT Distribusi Nusantara Jaya: proposal masuk, kemitraan berjalan, 1 kemitraan macet, 1 penyusunan |
| Pemerintah Daerah | `pemda@koneksa.id` | Dashboard monitoring, kemitraan read-only, verifikasi pelaku usaha, kirim pengingat |
| Admin | `admin@koneksa.id` | Area Pemda + menonaktifkan/mengaktifkan akun UMKM dan Mitra |

Email (verifikasi & reset password) diatur lewat `MAIL_TRANSPORT` di `apps/server/.env`:

- `log` (default): tautan dicetak di log server dan ditampilkan di `/verifikasi-email` untuk user yang sedang login.
- `smtp`: email dikirim sungguhan. Isi `SMTP_USER`, `SMTP_PASS` (App Password Gmail), dan `MAIL_FROM`.

Gambar unggahan (logo dan foto produk) disimpan di object storage bila `S3_BUCKET` dan `AWS_*` diisi di `apps/server/.env`. Jika `S3_BUCKET` kosong, gambar disimpan di PostgreSQL.

---

## Command Penting

Jalankan semuanya dari **root folder** repository.

### Menjalankan aplikasi

| Perintah | Fungsi |
|---|---|
| `bun run dev` | Frontend (`http://localhost:3000`) dan backend (`http://localhost:4000`) bersamaan |
| `bun run dev:web` | Frontend saja |
| `bun run dev:server` | Backend saja |

### Database

Semua perintah memakai `DATABASE_URL` di `apps/server/.env`. Periksa dulu tujuannya, terutama bila itu database bersama.

| Perintah | Fungsi |
|---|---|
| `bun run db:setup` | Migrate lalu seed; untuk setup pertama |
| `bun run db:migrate` | Terapkan migrasi yang belum ada. Jalankan setiap kali ada migrasi baru setelah `git pull` |
| `bun run db:seed` | Isi data demo; dilewati bila tabel `users` sudah berisi |
| `bun run --cwd apps/server db:generate --name <nama>` | Buat berkas migrasi setelah mengubah `apps/server/src/db/schema/`. Tinjau SQL-nya sebelum commit |

### Testing

| Perintah | Yang diuji | Kebutuhan | Efek pada data |
|---|---|---|---|
| `bun run test` | Semua test server & web, termasuk arsitektur. Test integrasi dilewati bila databasenya tidak lokal | PostgreSQL lokal untuk integrasi | **Menghapus ulang isi** database lokal yang dipakai |
| `bun run test:arch` | Batas modul, antarmuka publik tRPC, dan clean code | Tidak ada | Tidak ada |
| `bun run test:db` | Koneksi, migrasi yang belum diterapkan, serta kecocokan tabel dan kolom dengan skema Drizzle | `DATABASE_URL` di `apps/server/.env` | Hanya membaca; aman untuk database bersama |
| `bun run test:storage` | Tulis, baca, dan hapus berkas di object storage, serta penolakan kredensial salah | `S3_BUCKET` dan `AWS_*` di `apps/server/.env` | Membuat satu berkas di `uji/` lalu menghapusnya |

`test:db` memakai `TEST_DATABASE_URL` bila diisi. Menjalankan test integrasi di PowerShell:

```powershell
$env:TEST_DATABASE_URL="postgres://postgres:postgres@localhost:5432/koneksa_test"; bun run test
```

### Kualitas kode

| Perintah | Fungsi |
|---|---|
| `bun run verify` | Semua pemeriksaan sebelum membuka PR: check, lint, test, build |
| `bun run check` | Build tipe server & typecheck web |
| `bun run lint` | Prettier check & ESLint |
| `bun run format` | Rapikan format kode otomatis |
| `bun run build` | Build production server & web |

### Alur yang sering dipakai

- **Setup pertama**: `bun install` → isi `.env` → `bun run db:setup` → `bun run dev`
- **Setelah `git pull`**: `bun install` → `bun run db:migrate` → `bun run dev`
- **Setelah mengubah skema**: `db:generate` → tinjau SQL → `bun run db:migrate` → `bun run test:db`
- **Sebelum membuka PR**: `bun run format` → `bun run verify`

---

## Alur Request

Di lokal, Next.js meneruskan `/api/auth/*`, `/trpc/*`, dan `/api/health` lewat Route Handler proxy, serta `/api/uploads/*` lewat `rewrites` di `apps/web/next.config.ts`, ke NestJS agar cookie sesi Better Auth bekerja same-origin. Di Vercel, pengalihan yang sama dilakukan `vercel.json`. Langkah deploy: [Deploy Vercel](docs/guidelines/DEPLOY-VERCEL.md).

---

## Quality Gate & CI

Sebelum membuka Pull Request (PR), jalankan:

```bash
bun run verify
```

Perintah `verify` menjalankan seluruh rantai verifikasi kualitas secara berurutan:
1. `bun run check`: Compile kontrak server (`apps/server`) dan `tsc --noEmit` pada `apps/web`.
2. `bun run lint`: Pengecekan formatting Prettier dan linting ESLint pada server & web.
3. `bun run test`: Test server & web via `bun test`, termasuk kepatuhan arsitektur. Test integrasi hanya berjalan bila databasenya lokal. **Awas:** tanpa `TEST_DATABASE_URL`, test memakai `DATABASE_URL`; bila itu menunjuk ke database lokal, isinya dihapus ulang.
4. `bun run build`: Build production server (`tsc`) dan frontend (`next build`).

`test:db` dan `test:storage` tidak termasuk `bun run verify` karena bergantung pada layanan di `.env`. CI menjalankan `test:arch` sebagai job terpisah (**Kepatuhan Arsitektur**), lalu `test` dan `test:db` terhadap PostgreSQL 17. `test:storage` tidak dijalankan di CI karena membutuhkan kredensial bucket.

---

## Panduan Pengembangan Developer

### 1. Di mana Menambahkan Page Baru?
Lokasi: `apps/web/src/app/` — peta lengkap ada di [`docs/PRD/KONEKSA-CORE-MVP.md`](docs/PRD/KONEKSA-CORE-MVP.md#4-peta-halaman).
- **Halaman Publik**: route group `(public)/` (landing `/`, direktori `/umkm`, detail `/umkm/[slug]`).
- **Autentikasi**: route group `(auth)/` (`/login`, `/register`, `/lupa-password`, `/reset-password`, `/verifikasi-email`).
- **UMKM & Mitra Industri**: `app/` (route `/app/...`, layout `app/layout.tsx` memakai `AppShell`; halaman khusus satu tipe dibungkus `<OrgTypeGate>`).
- **Pemerintah Daerah & Admin**: `pemda/` (route `/pemda/...`; data kemitraan read-only).

`page.tsx` tetap tipis: metadata, guard tampilan, lalu satu view dari `@/modules/<fitur>`.

### 2. Di mana Menambahkan Komponen Baru?
- Komponen fitur: `apps/web/src/modules/<fitur>/` (misal `partnership/PartnershipDetail.tsx`). Berkas di akar modul boleh dipakai halaman dan modul lain; bagian internal simpan di `components/` atau `lib/` modul itu.
- Komponen generik tanpa data API: `apps/web/src/components/koneksa/` (misal: `StatCard.tsx`, `StatusBadge.tsx`, `EmptyState.tsx`).
- Komponen UI dasar shadcn/ui: Simpan di `apps/web/src/components/ui/`.
- Import memakai alias `@/modules/...` dan `@/components/...`.

### 3. Di mana Menambahkan Fitur / Endpoint tRPC Baru?
Lokasi: `apps/server/src/modules/`
- Buat folder domain baru di `apps/server/src/modules/<nama-fitur>/` (`index.ts`, `<fitur>.module.ts`, `<fitur>.service.ts`, `<fitur>.router.ts`); tabelnya di `src/db/schema/<fitur>.ts`.
- Daftarkan modul ke `AppModule` (`apps/server/src/app.module.ts`) dan `TrpcModule` (`apps/server/src/trpc/trpc.module.ts`), lalu gabungkan router-nya di `TrpcService` (`apps/server/src/trpc/trpc.service.ts`).
- Daftarkan modul dan procedure di `apps/server/test/arch-modules.test.ts` dan `arch-trpc.test.ts`; `bun run test:arch` gagal sampai hak aksesnya dinyatakan.
- Tipe `AppRouter` di `apps/server/src/contract.ts` otomatis dibaca secara end-to-end type-safe oleh Next.js via `@/lib/trpc/client` dan `@/lib/trpc/server`.

### 4. Di mana Menambahkan Test Baru?
- **Backend Tests**: Tambahkan file `*.test.ts` di `apps/server/test/`. Test yang memerlukan layanan sungguhan dari `.env` disimpan di `test/live/`.
- **Frontend / Contract Tests**: Tambahkan file `*.test.ts` di `apps/web/test/`.

---

## Kebijakan & Aturan Tim

1. **Prinsip Ponytail**: Utamakan solusi paling sederhana yang menyelesaikan masalah, hindari overengineering dan wrapper yang tidak dibutuhkan.
2. **Database Migrations**: Jangan menjalankan migrasi langsung ke production atau mengubah schema tanpa persetujuan Project Manager (PM) dan analisis ERD kanonis.
3. **Git Workflow**: Jangan melakukan direct commit atau push ke branch `main` tanpa otorisasi. Gunakan feature branch (`feat/nama-fitur`) dan pastikan CI lolos (`bun run verify`).
