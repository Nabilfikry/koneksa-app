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
- **Pemilih Tanggal**: `react-day-picker`, hanya lewat `@/components/ui/date-picker`.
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
- **Logical Modules**: Kode dipisahkan secara tegas ke dalam modul NestJS di `apps/server/src/modules/<nama-modul>/` (aktif: `account`, `audit`, `auth`, `health`, `mail`, `media`, `monitoring`, `notification`, `organization`, `partnership`, `proposal`; berikutnya: `program`, `verification`, `admin`).
- **Kernel** (`shared/`, `config/`, `db/`, `trpc/trpc.ts`) dipakai semua modul dan tidak boleh mengenal modul mana pun.
- **Perakit aplikasi** (`app.bootstrap.ts`, `app.module.ts`, `trpc/trpc.module.ts`, `trpc/trpc.service.ts`) adalah satu-satunya kode di luar modul yang boleh mengimpor modul. `TrpcService` hanya menggabungkan router dan membuat context; tidak mendefinisikan procedure.

Setiap modul domain memiliki **dua antarmuka publik**:
1. **External API Interface (Untuk Frontend)**:
   - Didefinisikan di `<domain>.router.ts` sebagai provider `@Injectable() <Domain>Router` dengan validasi **Zod** dan guard dari `trpc/trpc.ts` (`protectedProcedure`, `roleProcedure([...])`, `orgProcedure`, `verifiedOrgProcedure`, `umkmProcedure`, `pemdaProcedure`).
   - Router tipis: validasi, guard, lalu delegasi ke service **modulnya sendiri**. Tanpa query database dan tanpa aturan bisnis.
   - Endpoint non-tRPC yang tetap berupa HTTP biasa: `/api/health`, `/api/auth/*` (Better Auth handler), dan `/api/uploads/*` (penyajian berkas).
   - Frontend mengonsumsi router secara end-to-end type-safe melalui `AppRouter` (`import type { AppRouter } from "server/contract"`).
2. **Internal NestJS Provider Interface (Antar-Modul Backend)**:
   - `index.ts` adalah satu-satunya pintu masuk modul. Modul lain mengimpor `../<domain>/index.js`, bukan berkas di dalamnya.
   - Service yang diekspor `index.ts` juga terdaftar di `@Module({ exports: [...] })` dan di-inject lewat NestJS DI.
   - Dependensi antar modul satu arah dan tidak melingkar. Petanya ada di `ALLOWED_DEPENDENCIES` (`apps/server/test/arch-modules.test.ts`); menambah panah baru adalah keputusan arsitektur yang harus dijelaskan di PR.

### 3.2. Struktur Baku Tiap Modul Backend
Setiap modul di `apps/server/src/modules/<domain>/` mengikuti konvensi:

```text
apps/server/src/modules/<domain>/
├── index.ts             # WAJIB: antarmuka publik modul (satu-satunya yang boleh diimpor modul lain)
├── <domain>.module.ts   # WAJIB: deklarasi NestJS @Module (imports, providers, exports)
├── <domain>.service.ts  # Business logic & provider publik; pecah per tanggung jawab bila membesar
├── <domain>.router.ts   # Sub-router tRPC (bila modul diekspos ke frontend)
├── <domain>.schema.ts   # Skema Zod & tipe input (bila dipakai router dan service)
└── <domain>.state.ts    # State machine domain (bila ada status)
```

Test berada di `apps/server/test/`. Buat hanya berkas yang dibutuhkan.

### 3.3. Aturan Kepemilikan Data (Data Ownership)
- Nama berkas skema menyatakan pemiliknya: tabel di `apps/server/src/db/schema/<modul>.ts` hanya boleh dipakai (dibaca maupun ditulis) oleh `modules/<modul>/`. Contoh: `users` milik `account`, bukan `auth`.
- Modul lain **WAJIB** memanggil method publik service pemilik. Bila butuh filter atau kolom turunan dalam satu query, service pemilik menyediakan potongan SQL (contoh: `AccountService.isActive`, `OrganizationService.stageSql`).
- Operasi atomik lintas modul: oper `tx` ke method service pemilik, jangan membuka transaksi kedua.
- Pengecualian hanya `db/seed.ts` (data demo) dan referensi foreign key antar berkas skema.

### 3.4. Modul Fitur Frontend (`apps/web/src/modules/`)
- Satu folder per fitur: `auth`, `dashboard`, `landing`, `media`, `monitoring`, `notification`, `organization`, `partnership`, `proposal`, `shell`.
- Berkas di **akar** modul bersifat publik (`@/modules/proposal/ProposalsView`); subfolder (`components/`, `lib/`) **privat**. Sengaja tanpa `index.ts` agar halaman tidak ikut membundel komponen yang tidak dipakai.
- Arah lapisan: `app/` → `modules/` → `components/` → `lib/`. Lapisan bawah tidak mengimpor lapisan atas.
- `app/` hanya berisi berkas khusus Next.js. `page.tsx` tipis: metadata, guard tampilan, lalu satu view dari modul.
- `components/koneksa/` hanya untuk UI generik tanpa tRPC dan tanpa pengetahuan domain fitur.
- Tipe data API diambil dari `RouterOutputs` (`@/lib/trpc/types`); jangan menulis ulang DTO.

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
   - `bun run test`: Automated test server (`bun test` pada `dist/test/`) & test web, termasuk test kepatuhan arsitektur.
   - `bun run build`: Build production server (`tsc`) & web (`next build`).
3. Saat menata modul, jalankan test kepatuhan arsitektur saja (tanpa database):
   ```bash
   bun run test:arch
   ```
   Bila gagal, perbaiki kodenya. Ubah peta/daftar izin di `test/arch-*.test.ts` hanya bila arsitekturnya memang diputuskan berubah, dan jelaskan di PR.
4. Gunakan standar **Conventional Commits** untuk riwayat commit git (`feat:`, `fix:`, `docs:`, `chore:`, `refactor:`, `test:`, `ci:`).

---

## 5. Keputusan Domain yang Wajib Diikuti (KONEKSA Core)

- Status kemitraan: `drafting`, `awaiting_approval`, `ongoing`, `completion_requested`, `completed`, `cancelled`. Semua perpindahan lewat `assertTransition` di `apps/server/src/modules/partnership/partnership.state.ts`; jangan menulis kolom `status` di tempat lain. Status proposal memakai pola yang sama di `modules/proposal/proposal.state.ts`.
- Persetujuan disimpan per versi di tabel `approvals`; mengubah isi kesepakatan = versi baru.
- Konstanta domain (kategori, jenis kerja sama, status, label) hanya didefinisikan di `apps/server/src/shared/domain.ts` dan diimpor web lewat `server` / `@/lib/domain`.
- Pemda hanya membaca (area `/pemda`); tidak ada procedure mutasi kemitraan untuk role `pemda`. Pengecualian yang tidak mengubah kemitraan: `monitoring.remind` (notifikasi + audit) dan `monitoring.setVerified` (verifikasi organisasi). `monitoring.setAccountStatus` (nonaktifkan/aktifkan akun UMKM/Mitra) khusus role `admin`.
- Peristiwa yang perlu diketahui role lain memanggil `NotificationService.toUsers`/`toStaff` di dalam transaksi yang sama; penerima organisasi diambil lewat `OrganizationService.ownerIds`.
- Email memakai `MailService`; jangan memanggil provider email langsung dari modul lain.
