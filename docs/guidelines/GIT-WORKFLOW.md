# Git workflow dan serah terima

Ikuti batas otorisasi dan verifikasi pada panduan ini dan [testing](AGENT-UNIT-TESTING.md).

## Branch dan commit

- `main`: rilis stabil dan target PR. Branch integrasi terpisah belum dipakai; bila nanti dibuat, beri nama `develop` karena CI tidak berjalan untuk `dev`.
- Pertahankan branch tugas yang sudah ditentukan pengguna.
- Format branch: `feat/<JIRA-KEY>-<slug>`, `fix/...`, atau `docs/...` (contoh `feat/KSA-10-user-registration`).
  Agent mengikuti format yang sama kecuali pengguna menentukan nama lain.
- Periksa status/diff sebelum mulai dan sebelum commit. Jangan menimpa perubahan
  pengguna atau menyertakannya tanpa hubungan/otorisasi.
- Conventional Commits: `feat`, `fix`, `docs`, `style`, `refactor`, `test`, `chore`, `ci`;
  sertakan Jira key bila ada, contoh `feat(auth): [KSA-10] add Better Auth sign-up`.
- Jangan commit/push/merge tanpa permintaan/otorisasi yang mencakupnya.
  Permintaan push mengizinkan commit perubahan terkait dan push normal branch tugas,
  bukan force-push tanpa persetujuan.

## Sebelum publikasi

1. Review diff dan `git diff --check`.
2. Jalankan pemeriksaan menyeluruh sesuai [panduan testing](AGENT-UNIT-TESTING.md):
   ```bash
   bun run verify
   ```
   (`check` build kontrak server + tsc web, `lint` prettier + eslint, `test` bun test server + web termasuk kepatuhan arsitektur, dan `build` tsc server + next build).
3. Skema Drizzle berubah: pastikan migrasi hasil `drizzle-kit generate` ikut di-commit dan sudah direview.
4. Perbarui kontrak/dokumen yang terdampak; jangan membuat dokumen status terpisah tanpa kebutuhan.
5. Periksa remote dan divergence. Jika push ditolak karena perubahan baru, fetch dan
   integrasikan dengan menjaga pekerjaan pengguna; jangan force-push.
6. Jika PR dibuat, tulis masalah/perilaku akhir, FR terkait, validasi aktual,
   dan keterbatasan. Jika platform menyediakan tool attachment PR, lampirkan PR tersebut.

## CI

Workflow GitHub Actions berada di [`.github/workflows/ci.yml`](../../.github/workflows/ci.yml)
pada push/PR ke `main`, `master`, dan `develop`:
- Menjalankan service `postgres:17`, Node.js `24`, dan Bun.
- Menjalankan `bun install --frozen-lockfile`, `bun run check`, `bun run lint`, `bun run test` (dengan PostgreSQL test DB), dan `bun run build`.

Setelah push, periksa status CI sebelum mengklaim CI hijau. Push sukses bukan bukti CI hijau.
Sebelum merge, seluruh checks wajib lulus.

## Handoff

Laporkan branch/commit/tautan, perubahan, perintah yang benar-benar dijalankan,
hasil, dan pemeriksaan terblokir. Jika belum selesai, sertakan sisa pekerjaan,
keputusan terbuka, dan lokasi kode/test agar agent berikut dapat melanjutkan.
