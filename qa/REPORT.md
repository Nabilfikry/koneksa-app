# Laporan QA Koneksa — 2026-12-10

Branch: `qa/2026-12-09` · Mode: `fix+ux` · DB: Neon dev (sesuai `apps/server/.env`, atas izin pengguna)

## Ringkasan
- **Tidak ada bug otorisasi atau konektivitas yang ditemukan.** Tidak ada kode aplikasi yang diubah karena tidak ada bug terkonfirmasi.
- Ditambahkan suite `apps/server/test/qa-rbac.test.ts` (11 test, non-destruktif, dilewati kecuali `QA_RBAC=1`; jalankan dengan `bun run test:qa` di `apps/server`).

## Baseline (sebelum perubahan)
| Pemeriksaan | Hasil |
|---|---|
| `tsc --noEmit` server & web | Lulus |
| `prettier --check` + `eslint` server & web | Lulus |
| Test server (`bun run test`) | 30 lulus, 1 gagal pada percobaan pertama (`app.test.ts`, timeout hook 5 dtk saat koneksi dingin ke Neon). Diulang 2×: 8/8 lulus → **flaky akibat cold start Neon**, bukan bug aplikasi |
| Test web | 2 lulus |
| `auth-rbac.test.ts` (integrasi penuh) | **Dilewati by design** pada Neon: suite ini menjalankan `DROP SCHEMA public CASCADE` dan hanya berjalan di Postgres lokal. Tidak dijalankan agar database Neon tidak terhapus |

## Cakupan (peran × lapisan)
| Area | Tamu | UMKM | Mitra | Pemda | Admin |
|---|---|---|---|---|---|
| Semua procedure terlindungi → `UNAUTHORIZED` | ✅ | | | | |
| Vertikal (API langsung) | | ✅ monitoring ditolak | ✅ fitur UMKM + monitoring ditolak | ✅ fitur org + aksi admin ditolak | ✅ monitoring boleh |
| IDOR (2 UMKM, 2 Mitra; kemitraan, proposal, notifikasi, outbox) | | ✅ | ✅ | | |
| Mass assignment (`update-user` role, sign-up role admin/pemda) | | ✅ | | | |
| Validasi input (UUID salah, string SQLi-like) → `BAD_REQUEST`/`NOT_FOUND`, bukan 500 | | ✅ | | ✅ | |
| Konektivitas lintas peran: kirim proposal → inbox + badge + notifikasi penerima → tolak → status terlihat pengirim; duplikat & aksi ulang → `CONFLICT` | | ✅ | ✅ | ✅ (tidak bisa membaca) | |
| Browser: login, semua halaman menu, redirect rute terlarang (`/pemda` oleh UMKM → `/app`) | ✅ | ✅ | ✅ | ✅ | tidak |
| Responsif 360px: overflow horizontal & nama aksesibel (beranda, direktori, Pemda) | ✅ | | | ✅ | |

## Temuan
Tidak ada temuan berstatus Terbuka. Kandidat yang diselidiki dan **dibatalkan** (bukan bug):
1. *Detail kemitraan ID tak dikenal tampil kosong* — hanya terbaca saat masih loading; setelah selesai tampil "Kemitraan tidak ditemukan".
2. *Dropdown filter Pemda tampak kosong* — hanya sesaat sebelum hidrasi; teks "Semua status/jenis" terisi.
3. *Peringatan hydration mismatch di dashboard (angka "–" vs data)* — terlihat di log konsol saat navigasi lewat tool browser, **tidak muncul pada reload penuh**. Belum terbukti nyata; lihat Perlu keputusan.

## Perlu keputusan
- **Cookie cache sesi 5 menit** (`auth.service.ts`): role yang diturunkan atau akun yang dinonaktifkan admin baru berlaku maksimal 5 menit kemudian. Sudah didokumentasikan di kode; apakah batas ini dapat diterima?
- **Hydration mismatch** dashboard (dugaan, dev-only). Jika muncul di build produksi, pertimbangkan merender placeholder yang sama di server dan klien.

## Tidak diuji dan alasannya
- Siklus kemitraan penuh (kesepakatan versi, progres, penyelesaian) dan admin menonaktifkan akun: ditulis di `auth-rbac.test.ts` tetapi hanya aman dijalankan di Postgres lokal (Docker Desktop tidak mau menyala pada sesi ini). Perlu dijalankan di CI.
- Unggah gambar (S3), email verifikasi/reset password (transport `log`), sesi kedaluwarsa, dan realtime (tidak ada).
- Peran Admin di browser, audit axe penuh, keyboard-only, tablet 768px, dan seluruh halaman UMKM/Mitra pada 360px.
- Uji beban dan brute force sengaja tidak dilakukan (di luar lingkup).

## Catatan data
Test membuat ±1 proposal berstatus *ditolak* per run (judul `QA konektivitas …`) antara akun seed `batik.cahaya` → `priangan`. Sesi login yang menumpuk dari test sudah dicabut.
