# Kontrak API (NestJS + Fastify + tRPC + Better Auth)

Arsitektur: **Next.js App Router (`apps/web`) ⇄ tRPC + TanStack Query ⇄ NestJS + Fastify (`apps/server`) ⇄ Drizzle ORM ⇄ PostgreSQL**.
Better Auth di-mount sebagai HTTP endpoint di `/api/auth/*` pada Fastify. Seluruh autentikasi, otorisasi (RBAC + ownership), dan validasi Zod ditegakkan di server NestJS (`NFR-01`, `NFR-05`); Next.js hanya menyajikan UI, meneruskan cookie sesi pada SSR, dan melakukan redirect demi UX.

## 1. Topologi dan cara memanggil API

- **Satu origin untuk browser**: di lokal menggunakan Route Handler proxy dinamis (`/api/auth/*`, `/trpc/*`, `/api/health` via `apps/web/src/lib/proxy.ts` → NestJS `:4000`); di produksi menggunakan reverse proxy VPS atau proxy runtime yang sama agar cookie sesi HTTP-only Better Auth berlaku tanpa hambatan CORS lintas domain.
- `apps/server/src/index.ts` mengekspor `export type AppRouter = ...` dari `TrpcService`. Frontend mengimpor `import type { AppRouter } from "server"` (via `dist/src/index.d.ts`) dan membangun klien di:
  - **Client Components**: `apps/web/src/lib/trpc/client.tsx` (`useTRPC()`, `useTRPCClient()`, TanStack Query).
  - **Server Components / Route Handlers**: `apps/web/src/lib/trpc/server.ts` (`createServerTrpcClient()`, meneruskan header `cookie` dari `cookies()` Next.js).
- **Jangan menulis ulang tipe DTO request/response secara manual** di `apps/web`.

## 2. Autentikasi (Better Auth)

- Endpoint bawaan Better Auth berada di `/api/auth/*` (`sign-up/email`, `sign-in/email`, `sign-out`, `get-session`, `change-password`, reset password) dan tidak dipaksa menjadi procedure tRPC. Jangan membuat endpoint login paralel.
- Registrasi publik hanya mengizinkan role `umkm` dan `mitra` (`FR-01.1`); validasi ditegakkan di server melalui `databaseHooks.user.create.before` pada `AuthService`. Akun `pemda` dibuat Superadmin lewat procedure tRPC khusus admin.
- Akun `disabled`, terhapus (*soft delete*), atau `must_change_password = true` dibatasi di server sesuai [ERD bagian 4](RANCANGAN_ERD_KONEKSA.md#4-spesifikasi-detail-tabel-inti-autentikasi-superadmin--audit-fr-01fr-03-fr-31fr-32).

## 3. Konvensi Router & Procedure tRPC

- Namespace router tRPC mengikuti domain/resource plural atau kelompok peran di `apps/server/src/trpc/trpc.service.ts` dan modul terkait (`health`, `ping`, `auth`, serta modul bisnis seperti `umkm.products`, `umkm.sales`, `proposals`, `programs`, `verification`, `admin`).
- Setiap procedure mendefinisikan validasi input menggunakan **Zod** (`z.object(...)`) agar validasi dan inferensi tipe `AppRouter` konsisten.
- Format error tRPC diseragamkan lewat `errorFormatter` pada `initTRPC` (menyertakan `zodError` terstruktur tanpa membocorkan stack trace, pesan SQL, atau data sensitif sesuai `NFR-05`).
- Pemetaan kode error tRPC standar:
  - `BAD_REQUEST`: validasi input Zod atau aturan bisnis input gagal (`zodError`).
  - `UNAUTHORIZED`: belum login / sesi tidak valid.
  - `FORBIDDEN`: akun nonaktif/terhapus atau role RBAC tidak sesuai.
  - `NOT_FOUND`: resource tidak ditemukan atau disembunyikan demi privasi kepemilikan.
  - `CONFLICT`: konflik status/state (mis. pendaftaran ganda, kuota penuh, stok tidak cukup).

## 4. RBAC, ownership dan audit

- **RBAC (`BR-01`, `NFR-01`)**: `protectedProcedure` dan `roleProcedure(['pemda'])` di `apps/server/src/trpc/trpc.ts` memanggil `assertAuthenticated` dan `assertRole` terhadap konteks sesi Better Auth (`accountStatus = 'enabled'`, `deletedAt === null`, dan role `'umkm' | 'mitra' | 'pemda' | 'admin'`).
- **Ownership**: service memfilter query berdasarkan pemilik (mis. `business_id` milik user login) dan memanggil `assertOwnership(...)` yang melempar `NOT_FOUND` untuk resource milik pihak lain. Jangan hanya menyembunyikan tombol di UI.
- **Data keluaran**: jangan mengirim hash password, token sesi, atau data keuangan privat UMKM kepada pihak yang tidak berhak (`NFR-04`). Pilih kolom eksplisit pada query Drizzle/output procedure.
- **Audit trail (`BR-15`, `NFR-08`, `FR-31.2`, `FR-32.1`)**: mutasi yang mengubah status akun, membuat akun Pemda, memutuskan verifikasi UMKM, menyeleksi peserta program, mengubah status kemitraan, atau tindakan administratif lintas role wajib menulis `audit_logs` beserta `actor_id` **di dalam transaksi `db.transaction` yang sama** dengan mutasinya.

## 5. Arsitektur Modular Monolith & Dual Interface (NestJS + tRPC)

Backend KONEKSA menerapkan arsitektur **Modular Monolith** dengan pola **Dual Interface**:

```text
┌────────────────────────────────────────────────────────────────────────┐
│                      FRONTEND (apps/web)                               │
│        Next.js App Router + TanStack Query + tRPC Client               │
└───────────────────────────────────┬────────────────────────────────────┘
                                    │ (1) External API Interface
                                    │     tRPC (/trpc/*) & Better Auth (/api/auth/*)
                                    ▼
┌────────────────────────────────────────────────────────────────────────┐
│                    BACKEND (apps/server/src/modules)                   │
│                                                                        │
│  ┌────────────────────────┐         (2) Internal NestJS DI Call        │
│  │    ProposalModule      │ ─────────────────────────────────────────┐ │
│  │  (ProposalService)     │                                          │ │
│  └────────────────────────┘                                          │ │
│                                                                      ▼ │
│                                         ┌────────────────────────────┐ │
│                                         │       ProgramModule        │ │
│                                         │   (src/modules/program/)   │ │
│                                         │                            │ │
│                                         │ - program.module.ts        │ │
│                                         │ - program.router.ts (tRPC) │ │
│                                         │ - program.service.ts (DI)  │ │
│                                         └──────────────┬─────────────┘ │
│                                                        │               │
│                                                        ▼               │
│                                         ┌────────────────────────────┐ │
│                                         │  Database: programs Table  │ │
│                                         └────────────────────────────┘ │
└────────────────────────────────────────────────────────────────────────┘
```

### 5.1. Dua Jalur Akses
1. **External API Interface (Akses dari Frontend)**:
   - Procedure tRPC pada sub-router modul (`<domain>.router.ts`) yang digabung di `TrpcService` (`apps/server/src/trpc/trpc.service.ts`).
   - Wajib memiliki skema validasi **Zod** dan guard `protectedProcedure` / `roleProcedure`.
   - Endpoint HTTP biasa hanya untuk `/api/health` (`HealthController`) dan `/api/auth/*` (Better Auth).
2. **Internal NestJS Provider Interface (Akses Antar-Modul Backend)**:
   - Tiap modul mengekspor `@Injectable() <Domain>Service` melalui `@Module({ exports: [...] })`.
   - Modul lain **DILARANG KERAS** meng-query tabel database milik modul lain secara langsung.
   - Modul lain **WAJIB** meng-inject dan memanggil method publik dari service NestJS pemilik domain.

### 5.2. Struktur Standar File Modul
```text
apps/server/src/modules/<domain>/
├── <domain>.module.ts   # Deklarasi NestJS @Module (providers, controllers opsional, exports)
├── <domain>.service.ts  # Business logic & Public NestJS Provider
├── <domain>.router.ts   # Sub-router tRPC + validasi Zod (saat modul diekspos ke tRPC)
├── <domain>.schema.ts   # Skema Zod & DTO input/output (bila kompleks)
└── <domain>.test.ts     # Automated unit & integration tests
```

### 5.3. Aturan Kepemilikan Data (Data Ownership)
- Setiap tabel database di `apps/server/src/db/schema/` dimiliki secara eksklusif oleh **satu modul**.
- Hanya service modul pemilik yang boleh melakukan mutasi (`INSERT`, `UPDATE`, `DELETE`) pada tabel miliknya.
- Modul lain yang memerlukan data agregasi harus memintanya melalui method publik service pemilik.

Kontrak request/response, izin, filter, dan paginasi per procedure ditulis pada tugas/PR;
contoh nama di dokumen ini bukan klaim bahwa procedure sudah diimplementasikan.
Periksa implementasi aktual di `apps/server/src/`. Untuk skema data dan invariant bisnis, baca
[ERD kanonis](RANCANGAN_ERD_KONEKSA.md).
