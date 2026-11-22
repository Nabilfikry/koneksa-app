# KONEKSA Platform

> Platform Kolaborasi UMKM dan Mitra Industri dengan Dukungan Pengelolaan Program serta Monitoring Pemerintah Daerah.

## Tim Pengembang (Techcomfest 2027)

- **Nabil Fikry Khaidar** — Fullstack Developer
- **Hilmiyah Nafisah** — Project Manager
- **Raissa Athaya Putri** — UI/UX Designer

---

## Tech Stack

| Layer | Teknologi |
|---|---|
| **Monorepo** | Bun Workspaces |
| **Frontend** | SvelteKit, Svelte 5 (Runes), TypeScript |
| **Backend** | Elysia.js, Bun |
| **Database** | PostgreSQL |
| **ORM** | Drizzle ORM |
| **Authentication** | Better Auth |
| **Authorization** | Server-side RBAC + Ownership |
| **Styling** | Tailwind CSS v4 |
| **UI Components** | shadcn-svelte |
| **Charts** | LayerChart |
| **Data Tables** | TanStack Table |
| **Animation** | Svelte Transitions (GSAP opsional) |
| **API Integration** | Eden Treaty (`@elysiajs/eden`) |
| **Testing** | Bun Test, Svelte Check, ESLint, Prettier |
| **Deployment** | Docker, VPS |

---

## Struktur Monorepo

```text
koneksa-app/
├── .github/
│   └── workflows/
│       └── ci.yml               # GitHub Actions CI Quality Gate
├── apps/
│   ├── server/                  # Backend API (Elysia.js + Bun + Drizzle + Better Auth)
│   │   ├── src/
│   │   │   ├── config/          # Environment configuration
│   │   │   ├── db/              # Database connection & Drizzle schemas
│   │   │   ├── lib/             # Better Auth instance
│   │   │   ├── modules/         # Domain-based modular routes (health, ping, etc.)
│   │   │   ├── plugins/         # Elysia plugins (auth, roles)
│   │   │   └── index.ts         # Elysia server entrypoint & Type export
│   │   ├── test/                # Backend automated unit & integration tests
│   │   └── drizzle.config.ts    # Drizzle Kit configuration
│   └── web/                     # Frontend App (SvelteKit + Svelte 5 + shadcn-svelte)
│       ├── src/
│       │   ├── lib/             # Components, API treaty client, utils
│       │   └── routes/          # SvelteKit route groups: (public), (auth), (dashboard)
│       └── test/                # Frontend automated tests (Eden Treaty integration test)
├── docs/                        # Dokumentasi arsitektur, PRD (64 FR), ERD, Panduan tim
├── package/                     # Folder paket lokal (dipertahankan untuk kebutuhan modul lokal)
├── package.json                 # Monorepo root scripts & workspaces config
├── bun.lock                     # Unified Bun lockfile
└── README.md
```

---

## Prasyarat Environment

- **Bun**: v1.2.0 atau lebih baru (direkomendasikan v1.4.x)
- **Node.js**: v20+ (opsional untuk tooling kompatibilitas)
- **PostgreSQL**: v15+ (lokal atau Docker)

---

## Panduan Setup Awal

1. **Clone repository dan install dependensi**:
   ```bash
   bun install
   ```

2. **Konfigurasi Environment Variables**:
   - Salin environment variable backend:
     ```bash
     cd apps/server
     cp .env.example .env
     ```
     Sesuaikan `DATABASE_URL`, `BETTER_AUTH_SECRET`, dan `BETTER_AUTH_URL`.
   - Salin environment variable frontend:
     ```bash
     cd ../web
     cp .env.example .env
     ```
     Sesuaikan `PUBLIC_API_URL` (default: `http://localhost:3000`).

---

## Menjalankan Aplikasi

Jalankan perintah dari **root folder** repository:

| Kebutuhan | Perintah | Keterangan |
|---|---|---|
| **Frontend + Backend** | `bun run dev` | Menjalankan SvelteKit (:5173) & Elysia (:3000) bersamaan |
| **Frontend saja** | `bun run dev:web` | Menjalankan SvelteKit di `http://localhost:5173` |
| **Backend saja** | `bun run dev:server` | Menjalankan Elysia di `http://localhost:3000` |

---

## Quality Gate & Testing

Sebelum membuka Pull Request (PR), jalankan:

```bash
bun run verify
```

Perintah `verify` menjalankan seluruh rantai verifikasi kualitas secara berurutan:
1. `bun run check`: Pemeriksaan tipe TypeScript pada server dan SvelteKit diagnostics pada web.
2. `bun run lint`: Pengecekan formatting Prettier dan linting ESLint.
3. `bun run test`: Eksekusi automated unit test server & integration test frontend.
4. `bun run build`: Memastikan aplikasi frontend dan backend sukses di-compile tanpa error.

Perintah satuan:
- `bun run check` — TypeScript & Svelte diagnostics
- `bun run lint` — Linter & Prettier check
- `bun run format` — Auto-format source code
- `bun run test` — Menjalankan `bun test` pada seluruh workspace
- `bun run build` — Build production frontend & backend

---

## Panduan Pengembangan Developer

### 1. Di mana Menambahkan Page Baru?
Lokasi: `apps/web/src/routes/`
- **Halaman Publik**: Tambahkan pada route group `apps/web/src/routes/(public)/` (misal: `about/+page.svelte`, `program/+page.svelte`).
- **Autentikasi**: Tambahkan pada route group `apps/web/src/routes/(auth)/`.
- **Dashboard per Role**:
  - UMKM: `apps/web/src/routes/(dashboard)/dashboard/umkm/`
  - Mitra Industri: `apps/web/src/routes/(dashboard)/dashboard/mitra/`
  - Pemerintah Daerah: `apps/web/src/routes/(dashboard)/dashboard/pemda/`
  - Superadmin: `apps/web/src/routes/(dashboard)/dashboard/admin/`

### 2. Di mana Menambahkan Reusable Component Baru?
Lokasi: `apps/web/src/lib/components/`
- Komponen domain/aplikasi: Buat di `apps/web/src/lib/components/` (misal: `ProductCard.svelte`, `KpiMetric.svelte`).
- Komponen UI dasar shadcn: Tambahkan via CLI shadcn atau simpan di `apps/web/src/lib/components/ui/`.
- Import komponen menggunakan alias `$lib/components/...`.

### 3. Di mana Menambahkan Endpoint API Baru?
Lokasi: `apps/server/src/modules/`
- Buat folder domain baru di `apps/server/src/modules/<nama-fitur>/index.ts`.
- Daftarkan modul ke router utama di `apps/server/src/index.ts`.
- Tipe API otomatis diekspor melalui `export type App = typeof app;` dan langsung terbaca secara end-to-end type-safe pada frontend melalui Eden Treaty (`$lib/api`).

### 4. Di mana Menambahkan Test Baru?
- **Backend Tests**: Tambahkan file `.test.ts` di folder `apps/server/test/` (misal: `apps/server/test/<fitur>.test.ts`).
- **Frontend / Integration Tests**: Tambahkan file `.test.ts` di folder `apps/web/test/`.
- Jalankan via `bun test` atau `bun run test`.

### 5. Penggunaan Eden Treaty di Frontend
Gunakan helper klien typed yang sudah dikonfigurasi:
```svelte
<script lang="ts">
  import { api } from '$lib/api';

  async function loadData() {
    // Memiliki autocompletion dan type-checking penuh dari backend Elysia
    const { data, error } = await api.api.v1.ping.get();
    if (!error) {
      console.log(data.message);
    }
  }
</script>
```

---

## Kebijakan & Aturan Tim

1. **Prinsip Ponytail**: Utamakan solusi paling sederhana yang menyelesaikan masalah, hindari overengineering dan wrapper yang tidak dibutuhkan.
2. **Database Migrations**: Jangan menjalankan migrasi langsung ke production atau mengubah schema tanpa persetujuan Project Manager (PM) dan analisis ERD kanonis.
3. **Git Workflow**: Jangan melakukan direct commit atau push ke branch `main`. Gunakan feature branch (`feat/nama-fitur`) dan ajukan PR dengan status CI lolos (`bun run verify`).
4. **Aturan AI Coding Agent**: Wajib membaca dokumentasi kanonis di `docs/` sebelum implementasi, mematuhi whitelist library frontend (anti AI-slop dengan interaktivitas tinggi), dan menerapkan arsitektur backend Modular Monolith (Dual Interface) sesuai panduan di [AGENTS.md](./AGENTS.md) dan [GEMINI.md](./GEMINI.md).
