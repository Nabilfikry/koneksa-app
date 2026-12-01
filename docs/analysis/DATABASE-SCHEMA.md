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
| `users`, `sessions`, `accounts`, `verifications` | auth (Better Auth) | `users.role` (`umkm`/`mitra`/`pemda`/`admin`), `account_status`, `deleted_at`, `must_change_password` | adapter Drizzle `usePlural: true`; hash password di `accounts.password` |
| `organizations` | organization | `type` (`umkm`/`mitra`), `name`, `slug`, `category`, `city`, `description`, `partner_kind`, `support_types text[]`, `production_capacity`, `status` (`draft`/`published`), `verified_at` | `owner_user_id` **unique** (satu akun satu organisasi), `slug` unique, indeks `(type,status)` |
| `products` | organization | `price_idr` integer ≥ 0, `unit`, `image_url`, `archived_at` | FK organisasi, cascade |
| `business_needs` | organization | `type` (jenis kerja sama), `title`, `status` (`open`/`closed`) | indeks `(type,status)` untuk filter direktori |
| `proposals` | proposal | `sender_org_id`, `receiver_org_id`, `need_id?`, `type`, `status` (`pending`/`accepted`/`rejected`/`withdrawn`), `response_note`, `responded_by/at` | `CHECK sender <> receiver`; **unique parsial** `(sender, receiver, coalesce(need_id))` `WHERE status='pending'` |
| `partnerships` | partnership | `proposal_id` **unique**, `umkm_org_id`, `mitra_org_id`, `status`, `current_version`, `completion_round`, `completion_requested_by`, `last_activity_at`, `started/completed/cancelled_at` | indeks status & per pihak |
| `agreement_versions` | partnership | `version`, `summary`, `scope`, `start_date`, `end_date`, `targets`, `created_by_org_id` | unique `(partnership_id, version)`; versi lama tidak pernah diubah |
| `approvals` | partnership | `subject` (`agreement`/`completion`), `version`, `org_id`, `user_id` | unique `(partnership_id, subject, version, org_id)` |
| `progress_updates` | partnership | `title`, `note`, `progress_pct`, `org_id`, `author_id` | indeks `(partnership_id, created_at)` |
| `partnership_results` | partnership | `summary`, `realization`, `declared_value_idr` (deklaratif) | `partnership_id` unique |
| `audit_logs` | audit | `actor_id`, `actor_role`, `actor_org_id`, `module`, `action`, `entity`, `entity_id`, `meta jsonb` | append-only; ditulis dalam transaksi mutasinya |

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
| Program, pendaftaran, VIP, verifikasi, mediasi | Belum dibuat | Prioritas "Kalau sempat"/ditunda |
