# Clean Code dan batas domain

Panduan ini memperinci keputusan arsitektur untuk NestJS + Fastify + tRPC (`apps/server`) dan Next.js App Router (`apps/web`).

## Pembagian tanggung jawab — server (NestJS + Fastify + tRPC + Drizzle)

Struktur per fitur mengikuti pola modul NestJS: `apps/server/src/modules/{feature}/`.

- **`{feature}.module.ts`**: deklarasi NestJS `@Module`, registrasi providers/controllers, dan ekspor public service.
- **`{feature}.router.ts` / `trpc.service.ts`**: definisi procedure tRPC, validasi Zod, guard `protectedProcedure` / `roleProcedure`, dan pemanggilan service. Tetap tipis; tanpa logika bisnis.
- **`{feature}.service.ts`**: `@Injectable()` service berisi operasi bisnis, pemeriksaan `assertOwnership`, transaksi `db.transaction`, penguncian baris (`.for('update')`), dan pencatatan `audit_logs`. CRUD sederhana boleh langsung memakai query Drizzle (`DbService`) tanpa lapisan repository tambahan.
- **`src/db/schema/`**: tabel, relasi, constraint, dan indeks Drizzle sesuai ERD.
- Hindari service yang hanya membungkus satu query tanpa aturan bisnis, atau wrapper abstraksi berlapis yang tidak diperlukan.
- Service domain boleh di-inject dari modul lain via NestJS DI. Operasi yang harus atomik tetap di satu `db.transaction` (oper `tx` ke fungsi pembantu).
- Perubahan skema/relasi bersama diperbolehkan bila diperlukan dan disetujui PM; periksa pemakai lain dan uji perilaku yang terdampak.

## Pembagian tanggung jawab — web (Next.js App Router + React)

- **Server Components (`page.tsx` / `layout.tsx`)**: memuat data awal via `createServerTrpcClient()` (`@/lib/trpc/server`) yang meneruskan cookies request. Tidak mengakses database langsung dan tidak memutuskan otorisasi final.
- **Client Components (`*Client.tsx` / interaktif)**: menggunakan `useTRPC()` + TanStack Query (`useQuery`, `useMutation`) atau `authClient` (`@/lib/auth/client`).
- **`src/components/ui/`**: komponen shadcn/ui berbasis `radix-ui`. Gunakan komponen yang sudah ada sebelum membuat baru. Lihat [baseline UI](../design-system/BASELINE-DESIGN.md).

## Konvensi

- TypeScript strict; tanpa `any` kecuali benar-benar tidak terhindarkan dan diberi alasan.
- Penamaan deskriptif, guard clause, fungsi kecil. File/folder rute dan modul `kebab-case`; komponen React `PascalCase.tsx`; variabel/fungsi `camelCase`; tabel/kolom database `snake_case`.
- React 19 idiomatik (`useState`, `useMemo`, event handler props); hindari `useEffect` untuk derived state.
- Nilai enum/status mengikuti ERD (mis. `'pending'`, `'accepted'`, `'enabled'`); definisikan sebagai union type/konstanta tunggal yang dipakai skema Drizzle dan validasi Zod.
- Tipe API dibagikan lewat `AppRouter` (`import type { AppRouter } from "server"`), bukan diduplikasi manual di web.
- Ikuti Prettier dan ESLint proyek.

## Integritas dan verifikasi

Migrasi yang sudah masuk `dev`/`main` tidak diedit. Tambahkan migrasi kompatibel, pertahankan data historis, dan uji constraint/invariant yang berubah. Review diff untuk efek samping terhadap fitur lain. Ikuti [matriks pengujian](AGENT-UNIT-TESTING.md).
