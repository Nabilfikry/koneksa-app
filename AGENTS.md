# AGENTS.md — Pedoman Utama & Aturan AI Coding Agent KONEKSA

Dokumen ini berisi aturan wajib (*mandatory rules*), batasan arsitektur, dan panduan kualitas bagi seluruh AI coding agent yang bekerja di repositori **KONEKSA**.

---

## 1. Aturan Utama: Wajib Membaca Dokumentasi Terlebih Dahulu (Mandatory Pre-Reading)

Sebelum menulis, mengubah, atau merancang kode (frontend, backend, skema database, atau konfigurasi), **AI Agent WAJIB membaca dokumen spesifikasi kanonis di folder `docs/`**.

> [!IMPORTANT]
> **Dilarang keras berhalusinasi atau membuat asumsi sendiri** terkait alur bisnis, nama kolom, batasan hak akses, atau requirement teknis. Semua implementasi harus merujuk pada dokumen yang relevan.

### Rujukan Wajib Berdasarkan Kebutuhan:

| Kebutuhan Tugas | Dokumen yang WAJIB Dibaca Terlebih Dahulu | Hal yang Harus Dipastikan |
|---|---|---|
| **Fitur & Logika Bisnis** | [`docs/PRD/KONEKSA-CORE-MVP.md`](docs/PRD/KONEKSA-CORE-MVP.md) (lingkup aktif)<br>[`docs/PRD/PRD-KONEKSA-PLATFORM.md`](docs/PRD/PRD-KONEKSA-PLATFORM.md)<br>[`docs/PRD/PRD-TEMPLATE.md`](docs/PRD/PRD-TEMPLATE.md) | Nomor FR (64 FR), Business Rules (15 BR), Acceptance Criteria, aktor/role yang terlibat. |
| **Database & Skema Data** | [`docs/analysis/RANCANGAN_ERD_KONEKSA.md`](docs/analysis/RANCANGAN_ERD_KONEKSA.md)<br>[`docs/analysis/DATABASE-SCHEMA.md`](docs/analysis/DATABASE-SCHEMA.md) | Relasi entitas, tipe data kolom, foreign key, nullability, invariant, soft delete. |
| **API & Hak Akses (RBAC)** | [`docs/analysis/API-SPECIFICATION-GUIDE.md`](docs/analysis/API-SPECIFICATION-GUIDE.md)<br>[`docs/analysis/SYSTEM-ANALYST-GUIDELINES.md`](docs/analysis/SYSTEM-ANALYST-GUIDELINES.md) | Struktur router tRPC, validasi skema Zod, procedure RBAC (`umkm`, `mitra`, `pemda`, `admin`), dan ownership check. |
| **UI & Styling Frontend** | [`docs/design-system/BASELINE-DESIGN.md`](docs/design-system/BASELINE-DESIGN.md)<br>[`docs/design-system/DESIGN-TOKENS.md`](docs/design-system/DESIGN-TOKENS.md)<br>[`docs/design-system/FRONTEND-UI-EXAMPLES.md`](docs/design-system/FRONTEND-UI-EXAMPLES.md)<br>[`docs/design-system/STYLING.md`](docs/design-system/STYLING.md) | Komponen shadcn/ui yang dipakai, CSS variables/tokens, hierarki visual, mobile responsiveness. |
| **Alur Kerja & Standar Kode** | [`docs/guidelines/FEATURE-DEVELOPMENT-GUIDE.md`](docs/guidelines/FEATURE-DEVELOPMENT-GUIDE.md)<br>[`docs/guidelines/CLEAN-CODE.md`](docs/guidelines/CLEAN-CODE.md)<br>[`docs/guidelines/GIT-WORKFLOW.md`](docs/guidelines/GIT-WORKFLOW.md) | Struktur folder modul, testing requirement, konvensi commit. |
| **Status & Batasan Stack** | [`docs/tech-stack/CURRENT-STACK.md`](docs/tech-stack/CURRENT-STACK.md)<br>[`docs/tech-stack/STACK-ADDITION-GUIDELINES.md`](docs/tech-stack/STACK-ADDITION-GUIDELINES.md) | Stack aktif, pustaka yang diizinkan, prosedur jika ingin menambah dependensi baru. |

---

## 2. Aturan Khusus Frontend: Whitelist Library, Interaktivitas Tinggi, & Anti AI-Slop

### 2.1. Strict Library Whitelist (Hanya Pustaka yang Disediakan)
Frontend KONEKSA dibangun di atas **Next.js (App Router) + React + TypeScript**. AI Agent **HANYA** boleh menggunakan pustaka yang telah disediakan di workspace `apps/web`:

- **UI Primitives & Components**: `shadcn/ui` (`@/components/ui/*`) berbasis `radix-ui`.
  *Gunakan komponen resmi shadcn/ui (Button, Dialog, Card, DropdownMenu, Input, Label, Table, Avatar, dll.). Dilarang membuat tombol atau modal custom manual yang menduplikasi fungsi shadcn/ui.*
- **Styling**: `Tailwind CSS v4`, `class-variance-authority`, `clsx`, `tailwind-merge`.
  *Gunakan token semantik KONEKSA acuan MaterialM (`primary`, `lightprimary`, `secondary`, `success`, `warning`, `error`, `info` beserta varian `light*`/`*-emphasis`, `muted`, `canvas`, `card`, `hairline`, `ink`, `ink-muted`, `ink-subtle`). Lihat `docs/design-system/DESIGN-TOKENS.md`.*
- **Icons**: `lucide-react`.
- **Feedback & Notifikasi**: `sonner` (`toast.success()`, `toast.error()`, `toast.loading()`, `toast.promise()`).
- **Data Visualization & Charts**: `recharts`. Apache ECharts bersifat opsional hanya jika diinstruksikan secara eksplisit dan terbukti dibutuhkan.
- **Data Tables**: `@tanstack/react-table` (untuk tabel dengan filtering, sorting, pagination, dan row selection).
- **Animasi & Interaktivitas**: `motion` (`motion/react`) dan utilitas transisi Tailwind. GSAP bersifat opsional hanya jika diinstruksikan secara eksplisit.
- **API & Auth Client**: `tRPC` (`@trpc/client` + `@trpc/tanstack-react-query` + `@tanstack/react-query`) di `@/lib/trpc/*`, serta `better-auth/react` di `@/lib/auth/client.ts`.

> [!CAUTION]
> **DILARANG MENGINSTAL PUSTAKA UI BARU** (misal: Bootstrap, Material UI, Vuetify, DaisyUI, AntD, Chakra, dll.) tanpa izin eksplisit dari Project Manager (PM).

### 2.2. Standar Desain Anti AI-Slop (No Generic / Lazy UI)
AI Agent dilarang memproduksi tampilan bertaraf *"AI Slop"* (tampilan malas khas AI seperti layout generik monoton, gradient ungu-biru klise tanpa konteks, teks Lorem Ipsum, card polos tanpa interaksi, atau tombol tanpa status feedback).

**Standar UI yang WAJIB Diterapkan:**
1. **Interaktif & Menarik**:
   - Berikan **hover & focus-visible micro-interactions** pada setiap elemen interaktif (card lift, border highlight, button press effect).
   - Gunakan animasi masuk halus menggunakan `motion/react` atau CSS transitions dengan menghormati `prefers-reduced-motion`.
2. **State Feedback Lengkap (Zero Silent Actions)**:
   - **Loading State**: Tombol submit wajib menampilkan spinner/loading skeleton dan `disabled` saat memproses data.
   - **Feedback Toast**: Tampilkan feedback notifikasi jelas via `sonner` setelah aksi berhasil atau gagal.
   - **Empty State Menarik**: Dilarang hanya menampilkan teks "Data kosong". Gunakan komponen `EmptyState` dengan ikon Lucide yang relevan, penjelasan konteks ramah, dan tombol aksi (*Call to Action*).
   - **Konfirmasi Aksi Destruktif**: Gunakan `Dialog` sebelum menghapus atau mengubah data penting.
3. **Lokalisasi Format Indonesia**:
   - Format mata uang: `Rp 15.000.000` (`formatRupiah` dengan `id-ID`).
   - Format tanggal: `28 November 2026` (`formatDateId` dengan `id-ID`).
   - Label dan pesan error dalam Bahasa Indonesia yang profesional dan baku.

---

## 3. Aturan Khusus Backend: Arsitektur Modular Monolith (NestJS + Fastify + tRPC)

Backend KONEKSA dibangun di atas **NestJS + Node.js** dengan HTTP adapter **Fastify**, **tRPC** untuk API internal Next.js ↔ NestJS, **Drizzle ORM + PostgreSQL**, dan **Better Auth**. Backend menerapkan arsitektur **Modular Monolith**.

### 3.1. Konsep Dasar Modular Monolith & Dual Interface
- **Physical Monolith**: Seluruh modul backend berada dalam satu unit aplikasi deployable (`apps/server`) tanpa latensi jaringan antar-service mikro.
- **Logical Modules**: Kode dipisahkan secara tegas ke dalam modul NestJS di `apps/server/src/modules/<nama-modul>/` (aktif: `health`, `mail`, `audit`, `notification`, `organization`, `proposal`, `partnership`, `monitoring`; berikutnya: `program`, `verification`, `admin`).

Setiap modul domain memiliki **dua antarmuka publik**:
1. **External API Interface (Untuk Frontend)**:
   - Didefinisikan sebagai procedure pada `TrpcService` / sub-router tRPC (`/trpc/*`) dengan validasi **Zod** dan proteksi `protectedProcedure` / `roleProcedure(['...'])`.
   - Endpoint non-tRPC yang tetap berupa HTTP biasa: `/api/health` (health check) dan `/api/auth/*` (Better Auth handler).
   - Frontend mengonsumsi router secara end-to-end type-safe melalui `AppRouter` (`import type { AppRouter } from "server"`).
2. **Internal NestJS Provider Interface (Antar-Modul Backend)**:
   - Service domain NestJS (`@Injectable() <Domain>Service`) diekspor melalui `@Module({ exports: [...] })` agar dapat di-inject via NestJS Dependency Injection oleh modul lain maupun oleh `TrpcService`.
   - **ATURAN ISOLASI DATABASE**:
     - Modul lain **DILARANG KERAS** melakukan query atau manipulasi langsung (`db.insert`, `db.update`, `db.delete`) ke tabel milik modul lain.
     - Modul lain **WAJIB** memanggil method publik dari service NestJS pemilik domain.

### 3.2. Struktur Baku Tiap Modul Backend
Setiap modul di `apps/server/src/modules/<domain>/` mengikuti konvensi:

```text
apps/server/src/modules/<domain>/
├── <domain>.module.ts   # Deklarasi NestJS @Module (providers, controllers bila ada, exports)
├── <domain>.service.ts  # Business logic & Public NestJS Provider (Internal API antar-modul)
├── <domain>.router.ts   # Sub-router tRPC (External API) + skema validasi Zod (opsional saat modul punya tRPC)
├── <domain>.schema.ts   # Skema Zod & DTO input/output (bila kompleks)
└── <domain>.test.ts     # Automated unit & integration tests (atau di apps/server/test/)
```

### 3.3. Aturan Kepemilikan Data (Data Ownership)
- Setiap tabel database di `apps/server/src/db/schema/` dimiliki secara eksklusif oleh **satu modul**.
- Hanya service modul pemilik yang boleh melakukan transaksi *write/mutate* pada tabel tersebut.
- Modul lain yang memerlukan data agregasi harus memintanya melalui method publik service pemilik.

---

## 4. Quality Gate & Standar Verifikasi

Sebelum menyatakan pekerjaan selesai atau mengajukan commit/PR:
1. Jalankan quality check komprehensif (gunakan Node.js >=22/24 pada `PATH` untuk runtime NestJS/Next.js dan Bun untuk orkestrasi workspace):
   ```bash
   bun run verify
   ```
2. Pastikan seluruh tahapan lulus dengan **exit code 0**:
   - `bun run check`: Build kontrak server (`apps/server`) & typecheck TypeScript `apps/web`.
   - `bun run lint`: Prettier check & ESLint pada server dan web.
   - `bun run test`: Automated test server (`bun test` pada `dist/test/`) & contract test web.
   - `bun run build`: Build production server (`tsc`) & web (`next build`).
3. Gunakan standar **Conventional Commits** untuk riwayat commit git (`feat:`, `fix:`, `docs:`, `chore:`, `refactor:`, `test:`, `ci:`).

---

## 5. Keputusan Domain yang Wajib Diikuti (KONEKSA Core)

- Status kemitraan: `drafting`, `awaiting_approval`, `ongoing`, `completion_requested`, `completed`, `cancelled`. Semua perpindahan lewat `assertTransition` di `apps/server/src/modules/partnership/partnership.state.ts`; jangan menulis kolom `status` di tempat lain.
- Persetujuan disimpan per versi di tabel `approvals`; mengubah isi kesepakatan = versi baru.
- Konstanta domain (kategori, jenis kerja sama, status, label) hanya didefinisikan di `apps/server/src/shared/domain.ts` dan diimpor web lewat `server` / `@/lib/domain`.
- Pemda hanya membaca (area `/pemda`); tidak ada procedure mutasi kemitraan untuk role `pemda`. Pengecualian yang tidak mengubah kemitraan: `monitoring.remind` (notifikasi + audit) dan `monitoring.setVerified` (verifikasi organisasi).
- Peristiwa yang perlu diketahui role lain memanggil `NotificationService.toUsers`/`toStaff` di dalam transaksi yang sama; penerima organisasi diambil lewat `OrganizationService.ownerIds`.
- Email memakai `MailService`; jangan memanggil provider email langsung dari modul lain.
