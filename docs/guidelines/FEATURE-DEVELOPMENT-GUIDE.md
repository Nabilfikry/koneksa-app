# Workflow pengembangan fitur

Baca bagian FR di [PRD](../PRD/PRD-KONEKSA-PLATFORM.md) dan [ERD](../analysis/RANCANGAN_ERD_KONEKSA.md) terkait.
Buat hanya berkas yang dibutuhkan. Pola berikut bukan checklist membuat semua layer.

## 1. Pahami kontrak

Telusuri route Elysia → guard/validasi → service → skema Drizzle → load/action SvelteKit →
halaman → test. Nyatakan aktor, izin (role + ownership), input, hasil, validasi dan failure mode.
Gunakan acceptance criteria pada PRD/tugas; keputusan bisnis yang belum jelas ditanyakan,
sedangkan detail implementasi rutin diselesaikan mengikuti pola proyek.

## 2. Struktur

| Tanggung jawab | Lokasi |
|---|---|
| Route, guard & validasi fitur | `apps/server/src/modules/{feature}/index.ts` (+ `model.ts`) |
| Bisnis multi-langkah/transaksi/audit | `apps/server/src/modules/{feature}/service.ts` |
| Skema tabel Drizzle | `apps/server/src/db/schema/{domain}.ts` |
| Migrasi SQL hasil generate | `apps/server/drizzle/` |
| Konfigurasi Better Auth & macro RBAC | `apps/server/src/lib/auth.ts`, `apps/server/src/plugins/` |
| Test server | `*.test.ts` di samping modul atau `apps/server/test/` |
| Klien Eden Treaty | `apps/web/src/lib/api.ts` |
| Halaman, load & form actions | `apps/web/src/routes/{...}/+page.svelte`, `+page.server.ts` |
| Komponen lintas fitur | `apps/web/src/lib/components/` |
| Komponen shadcn-svelte | `apps/web/src/lib/components/ui/` |

Lokasi di atas adalah konvensi target; ikuti struktur aktual bila sudah ada dan pertahankan
lokasi kode lama kecuali tugas membutuhkan pemindahan.
Jangan membuat interface, event bus, service atau package internal sebagai boilerplate.

Perintah yang relevan (setelah paket terkait terpasang):

~~~bash
bunx shadcn-svelte@latest add button card   # di apps/web; mengubah repo, lihat prosedur stack
bunx drizzle-kit generate                   # di apps/server; review SQL yang dihasilkan
bunx drizzle-kit migrate                    # hanya ke database yang diotorisasi
~~~

## 3. Implementasikan kebutuhan

Route tetap ringkas; service hanya untuk aturan bisnis yang memerlukannya.
Validasi dengan skema `t` Elysia, otorisasi dengan macro RBAC + pemeriksaan ownership di service.
UI memakai komponen shadcn-svelte, Tailwind v4 dan token proyek; baca
[baseline](../design-system/BASELINE-DESIGN.md) dan [contoh UI](../design-system/FRONTEND-UI-EXAMPLES.md).
Grafik memakai LayerChart, tabel memakai TanStack Table, animasi memakai Svelte Transitions.

Untuk database, baca [ERD kanonis](../analysis/RANCANGAN_ERD_KONEKSA.md) dan skema Drizzle:
- Ubah skema TypeScript, lalu `drizzle-kit generate`; jangan menulis ulang migrasi yang sudah di `dev`.
- Kolom baru pada tabel yang sudah berisi data harus nullable atau memiliki default yang sah.
- Jaga foreign key dan riwayat (`ON DELETE RESTRICT` untuk data historis).
- Transaksi, `SELECT ... FOR UPDATE` dan constraint mengikuti invariant ERD.
- Jangan menjalankan migrasi terhadap data bersama/produksi tanpa otorisasi.

Dependensi baru mengikuti [prosedur stack](../tech-stack/STACK-ADDITION-GUIDELINES.md).

## 4. Verifikasi dan serah terima

Ikuti [panduan testing](AGENT-UNIT-TESTING.md). Catat FR, perilaku yang berubah,
route/halaman/test terkait, perintah dan hasil aktual pada laporan tugas/PR.
Perbarui dokumen kontrak bila terdampak; jangan membuat dokumen status baru per tugas.
Jika pekerjaan terputus, tulis sisa langkah dan keputusan terbuka pada handoff chat/PR.
