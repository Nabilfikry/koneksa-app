# Pengujian dan bukti penyelesaian

Panduan ini berlaku untuk stack NestJS + Fastify + tRPC (`apps/server`) dan Next.js App Router (`apps/web`).
Status runner saat ini:
- `apps/server`: `tsc -p tsconfig.build.json && bun test dist/test/*.test.js` (termasuk unit test RBAC/ownership, endpoint HTTP/tRPC, serta integrasi PostgreSQL + Better Auth ketika `TEST_DATABASE_URL` lokal/CI tersedia).
- `apps/web`: `bun test test/*.test.ts` untuk contract test `AppRouter`, ditambah `tsc --noEmit`, Prettier + ESLint, dan `next build`.

## Pilih cakupan berdasarkan perilaku

- **Test API/integrasi (server)**: jalankan `createNestApp({ logger: false })` pada port ephemeral (`await app.listen(0, "127.0.0.1")`) lalu uji HTTP (`/api/health`, `/api/auth/*`) serta `createTRPCClient<AppRouter>` untuk autentikasi, RBAC, ownership, validasi Zod, dan persistensi.
- **Unit test**: fungsi/perhitungan murni tanpa database (mis. helper guard `assertAuthenticated`, `assertRole`, `assertOwnership`, kalkulasi total).
- Tambah/perbarui regression test untuk keputusan bisnis yang berubah, happy path dan failure mode bernilai tinggi: input invalid (`BAD_REQUEST` / `zodError`), belum login (`UNAUTHORIZED`), akses pihak lain (`FORBIDDEN` / `NOT_FOUND`), stok/kuota boundary (`CONFLICT`), atau rollback transaksi.
- Jangan membuat test yang menyalin logika ke badan test. Assertion harus memanggil kode aplikasi dan memeriksa hasil yang dapat diamati.
- Gunakan pola Arrange–Act–Assert dan helper fixture/seed sesuai konvensi test sekitar.

## Kepatuhan arsitektur

```bash
bun run test:arch                        # server + web, tanpa database
bun run --cwd apps/server test:arch
bun run --cwd apps/web test:arch
```

| Berkas | Yang dijaga |
|---|---|
| `apps/server/test/arch-modules.test.ts` | Impor antar modul lewat `index.ts`, peta dependensi tanpa siklus, kernel tidak mengenal modul, tabel hanya dipakai pemiliknya, state machine |
| `apps/server/test/arch-trpc.test.ts` | Daftar procedure dan hak aksesnya (dijalankan terhadap router sungguhan), validasi Zod pada mutasi, router tipis, `server/contract` tanpa kode server |
| `apps/server/test/arch-clean-code.test.ts` | Ukuran berkas/fungsi, `any`, `console`, `process.env`, audit dan notifikasi dalam transaksi |
| `apps/web/test/arch-web.test.ts` | Batas modul fitur, arah lapisan, halaman tipis, satu klien tRPC, whitelist paket |

Test ini juga ikut `bun run test`, `bun run verify`, dan CI. Pesan gagal menyebut berkas dan impornya. Daftar izin di test diubah hanya bila arsitekturnya memang diputuskan berubah.

## Backend (`apps/server`)

```bash
# Jalankan unit & integration test server (set TEST_DATABASE_URL untuk Postgres)
TEST_DATABASE_URL="postgres://postgres:postgres@localhost:5432/koneksa_test" bun run --cwd apps/server test

# Typecheck & lint
bun run --cwd apps/server check
bun run --cwd apps/server lint
```

Test yang menyentuh database memakai **PostgreSQL test terisolasi** (mis. service Postgres pada CI atau database lokal `koneksa_test` via `TEST_DATABASE_URL`) dengan struktur tabel yang sama seperti produksi. Jangan menjalankan test atau reset skema terhadap database development bersama/produksi. Perilaku transaksi, `SELECT ... FOR UPDATE`, constraint, dan race condition hanya terbukti pada PostgreSQL sungguhan, bukan mock.

## Frontend dan browser (`apps/web`)

```bash
bun run --cwd apps/web check     # tsc --noEmit (setelah server build)
bun run --cwd apps/web lint      # prettier --check + eslint
bun run --cwd apps/web test      # contract test AppRouter
bun run --cwd apps/web build     # next build
```

Perubahan perilaku UI memerlukan test server terkait (bila menyentuh tRPC/auth), `bun run verify`, dan pemeriksaan browser. Uji input/error/loading, keyboard/focus, dan viewport responsif (termasuk 375px). Build sukses hanya membuktikan kompilasi, bukan interaksi UI.

## Dokumentasi, layout dan kegagalan

Dokumentasi/instruksi saja: review diff, cek tautan lokal/path/perintah, dan konsistensi.
Layout/copy saja: `bun run verify` dan inspeksi browser.

Periksa exit code, jumlah test, serta error/skip. Jangan mengubah ekspektasi atau melewati test hanya untuk mendapatkan hijau. Jika prasyarat tidak tersedia (mis. `TEST_DATABASE_URL` lokal tidak diset), laporkan test yang ter-skip dan langkah lanjut. Tidak boleh mengklaim seluruh pemeriksaan lulus jika belum dijalankan.
