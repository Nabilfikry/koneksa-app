# KONEKSA Core — Lingkup MVP yang Diimplementasikan

Dokumen ini menyelaraskan **FR kasar dokumen "KONEKSA Core — Konsep Fitur dan Teknologi"** dengan
**spreadsheet FR tim (64 FR, F01–F32)** dan menyatakan apa yang **sudah dikodekan** di repo ini.
PRD lengkap tetap di [PRD-KONEKSA-PLATFORM.md](PRD-KONEKSA-PLATFORM.md); dokumen ini adalah
acuan prioritas build penyisihan.

> Positioning: KONEKSA mencatat **siklus hidup kemitraan** UMKM ↔ Mitra Industri — kebutuhan,
> proposal, kesepakatan yang disetujui dua pihak, progres, hasil — yang dipantau Pemerintah Daerah.
> *"Yang lain berhenti di pendataan atau pertemuan. KONEKSA mencatat kemitraan sampai hasilnya."*

## 1. Keputusan yang mengikat build ini

| Topik | Keputusan | Sumber |
|---|---|---|
| Stack | Tetap monorepo **NestJS + Fastify** (`apps/server`) + **Next.js 16** (`apps/web`), tRPC, Drizzle, Better Auth, Neon PostgreSQL | Keputusan PM 28 Nov 2026 |
| Cakupan | Kelompok FR **Wajib** dokumen Core, dengan kriteria penerimaan diambil dari spreadsheet FR | Keputusan PM |
| Email | Verifikasi email & reset password dibangun lengkap; dikirim lewat **Gmail SMTP + App Password** (`MAIL_TRANSPORT=smtp`). Mode dev (`MAIL_TRANSPORT=log`): tautan ditulis ke log server + outbox dev di `/verifikasi-email` | Keputusan PM |
| Status kemitraan | `drafting → awaiting_approval → ongoing → completion_requested → completed`, plus `cancelled`. **`ongoing`** dipakai (istilah FR-17.2), setara `active` di dokumen Core | FR-17.2 + Core |
| Acuan desain | MaterialM (https://materialm-react-tailwind-main.netlify.app/) diterjemahkan ke token KONEKSA | Keputusan PM |

## 2. Pemetaan FR → status implementasi

Legenda: **✔** selesai · **◐** sebagian (lihat catatan) · **—** ditunda (sesuai prioritas Core).

### Wajib (dibangun)

| FR | Nama | Status | Catatan implementasi |
|---|---|---|---|
| FR-01.1 | Registrasi, login, verifikasi email | ✔ | Registrasi publik hanya `umkm`/`mitra` (hook server). Token verifikasi 24 jam, kirim ulang dibatasi 3/menit. Login diizinkan sebelum verifikasi; **publikasi profil & proposal mensyaratkan email terverifikasi**. |
| FR-01.2 | Logout & sesi multi-device | ✔ | Sesi independen per perangkat; halaman Pengaturan Akun menampilkan & mencabut sesi. Akun `disabled`/soft-delete ditolak di server (berlaku paling lambat 5 menit karena cache cookie sesi). |
| FR-02.1 | Profil akun | ✔ | Ubah nama; hook `user.update.before` membuang `role`, `accountStatus`, `email`, dsb. |
| FR-02.2 | Ganti & pulihkan password | ✔ | Ganti password butuh password lama + cabut sesi lain; reset 1 jam, sekali pakai, mencabut semua sesi. |
| FR-04.1 | Profil usaha UMKM | ✔ | Satu akun satu organisasi (`organizations.owner_user_id` unique). Halaman `/onboarding` wajib sebelum fitur lain. |
| FR-04.2 | Kebutuhan & publikasi profil | ✔ | Draft ↔ published oleh pemilik; syarat: email terverifikasi, deskripsi ≥ 20 karakter, dan khusus UMKM ≥ 1 produk aktif. Kontak & alamat tidak pernah tampil publik. |
| FR-05.1 / 05.2 | Produk (versi ringan) | ◐ | Nama, harga, satuan, deskripsi, foto (unggah atau URL `https`), data niaga opsional (minimal order, harga grosir, netto, masa simpan, lead time), arsip/aktifkan. **Varian, stok, dan transaksi ditunda** (POS bukan pembeda). |
| FR-10.1 / 10.2 | Direktori publik + cari/filter | ✔ | Hanya `published` + akun pemilik aktif. Filter nama, kategori, kota, jenis kebutuhan, terverifikasi. Filter di URL (SSR). |
| FR-11.1 / 11.2 | Detail profil publik UMKM | ✔ | Kolom publik eksplisit; badge verifikasi administratif; tombol "Kirim proposal" untuk Mitra terpublikasi di `/app/cari/[slug]`; halaman publik mengantar Mitra ke sana. |
| FR-12.1 / 12.2 | Proposal dua arah | ✔ | Pasangan wajib UMKM↔Mitra, keduanya terpublikasi; rincian opsional (wilayah, volume, skema harga, durasi, target mulai). Satu `pending` per pasangan+kebutuhan (unique index parsial). Hanya penerima merespons; pengirim bisa menarik. Accept membuat kemitraan `drafting` **dalam transaksi yang sama**. |
| FR-16.1 / 16.2 | Profil Mitra + jenis dukungan | ✔ | `partner_kind` + `support_types[]`; UMKM mencari Mitra berdasarkan dukungan di `/app/mitra`. |
| FR-17.1 / 17.2 | Riwayat & status kemitraan dua pihak | ✔ | State machine tertulis (`partnership.state.ts`), `SELECT … FOR UPDATE`, audit dalam transaksi. |
| FR-23.1 / 23.2 | Publikasi kebutuhan + cari peluang | ✔ | Jenis dari daftar tetap (`distribusi`, `reseller`, `private_label`, `pendanaan`, `pendampingan`, `lainnya`); rincian opsional volume, wilayah, anggaran, tenggat. |
| FR-24.1 / 24.2 | Kesepakatan & persetujuan | ✔ | Kesepakatan **berversi**; mengajukan versi = menyetujuinya; versi baru membatalkan persetujuan lama. `ongoing` hanya jika dua organisasi menyetujui versi terkini. |
| FR-25.1 / 25.2 | Progres & riwayat | ✔ | Judul, keterangan, persen; hanya saat `ongoing`; memperbarui `last_activity_at`. Pemda melihat read-only. Lampiran ditunda. |
| FR-30.1 | Pencatatan hasil | ✔ | Ringkasan, realisasi, nilai deklaratif; peminta tidak bisa mengonfirmasi sendiri; pihak lain bisa menolak (kembali `ongoing`). |
| FR-19.1 / 19.2 | Dashboard Pemda | ✔ | UMKM per kategori & verifikasi, proposal per status, kemitraan per status/jenis, tren 6 bulan, **kemitraan macet > 14 hari**. Tanpa isi proposal. |
| FR-29.1 / 29.2 | Daftar & detail monitoring | ✔ | Filter pihak, jenis, status, periode, macet. Detail read-only di area `/pemda` terpisah. |
| FR-32.1 | Audit trail otomatis | ◐ | `audit_logs` append-only ditulis untuk status akun, profil, publikasi, verifikasi, proposal, seluruh status kemitraan, dan pengingat Pemda. Produk dan kebutuhan tidak diaudit. UI penelusuran (FR-32.2) ditunda. |
| F21 | Verifikasi administratif (versi ringan) | ◐ | Pemda/Admin memverifikasi atau mencabut verifikasi profil terpublikasi di `/pemda/pelaku-usaha/[id]` (`monitoring.setVerified`); tercatat di audit dan diberitahukan ke pemilik. Alur pengajuan oleh UMKM belum ada. |
| — | Integrasi lintas role | ✔ | Tabel `notifications` (modul `notification`): setiap peristiwa domain memberi tahu pihak terkait dalam transaksi yang sama. Akun baru, onboarding, publikasi, dan tonggak kemitraan memberi tahu Pemda/Admin; proposal, kesepakatan, progres, penyelesaian, verifikasi, dan pengingat memberi tahu UMKM/Mitra. Lonceng di semua area. |
| FR-29 (perluasan) | Monitoring pelaku usaha | ✔ | `/pemda/pelaku-usaha`: semua akun UMKM/Mitra sejak registrasi (tahap: baru mendaftar → profil draf → terpublikasi → terverifikasi), corong pendaftaran & pendaftar terbaru di dashboard. Pengingat Pemda ke kedua pihak kemitraan (maks. 1/24 jam, tidak mengubah status). Admin dapat menonaktifkan/mengaktifkan akun UMKM/Mitra. |

### Ditunda (sesuai tabel prioritas Core)

| FR | Alasan |
|---|---|
| F06–F09 (stok, kasir, dashboard omzet, laporan/CSV) | Paling mahal dibangun benar (transaksi atomik) dan tidak menguatkan pembeda. |
| F13–F15, F26–F27 (program, pendaftaran, kuota, VIP) | "Kalau sempat"; ERD kuota atomik sudah tersedia di ERD kanonis. |
| F21 (pengajuan verifikasi oleh UMKM) | Keputusan verifikasi oleh Pemda sudah ada; formulir pengajuan & dokumen pendukung belum. |
| F22 (indikator performa publik) | Butuh data penjualan (F07) terlebih dulu. |
| F18, F28 (solusi digital, mediasi) | Fitur turunan. |
| F03, F31 (manajemen user, superadmin) | Baru sebagian: Admin dapat menonaktifkan/mengaktifkan akun UMKM/Mitra. Pembuatan akun Pemda dan wajib ganti password belum ada; untuk demo cukup akun seed. |
| F20, FR-32.2 (CSV Pemda, UI audit) | Tidak menguatkan pembeda untuk demo. |

## 3. Aturan bisnis kemitraan (ringkas)

```text
proposal.pending ──accept──▶ partnership.drafting
                 ├─reject / withdraw─▶ (berhenti)
drafting ──proposeAgreement(v1)──▶ awaiting_approval ──revisi(vN+1)──▶ awaiting_approval
awaiting_approval ──approve kedua pihak (versi terkini)──▶ ongoing
drafting | awaiting_approval ──cancel(alasan)──▶ cancelled
ongoing ──requestCompletion(hasil)──▶ completion_requested
completion_requested ──approveCompletion (pihak lain)──▶ completed
completion_requested ──rejectCompletion (pihak lain, alasan)──▶ ongoing
```

Perpindahan yang tidak tergambar ditolak (`CONFLICT`). Diuji di
`apps/server/test/partnership-state.test.ts` (unit) dan `apps/server/test/auth-rbac.test.ts`
(integrasi PostgreSQL, seluruh siklus).

## 4. Peta halaman

| Route | Role | Isi |
|---|---|---|
| `/` | Publik | Landing + statistik dari data |
| `/umkm`, `/umkm/[slug]` | Publik | Direktori & detail UMKM |
| `/login`, `/register`, `/lupa-password`, `/reset-password`, `/verifikasi-email` | Publik / login | Autentikasi |
| `/onboarding` | UMKM, Mitra | Wajib isi profil organisasi |
| `/app` | UMKM, Mitra | Dashboard + tugas yang menunggu persetujuan |
| `/app/profil`, `/app/akun` | UMKM, Mitra | Profil organisasi + publikasi; akun & sesi |
| `/app/produk`, `/app/kebutuhan`, `/app/mitra` | UMKM | Produk, kebutuhan, cari Mitra |
| `/app/cari`, `/app/cari/[slug]` | Mitra | Cari UMKM berdasarkan kebutuhan; detail UMKM & kirim proposal di dalam panel |
| `/app/proposal`, `/app/proposal/[id]` | UMKM, Mitra | Kotak masuk/keluar & detail |
| `/app/kemitraan`, `/app/kemitraan/[id]` | UMKM, Mitra | Tab Kesepakatan, Progres, Hasil, Riwayat |
| `/pemda`, `/pemda/kemitraan`, `/pemda/kemitraan/[id]`, `/pemda/akun` | Pemda, Admin | Monitoring; kemitraan read-only + kirim pengingat |
| `/pemda/direktori`, `/pemda/direktori/[slug]` | Pemda, Admin | Direktori & detail UMKM terpublikasi di dalam area Pemda (read-only) |
| `/pemda/pelaku-usaha`, `/pemda/pelaku-usaha/[id]` | Pemda, Admin | Semua akun UMKM/Mitra sejak registrasi, verifikasi; Admin: nonaktifkan akun |
