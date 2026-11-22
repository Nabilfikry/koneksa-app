# Git workflow dan serah terima

Ikuti batas otorisasi dan verifikasi pada panduan ini dan [testing](AGENT-UNIT-TESTING.md).

## Branch dan commit

- main: rilis stabil; dev: integrasi tim.
- Pertahankan branch tugas yang sudah ditentukan pengguna.
- Format branch: `feat/<JIRA-KEY>-<slug>`, `fix/...`, atau `docs/...` (contoh `feat/KSA-10-user-registration`).
  Agent mengikuti format yang sama kecuali pengguna menentukan nama lain.
- Periksa status/diff sebelum mulai dan sebelum commit. Jangan menimpa perubahan
  pengguna atau menyertakannya tanpa hubungan/otorisasi.
- Conventional Commits: feat, fix, docs, style, refactor, test, chore;
  sertakan Jira key bila ada, contoh `feat(auth): [KSA-10] add Better Auth sign-up`.
- Jangan commit/push/merge tanpa permintaan/otorisasi yang mencakupnya.
  Permintaan push mengizinkan commit perubahan terkait dan push normal branch tugas,
  bukan force-push, merge, atau deploy.

## Sebelum publikasi

1. Review diff dan git diff --check.
2. Jalankan pemeriksaan sesuai [panduan testing](AGENT-UNIT-TESTING.md). Perilaku backend/skema
   memerlukan `bun test` di `apps/server` (bila sudah ada test); perubahan frontend memerlukan
   `bun run check`, `bun run lint`, `bun run build` dan browser sesuai dampak.
   Dokumentasi saja cukup pemeriksaan tautan/path/perintah dan konsistensi.
3. Skema Drizzle berubah: pastikan migrasi hasil `drizzle-kit generate` ikut di-commit dan sudah direview.
4. Perbarui kontrak/dokumen yang terdampak; jangan membuat dokumen status terpisah tanpa kebutuhan.
5. Periksa remote dan divergence. Jika push ditolak karena perubahan baru, fetch dan
   integrasikan dengan menjaga pekerjaan pengguna; jangan force-push.
6. Jika PR dibuat, tulis masalah/perilaku akhir, FR terkait, validasi aktual,
   dan keterbatasan. Jika platform menyediakan tool attachment PR, lampirkan PR tersebut.

## CI

Workflow GitHub Actions **belum dibuat** di repo ini. Target CI pada push/PR ke `main` dan `dev`:
`bun install --frozen-lockfile`, lint + `svelte-check` + build web, type check server, dan
`bun test` server dengan service PostgreSQL. Selama CI belum ada, pemeriksaan lokal wajib
dilaporkan di PR.

Setelah CI tersedia, status CI harus diperiksa sebelum mengklaim CI lulus. Push sukses bukan bukti CI hijau.
Sebelum merge, seluruh checks wajib lulus; branch protection aktual perlu diperiksa
di GitHub dan tidak dibuktikan oleh dokumen ini.

## Handoff

Laporkan branch/commit/tautan, perubahan, perintah yang benar-benar dijalankan,
hasil dan pemeriksaan terblokir. Jika belum selesai, sertakan sisa pekerjaan,
keputusan terbuka dan lokasi kode/test agar agent berikut dapat melanjutkan.
