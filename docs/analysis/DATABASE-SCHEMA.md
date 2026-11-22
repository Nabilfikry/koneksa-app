# Acuan Skema Database Koneksa

Sumber rancangan tunggal adalah [RANCANGAN_ERD_KONEKSA.md](RANCANGAN_ERD_KONEKSA.md) yang mencakup **32 Kelompok Fitur (FR-01–FR-32 / 64 FR)** sesuai Proposal PPL terbaru (revisi 13 November 2026). Dokumen ini merupakan pengarah teknis (PostgreSQL + Drizzle ORM) dan tidak mendefinisikan ERD atau status alternatif.

## 1. Prinsip Pemeriksaan Skema & Migrasi

1. Baca bagian ERD sesuai FR, lalu periksa skema Drizzle aktual di `apps/server/src/db/schema/` dan migrasi SQL hasil `drizzle-kit generate` di `apps/server/drizzle/`.
2. ERD menyatakan target kanonis; skema Drizzle + folder migrasi menyatakan struktur yang sudah dikodekan.
3. Repo baru dimulai tanpa migrasi. Migrasi awal boleh membuat seluruh tabel baseline sekaligus. **Setelah sebuah migrasi masuk ke `dev`, jangan pernah mengedit atau menghapusnya**; perubahan berikutnya wajib berupa migrasi baru yang aditif dan backward-compatible.
4. Selalu `drizzle-kit generate` lalu review SQL yang dihasilkan sebelum commit. `drizzle-kit push` hanya untuk eksperimen pada database lokal sekali pakai, bukan untuk database bersama/produksi.

## 2. Konvensi Penamaan Tabel & Kolom Kanonis

- **Nama tabel & kolom database**: `snake_case`, tabel plural. Di TypeScript boleh `camelCase` (gunakan opsi `casing: 'snake_case'` Drizzle atau nama kolom eksplisit).
- **Role Pengguna (`users.role`)**: Nilai `'umkm'`, `'mitra'`, `'pemda'`, dan `'admin'` (Superadmin). Jangan memakai `'partner'` atau `'government'` sebagai nilai.
- **Status Akun (`users.account_status`)**: `'enabled'` dan `'disabled'` (default `'enabled'`), dilengkapi `deleted_at` (*soft delete*) dan `must_change_password`.
- **Tabel Autentikasi (dikelola Better Auth)**: `users`, `sessions`, `accounts`, `verifications` (adapter Drizzle dengan `usePlural: true`). Hash password berada di `accounts.password`, bukan di `users`.
- **Tabel Domain Baseline (`FR-01`–`FR-21`)**:
  - Profil & Referensi: `business_categories`, `cooperation_types`, `businesses`, `partner_profiles`, `partner_cooperation_types`.
  - Operasional UMKM: `products`, `product_variants`, `sales`, `sale_items`, `stock_movements`.
  - Kolaborasi & Solusi Digital: `digital_offerings`, `collaboration_proposals`.
  - Program & Verifikasi Pemda: `programs`, `program_applications`, `verification_requests`.
- **Tabel & Kolom Perluasan Proposal 13 Nov (`FR-22`–`FR-32`)**:
  - Audit & Superadmin (`FR-31`–`FR-32`): `audit_logs` (*append-only*, mencatat `actor_id`, `actor_role`, `module`, `action`, `auditable_type`, `auditable_id`, `description`, `metadata`, `ip_address`, `created_at`).
  - Progres & Mediasi Kemitraan (`FR-25`, `FR-28`): `collaboration_updates` dan `mediation_requests`, serta kolom kesepakatan/hasil pada `collaboration_proposals` (`FR-24`, `FR-30`).
  - Publikasi Performa UMKM (`FR-22`): kolom `public_performance_config` pada `businesses`.
  - Undangan VIP & Partisipasi Mitra pada Program (`FR-14`, `FR-26`, `FR-27`): kolom `target_participant` pada `programs` serta `partner_profile_id`, `entry_type`, dan `invited_by` pada `program_applications`.
- **Nama Non-Kanonis yang Tidak Dipakai**: `umkm_profiles`, `transactions`, `transaction_items`, `collaboration_requests`, `collaborations` (terpisah dari proposal), `collaboration_results` (terpisah), `business_needs` (tabel terpisah), atau `program_invitations` (tabel terpisah) telah dikonsolidasikan ke struktur kanonis di atas.

Untuk tata cara membuat skema dan migrasi, ikuti [panduan pengembangan fitur](../guidelines/FEATURE-DEVELOPMENT-GUIDE.md).

## 3. Kontrak Fitur yang Sudah Disepakati

> Kontrak di bawah ini berasal dari implementasi stack sebelumnya dan tetap berlaku sebagai **aturan bisnis**. Di repo baru, endpoint/service tersebut **belum diimplementasikan**; nama endpoint mengikuti [kontrak API](API-SPECIFICATION-GUIDE.md).

### 3.1 Profil Usaha (`FR-04.1`, `KSA-15`)

- `GET /api/v1/umkm/business-profile` mengembalikan profil milik akun UMKM yang login, daftar kategori, dan `identityLocked`. Identitas terkunci jika profil pernah memiliki pengajuan verifikasi berstatus `approved`.
- `PUT /api/v1/umkm/business-profile` membuat atau memperbarui satu profil milik akun dalam satu transaksi dengan penguncian baris. Payload hanya nama, kategori, deskripsi, alamat, kecamatan, kelurahan, dan telepon usaha.
- UI mengunci nama, kategori, dan alamat sesuai `identityLocked`; pemeriksaan server tetap berlaku. Pengaturan publikasi/kebutuhan usaha berada pada FR terpisah.

### 3.2 Katalog dan Arsip Produk (`FR-05.1`, `FR-05.2`, `KSA-19`)

- `GET /api/v1/umkm/products` menampilkan produk milik akun UMKM, dengan pencarian nama (`search`, maksimal 150 karakter), filter `status=active|archived|all` (default `active`), dan paginasi 12 produk. Ringkasan jumlah selalu mencakup katalog milik sendiri, terlepas dari filter.
- `POST /api/v1/umkm/products` dan `PUT /api/v1/umkm/products/:id` menerima `name` (maks. 150), `description` (opsional, maks. 10.000), `unit` (maks. 50), serta 1–50 `variants`. Setiap varian memiliki `variant_key`, `selling_price` (≥ 0, `NUMERIC(15,2)`), `low_stock_threshold` (integer 0–2.147.483.647), dan opsional `sku`, `size`, `color`. Gunakan `default` untuk produk tanpa varian ukuran/warna.
- `business_id` ditentukan dari akun login, bukan dari payload. Harga memakai `product_variants.selling_price`; tidak ada kolom `umkm_id`, `products.price`, atau `is_active`.
- Akses hanya untuk UMKM aktif, email terverifikasi, dan tidak wajib ganti password. Produk akun lain → `404`. Akun tanpa profil usaha dapat membaca keadaan kosong, tetapi tidak dapat membuat produk.
- Penyimpanan produk + varian atomik (`db.transaction`). Pembaruan mengunci produk lalu varian (`.for('update')`), mempertahankan ID varian dan saldo stok. Nama varian tersimpan tidak dapat diganti; varian baru boleh ditambah, varian lama tidak dihapus lewat form. Stok varian baru selalu nol; barang masuk dicatat lewat restock.
- `POST /api/v1/umkm/products/:id/archive` mengisi `products.archived_at` secara idempoten di bawah penguncian produk. Produk arsip tidak dapat diedit atau direstock. Tidak ada penghapusan produk/varian, mutasi saldo, atau perubahan snapshot `sale_items` dan ledger `stock_movements`.
- Pemilihan varian untuk transaksi baru wajib menolak produk/varian arsip dan kepemilikan lain, lalu memeriksa ulang status di dalam transaksi dengan urutan lock produk → varian.

### 3.3 Restock (`FR-06.1`, `KSA-20`)

- `GET /api/v1/umkm/inventory` menampilkan stok varian aktif dan riwayat perubahan stok milik akun UMKM. Daftar stok dan riwayat dipaginasi terpisah (`stockPage`, `historyPage`); riwayat produk/varian arsip tetap tersedia.
- `POST /api/v1/umkm/inventory/:variantId/restocks` menerima `quantity` (bilangan bulat positif) dan `notes` (opsional, maks. 2.000 karakter). Role UMKM aktif dan kepemilikan diperiksa di server; produk/varian arsip tidak menerima restock.
- Service mengunci produk lalu varian dengan `SELECT ... FOR UPDATE` di dalam `db.transaction`. Penambahan saldo dan pembuatan ledger `type = 'restock'` dilakukan atomik; `performed_by`, `product_variant_id`, dan `quantity_delta` ditentukan server. Kegagalan membatalkan seluruh perubahan.
- Saldo akhir dibatasi maksimal `2.147.483.647` (kolom `INTEGER`). Perilaku penguncian diverifikasi pada PostgreSQL test terisolasi.
