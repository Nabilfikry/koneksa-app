# Perubahan dependensi dan stack

Instalasi/penghapusan/penggantian dependensi memerlukan otorisasi pengguna yang mencakup
perubahan tersebut. Tidak perlu meminta ulang bila sudah diotorisasi secara eksplisit.
Teknologi pada tabel [stack final](CURRENT-STACK.md#1-stack-final-keputusan-tim) sudah
disetujui sebagai pilihan; paket di luar tabel itu wajib dievaluasi dulu.

## Evaluasi sebelum instalasi

1. Periksa kode/helper yang ada, dependensi terpasang, dan kemampuan native
   (Bun, Elysia, SvelteKit/Svelte 5, Drizzle, Better Auth, shadcn-svelte).
2. Jelaskan kebutuhan nyata, alternatif, kompatibilitas dengan Bun, Svelte 5 (runes),
   SvelteKit, Tailwind v4 dan TypeScript, serta lisensi, pemeliharaan, keamanan dan dampak bundle.
3. Catat keputusan pada tugas/PR. Perubahan stack signifikan memakai RFC ringkas
   pada tugas/PR atau dokumen tech-stack yang diminta; jangan membuat dokumen tambahan
   untuk setiap utilitas kecil.
4. Jika belum diotorisasi, siapkan usulan konkret lalu minta persetujuan sebelum
   menjalankan installer. CLI komponen (`bunx shadcn-svelte@latest add ...`) dapat mengubah
   `package.json` dan termasuk aturan ini.
5. Setelah disetujui: pasang di workspace yang tepat (`bun add <pkg> --cwd apps/web` atau
   `--cwd apps/server`), periksa `package.json` dan `bun.lock`, lalu jalankan pengujian
   integrasi yang bermakna.
6. Perbarui [CURRENT-STACK.md](CURRENT-STACK.md) untuk integrasi yang berubah.
   Bedakan terpasang, aktif, dan belum terintegrasi.

## Catatan keputusan

Gunakan format secukupnya pada tugas/PR:
- Kebutuhan dan FR terkait.
- Paket/versi target serta alternatif yang sudah dievaluasi.
- Dampak runtime, lisensi, keamanan, bundle dan alasan pilihan.
- Otorisasi yang sudah diberikan atau keputusan yang masih diperlukan.
- Pengujian dan hasil aktual; laporkan pemeriksaan yang tidak dapat dijalankan.

Target runtime dan versi aktif mengikuti manifest/lockfile, bukan angka pada template.
Jangan memakai `@latest` tanpa memeriksa kompatibilitas konfigurasi.
Jangan menganggap paket React/Vue (mis. shadcn/ui, shadcn-vue, Recharts) cocok dengan Svelte
hanya karena sama-sama memakai Tailwind; gunakan padanan Svelte (shadcn-svelte, LayerChart).
ECharts dan GSAP bersifat opsional: pasang hanya bila LayerChart / Svelte Transitions
terbukti tidak memadai untuk kebutuhan tertentu.
