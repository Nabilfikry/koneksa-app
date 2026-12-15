# GEMINI.md — Aturan dan Konvensi KONEKSA

> Petunjuk resmi dan batasan arsitektur untuk Google Antigravity & AI Coding Agents di repositori KONEKSA.
> Seluruh pedoman lengkap terdokumentasi di [AGENTS.md](./AGENTS.md).

---

## 1. Aturan Wajib: Baca Dokumentasi Sebelum Implementasi
Sebelum membuat atau mengubah kode apapun:
1. Baca [PRD KONEKSA](docs/PRD/PRD-KONEKSA-PLATFORM.md) untuk memastikan nomor FR (64 FR), batasan bisnis (15 BR), dan acceptance criteria.
2. Baca [Rancangan ERD](docs/analysis/RANCANGAN_ERD_KONEKSA.md) dan [Database Schema](docs/analysis/DATABASE-SCHEMA.md) untuk invariant data dan foreign keys.
3. Baca [Spesifikasi API](docs/analysis/API-SPECIFICATION-GUIDE.md) untuk kontrak tRPC, Better Auth, dan hak akses (RBAC).
4. Baca [Design Tokens](docs/design-system/DESIGN-TOKENS.md) dan [Contoh UI](docs/design-system/FRONTEND-UI-EXAMPLES.md) untuk standar visual.
5. **Dilarang keras berhalusinasi** atau mengasumsikan requirement tanpa referensi kanonis di `docs/`.

---

## 2. Aturan Frontend: Whitelist Library, Interaktif, & Anti AI-Slop
1. **Hanya gunakan library yang disediakan di workspace `apps/web`** (Next.js App Router + React + TypeScript):
   - `shadcn/ui` (`@/components/ui/*`) berbasis `radix-ui`
   - `Tailwind CSS v4` (gunakan token KONEKSA)
   - `lucide-react`
   - `sonner` (toast feedback)
   - `recharts` (visualisasi data/chart)
   - `@tanstack/react-table` (data tables)
   - `motion` (`motion/react` untuk animasi & micro-interactions)
   - `tRPC` (`@trpc/client` + `@trpc/tanstack-react-query`) + `better-auth/react`
   - **DILARANG menambah library UI eksternal baru tanpa izin PM.**
2. **Kualitas Anti AI-Slop**:
   - Buat antarmuka yang hidup, responsif, dan menarik.
   - Sediakan hover/active micro-interactions dan transisi halus.
   - Sediakan state lengkap: Loading spinner/skeleton, Empty state informatif + CTA, dan Error state ramah.
   - Format angka mata uang Rupiah (`id-ID`) dan tanggal lokal Indonesia.

---

## 3. Aturan Backend: Arsitektur Modular Monolith (NestJS + Fastify + tRPC)
1. **Dual Interface**:
   - **External API Interface (Frontend)**: Sub-router & procedure tRPC (`/trpc/*`) dengan validasi Zod yang mengekspor `type AppRouter` secara type-safe ke `apps/web`. Endpoint HTTP biasa tetap dipakai untuk `/api/health`, `/api/auth/*` (Better Auth), dan `/api/uploads/*` (penyajian berkas).
   - **Internal NestJS Provider Interface (Antar-Modul)**: Tiap modul mengekspor `@Injectable()` service melalui `@Module` dan `index.ts`. Modul lain hanya boleh mengimpor `../<domain>/index.js`.
2. **Isolasi Database**:
   - Tabel di `db/schema/<modul>.ts` hanya dipakai modul bernama sama; modul lain **DILARANG query/mutate langsung**.
   - Akses data lintas domain wajib melalui service provider NestJS milik modul pemilik domain.
3. **Struktur Modul Standar**:
   - `index.ts`: Antarmuka publik modul
   - `<domain>.module.ts`: Modul NestJS & ekspor service
   - `<domain>.service.ts`: Business logic & public service methods
   - `<domain>.router.ts`: Procedure tRPC + validasi Zod
4. **Modul Frontend**: fitur di `apps/web/src/modules/<fitur>/`; berkas di akar modul publik, subfolder privat. Rincian: [AGENTS.md §3](./AGENTS.md).

---

## 4. Quality Gate
Sebelum commit atau serah terima, wajib jalankan:
```bash
bun run verify
```
Harus lulus 100% exit code 0 (`check`, `lint`, `test`, `build`). Khusus kepatuhan arsitektur: `bun run test:arch`.
