# Laporan Optimasi Navigasi & Data Fetching

Tanggal: 1 Desember 2026 · Branch: `feat/perf-navigasi-cache`

> Laporan ini mencatat keadaan pada tanggal di atas. Yang berubah sesudahnya:
> - Cache agregat monitoring kini 10 detik (bukan 30) dan dikosongkan saat ada peristiwa domain.
> - `usePrefetchDetail` dipecah menjadi `usePrefetchPartnership` dan `usePrefetchProposal` di `modules/<fitur>/queries.ts`; `intentProps` tetap di `lib/query-cache.ts`.
> - Prefetch Pemda juga mengambil daftar pelaku usaha. Notifikasi baru, yang dicek tiap 15 detik, ikut menyegarkan data proposal, kemitraan, dan monitoring.
> - Halaman direktori dan detail UMKM di dalam area login tetap memuat data di server (filter di URL).
> - Masalah CRLF di Windows diatasi lewat `.gitattributes`.

## 1. Masalah

Perpindahan antar halaman di area login (`/app`, `/pemda`) terasa berat: setelah link diklik,
layar diam beberapa saat sebelum halaman baru muncul, lalu data dimuat lagi dari awal.

## 2. Hasil audit (sebelum perubahan)

Query database **bukan** penyebab utama. Query sudah memakai indeks, tidak ada N+1, dan banyak
yang sudah paralel. Penyebabnya ada di alur navigasi:

| # | Temuan | Dampak |
|---|---|---|
| 1 | Tidak ada satu pun `loading.tsx`; layout `force-dynamic` dan hampir setiap `page.tsx` memanggil `getMe()` / `requireOrgType()` di server | Setiap klik menunggu server selesai sebelum UI berubah. Prefetch `<Link>` tidak efektif. |
| 2 | Waterfall berurutan: RSC (`auth.me` → baca sesi DB → baca organisasi DB) → hydrate → `useQuery` → proxy `/trpc` → baca sesi DB lagi → organisasi → query → `decorate()` (2 query berurutan) | 6–8 round-trip DB berurutan per pindah halaman |
| 3 | Better Auth membaca tabel `sessions`+`users` pada **setiap** request (cookie cache mati) | +1 round-trip DB per request |
| 4 | `router.refresh()` setelah mutasi | Seluruh tree server dirender ulang, termasuk `auth.me` |
| 5 | `staleTime` 30 detik dan cache halaman cepat dibuang | Kembali ke halaman = skeleton + fetch ulang |
| 6 | Lingkungan: Neon (Singapura) ~40–70 ms per query, cold start ~1,7 detik; `localhost` di Windows +~200 ms pada koneksi baru (IPv6 `::1` dicoba dulu) | Memperbesar semua angka di atas |

## 3. Yang diterapkan

### Frontend (`apps/web`)

1. **`loading.tsx` di setiap segment** (`/app`, `/pemda`, dan sub-rutenya) memakai komponen
   `PageSkeleton` yang bentuknya mengikuti layout asli. Saat link diklik, skeleton langsung tampil.
2. **`MeProvider` + `useMe()` / `useMyOrg()`** (`src/lib/me.tsx`). Sesi dicek sekali di layout,
   lalu disimpan di cache TanStack Query (`initialData`). Semua `page.tsx` tidak lagi memanggil
   backend. Akibatnya, navigasi antarhalaman tidak memicu `auth.me` di server.
3. **Halaman menjadi shell client.** Profil (`ProfileView`) dan detail proposal (`ProposalDetail`)
   dipindahkan dari server component ke client agar memakai cache yang sama.
   `requireOrgType` (server) diganti `<OrgTypeGate>` (client). RBAC tetap ditegakkan tRPC.
4. **Konfigurasi cache TanStack Query**: `staleTime` 60 detik, `gcTime` 30 menit.
   Stale-while-revalidate: data lama langsung tampil sambil diperbarui di belakang.
5. **Prefetch bertahap setelah login** (`useBackgroundPrefetch` di `AppShell`). 800 ms setelah
   shell tampil, daftar inti diambil di background dalam **satu request batch**:
   - UMKM/Mitra: kemitraan, proposal, profil organisasi.
   - Khusus UMKM: kebutuhan, produk.
   - Pemda: ringkasan monitoring, daftar kemitraan.
6. **Prefetch berdasarkan niat** (`intentProps` + `usePrefetchDetail`, `src/lib/query-cache.ts`).
   Hover/fokus/sentuh pada link kemitraan atau proposal langsung mengambil detailnya.
7. **Placeholder dari cache daftar.** Detail kemitraan langsung menampilkan judul, status, dan
   tahapan dari cache daftar/dashboard, sementara kesepakatan/progres masih dimuat. Panel aksi
   sengaja menunggu data lengkap agar tombol selalu akurat. Detail proposal memakai
   `placeholderData` dari daftar proposal.
8. **Optimistic UI + Urungkan** untuk aksi sederhana, dengan rollback otomatis bila server menolak:
   - Tutup/buka kebutuhan (toast "Urungkan").
   - Arsip/aktifkan produk (toast "Urungkan"; dialog konfirmasi tetap ada).
   - Tarik proposal.

   Transisi kemitraan (setujui, konfirmasi selesai, batal) **tetap pesimistis** karena divalidasi
   state machine dan butuh persetujuan dua pihak.
9. **`router.refresh()` dihapus** dari mutasi proposal, publikasi profil, simpan profil, dan ganti
   nama. Sebagai gantinya: invalidasi query terarah. `router.refresh()` hanya tersisa saat
   login/logout dan pindah dari onboarding ke `/app`.
10. **Keamanan cache lintas akun.** `queryClient.clear()` dipanggil saat login, registrasi, dan
    logout, sehingga data akun sebelumnya tidak pernah tampil di akun lain.
11. **`BACKEND_INTERNAL_URL=http://127.0.0.1:4000`** di `.env.example` untuk menghindari
    penalti IPv6 di Windows.

### Backend (`apps/server`)

1. **Better Auth `session.cookieCache`** (5 menit). Data sesi ditandatangani di cookie, jadi
   request tRPC tidak membaca tabel `sessions`/`users`.
2. **Paralelisasi query.**
   - `decorate()` kemitraan: ringkasan organisasi dan progres terakhir dijalankan paralel.
   - `getDetail()`: `decorate` ikut paralel dengan 5 query lain.
   - `orgDashboard()`: persetujuan diambil paralel dengan daftar (join ke `partnerships`).
   - `proposal.get()`: decorate paralel dengan pencarian kemitraan.
3. **Cache agregat in-memory** (`shared/ttl-cache.ts`, TTL 30 detik) untuk `monitoring.summary`
   dan `monitoring.publicStats`. Request bersamaan berbagi satu promise; hasil error tidak
   di-cache.
4. **Middleware timing tRPC.** Procedure yang lebih lambat dari `TRPC_SLOW_MS` (default 300 ms)
   dicatat ke log: `[trpc] lambat: query partnership.dashboard 812ms`.

## 4. Hasil pengukuran

Diukur di browser terhadap **dev server** (`next dev`, backend lokal, DB Neon Singapura) dengan
akun demo seed. Mode dev lebih lambat dari production, jadi angka absolut di production lebih kecil.

| Skenario | Sebelum | Sesudah |
|---|---|---|
| Panggilan tRPC saat pindah menu (Dashboard, Kemitraan, Proposal, Kebutuhan, Produk, Profil) | 1–3 per halaman + `auth.me` di server | **0** (semua dari cache) |
| Waktu konten tampil saat pindah menu (rute sudah terkompilasi) | layar diam sampai server + DB selesai | **150–400 ms**, skeleton muncul ~100 ms |
| Prefetch setelah login | – | 5 query dalam **1** request batch |
| Detail kemitraan, belum di-cache | skeleton penuh sampai data lengkap | header + tahapan dari cache **~220 ms**, lengkap ~700 ms |
| Detail kemitraan setelah hover (prefetch) | – | lengkap **~270 ms**, 0 request saat klik |
| Tutup kebutuhan (optimistic) | menunggu respons server | UI berubah dalam **46 ms** |
| `auth.me` per request | baca sesi DB + organisasi | sesi dari cookie; ~sama dengan 1 query |

Pemeriksaan fungsional yang dilakukan:
- Login UMKM → Mitra → Pemda bergantian. Data akun sebelumnya tidak muncul.
- Mitra membuka `/app/produk` → dialihkan ke `/app`.
- "Urungkan" pada toast mengembalikan status kebutuhan.
- Detail Pemda tetap dalam mode read-only.

`bun run check`, `bun run test` (22 test lulus), ESLint, dan `next build` lulus.
`prettier --check` lulus dengan `--end-of-line auto`. Di checkout Windows dengan
`core.autocrlf=true`, `bun run lint` melaporkan CRLF pada file yang tidak diubah. Kondisi ini
sudah ada sebelumnya dan tidak muncul di CI Linux.

## 5. Trade-off & keputusan terbuka

- **Cookie cache sesi 5 menit**: perubahan role/status akun (mis. akun dinonaktifkan admin)
  baru berlaku paling lambat 5 menit kemudian di request yang memakai cookie lama. Logout dan
  reset password tetap langsung berlaku.
- **Agregat monitoring bisa tertinggal ≤ 30 detik** di dashboard Pemda dan statistik landing.
- **Data antar-pihak bisa tertinggal ≤ 60 detik** sebelum diperbarui otomatis (stale-while-
  revalidate, refetch saat tab kembali fokus). Mutasi milik sendiri langsung diinvalidasi.
- Tidak menambah library baru. Persist cache ke IndexedDB dan sinkronisasi local-first tidak
  diterapkan: manfaatnya kecil untuk skala ini dan butuh library di luar whitelist.

## 6. Rekomendasi infrastruktur (di luar kode)

- Deploy server NestJS **satu region dengan Neon** (`ap-southeast-1`). Latensi per query adalah
  faktor terbesar yang tersisa.
- Matikan *scale-to-zero* Neon menjelang demo, atau kirim ping pemanasan. Cold start ~1,7 detik.
- Ukur performa dari `next build && next start`, bukan `next dev`.
