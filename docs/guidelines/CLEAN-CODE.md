# Clean Code dan batas domain

Panduan ini memperinci keputusan arsitektur untuk Elysia (server) dan SvelteKit (web).

## Pembagian tanggung jawab — server (Elysia + Drizzle)

Struktur per fitur mengikuti pola modul Elysia: `apps/server/src/modules/{feature}/`.

- **`index.ts` (controller/route)**: definisi route Elysia, guard RBAC (macro `auth`/`role`),
  skema validasi `t`, dan pemanggilan service. Tetap tipis; tanpa logika bisnis.
- **`model.ts`**: skema `t` (TypeBox) untuk body/query/params/response bila dipakai ulang.
- **`service.ts`**: operasi bisnis, pemeriksaan ownership, transaksi `db.transaction`,
  penguncian baris, dan pencatatan `audit_logs`. CRUD sederhana boleh langsung memakai
  query Drizzle di service tanpa lapisan tambahan.
- **`src/db/schema/`**: tabel, relasi, constraint dan indeks Drizzle sesuai ERD.
- Hindari service yang hanya membungkus satu query tanpa aturan bisnis.
  Jangan menambah Repository, Manager, interface, atau DI container untuk operasi yang sama.
- Service domain boleh dipanggil sinkron dari domain lain lewat fungsi yang jelas.
  Operasi yang harus atomik tetap di satu `db.transaction` (oper `tx` ke fungsi pembantu).
- Perubahan skema/relasi bersama diperbolehkan bila diperlukan; periksa pemakai lain dan
  uji perilaku yang terdampak. Isolasi bukan larangan menyentuh kode bersama.

## Pembagian tanggung jawab — web (SvelteKit)

- **`+page.server.ts` / `+layout.server.ts`**: `load` dan form actions yang memanggil API
  lewat Eden Treaty. Tidak mengakses database langsung dan tidak memutuskan otorisasi final.
- **`+page.svelte`**: tampilan. Pecah halaman yang sulit dibaca menjadi komponen di folder
  route yang sama atau `src/lib/components/` bila dipakai lintas fitur.
- **`src/lib/components/ui/`**: komponen shadcn-svelte. Gunakan komponen yang sudah ada
  sebelum membuat baru. Lihat [baseline UI](../design-system/BASELINE-DESIGN.md).

## Konvensi

- TypeScript strict; tanpa `any` kecuali benar-benar tidak terhindarkan dan diberi alasan.
- Penamaan deskriptif, guard clause, fungsi kecil. File/folder `kebab-case`; komponen Svelte
  `PascalCase.svelte`; variabel/fungsi `camelCase`; tabel/kolom database `snake_case`.
- Svelte 5 runes (`$state`, `$derived`, `$props`, `$effect`); hindari sintaks Svelte 4
  (`export let`, `$:`) dan store bila rune cukup.
- Nilai enum/status mengikuti ERD (mis. `'pending'`, `'accepted'`, `'enabled'`); definisikan
  sebagai union type/konstanta tunggal yang dipakai skema Drizzle dan validasi `t`.
- Tipe API dibagikan lewat Eden Treaty (`type App`), bukan diduplikasi manual di web.
- Ikuti Prettier dan ESLint proyek.

## Integritas dan verifikasi

Migrasi yang sudah masuk `dev` tidak diedit. Tambahkan migrasi kompatibel, pertahankan data
historis, dan uji constraint/invariant yang berubah. Review diff untuk efek samping terhadap
fitur lain. Ikuti [matriks pengujian](AGENT-UNIT-TESTING.md).
