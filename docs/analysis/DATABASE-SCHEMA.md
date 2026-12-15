# Acuan Skema Database KONEKSA

Target kanonis jangka panjang tetap [RANCANGAN_ERD_KONEKSA.md](RANCANGAN_ERD_KONEKSA.md) (64 FR).
Dokumen ini mencatat **skema yang sudah dikodekan** untuk MVP KONEKSA Core
([lingkup](../PRD/KONEKSA-CORE-MVP.md)) dan perbedaannya dengan ERD.

## 1. Prinsip skema & migrasi

1. Skema Drizzle: `apps/server/src/db/schema/*.ts`. Migrasi SQL: `apps/server/drizzle/` (dibuat `bun run db:generate`, ditinjau sebelum commit).
2. **Migrasi yang sudah masuk `dev`/`main` tidak diedit**; perubahan berikutnya berupa migrasi baru yang aditif.
3. `bun run db:migrate` menerapkan migrasi ke `DATABASE_URL` (Neon memakai koneksi langsung/unpooled). `drizzle-kit push` hanya untuk database lokal sekali pakai.
4. `bun run db:seed` mengisi data demo **hanya jika tabel `users` kosong**; tidak pernah menghapus data.
5. Nama tabel/kolom `snake_case`, tabel plural; TypeScript `camelCase`.

## 2. Tabel aktif dan pemiliknya

| Tabel | Modul pemilik | Kolom penting | Constraint / indeks |
|---|---|---|---|
| `users`, `sessions`, `accounts`, `verifications` | account (ditulis juga oleh Better Auth) | `users.role` (`umkm`/`mitra`/`pemda`/`admin`), `account_status`, `deleted_at`, `must_change_password` | adapter Drizzle `usePlural: true`; hash password di `accounts.password` |
| `organizations` | organization | `type` (`umkm`/`mitra`), `name`, `slug`, `category`, `city`, `address`, `description`, `logo_url`, `contact_phone`, `partner_kind`, `support_types text[]`, `support_offered`, `production_capacity`, `founded_year`, `status` (`draft`/`published`), `verified_at` | `owner_user_id` **unique** (satu akun satu organisasi), `slug` unique, indeks `(type,status)` dan `category` |
| `products` | organization | `name`, `price_idr` integer, `unit`, `description`, `image_url`, `min_order_qty`, `wholesale_price_idr`, `net_content`, `shelf_life`, `lead_time_days`, `archived_at` | FK organisasi, cascade; indeks `org_id`. Harga ≥ 0 dan grosir ≤ eceran divalidasi Zod, bukan `CHECK` |
| `business_needs` | organization | `type` (jenis kerja sama), `title`, `description`, `volume`, `region`, `budget`, `deadline`, `status` (`open`/`closed`) | indeks `(type,status)` untuk filter direktori dan `org_id` |
| `proposals` | proposal | `sender_org_id`, `receiver_org_id`, `sender_user_id`, `need_id?`, `type`, `title`, `message`, `region`, `volume`, `pricing_terms`, `duration_months`, `target_start`, `status` (`pending`/`accepted`/`rejected`/`withdrawn`), `response_note`, `responded_by/at` | `CHECK sender <> receiver`; **unique parsial** `(sender, receiver, coalesce(need_id))` `WHERE status='pending'` |
| `partnerships` | partnership | `proposal_id` **unique**, `umkm_org_id`, `mitra_org_id`, `status`, `current_version`, `completion_round`, `completion_requested_by`, `last_activity_at`, `started/completed/cancelled_at` | indeks status & per pihak |
| `agreement_versions` | partnership | `version`, `summary`, `scope`, `start_date`, `end_date`, `targets`, `created_by_org_id` | unique `(partnership_id, version)`; versi lama tidak pernah diubah |
| `approvals` | partnership | `subject` (`agreement`/`completion`), `version`, `org_id`, `user_id` | unique `(partnership_id, subject, version, org_id)` |
| `progress_updates` | partnership | `title`, `note`, `progress_pct`, `org_id`, `author_id` | indeks `(partnership_id, created_at)` |
| `partnership_results` | partnership | `summary`, `realization`, `declared_value_idr` (deklaratif) | `partnership_id` unique |
| `audit_logs` | audit | `actor_id`, `actor_role`, `actor_org_id`, `module`, `action`, `entity`, `entity_id`, `meta jsonb` | append-only; ditulis dalam transaksi mutasinya |
| `notifications` | notification | `user_id`, `kind`, `title`, `body`, `link`, `read_at` | satu baris per penerima; indeks `(user_id, created_at)` dan `(user_id, read_at)`; ditulis dalam transaksi peristiwanya |
| `media_files` | media | `owner_user_id`, `mime`, `width`, `height`, `size_bytes`, `sha256`, `storage_key?`, `data bytea?` | isi gambar di object storage (`storage_key`) atau di `data` bila `S3_BUCKET` kosong dan untuk unggahan lama; `CHECK` tepat satu terisi; indeks `(owner_user_id, sha256)` |

## 3. Integritas data

- Setiap perpindahan status kemitraan: `db.transaction` → `SELECT … FOR UPDATE` baris kemitraan → `assertTransition(from, to)` → tulis status/approval → `audit_logs`, semuanya dalam satu transaksi.
- Persetujuan disimpan sebagai baris (bukan boolean), terikat **versi**; kesepakatan sah bila dua organisasi pihak menyetujui `current_version`.
- Penyelesaian: peminta mencatat approval `completion` ronde N; pihak lain mengonfirmasi ronde yang sama.
- Query publik memakai daftar kolom eksplisit (`publicOrgColumns`), bukan `select *`.

## 4. Perbedaan dengan ERD kanonis

| ERD | Implementasi MVP | Alasan |
|---|---|---|
| `businesses` + `partner_profiles` terpisah | Satu tabel `organizations` dengan `type` | Proposal & kemitraan selalu menghubungkan dua organisasi dengan cara yang sama (dokumen Core) |
| `business_categories`, `cooperation_types` (tabel referensi) | Enum teks dari `apps/server/src/shared/domain.ts` | Daftar tetap untuk filter; cukup untuk MVP |
| `product_variants`, `sales`, `sale_items`, `stock_movements` | Belum dibuat | F06–F09 ditunda |
| `verification_requests` | Hanya kolom `organizations.verified_at` yang diisi Pemda/Admin | Alur pengajuan oleh UMKM ditunda |
| `collaboration_proposals` (satu tabel dari proposal sampai hasil) | `proposals`, `partnerships`, `agreement_versions`, `approvals`, `partnership_results` | Persetujuan dua pihak disimpan per versi |
| `collaboration_updates` | `progress_updates` | Nama mengikuti domain kemitraan; lampiran ditunda |
| Login baru menghapus sesi lama (sesi tunggal) | Beberapa sesi per akun, dapat dicabut di Pengaturan Akun | FR-01.2 di [lingkup Core](../PRD/KONEKSA-CORE-MVP.md) |
| `audit_logs.auditable_type/auditable_id`, `description`, `ip_address` | `entity`, `entity_id`, `actor_org_id`, `meta`; tanpa `description` dan `ip_address` | Cukup untuk tab Riwayat |
| — | `notifications`, `media_files` | Tambahan MVP di luar ERD |
| Program, pendaftaran, VIP, mediasi | Belum dibuat | Prioritas "Kalau sempat"/ditunda |
