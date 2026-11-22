# Pengujian dan bukti penyelesaian

Panduan ini berlaku untuk stack Bun + Elysia (server) dan SvelteKit (web).
Status runner saat ini: **server belum memiliki test** (script `test` masih placeholder) dan
**web belum memiliki Vitest/Playwright**. Menambah test pertama di server memakai `bun test`
bawaan Bun (tidak perlu dependensi baru); menambah Vitest/Playwright di web memerlukan
[evaluasi stack](../tech-stack/STACK-ADDITION-GUIDELINES.md).

## Pilih cakupan berdasarkan perilaku

- **Test API/integrasi (server)**: route, autentikasi, RBAC, kepemilikan data, validasi dan
  persistensi. Panggil app langsung dengan `app.handle(new Request(...))` atau klien Eden
  `treaty(app)` tanpa membuka port.
- **Unit test**: fungsi/perhitungan murni tanpa database (mis. kalkulasi total, aturan status).
- Tambah/perbarui regression test untuk keputusan bisnis yang berubah, happy path dan
  failure mode bernilai tinggi: input invalid (422), akses pihak lain (403/404), stok/kuota
  boundary (409), rollback, atau submit berulang bila terkait.
- Jangan membuat test yang menyalin logika ke badan test. Assertion harus memanggil
  kode aplikasi dan memeriksa hasil yang dapat diamati.
- Gunakan Arrange–Act–Assert dan helper fixture/seed sesuai konvensi test sekitar.
- Jangan menguji ulang framework/library atau menambah assertion hanya untuk menaikkan jumlah test.

## Backend (apps/server)

~~~bash
# Saat iterasi: file yang terdampak
bun test src/modules/products/products.test.ts

# Pemeriksaan akhir perubahan perilaku backend/skema
bun test

# Type check
bunx tsc --noEmit
~~~

Jalankan affected tests sebelum perubahan untuk mengetahui baseline, lalu sesudahnya.
Test yang menyentuh database memakai **PostgreSQL test terisolasi** (mis. container Docker
atau database `koneksa_test` terpisah via `DATABASE_URL` khusus test) dengan migrasi Drizzle
yang sama seperti produksi. Jangan menjalankan test atau reset skema terhadap database
development bersama/produksi. Perilaku transaksi, `SELECT ... FOR UPDATE`, constraint dan
race condition hanya terbukti pada PostgreSQL sungguhan, bukan mock.

## Frontend dan browser (apps/web)

~~~bash
bun run check     # svelte-check + type check
bun run lint      # prettier --check + eslint
bun run build     # vite build
~~~

Perubahan perilaku UI memerlukan test server terkait (bila menyentuh API), `check`, `build`
dan pemeriksaan browser. Jangan menjalankan `vitest`/`playwright` sebagai langkah standar
sebelum runner tersebut dipasang. Uji input/error/loading, keyboard/focus dan viewport yang
relevan (termasuk 375px). Build sukses hanya membuktikan kompilasi, bukan interaksi UI.

## Dokumentasi, layout dan kegagalan

Dokumentasi/instruksi saja: review diff, cek tautan lokal/path/perintah dan konsistensi.
Layout/copy saja: `check`, `build` dan inspeksi browser; tidak memerlukan test logika baru.

Periksa exit code, jumlah test, serta error/skip. Jangan mengubah ekspektasi
atau melewati test hanya untuk mendapatkan hijau. Pisahkan failure baseline dari regresi.
Jika prasyarat tidak tersedia (mis. PostgreSQL test belum ada), laporkan pemeriksaan yang
terblokir dan langkah lanjut. Tidak boleh mengklaim seluruh pemeriksaan lulus jika belum dijalankan.
