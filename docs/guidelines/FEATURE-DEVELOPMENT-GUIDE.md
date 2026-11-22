# Workflow Pengembangan Fitur KONEKSA

> [!IMPORTANT]
> **ATURAN WAJIB PRE-READING**: Sebelum membuat berkas atau menulis kode baru, seluruh developer dan AI coding agent **WAJIB membaca dokumentasi kanonis** di folder `docs/` ([PRD](../PRD/PRD-KONEKSA-PLATFORM.md), [ERD](../analysis/RANCANGAN_ERD_KONEKSA.md), [Database Schema](../analysis/DATABASE-SCHEMA.md), [Kontrak API](../analysis/API-SPECIFICATION-GUIDE.md), [Design Tokens](../design-system/DESIGN-TOKENS.md), dan [AGENTS.md](../../AGENTS.md)). Dilarang keras mengasumsikan requirement tanpa referensi kanonis.

Buat hanya berkas yang dibutuhkan. Pola berikut bukan checklist membuat semua layer.

## 1. Pahami Kontrak & Lingkup Bisnis

Telusuri:
1. **Scope & AC**: Baca FR terkait di [PRD](../PRD/PRD-KONEKSA-PLATFORM.md) dan pastikan business rules (15 BR) terpenuhi.
2. **Data & Invariant**: Cek entitas, relasi, dan constraint di [ERD](../analysis/RANCANGAN_ERD_KONEKSA.md).
3. **API & RBAC**: Telusuri route Elysia → guard/validasi → service → skema Drizzle → klien Eden Treaty → SvelteKit (+page.svelte) → automated test.
4. **Izin & Aktor**: Nyatakan aktor, izin (role + ownership), input, hasil, validasi dan failure mode.

## 2. Struktur Arsitektur Monolith Modular (Backend)

Backend menerapkan arsitektur **Modular Monolith** dengan pola **Dual Interface**:
- **External HTTP Interface**: Sub-router Elysia (`apps/server/src/modules/{feature}/index.ts`) dengan prefix `/v1/{feature}` dan validasi TypeBox `t.Object` untuk diakses SvelteKit via Eden Treaty.
- **Internal Public Service Interface**: Service class (`apps/server/src/modules/{feature}/service.ts`) yang diekspor untuk dipanggil oleh modul backend lain.
- **Isolasi Database**: Modul lain **DILARANG** melakukan query/mutasi langsung ke tabel milik modul lain. Akses data antar-modul wajib melalui Public Service Interface milik modul pemilik domain.

| Tanggung Jawab | Lokasi Berkas | Keterangan |
|---|---|---|
| Route, guard & validasi fitur | `apps/server/src/modules/{feature}/index.ts` | External API untuk Frontend |
| Bisnis / Public Service Interface | `apps/server/src/modules/{feature}/service.ts` | Internal API untuk modul lain |
| Skema TypeBox & DTOs | `apps/server/src/modules/{feature}/schema.ts` | Validasi input/output |
| Skema tabel Drizzle | `apps/server/src/db/schema/{domain}.ts` | Dimiliki eksklusif oleh modul domain |
| Migrasi SQL hasil generate | `apps/server/drizzle/` | Review sebelum apply |
| Konfigurasi Better Auth & macro RBAC | `apps/server/src/lib/auth.ts`, `apps/server/src/plugins/` | Otentikasi & Otorisasi server-side |
| Test server | `*.test.ts` di modul atau `apps/server/test/` | Automated unit/integration test |
| Klien Eden Treaty | `apps/web/src/lib/api.ts` | Klien type-safe di frontend |
| Halaman & layouts | `apps/web/src/routes/(dashboard)/dashboard/{role}/...` | SvelteKit pages |
| Komponen UI domain | `apps/web/src/lib/components/` | Komponen modular |
| Komponen shadcn-svelte | `apps/web/src/lib/components/ui/` | Primitif UI |

## 3. Implementasikan Kebutuhan Frontend (Anti AI-Slop & Whitelist Library)

Frontend KONEKSA mengutamakan pengalaman pengguna (*user experience*) yang interaktif, profesional, dan responsif.
- **Strict Library Whitelist**: Hanya gunakan `shadcn-svelte`, `Tailwind CSS v4`, `lucide-svelte`, `svelte-sonner`, `layerchart`, `@tanstack/svelte-table`, Native Svelte Transitions, dan `gsap`. Dilarang menginstal library UI tambahan tanpa izin PM.
- **Standar Desain & Interaktivitas (Anti AI-Slop)**:
  - *No Generic Cards*: Gunakan hover micro-interactions, border halus, dan visual hierarchy yang jelas.
  - *No Silent Actions*: Setiap tombol submit harus memiliki loading state (spinner/disabled), dan menampilkan konfirmasi toast via `svelte-sonner`.
  - *Interactive Empty States*: Sediakan icon tematik, deskripsi ramah, dan tombol aksi (CTA).
  - *Animasi Halus*: Terapkan transisi masuk list data bertahap menggunakan GSAP atau Svelte transitions.
  - *Lokalisasi*: Format mata uang Rupiah (`id-ID`) dan tanggal lokal Indonesia.

## 4. Database & Drizzle ORM

Untuk database, baca [ERD kanonis](../analysis/RANCANGAN_ERD_KONEKSA.md) dan skema Drizzle:
- Ubah skema TypeScript, lalu `drizzle-kit generate`; jangan menulis ulang migrasi yang sudah di `dev`.
- Kolom baru pada tabel yang sudah berisi data harus nullable atau memiliki default yang sah.
- Jaga foreign key dan riwayat (`ON DELETE RESTRICT` untuk data historis).
- Transaksi, `SELECT ... FOR UPDATE` dan constraint mengikuti invariant ERD.
- Jangan menjalankan migrasi terhadap data bersama/produksi tanpa otorisasi PM.

## 5. Verifikasi dan Serah Terima

Ikuti [panduan testing](AGENT-UNIT-TESTING.md). Sebelum commit atau membuat PR, jalankan:
```bash
bun run verify
```
Pastikan seluruh tahapan (`check`, `lint`, `test`, `build`) lulus 100% dengan **exit code 0**. Catat FR, perilaku yang berubah, dan bukti hasil verifikasi pada laporan tugas/PR.
Perbarui dokumen kontrak bila terdampak; jangan membuat dokumen status baru per tugas.
Jika pekerjaan terputus, tulis sisa langkah dan keputusan terbuka pada handoff chat/PR.
