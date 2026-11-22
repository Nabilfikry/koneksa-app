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
| **Fitur & Logika Bisnis** | [`docs/PRD/PRD-KONEKSA-PLATFORM.md`](docs/PRD/PRD-KONEKSA-PLATFORM.md)<br>[`docs/PRD/PRD-TEMPLATE.md`](docs/PRD/PRD-TEMPLATE.md) | Nomor FR (64 FR), Business Rules (15 BR), Acceptance Criteria, aktor/role yang terlibat. |
| **Database & Skema Data** | [`docs/analysis/RANCANGAN_ERD_KONEKSA.md`](docs/analysis/RANCANGAN_ERD_KONEKSA.md)<br>[`docs/analysis/DATABASE-SCHEMA.md`](docs/analysis/DATABASE-SCHEMA.md) | Relasi entitas, tipe data kolom, foreign key, nullability, invariant, soft delete. |
| **API & Hak Akses (RBAC)** | [`docs/analysis/API-SPECIFICATION-GUIDE.md`](docs/analysis/API-SPECIFICATION-GUIDE.md)<br>[`docs/analysis/SYSTEM-ANALYST-GUIDELINES.md`](docs/analysis/SYSTEM-ANALYST-GUIDELINES.md) | Struktur endpoint REST, validasi schema, role guard (UMKM, Mitra, Pemda, Admin), dan ownership check. |
| **UI & Styling Frontend** | [`docs/design-system/BASELINE-DESIGN.md`](docs/design-system/BASELINE-DESIGN.md)<br>[`docs/design-system/DESIGN-TOKENS.md`](docs/design-system/DESIGN-TOKENS.md)<br>[`docs/design-system/FRONTEND-UI-EXAMPLES.md`](docs/design-system/FRONTEND-UI-EXAMPLES.md)<br>[`docs/design-system/STYLING.md`](docs/design-system/STYLING.md) | Komponen shadcn yang dipakai, CSS variables/tokens, hierarki visual, mobile responsiveness. |
| **Alur Kerja & Standar Kode** | [`docs/guidelines/FEATURE-DEVELOPMENT-GUIDE.md`](docs/guidelines/FEATURE-DEVELOPMENT-GUIDE.md)<br>[`docs/guidelines/CLEAN-CODE.md`](docs/guidelines/CLEAN-CODE.md)<br>[`docs/guidelines/GIT-WORKFLOW.md`](docs/guidelines/GIT-WORKFLOW.md) | Struktur folder modul, testing requirement, konvensi commit. |
| **Status & Batasan Stack** | [`docs/tech-stack/CURRENT-STACK.md`](docs/tech-stack/CURRENT-STACK.md)<br>[`docs/tech-stack/STACK-ADDITION-GUIDELINES.md`](docs/tech-stack/STACK-ADDITION-GUIDELINES.md) | Stack aktif, pustaka yang diizinkan, prosedur jika ingin menambah dependensi baru. |

---

## 2. Aturan Khusus Frontend: Whitelist Library, Interaktivitas Tinggi, & Anti AI-Slop

### 2.1. Strict Library Whitelist (Hanya Pustaka yang Disediakan)
Frontend KONEKSA dibangun di atas **SvelteKit + Svelte 5 (Runes) + TypeScript**. AI Agent **HANYA** boleh menggunakan pustaka yang telah disediakan di workspace `apps/web`:

- **UI Primitives & Components**: `shadcn-svelte` (`$lib/components/ui/*`).
  *Gunakan komponen resmi shadcn (Button, Dialog, Card, DropdownMenu, Select, Input, Table, dll.). Dilarang membuat tombol atau modal custom manual yang menduplikasi fungsi shadcn.*
- **Styling**: `Tailwind CSS v4`, `tailwind-variants`, `clsx`, `tailwind-merge`.
  *Gunakan token semantik KONEKSA (`primary`, `secondary`, `accent`, `muted`, `destructive`, `border`, `ring`).*
- **Icons**: `lucide-svelte`.
- **Feedback & Notifikasi**: `svelte-sonner` (`toast.success()`, `toast.error()`, `toast.loading()`, `toast.promise()`).
- **Data Visualization & Charts**: `layerchart` (dengan scale D3 bawaan). ECharts bersifat opsional hanya jika diinstruksikan secara eksplisit.
- **Data Tables**: `@tanstack/svelte-table` (untuk tabel dengan filtering, sorting, pagination, dan row selection).
- **Animasi & Interaktivitas**:
  - Native Svelte 5 Transitions (`in:fly`, `out:fade`, `slide`, `crossfade`).
  - `gsap` untuk interaksi kompleks, scroll effects, stagger list entries, dan visual delight.
- **API Client**: Eden Treaty (`$lib/api.ts`).

> [!CAUTION]
> **DILARANG MENGINSTAL PUSTAKA UI BARU** (misal: Bootstrap, Material UI, Vuetify, DaisyUI, AntD, Flowbite, Chakra, dll.) tanpa izin eksplisit dari Project Manager (PM).

### 2.2. Standar Desain Anti AI-Slop (No Generic / Lazy UI)
AI Agent dilarang memproduksi tampilan bertaraf *"AI Slop"* (tampilan malas khas AI seperti layout generik monoton, gradient ungu-biru klise tanpa konteks, teks Lorem Ipsum, card polos tanpa interaksi, atau tombol tanpa status feedback).

**Standar UI yang WAJIB Diterapkan:**
1. **Interaktif & Menarik**:
   - Berikan **hover & focus-visible micro-interactions** pada setiap elemen interaktif (card lift, border highlight, button press effect).
   - Gunakan transisi masuk (*entrance animations*) halus menggunakan Svelte transitions atau GSAP `stagger` saat menampilkan daftar data baru.
2. **State Feedback Lengkap (Zero Silent Actions)**:
   - **Loading State**: Tombol submit wajib menampilkan spinner/loading skeleton dan disabled saat memproses data.
   - **Feedback Toast**: Tampilkan feedback notifikasi jelas via `svelte-sonner` setelah aksi berhasil atau gagal.
   - **Empty State Menarik**: Dilarang hanya menampilkan teks "Data kosong". Sediakan ilustrasi/ikon Lucide yang relevan, penjelasan konteks yang ramah, dan tombol aksi (*Call to Action*).
   - **Konfirmasi Aksi Destruktif**: Gunakan `Dialog` / `AlertDialog` sebelum menghapus atau mengubah data penting.
3. **Lokalisasi Format Indonesia**:
   - Format mata uang: `Rp 15.000.000` (`new Intl.NumberFormat('id-ID', { style: 'currency', currency: 'IDR' })`).
   - Format tanggal: `22 November 2026` (`new Intl.DateTimeFormat('id-ID', ...)`).
   - Label dan pesan error dalam Bahasa Indonesia yang profesional dan baku.

---

## 3. Aturan Khusus Backend: Arsitektur Monolith Modular (Modular Monolith)

Backend KONEKSA dibangun di atas **Elysia.js + Bun + Drizzle ORM + Better Auth**. Backend menerapkan arsitektur **Modular Monolith** untuk memastikan performa tinggi, kemudahan navigasi, dan isolasi domain yang rapi.

### 3.1. Konsep Dasar Modular Monolith
- **Physical Monolith**: Seluruh modul backend berada dalam satu unit aplikasi deployable (`apps/server`) tanpa latensi jaringan antar-service mikro.
- **Logical Modules**: Kode dipisahkan secara tegas ke dalam modul-modul domain di `apps/server/src/modules/<nama-modul>/` (misal: `health`, `auth`, `umkm`, `mitra`, `pemda`, `program`, `proposal`, `kurasi`, `monitoring`).

### 3.2. Best Practice Dual Interface (Dua Jalur Akses Publik)

Tiap modul domain memiliki **dua antarmuka publik**:

```text
┌────────────────────────────────────────────────────────┐
│                      FRONTEND                          │
│               (SvelteKit via Eden Treaty)              │
└───────────────────────────┬────────────────────────────┘
                            │ (1) HTTP External Interface
                            ▼
┌────────────────────────────────────────────────────────┐
│                 apps/server/src/modules/               │
│                                                        │
│  ┌───────────────────────┐   (2) Public Service Call   │
│  │     Modul PROPOSAL    │ ──────────────────────────┐ │
│  │   (src/modules/       │                           │ │
│  │    proposal/)         │                           │ │
│  └───────────────────────┘                           │ │
│                                                      ▼ │
│                                 ┌──────────────────────┐
│                                 │     Modul PROGRAM    │
│                                 │   (src/modules/      │
│                                 │    program/)         │
│                                 │                      │
│                                 │  - Controller / HTTP │
│                                 │  - ProgramService    │
│                                 │    (Public Interface)│
│                                 └──────────┬───────────┘
│                                            │
│                                            ▼
│                                 ┌──────────────────────┐
│                                 │ Database: programs   │
│                                 └──────────────────────┘
└────────────────────────────────────────────────────────┘
```

#### Jalur 1: External HTTP Interface (Untuk Frontend)
- Didefinisikan di `apps/server/src/modules/<domain>/index.ts` sebagai sub-router Elysia dengan prefix `/v1/<domain>`.
- Wajib memiliki skema validasi tipe input/output menggunakan TypeBox (`t.Object`).
- Diproteksi menggunakan plugin auth & macro role jika membutuhkan otorisasi (`auth: true, roles: ['...']`).
- Frontend mengonsumsi modul ini secara type-safe melalui Eden Treaty:
  ```ts
  // Di frontend (SvelteKit)
  const { data, error } = await api.api.v1.program.get();
  ```

#### Jalur 2: Internal Public Service Interface (Untuk Modul Backend Lain)
- Didefinisikan di `apps/server/src/modules/<domain>/service.ts` dan diekspor sebagai service class/object publik (misal: `export const programService = new ProgramService()`).
- **ATURAN ISOLASI DATABASE**:
  - Modul lain **DILARANG KERAS** melakukan query atau manipulasi langsung (`db.insert`, `db.update`, `db.delete`) ke tabel milik modul ini.
  - Modul lain **WAJIB** memanggil method publik dari service modul pemilik domain:
    ```ts
    // Benar: Memanggil Public Service Interface modul program
    import { programService } from '../program/service';

    export class ProposalService {
      async submitProposal(programId: string, payload: any) {
        const isEligible = await programService.checkProgramEligibility(programId);
        // ...
      }
    }
    ```
    *Keuntungan: In-process memory call, 0ms network latency, full TypeScript type-safety, dan business rules program tetap terenkapsulasi di dalam modul program.*

### 3.3. Struktur Baku Tiap Modul Backend
Setiap modul di `apps/server/src/modules/<domain>/` wajib mengikuti konvensi file berikut:

```text
apps/server/src/modules/<domain>/
├── index.ts        # Controller / Sub-router Elysia (External API) + re-export Public Service
├── service.ts      # Business logic & Public Service methods (Internal API antar-modul)
├── schema.ts       # Validasi Elysia (TypeBox t.Object) & DTO input/output
├── types.ts        # Tipe TypeScript domain & interface internal
└── [domain].test.ts# Automated unit & integration tests untuk modul tersebut
```

### 3.4. Aturan Kepemilikan Data (Data Ownership)
- Setiap tabel database di `apps/server/src/db/schema/` dimiliki secara eksklusif oleh **satu modul**.
- Hanya service modul pemilik yang boleh melakukan transaksi *write/mutate* pada tabel tersebut.
- Modul lain yang memerlukan data agregasi harus memintanya melalui method publik service pemilik.

---

## 4. Quality Gate & Standar Verifikasi

Sebelum menyatakan pekerjaan selesai atau mengajukan commit/PR:
1. Jalankan quality check komprehensif:
   ```bash
   bun run verify
   ```
2. Pastikan seluruh tahapan lulus dengan **exit code 0**:
   - `bun run check`: Diagnostics TypeScript server & SvelteKit web.
   - `bun run lint`: Prettier check & ESLint rules.
   - `bun run test`: Seluruh automated test lulus 100%.
   - `bun run build`: Build production web & server sukses tanpa error.
3. Gunakan standar **Conventional Commits** untuk riwayat commit git (`feat:`, `fix:`, `docs:`, `chore:`, `refactor:`, `test:`, `ci:`).
