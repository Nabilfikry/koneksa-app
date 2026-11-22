# GEMINI.md — Aturan dan Konvensi KONEKSA

> Petunjuk resmi dan batasan arsitektur untuk Google Antigravity & AI Coding Agents di repositori KONEKSA.
> Seluruh pedoman lengkap terdokumentasi di [AGENTS.md](./AGENTS.md).

---

## 1. Aturan Wajib: Baca Dokumentasi Sebelum Implementasi
Sebelum membuat atau mengubah kode apapun:
1. Baca [PRD KONEKSA](docs/PRD/PRD-KONEKSA-PLATFORM.md) untuk memastikan nomor FR (64 FR), batasan bisnis (15 BR), dan acceptance criteria.
2. Baca [Rancangan ERD](docs/analysis/RANCANGAN_ERD_KONEKSA.md) dan [Database Schema](docs/analysis/DATABASE-SCHEMA.md) untuk invariant data dan foreign keys.
3. Baca [Spesifikasi API](docs/analysis/API-SPECIFICATION-GUIDE.md) untuk kontrak endpoint, DTO, dan hak akses (RBAC).
4. Baca [Design Tokens](docs/design-system/DESIGN-TOKENS.md) dan [Contoh UI](docs/design-system/FRONTEND-UI-EXAMPLES.md) untuk standar visual.
5. **Dilarang keras berhalusinasi** atau mengasumsikan requirement tanpa referensi kanonis di `docs/`.

---

## 2. Aturan Frontend: Whitelist Library, Interaktif, & Anti AI-Slop
1. **Hanya gunakan library yang disediakan di workspace `apps/web`**:
   - `shadcn-svelte` (`$lib/components/ui/*`)
   - `Tailwind CSS v4` (gunakan token KONEKSA)
   - `lucide-svelte`
   - `svelte-sonner` (toast feedback)
   - `layerchart` (visualisasi data/chart)
   - `@tanstack/svelte-table` (data tables)
   - Native Svelte 5 Transitions & `gsap` (animasi & micro-interactions)
   - Eden Treaty (`$lib/api.ts`)
   - **DILARANG menambah library UI eksternal baru tanpa izin PM.**
2. **Kualitas Anti AI-Slop**:
   - Buat antarmuka yang hidup, responsif, dan menarik.
   - Sediakan hover/active micro-interactions dan transisi masuk halus.
   - Sediakan state lengkap: Loading spinner/skeleton, Empty state informatif + CTA, dan Error state ramah.
   - Format angka mata uang Rupiah (`id-ID`) dan tanggal lokal Indonesia.

---

## 3. Aturan Backend: Arsitektur Monolith Modular
1. **Dual Interface**:
   - **External HTTP Interface (Frontend)**: Sub-router Elysia (`/v1/<domain>`) dengan TypeBox validation (`t.Object`) diekspos melalui Eden Treaty.
   - **Internal Public Service Interface (Antar-Modul)**: Tiap modul mengekspor service publik di `src/modules/<domain>/service.ts`.
2. **Isolasi Database**:
   - Modul lain **DILARANG query/mutate langsung tabel milik modul lain**.
   - Akses data lintas domain wajib melalui Public Service Interface milik modul pemilik domain.
3. **Struktur Modul Standar**:
   - `index.ts`: Controller / router Elysia + export public service
   - `service.ts`: Business logic & public service methods
   - `schema.ts`: Skema TypeBox & DTOs
   - `types.ts`: Domain types
   - `*.test.ts`: Automated tests

---

## 4. Quality Gate
Sebelum commit atau serah terima, wajib jalankan:
```bash
bun run verify
```
Harus lulus 100% exit code 0 (`check`, `lint`, `test`, `build`).
