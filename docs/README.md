# Dokumentasi Koneksa Platform

Stack: **Next.js (App Router) + React + TypeScript** (`apps/web`) · **NestJS + Fastify + Node.js** (`apps/server`) ·
**tRPC + TanStack Query** · **PostgreSQL + Drizzle ORM** · **Better Auth** · **Tailwind CSS v4 + shadcn/ui** ·
**Vercel Services** + **Neon**. Rincian dan status integrasi: [CURRENT-STACK.md](tech-stack/CURRENT-STACK.md).

Setiap developer & AI coding agent wajib mematuhi **alur kerja 3-tahap**:
1. **Pragmatisme**: Terapkan prinsip `ponytail` (solusi paling sederhana, anti-overengineering, minimalkan diff) dan cek [stack aktif](tech-stack/CURRENT-STACK.md) sebelum memakai paket apa pun.
2. **Dokumentasi Terkait**: Baca spesifikasi fitur di PRD dan rancangan data di ERD kanonis sebelum menulis kode.
3. **Contoh UI Frontend**: Rujuk [FRONTEND-UI-EXAMPLES.md](design-system/FRONTEND-UI-EXAMPLES.md) dan blueprint di [`docs/design-system/examples/`](design-system/examples/) setiap kali mengimplementasikan UI (contoh masih berformat Vue — porting ke React / Next.js + shadcn/ui, jangan disalin).

| Kebutuhan | Acuan |
|---|---|
| **Aturan Utama AI Agent (Wajib Pre-reading, Anti AI-Slop, Modular Monolith)** | [AGENTS.md](../AGENTS.md), [GEMINI.md](../GEMINI.md) |
| Lingkup 32 fitur / 64 FR | [PRD](PRD/PRD-KONEKSA-PLATFORM.md) |
| **Lingkup MVP yang sudah dibangun (FR -> status)** | [KONEKSA Core MVP](PRD/KONEKSA-CORE-MVP.md) |
| Spesifikasi fitur baru | [Template PRD](PRD/PRD-TEMPLATE.md) |
| Rancangan data dan invariant kanonis | [ERD](analysis/RANCANGAN_ERD_KONEKSA.md) |
| Pengarah skema Drizzle dan kontrak fitur | [Skema](analysis/DATABASE-SCHEMA.md) |
| Analisis/use case (Visual Paradigm) | [Analisis sistem](analysis/SYSTEM-ANALYST-GUIDELINES.md) |
| Kontrak API tRPC, Better Auth, RBAC | [API](analysis/API-SPECIFICATION-GUIDE.md) |
| UI (acuan MaterialM), token, dan contoh konkret | [Baseline](design-system/BASELINE-DESIGN.md), [Tokens](design-system/DESIGN-TOKENS.md), [Contoh UI Frontend](design-system/FRONTEND-UI-EXAMPLES.md) |
| Strategi styling React / Tailwind v4 | [Styling](design-system/STYLING.md) |
| Struktur fitur | [Pengembangan](guidelines/FEATURE-DEVELOPMENT-GUIDE.md), [Clean Code](guidelines/CLEAN-CODE.md) |
| Pola data fetching, cache, dan performa navigasi | [Laporan optimasi navigasi](reports/OPTIMASI-NAVIGASI.md) |
| Verifikasi | [Testing](guidelines/AGENT-UNIT-TESTING.md) |
| Commit, push dan PR | [Git workflow](guidelines/GIT-WORKFLOW.md) |
| Deploy ke Vercel (web + API satu project) | [Deploy Vercel](guidelines/DEPLOY-VERCEL.md) |
| Stack aktif dan keterbatasan | [Stack](tech-stack/CURRENT-STACK.md) |
| Dependensi baru | [Prosedur stack](tech-stack/STACK-ADDITION-GUIDELINES.md) |

Baca bagian yang terkait tugas. PRD/ERD menyatakan kebutuhan/rancangan, bukan bukti
bahwa fitur sudah selesai. Telusuri kode, skema Drizzle, migrasi dan test sebelum menyatakan status.
Perbarui sumber yang berubah, bukan menambahkan versi kontrak paralel.

## Alat pendukung tim

| Kebutuhan | Alat |
|---|---|
| UI/UX Design | Figma |
| System Modeling | Visual Paradigm |
| Project Management | Jira (project key `KSA`) |
| Version Control | Git + GitHub |
| Editor | Visual Studio Code |
