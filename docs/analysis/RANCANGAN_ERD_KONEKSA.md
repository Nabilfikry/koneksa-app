# Rancangan ERD KONEKSA

Ruang lingkup: **FR-01–FR-32 (32 Kelompok Fitur / 64 Functional Requirements)** sesuai Proposal PPL terbaru (revisi 13 November 2026) dan backlog Jira (`KSA`), menggunakan PostgreSQL, Drizzle ORM, dan Better Auth (backend NestJS + Fastify + tRPC).

> **Status implementasi:** dokumen ini adalah **target** 64 FR. Skema yang sudah dikodekan (16 tabel untuk KONEKSA Core) dan perbedaannya dengan rancangan ini ada di [DATABASE-SCHEMA.md](DATABASE-SCHEMA.md). Yang paling sering tertukar: `businesses` dan `partner_profiles` menjadi `organizations`; `collaboration_proposals` dipecah menjadi `proposals`, `partnerships`, dan tabel turunannya; sesi login boleh lebih dari satu per akun; `role` memakai `input: true` yang dibatasi hook server ke `umkm`/`mitra`; `avatar_path` belum dibuat; dan `must_change_password` belum ditegakkan.

Dokumen ini adalah acuan rancangan data kanonis proyek KONEKSA. Tabel baseline **FR-01–FR-21** dan perluasan **FR-22–FR-32** diwujudkan bertahap melalui skema Drizzle di `apps/server/src/db/schema/` dan migrasi SQL di `apps/server/drizzle/`. Setelah migrasi masuk ke `dev`, perubahan berikutnya mengikuti prinsip *minimum additive schema* (migrasi baru tanpa mengubah migrasi lama). Selalu periksa skema, migrasi, kode, dan test untuk memastikan status implementasi aktual.

---

## 1. Keputusan Rancangan & Hasil Audit Arsitektur

### 1.1 Ketentuan Terkonfirmasi (Fakta Proposal & Kontrak Sistem)
- **Empat Role Pengguna Tetap**: Satu akun hanya memiliki satu peran (`role`) yang bersifat *immutable* setelah dibuat. Nilai kanonis di database mengikuti migrasi aktif dan seeder:
  - `'umkm'` — Pelaku UMKM (1 akun mengelola maksimal 1 profil usaha pada `businesses`).
  - `'mitra'` — Mitra Industri (1 akun mengelola maksimal 1 profil organisasi pada `partner_profiles`).
  - `'pemda'` — Petugas Pemerintah Daerah (akun dibuat oleh Superadmin, tidak memerlukan tabel profil terpisah).
  - `'admin'` — Superadmin / Admin Platform (pengelola teknis tertinggi untuk manajemen pengguna, provisioning akun Pemda, tindakan administratif lintas role, dan pengawasan audit trail).
- **Registrasi & Onboarding (`FR-01.1`, `KSA-10`)**:
  - Formulir registrasi publik (`/register`) **hanya** mengizinkan pilihan role `'umkm'` dan `'mitra'`. Pembuatan akun `'pemda'` atau `'admin'` lewat jalur publik dilarang keras.
  - Untuk menjaga isolasi modul antar-anggota tim, registrasi akun dapat langsung membuat entitas `users` terlebih dahulu (kardinalitas `0..1` ke `businesses`/`partner_profiles`), lalu pengguna menyelesaikan pengisian identitas awal usaha/organisasi pada alur onboarding profil (`FR-04.1` / `FR-16.1`), atau dibuat dalam satu transaksi apabila field wajib profil disertakan.
- **Autentikasi, Sesi Tunggal & Status Akun (`FR-01.2`, `FR-03`, `KSA-11`, `KSA-38`)**:
  - Status administratif akun disimpan pada `users.account_status` (`'enabled'` / `'disabled'`), terpisah dari verifikasi email (`email_verified`, dikelola Better Auth) dan verifikasi administratif usaha (`verification_requests`).
  - Satu sesi login aktif per akun: saat sesi baru dibuat (hook Better Auth `databaseHooks.session.create`), seluruh sesi lain milik user tersebut di tabel `sessions` dihapus. Login baru menggantikan sesi lama.
  - Nonaktivasi akun (`disabled`), penghapusan akun (*soft delete*), atau reset password wajib mencabut seluruh sesi pengguna di tabel `sessions`. Login akun `disabled`/terhapus ditolak sebelum sesi dibuat.
  - Akun petugas `'pemda'` dibuat oleh `'admin'` dengan `must_change_password = true` dan wajib mengganti password sebelum mengakses fitur operasional.
- **Operasional UMKM (`FR-05`–`FR-09`)**:
  - Produk mendukung varian ukuran/warna (`product_variants`); perubahan stok wajib tercatat secara atomik bersama ledger `stock_movements` (`BR-02`).
  - Produk yang diarsipkan (`archived_at != null`) tidak dapat dipakai pada transaksi baru, tetapi riwayat transaksi tetap utuh (`BR-03`).
- **Direktori, Publikasi Performa & Kolaborasi (`FR-10`–`FR-12`, `FR-16`–`FR-18`, `FR-22`–`FR-25`, `FR-30`)**:
  - Informasi performa UMKM hanya ditampilkan pada profil publik sesuai pengaturan izin publikasi pemilik usaha (`BR-04`).
  - Proposal kolaborasi (`collaboration_proposals`) dapat diinisiasi oleh UMKM maupun Mitra Industri, dan hanya dapat direspons (`accepted`/`rejected`) oleh pihak penerima (`BR-05`).
  - Kemitraan berjalan (`ongoing`) dan selesai (`completed`) dilanjutkan dari proposal yang `accepted` (`BR-06`), mencakup pencatatan ringkasan kesepakatan (`FR-24`), pembaruan progres berkala (`FR-25`), serta laporan hasil kolaborasi (`FR-30`).
- **Program Pemerintah, Seleksi & Undangan VIP (`FR-13`–`FR-15`, `FR-26`–`FR-27`)**:
  - Program/event pemerintah dapat ditujukan kepada UMKM, Mitra Industri, atau keduanya melalui mekanisme pendaftaran umum maupun undangan khusus/VIP (`BR-08`).
  - Satu organisasi tidak boleh memiliki pendaftaran ganda pada kegiatan yang sama (`BR-09`), dan jumlah peserta diterima/terkonfirmasi (termasuk undangan VIP) tidak boleh melebihi kuota (`BR-10`, `BR-11`).
- **Verifikasi Administratif, Mediasi & Monitoring Pemda (`FR-19`–`FR-21`, `FR-28`–`FR-29`)**:
  - Verifikasi UMKM (`verification_requests`) merupakan pemeriksaan administratif oleh petugas `'pemda'` (`BR-12`).
  - Pihak yang terlibat dalam kemitraan dapat mengajukan permintaan fasilitasi/mediasi (`mediation_requests`) yang ditindaklanjuti oleh `'pemda'` (`BR-14`).
- **Superadmin & Audit Trail (`FR-31`–`FR-32`, `BR-15`, `NFR-08`)**:
  - Setiap tindakan administratif penting oleh Superadmin, perubahan status akun, pembuatan akun Pemda, keputusan verifikasi UMKM, keputusan seleksi peserta program, serta perubahan status kemitraan wajib dicatat secara *append-only* pada tabel **`audit_logs`** dengan identitas pelaksana (`actor_id`), waktu, modul, dan jenis aktivitas.

### 1.2 Pilihan Desain Best Practice (Reuse & Anti-Overengineering)
- **Tanpa Tabel RBAC Kompleks**: Tidak menggunakan tabel `roles`, `permissions`, atau `model_has_roles`. Empat role tetap (`umkm`, `mitra`, `pemda`, `admin`) ditegakkan melalui kolom `users.role`, procedure RBAC tRPC (`protectedProcedure` / `roleProcedure`), dan pemeriksaan kepemilikan pada service NestJS (server-side).
- **Soft Delete pada `users`**: Penghapusan akun menggunakan *soft delete* (`deleted_at`) agar FK historis (`RESTRICT`) pada transaksi, pergerakan stok, proposal, verifikasi, dan audit log tidak rusak.
- **Autentikasi oleh Better Auth**: Tabel `users`, `sessions`, `accounts`, dan `verifications` mengikuti skema inti Better Auth (adapter Drizzle, `provider: "pg"`, `usePlural: true`). Kolom domain pada `users` (`role`, `account_status`, `phone`, `avatar_path`, `must_change_password`, `deleted_at`) didaftarkan sebagai `user.additionalFields`; field sensitif (`role`, `account_status`, `must_change_password`, `deleted_at`) memakai `input: false` agar tidak dapat diisi bebas oleh klien.
- **Strategi Migrasi Bertahap**:
  - **Baseline (FR-01–FR-21)**: tabel auth Better Auth + `business_categories`, `cooperation_types`, `businesses`, `partner_profiles`, `partner_cooperation_types`, `products`, `product_variants`, `sales`, `sale_items`, `stock_movements`, `digital_offerings`, `collaboration_proposals`, `programs`, `program_applications`, `verification_requests`.
  - **Perluasan (FR-22–FR-32, 3 tabel baru + kolom aditif)**:
    1. Tabel `audit_logs` (`FR-31`, `FR-32` — Sprint 1 `KSA-152`).
    2. Tabel `collaboration_updates` + kolom kesepakatan/hasil pada `collaboration_proposals` (`FR-24`, `FR-25`, `FR-30`).
    3. Tabel `mediation_requests` (`FR-28`).
    4. Kolom visibilitas performa pada `businesses` (`FR-22`) serta dukungan partisipasi Mitra & undangan VIP pada `programs` dan `program_applications` (`FR-14`, `FR-26`, `FR-27`).
  - Bila perluasan dikerjakan sebelum migrasi baseline masuk ke `dev`, kolom/tabel perluasan boleh langsung disertakan di migrasi awal.

---

## 2. Konvensi Skema
- **DBMS**: PostgreSQL; skema didefinisikan dengan Drizzle (`drizzle-orm/pg-core`), nama tabel/kolom `snake_case`.
- **Primary Key (PK)**: Tabel domain memakai `BIGINT GENERATED ALWAYS AS IDENTITY` (`bigint(..., { mode: 'number' }).generatedAlwaysAsIdentity()`); FK ke tabel domain bertipe `BIGINT`. Tabel Better Auth (`users`, `sessions`, `accounts`, `verifications`) memakai `TEXT` ID yang dibangkitkan Better Auth, sehingga seluruh FK ke `users.id` bertipe `TEXT`.
- **Timestamps**: `TIMESTAMPTZ` (`timestamp(..., { withTimezone: true })`). Seluruh tabel domain memakai `created_at` dan `updated_at`, kecuali tabel ledger/log *immutable* (`stock_movements` dan `audit_logs`) yang hanya memakai `created_at`.
- **Nilai Uang & Waktu**: Uang memakai `NUMERIC(15,2)` (dibaca sebagai string di Drizzle; hitung di server tanpa floating point). Waktu disimpan dalam UTC dan ditampilkan dalam zona waktu aplikasi (`Asia/Jakarta` / WIB).
- **Enum & JSON**: Nilai status/role memakai `TEXT` + `CHECK` constraint atau `pgEnum` (pilih satu pola dan konsisten). Data semi-terstruktur memakai `JSONB`.
- **Constraint**: Invariant numerik (mis. `stock_quantity >= 0`) ditegakkan dengan `CHECK` di database selain validasi server.
- **Notasi Kardinalitas**: `||` = tepat satu; `o|` = nol atau satu; `o{` = nol atau banyak; `|{` = satu atau banyak. Tanda `*` pada penjelasan kolom menandakan kolom perluasan aditif untuk FR-22–FR-32.

---

## 3. Diagram Keseluruhan (ERD Kanonis FR-01–FR-32)

```mermaid
erDiagram
    USERS ||--o| BUSINESSES : owns
    USERS ||--o| PARTNER_PROFILES : owns
    USERS ||--o{ SESSIONS : authenticates
    USERS ||--o{ ACCOUNTS : credentials
    USERS o|--o{ AUDIT_LOGS : performs
    BUSINESS_CATEGORIES ||--o{ BUSINESSES : classifies
    BUSINESSES ||--o{ PRODUCTS : owns
    PRODUCTS ||--|{ PRODUCT_VARIANTS : has
    PRODUCT_VARIANTS ||--o{ STOCK_MOVEMENTS : records
    BUSINESSES ||--o{ SALES : records
    SALES ||--|{ SALE_ITEMS : contains
    PRODUCT_VARIANTS ||--o{ SALE_ITEMS : references
    SALES o|--o{ STOCK_MOVEMENTS : causes
    USERS ||--o{ STOCK_MOVEMENTS : performs
    PARTNER_PROFILES ||--o{ PARTNER_COOPERATION_TYPES : selects
    COOPERATION_TYPES ||--o{ PARTNER_COOPERATION_TYPES : classifies
    PARTNER_PROFILES ||--o{ DIGITAL_OFFERINGS : publishes
    BUSINESSES ||--o{ COLLABORATION_PROPOSALS : participates
    PARTNER_PROFILES ||--o{ COLLABORATION_PROPOSALS : participates
    COOPERATION_TYPES ||--o{ COLLABORATION_PROPOSALS : classifies
    DIGITAL_OFFERINGS o|--o{ COLLABORATION_PROPOSALS : referenced_by
    USERS ||--o{ COLLABORATION_PROPOSALS : initiates
    COLLABORATION_PROPOSALS ||--o{ COLLABORATION_UPDATES : tracks
    USERS ||--o{ COLLABORATION_UPDATES : posts
    COLLABORATION_PROPOSALS ||--o{ MEDIATION_REQUESTS : escalates
    USERS ||--o{ MEDIATION_REQUESTS : requests
    USERS o|--o{ MEDIATION_REQUESTS : handles
    USERS ||--o{ PROGRAMS : creates
    PROGRAMS ||--o{ PROGRAM_APPLICATIONS : receives
    BUSINESSES o|--o{ PROGRAM_APPLICATIONS : submits
    PARTNER_PROFILES o|--o{ PROGRAM_APPLICATIONS : submits
    USERS o|--o{ PROGRAM_APPLICATIONS : reviews_or_invites
    BUSINESSES ||--o{ VERIFICATION_REQUESTS : submits
    USERS o|--o{ VERIFICATION_REQUESTS : reviews

    USERS {
        text id PK
        string name
        string email UK
        boolean email_verified
        string image
        string role "umkm|mitra|pemda|admin"
        string account_status "enabled|disabled"
        string phone
        string avatar_path
        boolean must_change_password
        timestamptz deleted_at
    }
    SESSIONS {
        text id PK
        text user_id FK
        string token UK
        timestamptz expires_at
        string ip_address
        text user_agent
    }
    ACCOUNTS {
        text id PK
        text user_id FK
        string account_id
        string provider_id
        string password
    }
    VERIFICATIONS {
        text id PK
        string identifier
        string value
        timestamptz expires_at
    }
    AUDIT_LOGS {
        bigint id PK
        text actor_id FK
        string actor_role
        string module
        string action
        string auditable_type
        bigint auditable_id
        string description
        jsonb metadata
        string ip_address
        timestamptz created_at
    }
    BUSINESS_CATEGORIES {
        bigint id PK
        string name UK
    }
    BUSINESSES {
        bigint id PK
        text user_id FK,UK
        bigint business_category_id FK
        string name
        text description
        text address
        string district
        string subdistrict
        string contact_phone
        string logo_path
        text business_needs
        jsonb public_performance_config
        timestamptz published_at
    }
    PARTNER_PROFILES {
        bigint id PK
        text user_id FK,UK
        string organization_name
        string industry
        text description
        text address
        string contact_phone
        string website_url
        string logo_path
    }
    COOPERATION_TYPES {
        bigint id PK
        string name UK
    }
    PARTNER_COOPERATION_TYPES {
        bigint partner_profile_id PK,FK
        bigint cooperation_type_id PK,FK
    }
    PRODUCTS {
        bigint id PK
        bigint business_id FK
        string name
        text description
        string image_path
        string unit
        timestamptz archived_at
    }
    PRODUCT_VARIANTS {
        bigint id PK
        bigint product_id FK
        string variant_key
        string sku
        string size
        string color
        numeric selling_price
        int stock_quantity
        int low_stock_threshold
        timestamptz archived_at
    }
    SALES {
        bigint id PK
        bigint business_id FK
        string invoice_number UK
        timestamptz sold_at
        string status
        numeric total_amount
        text notes
        timestamptz cancelled_at
    }
    SALE_ITEMS {
        bigint id PK
        bigint sale_id FK
        bigint product_variant_id FK
        string product_name_snapshot
        string variant_label_snapshot
        string unit_snapshot
        int quantity
        numeric unit_price
    }
    STOCK_MOVEMENTS {
        bigint id PK
        bigint product_variant_id FK
        bigint sale_id FK
        text performed_by FK
        string type
        int quantity_delta
        text notes
        timestamptz created_at
    }
    DIGITAL_OFFERINGS {
        bigint id PK
        bigint partner_profile_id FK
        string title
        text description
        timestamptz published_at
        timestamptz archived_at
    }
    COLLABORATION_PROPOSALS {
        bigint id PK
        bigint business_id FK
        bigint partner_profile_id FK
        text initiated_by FK
        bigint cooperation_type_id FK
        bigint digital_offering_id FK
        string title
        text description
        string attachment_path
        string status
        text response_note
        timestamptz responded_at
        text agreement_summary
        text target_goals
        date period_start
        date period_end
        text result_summary
        timestamptz started_at
        timestamptz completed_at
    }
    COLLABORATION_UPDATES {
        bigint id PK
        bigint collaboration_proposal_id FK
        text created_by FK
        string activity_title
        text progress_note
        int progress_percentage
        string attachment_path
        timestamptz created_at
    }
    MEDIATION_REQUESTS {
        bigint id PK
        bigint collaboration_proposal_id FK
        text requested_by FK
        text issue_description
        string status
        text handled_by FK
        text follow_up_note
        timestamptz resolved_at
    }
    PROGRAMS {
        bigint id PK
        text created_by FK
        string title
        text description
        string target_participant
        text requirements
        string location
        int quota
        timestamptz registration_opens_at
        timestamptz registration_closes_at
        timestamptz starts_at
        timestamptz ends_at
        string status
    }
    PROGRAM_APPLICATIONS {
        bigint id PK
        bigint program_id FK
        bigint business_id FK
        bigint partner_profile_id FK
        string entry_type
        text invited_by FK
        text application_note
        string attachment_path
        string status
        text reviewed_by FK
        text review_note
        timestamptz reviewed_at
    }
    VERIFICATION_REQUESTS {
        bigint id PK
        bigint business_id FK
        jsonb submitted_data
        string attachment_path
        string status
        text reviewed_by FK
        text review_note
        timestamptz reviewed_at
    }
```

---

## 4. Spesifikasi Detail Tabel Inti: Autentikasi, Superadmin & Audit (`FR-01`–`FR-03`, `FR-31`–`FR-32`)

### 4.1 `users` (Tabel Inti Better Auth + `additionalFields`)

| Kolom | Tipe | Ketentuan & Invariant |
|---|---|---|
| `id` | `TEXT` | PK; dibangkitkan Better Auth |
| `name` | `TEXT` | Wajib |
| `email` | `TEXT` | Wajib, unik (`UNIQUE`), dinormalisasi huruf kecil (`lowercase`) |
| `email_verified` | `BOOLEAN` | Default `false`; dikelola Better Auth |
| `image` | `TEXT` | Nullable; field bawaan Better Auth (boleh tidak dipakai bila memakai `avatar_path`) |
| `role` | `TEXT` + `CHECK (role IN ('umkm','mitra','pemda','admin'))` | Default `'umkm'`; *immutable*; `input: false`. Jalur registrasi publik hanya boleh menghasilkan `'umkm'` atau `'mitra'` (divalidasi di hook server) |
| `account_status` | `TEXT` + `CHECK` | `'enabled'` atau `'disabled'`; default `'enabled'`; `input: false` |
| `phone` | `VARCHAR(30)` | Nullable; disimpan sebagai string agar awalan `0`/`+62` terjaga |
| `avatar_path` | `TEXT` | Nullable; path storage |
| `must_change_password` | `BOOLEAN` | Default `false`; `true` saat Superadmin membuat akun `'pemda'` baru; `input: false` |
| `created_at`, `updated_at` | `TIMESTAMPTZ` | Dikelola Better Auth |
| `deleted_at` | `TIMESTAMPTZ` | Nullable; *soft delete*; `input: false` |

Hash password **tidak** disimpan di `users`, melainkan di `accounts.password` (provider `credential`, hash bawaan Better Auth). Field sensitif tidak boleh ikut dalam respons API.

**Aturan Akses & Keamanan Akun**:
1. Request ke fitur terautentikasi mensyaratkan `account_status === 'enabled'` dan `deleted_at === null`.
2. Jika `must_change_password === true`, pengguna hanya diizinkan mengakses halaman profil/ganti password dan logout sampai password diperbarui.
3. Superadmin (`role === 'admin'`) tidak boleh menonaktifkan atau menghapus akunnya sendiri melalui panel manajemen pengguna.

### 4.2 `sessions`, `accounts`, dan `verifications` (Tabel Inti Better Auth)
- `sessions`: `id`, `user_id` (FK `users`, `ON DELETE CASCADE`), `token` (unik), `expires_at`, `ip_address`, `user_agent`, `created_at`, `updated_at`. Cookie sesi dikelola Better Auth (`httpOnly`, `secure` di produksi).
- `accounts`: kredensial per provider (`provider_id = 'credential'` untuk email + password).
- `verifications`: token verifikasi email dan reset password (menggantikan `password_reset_tokens`).
- Saat login berhasil: hapus seluruh sesi lain milik `user_id` tersebut (sesi tunggal).
- Saat logout, nonaktivasi akun oleh Superadmin, reset password, atau *soft delete* akun: hapus seluruh baris `sessions` milik user terkait.
- Skema Drizzle untuk keempat tabel dibangkitkan dengan Better Auth CLI (`generate`) lalu disesuaikan ke konvensi `snake_case` proyek; jangan mengubah nama field yang dipakai Better Auth tanpa memetakan ulang di konfigurasi.

### 4.3 `audit_logs` (Perluasan — `KSA-152` / `FR-31.2` / `FR-32.1` / `FR-32.2` / `BR-15`)

| Kolom | Tipe | Ketentuan & Invariant |
|---|---|---|
| `id` | `BIGINT` identity | PK |
| `actor_id` | `TEXT` | Nullable, FK ke `users(id)` (`ON DELETE SET NULL`); identitas pengguna pelaksana aksi |
| `actor_role` | `VARCHAR(20)` | Nullable; snapshot nilai `role` pelaksana pada saat kejadian |
| `module` | `VARCHAR(50)` | Wajib; kelompok modul (`'auth'`, `'users'`, `'superadmin'`, `'verification'`, `'programs'`, `'collaborations'`) |
| `action` | `VARCHAR(80)` | Wajib; kode aksi terstruktur (mis. `'user.pemda_created'`, `'user.status_toggled'`, `'verification.decided'`, `'program_application.selected'`, `'collaboration.status_changed'`, `'superadmin.cross_role_action'`) |
| `auditable_type` | `VARCHAR(100)` | Nullable; nama model/tabel target (mis. `'users'`, `'verification_requests'`, `'collaboration_proposals'`) |
| `auditable_id` | `TEXT` | Nullable; ID record target yang dimodifikasi (disimpan sebagai teks karena ID `users` bertipe `TEXT` dan ID domain bertipe `BIGINT`) |
| `description` | `VARCHAR(255)` | Wajib; ringkasan aktivitas dalam bahasa manusiawi untuk ditampilkan pada tabel Audit Trail |
| `metadata` | `JSONB` | Nullable; menyimpan konteks perubahan (`old`, `new`, `reason`, dsb.) tanpa pernah menyimpan plaintext password/token |
| `ip_address` | `VARCHAR(45)` | Nullable; alamat IP pelaksana |
| `created_at` | `TIMESTAMPTZ` | Wajib (`DEFAULT now()`); *immutable* (tidak memiliki `updated_at` atau `deleted_at`) |

**Indeks `audit_logs`**:
- `INDEX(module, action, created_at)`
- `INDEX(actor_id, created_at)`
- `INDEX(auditable_type, auditable_id)`

---

## 5. Constraints dan Integritas Lintas Fitur

### 5.1 Profil UMKM, Publikasi Performa & Profil Mitra (`FR-04`, `FR-10`, `FR-11`, `FR-16`, `FR-22`, `FR-23`)
- `UNIQUE(businesses.user_id)` dan `UNIQUE(partner_profiles.user_id)`: satu akun UMKM maksimal memiliki satu `businesses`, satu akun Mitra maksimal memiliki satu `partner_profiles`.
- Validasi role pemilik ditegakkan pada service (server-side): `businesses` hanya dimiliki `role = 'umkm'`, `partner_profiles` hanya dimiliki `role = 'mitra'`.
- `businesses.published_at` nullable (`null` = draft/privat). Direktori publik (`FR-10`) hanya menampilkan usaha dengan `published_at != null` yang pemiliknya `account_status = 'enabled'` dan `deleted_at IS NULL`.
- **Publikasi Performa (`FR-22`, `BR-04`)***: Kolom aditif `public_performance_config` (`JSONB` nullable pada `businesses`) menyimpan preferensi UMKM mengenai indikator performa usaha (mis. rentang omzet/jumlah transaksi/produk aktif) yang diizinkan tampil pada halaman profil publik kepada Mitra Industri. Data transaksi individual tetap privat (`NFR-04`).

### 5.2 Produk, Stok & Transaksi Penjualan (`FR-05`–`FR-09`, `BR-02`, `BR-03`)
- `UNIQUE(product_id, variant_key)` pada `product_variants`. Semua produk memiliki minimal satu varian (`variant_key = 'default'` bila tanpa ukuran/warna).
- `selling_price >= 0`, `stock_quantity >= 0`, `low_stock_threshold >= 0`.
- `stock_movements`: `type` bernilai `'opening'`, `'restock'`, `'sale'`, `'sale_reversal'`, atau `'adjustment'`. `quantity_delta` bertanda (`+` masuk, `-` keluar, tidak boleh `0`). Saldo `product_variants.stock_quantity` wajib diperbarui secara atomik di dalam `db.transaction` dengan `SELECT ... FOR UPDATE` (`.for('update')` Drizzle) bersama pembuatan baris `stock_movements`.
- `sales`: `status` bernilai `'recorded'` atau `'cancelled'`. `invoice_number` unik. `total_amount` dihitung ulang di sisi server dari `SUM(quantity * unit_price)` pada `sale_items`.

### 5.3 Proposal, Kesepakatan, Progres, Hasil & Mediasi Kemitraan (`FR-12`, `FR-17`, `FR-18`, `FR-24`, `FR-25`, `FR-28`–`FR-30`)
- Status `collaboration_proposals`: `'pending'` → `'rejected'` atau `'accepted'` → `'ongoing'` → `'completed'`.
- `initiated_by` wajib merupakan `user_id` pemilik `business_id` (jika diinisiasi UMKM) atau pemilik `partner_profile_id` (jika diinisiasi Mitra). Hanya pihak penerima (lawan dari `initiated_by`) yang berhak memutuskan `'accepted'` / `'rejected'` (`BR-05`).
- **Kesepakatan & Hasil Kemitraan (`FR-24`, `FR-30`)***: Setelah proposal `'accepted'`/`'ongoing'`, kedua pihak dapat mencatat ringkasan kesepakatan (`agreement_summary`, `target_goals`, `period_start`, `period_end`) dan pada tahap akhir mencatat realisasi/hasil kolaborasi (`result_summary`) pada `collaboration_proposals`.
- **Progres Kemitraan (`FR-25` — Tabel Baru `collaboration_updates`)***: Menyimpan riwayat aktivitas dan progres kemitraan secara kronologis (`collaboration_proposal_id`, `created_by`, `activity_title`, `progress_note`, `progress_percentage`, `attachment_path`). Dapat dibaca oleh kedua pihak yang bermitra serta oleh `'pemda'` sesuai kewenangan monitoring (`FR-25.2`, `FR-29`, `BR-13`).
- **Fasilitasi & Mediasi (`FR-28` — Tabel Baru `mediation_requests`)***: Hanya pihak yang terlibat dalam kemitraan (`business` atau `partner_profile` pada proposal terkait) yang dapat mengajukan permintaan mediasi (`BR-14`). Petugas `'pemda'` meninjau, mencatat `follow_up_note`, dan memperbarui `status` (`'pending'`, `'in_progress'`, `'resolved'`, `'closed'`).

### 5.4 Program Pemerintah, Seleksi Peserta & Undangan VIP (`FR-13`–`FR-15`, `FR-26`–`FR-27`)
- `programs.status` bernilai `'draft'`, `'published'`, atau `'closed'`. `created_by` merujuk ke user `'pemda'`; seluruh petugas `'pemda'` dapat mengelola program.
- **Sasaran Peserta & Undangan VIP (`FR-13.1`, `FR-14.2`, `FR-26`, `FR-27`, `BR-08`–`BR-11`)***:
  - `programs.target_participant` (`'umkm'`, `'mitra'`, `'both'`; default `'umkm'`).
  - Pada `program_applications`, pendaftaran umum (`entry_type = 'application'`) maupun undangan khusus/VIP (`entry_type = 'vip_invitation'`) disimpan terpadu agar perhitungan kapasitas/kuota berada pada satu sumber kebenaran tunggal.
  - Satu organisasi tidak boleh terdaftar ganda pada program yang sama (`UNIQUE(program_id, business_id)` untuk UMKM dan `UNIQUE(program_id, partner_profile_id)` untuk Mitra), ditambah `CHECK` agar tepat satu dari `business_id`/`partner_profile_id` terisi.
  - Saat petugas `'pemda'` menerima peserta (`status = 'accepted'`) atau saat penerima undangan VIP mengonfirmasi kehadiran, baris `programs` wajib dikunci (`SELECT ... FOR UPDATE`) dalam transaksi untuk memastikan total peserta diterima/terkonfirmasi tidak melebihi `programs.quota` (`BR-10`, `BR-11`).

### 5.5 Verifikasi Administratif UMKM (`FR-21`, `BR-12`)
- `verification_requests.status` bernilai `'pending'`, `'approved'`, atau `'rejected'`.
- `submitted_data` (`JSONB`) menyimpan snapshot identitas usaha saat pengajuan. Maksimal satu pengajuan `'pending'` per `business_id` pada satu waktu (dapat ditegakkan dengan *partial unique index* `UNIQUE(business_id) WHERE status = 'pending'`).
- Keputusan `'approved'`/`'rejected'` hanya dilakukan oleh petugas `'pemda'` (`reviewed_by`), wajib menyertakan `review_note` bila `'rejected'`, dan otomatis mencatat entri pada `audit_logs` (`BR-15`).

---

## 6. Pemetaan Lengkap 32 Fitur (FR-01–FR-32) ke Tabel Database

| Kelompok FR | Fitur Utama | Tabel Utama | Kelompok Migrasi |
|---|---|---|---|
| **FR-01 – FR-03** | Autentikasi, Profil Akun, Manajemen Pengguna & Pemda | `users`, `sessions`, `accounts`, `verifications`, `audit_logs` | Baseline (auth Better Auth); `audit_logs` Perluasan |
| **FR-04** | Profil UMKM & Kebutuhan Usaha | `businesses`, `business_categories` | Baseline |
| **FR-05** | Katalog & Arsip Produk | `products`, `product_variants` | Baseline |
| **FR-06** | Manajemen Persediaan & Restock | `product_variants`, `stock_movements` | Baseline |
| **FR-07** | Transaksi Penjualan Atomik | `sales`, `sale_items`, `stock_movements` | Baseline |
| **FR-08 – FR-09** | Dashboard UMKM & Laporan Penjualan CSV | Query agregasi `sales`, `sale_items`, `product_variants` | Baseline (tanpa tabel baru) |
| **FR-10 – FR-11** | Direktori Publik UMKM & Detail Peluang Usaha | `businesses`, `business_categories`, `verification_requests` | Baseline |
| **FR-12** | Pengajuan & Keputusan Proposal Kolaborasi | `collaboration_proposals`, `cooperation_types` | Baseline |
| **FR-13 – FR-15** | Program Pemerintah, Pendaftaran & Seleksi Peserta | `programs`, `program_applications` | Baseline (+ kolom perluasan partisipasi Mitra) |
| **FR-16** | Profil Organisasi Mitra Industri | `partner_profiles`, `cooperation_types`, `partner_cooperation_types` | Baseline |
| **FR-17** | Pengelolaan Status Kemitraan (`ongoing`/`completed`) | `collaboration_proposals`, `audit_logs` | Baseline (`collaboration_proposals`) |
| **FR-18** | Katalog Solusi Digital Mitra & Minat Kolaborasi | `digital_offerings`, `collaboration_proposals` | Baseline |
| **FR-19 – FR-20** | Dashboard Monitoring Pemda & Ekspor Rekap CSV | Query agregasi `businesses`, `verification_requests`, `programs`, `program_applications`, `collaboration_proposals` | Baseline (tanpa tabel baru) |
| **FR-21** | Verifikasi Administratif UMKM | `verification_requests`, `audit_logs` | Baseline (`verification_requests`) |
| **FR-22 – FR-23** | Publikasi Performa Bisnis & Filter Kebutuhan Kolaborasi | `businesses` (+ kolom `public_performance_config`), `sales` (agregasi terfilter izin) | Perluasan — kolom aditif pada `businesses` |
| **FR-24** | Pencatatan Ringkasan Kesepakatan & Target Kemitraan | `collaboration_proposals` (+ kolom kesepakatan & periode) | Perluasan — kolom aditif pada `collaboration_proposals` |
| **FR-25** | Catatan Perkembangan & Riwayat Progres Kemitraan | `collaboration_updates`, `collaboration_proposals` | Perluasan — tabel baru (`collaboration_updates`) |
| **FR-26 – FR-27** | Undangan Khusus (VIP) & Manajemen Terpadu Peserta | `programs`, `program_applications` (+ kolom `entry_type`, `invited_by`, `partner_profile_id`) | Perluasan — kolom aditif pada `programs` & `program_applications` |
| **FR-28** | Permintaan & Tindak Lanjut Mediasi Kemitraan | `mediation_requests`, `collaboration_proposals` | Perluasan — tabel baru (`mediation_requests`) |
| **FR-29 – FR-30** | Monitoring Kemitraan Pemda & Laporan Hasil Kolaborasi | `collaboration_proposals` (+ kolom `result_summary`), `collaboration_updates` | Perluasan — kolom aditif pada `collaboration_proposals` |
| **FR-31 – FR-32** | Administrasi Superadmin Lintas Role & Audit Trail | `audit_logs`, `users` (+ entitas target lintas modul) | Perluasan — tabel baru (`audit_logs`) |

---

## 7. Urutan Migrasi dan Indeks

Migrasi dibangkitkan dengan `drizzle-kit generate` dari skema di `apps/server/src/db/schema/` ke folder `apps/server/drizzle/`, lalu diterapkan dengan `drizzle-kit migrate` (atau migrator Drizzle saat container server start). Urutan berikut adalah urutan logis berdasarkan dependensi FK; satu migrasi boleh mencakup beberapa langkah.

### 7.1 Baseline (FR-01–FR-21)
1. Tabel auth Better Auth: `users` (+ `additionalFields`), `sessions`, `accounts`, `verifications`.
2. Referensi: `business_categories`, `cooperation_types`.
3. Profil: `businesses`, `partner_profiles`, `partner_cooperation_types`.
4. Produk: `products`, `product_variants`.
5. Penjualan & stok: `sales`, `sale_items`, `stock_movements`.
6. Kolaborasi: `digital_offerings`, `collaboration_proposals`.
7. Program & verifikasi: `programs`, `program_applications`, `verification_requests`.

### 7.2 Perluasan FR-22–FR-32 (Sesuai Tiket Fitur)
8. `audit_logs` (`KSA-152` / `KSA-153` — Sprint 1 Fondasi Audit & Superadmin).
9. `businesses.public_performance_config` (`KSA-80` / `FR-22`).
10. Kolom kesepakatan & hasil pada `collaboration_proposals` (`KSA-96`, `KSA-108` / `FR-24`, `FR-30`).
11. `collaboration_updates` (`KSA-100` / `FR-25`).
12. Dukungan VIP & Mitra pada `programs` dan `program_applications` (`KSA-116`, `KSA-124`, `KSA-128` / `FR-14`, `FR-26`, `FR-27`).
13. `mediation_requests` (`KSA-104` / `FR-28`).

Setelah sebuah migrasi masuk ke `dev`, jangan mengedit atau menghapusnya; buat migrasi baru.

---

## 8. Acuan Implementasi Resmi
- [Better Auth — Drizzle Adapter](https://www.better-auth.com/docs/adapters/drizzle) dan [Database & additionalFields](https://www.better-auth.com/docs/concepts/database): skema inti, `usePlural`, field tambahan, dan hooks.
- [Better Auth — Drizzle Adapter](https://www.better-auth.com/docs/adapters/drizzle): mounting `/api/auth/*` pada Fastify/NestJS dan resolusi sesi di konteks tRPC.
- [Drizzle ORM — PostgreSQL](https://orm.drizzle.team/docs/get-started-postgresql), [Transactions](https://orm.drizzle.team/docs/transactions), dan [Migrations](https://orm.drizzle.team/docs/migrations).
- [PostgreSQL — Explicit Locking (`SELECT ... FOR UPDATE`)](https://www.postgresql.org/docs/current/explicit-locking.html): penguncian baris untuk mutasi stok dan kuota program.
