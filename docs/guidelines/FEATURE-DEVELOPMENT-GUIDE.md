# Workflow Pengembangan Fitur KONEKSA

> [!IMPORTANT]
> **ATURAN WAJIB PRE-READING**: Sebelum membuat berkas atau menulis kode baru, seluruh developer dan AI coding agent **WAJIB membaca dokumentasi kanonis** di folder `docs/` ([PRD](../PRD/PRD-KONEKSA-PLATFORM.md), [ERD](../analysis/RANCANGAN_ERD_KONEKSA.md), [Database Schema](../analysis/DATABASE-SCHEMA.md), [Kontrak API](../analysis/API-SPECIFICATION-GUIDE.md), [Design Tokens](../design-system/DESIGN-TOKENS.md), dan [AGENTS.md](../../AGENTS.md)). Dilarang keras mengasumsikan requirement tanpa referensi kanonis.

Buat hanya berkas yang dibutuhkan. Pola berikut bukan checklist membuat semua layer.

## 1. Pahami Kontrak & Lingkup Bisnis

Telusuri:
1. **Scope & AC**: Baca FR terkait di [PRD](../PRD/PRD-KONEKSA-PLATFORM.md) dan pastikan business rules (15 BR) terpenuhi.
2. **Data & Invariant**: Cek entitas, relasi, dan constraint di [ERD](../analysis/RANCANGAN_ERD_KONEKSA.md).
3. **API & RBAC**: Telusuri procedure tRPC → guard `protectedProcedure` / `roleProcedure` + validasi Zod → service NestJS → skema Drizzle → klien tRPC di Next.js (`@/lib/trpc/*`) → halaman App Router → automated test.
4. **Izin & Aktor**: Nyatakan aktor, izin (role + ownership), input, hasil, validasi, dan failure mode.

## 2. Struktur Arsitektur Modular Monolith (NestJS + tRPC)

Backend menerapkan arsitektur **Modular Monolith** dengan pola **Dual Interface**:
- **External API Interface**: Sub-router & procedure tRPC (`{feature}.router.ts`, digabung `TrpcService`) dengan validasi Zod untuk diakses Next.js via `AppRouter`. Endpoint HTTP standar hanya `/api/health`, `/api/auth/*` (Better Auth), dan `/api/uploads/*`.
- **Internal NestJS Provider Interface**: `@Injectable() <Feature>Service` yang diekspor dari `<Feature>Module` dan `index.ts` agar dapat di-inject oleh modul backend lain. Modul lain hanya mengimpor `../{feature}/index.js`.
- **Isolasi Database**: Modul lain **DILARANG** melakukan query/mutasi langsung ke tabel milik modul lain. Akses data lintas domain wajib melalui provider service modul pemilik domain.

| Tanggung Jawab | Lokasi Berkas | Keterangan |
|---|---|---|
| Antarmuka publik modul | `apps/server/src/modules/{feature}/index.ts` | Satu-satunya berkas yang boleh diimpor modul lain |
| Modul & DI NestJS | `apps/server/src/modules/{feature}/{feature}.module.ts` | Deklarasi providers & exports |
| Logika bisnis & provider publik | `apps/server/src/modules/{feature}/{feature}.service.ts` | Internal API antar-modul & transaksi Drizzle |
| Router tRPC & skema Zod | `apps/server/src/modules/{feature}/{feature}.router.ts`, `{feature}.schema.ts` | External API untuk Frontend |
| Skema tabel Drizzle | `apps/server/src/db/schema/{feature}.ts` | Hanya dipakai modul dengan nama yang sama |
| Migrasi SQL hasil generate | `apps/server/drizzle/` | Review sebelum apply |
| Better Auth & RBAC | `apps/server/src/modules/auth/auth.service.ts`, `src/shared/roles.ts`, `src/trpc/trpc.ts` | Otentikasi & otorisasi server-side |
| Test server | `*.test.ts` di `apps/server/test/` | Automated unit/integration test |
| Klien tRPC & Auth | `apps/web/src/lib/trpc/`, `apps/web/src/lib/auth/client.ts` | Klien type-safe di frontend |
| Halaman & layouts | `apps/web/src/app/app/...` (UMKM/Mitra), `apps/web/src/app/pemda/...` (Pemda) | Next.js App Router pages |
| Modul fitur frontend | `apps/web/src/modules/{feature}/` | Akar modul publik; `components/` dan `lib/` privat |
| Komponen UI generik | `apps/web/src/components/koneksa/` | Tanpa tRPC dan tanpa pengetahuan fitur |
| Komponen shadcn/ui | `apps/web/src/components/ui/` | Primitif UI berbasis `radix-ui` |

### Langkah menambah modul backend

1. Buat `src/db/schema/{feature}.ts` (bila punya tabel) dan ekspor dari `db/schema/index.ts`.
2. Buat `{feature}.service.ts`, `{feature}.router.ts`, `{feature}.module.ts`, lalu `index.ts` yang hanya mengekspor hal yang dipakai dari luar.
3. Daftarkan modul di `app.module.ts` dan `trpc/trpc.module.ts`, lalu gabungkan router di `trpc/trpc.service.ts`.
4. Nyatakan dependensi modul di `ALLOWED_DEPENDENCIES` (`test/arch-modules.test.ts`) dan hak akses tiap procedure di `PUBLIC_API` (`test/arch-trpc.test.ts`).
5. Jalankan `bun run test:arch`.

Bila dua modul saling membutuhkan, jangan memakai `forwardRef`. Pindahkan penyusunan data ke modul yang berada di atas keduanya (seperti `monitoring`), atau oper data sebagai argumen.

## 3. Implementasikan Kebutuhan Frontend (Anti AI-Slop & Whitelist Library)

Frontend KONEKSA mengutamakan pengalaman pengguna (*user experience*) yang interaktif, profesional, dan responsif.
- **Strict Library Whitelist**: Hanya gunakan `shadcn/ui` (`radix-ui`), `Tailwind CSS v4`, `lucide-react`, `sonner`, `recharts`, `@tanstack/react-table`, `motion`, dan `tRPC` + `@tanstack/react-query`. Dilarang menginstal library UI tambahan tanpa izin PM.
- **Standar Desain & Interaktivitas (Anti AI-Slop)**:
  - *No Generic Cards*: Gunakan hover micro-interactions, border halus, dan visual hierarchy yang jelas.
  - *No Silent Actions*: Setiap tombol submit harus memiliki loading state (spinner/disabled), dan menampilkan konfirmasi toast via `sonner`.
  - *Interactive Empty States*: Gunakan `EmptyState` dengan ikon Lucide, deskripsi ramah, dan tombol aksi (CTA).
  - *Animasi Halus*: Terapkan transisi ringan dengan `motion/react` atau CSS transitions dengan menghormati `prefers-reduced-motion`.
  - *Lokalisasi*: Format mata uang Rupiah (`formatRupiah` `id-ID`) dan tanggal lokal Indonesia (`formatDateId`).
- **Pola Data Fetching & Navigasi** (detail dan alasannya: [laporan optimasi navigasi](../reports/OPTIMASI-NAVIGASI.md)):
  - Halaman di `/app` dan `/pemda` adalah shell tipis; data diambil di client lewat TanStack Query. Pengecualian: direktori dan detail UMKM (`/app/cari`, `/pemda/direktori`) memuat data di server karena filternya di URL. Jangan memanggil `getMe()` / `createServerTrpcClient()` di `page.tsx` area login karena itu menahan setiap navigasi di server.
  - Data pengguna login dibaca dengan `useMe()` / `useMyOrg()` (`@/lib/me`). Guard tipe organisasi di halaman memakai `<OrgTypeGate>`; keamanan tetap di procedure tRPC.
  - Segment rute punya `loading.tsx` (`PageSkeleton`) agar perpindahan halaman langsung tampil. Segment tanpa berkas itu (mis. `/pemda/direktori`) memakai milik induknya.
  - Setelah mutasi, gunakan `invalidateQueries` / `setQueryData` yang terarah, bukan `router.refresh()`. Perubahan profil/nama cukup invalidasi `trpc.auth.pathKey()`.
  - Optimistic update hanya untuk aksi sederhana yang hampir pasti berhasil (toggle, arsip, tarik proposal) dengan rollback di `onError`. Transisi status kemitraan tetap pesimistis (menunggu server).
  - Link ke halaman detail memakai `intentProps(() => prefetch(id))` (`@/lib/query-cache`) dengan `usePrefetchPartnership` / `usePrefetchProposal` dari `modules/<fitur>/queries.ts`.

## 4. Database & Drizzle ORM

Untuk database, baca [ERD kanonis](../analysis/RANCANGAN_ERD_KONEKSA.md) dan skema Drizzle:
- Ubah skema TypeScript, lalu `drizzle-kit generate`; jangan menulis ulang migrasi yang sudah di `dev`/`main`.
- Kolom baru pada tabel yang sudah berisi data harus nullable atau memiliki default yang sah.
- Jaga foreign key dan riwayat (`ON DELETE RESTRICT` untuk data historis).
- Transaksi, `SELECT ... FOR UPDATE`, dan constraint mengikuti invariant ERD.
- Jangan menjalankan migrasi terhadap data bersama/produksi tanpa otorisasi PM.

## 5. Verifikasi dan Serah Terima

Ikuti [panduan testing](AGENT-UNIT-TESTING.md). Sebelum commit atau membuat PR, jalankan:
```bash
bun run verify
```
Pastikan seluruh tahapan (`check`, `lint`, `test`, `build`) lulus 100% dengan **exit code 0**. Catat FR, perilaku yang berubah, dan bukti hasil verifikasi pada laporan tugas/PR.
Perbarui dokumen kontrak bila terdampak; jangan membuat dokumen status baru per tugas.
Jika pekerjaan terputus, tulis sisa langkah dan keputusan terbuka pada handoff chat/PR.
