# Clean Code dan batas domain

Panduan ini memperinci keputusan arsitektur untuk NestJS + Fastify + tRPC (`apps/server`) dan Next.js App Router (`apps/web`).

## Pembagian tanggung jawab — server (NestJS + Fastify + tRPC + Drizzle)

Struktur per fitur mengikuti pola modul NestJS: `apps/server/src/modules/{feature}/`.

- **`index.ts`**: antarmuka publik modul. Ekspor seperlunya; yang tidak diekspor bebas diubah tanpa memeriksa modul lain.
- **`{feature}.module.ts`**: deklarasi NestJS `@Module`, registrasi providers/controllers, dan ekspor public service.
- **`{feature}.router.ts`**: definisi procedure tRPC, validasi Zod, guard `protectedProcedure` / `roleProcedure`, dan pemanggilan service modulnya sendiri. `trpc.service.ts` hanya menggabungkan router. Tetap tipis; tanpa logika bisnis.
- **`{feature}.service.ts`**: `@Injectable()` service berisi operasi bisnis, pemeriksaan kepemilikan (query menyertakan `org_id` pemanggil, `NOT_FOUND` bila bukan miliknya), transaksi `db.transaction`, penguncian baris (`.for('update')`), dan pencatatan `audit_logs`. CRUD sederhana boleh langsung memakai query Drizzle (`DbService`) tanpa lapisan repository tambahan.
- **`src/db/schema/{feature}.ts`**: tabel, relasi, constraint, dan indeks Drizzle sesuai ERD; hanya dipakai modul bernama sama.
- **`src/shared/`**: konstanta domain, error, role, dan validasi Zod bersama. Tidak mengimpor lapisan lain.
- Hindari service yang hanya membungkus satu query tanpa aturan bisnis, atau wrapper abstraksi berlapis yang tidak diperlukan.
- Service domain boleh di-inject dari modul lain via NestJS DI. Operasi yang harus atomik tetap di satu `db.transaction` (oper `tx` ke fungsi pembantu).
- Perubahan skema/relasi bersama diperbolehkan bila diperlukan dan disetujui PM; periksa pemakai lain dan uji perilaku yang terdampak.

## Pembagian tanggung jawab — web (Next.js App Router + React)

- **Server Components (`page.tsx` / `layout.tsx`)**: halaman publik memuat data awal via `createServerTrpcClient()` (`@/lib/trpc/server`); halaman area login hanya shell tipis yang memanggil view modul. Tidak mengakses database langsung dan tidak memutuskan otorisasi final.
- **`src/modules/{feature}/`**: view, form, dan hook query milik satu fitur. Berkas di akar modul publik; subfolder privat.
- **Client Components**: menggunakan `useTRPC()` + TanStack Query (`useQuery`, `useMutation`) atau `authClient` (`@/lib/auth/client`).
- **`src/components/ui/`**: komponen shadcn/ui berbasis `radix-ui`. Gunakan komponen yang sudah ada sebelum membuat baru. Lihat [baseline UI](../design-system/BASELINE-DESIGN.md).

## Konvensi

- TypeScript strict; tanpa `any` kecuali benar-benar tidak terhindarkan dan diberi alasan.
- Penamaan deskriptif, guard clause, fungsi kecil. File/folder rute dan modul `kebab-case`; komponen React `PascalCase.tsx`; variabel/fungsi `camelCase`; tabel/kolom database `snake_case`.
- React 19 idiomatik (`useState`, `useMemo`, event handler props); hindari `useEffect` untuk derived state.
- Nilai enum/status mengikuti ERD (mis. `'pending'`, `'accepted'`, `'enabled'`); definisikan sebagai union type/konstanta tunggal yang dipakai skema Drizzle dan validasi Zod.
- Tipe API dibagikan lewat `AppRouter` (`RouterInputs` / `RouterOutputs` dari `@/lib/trpc/types`), bukan diduplikasi manual di web.
- Ikuti Prettier dan ESLint proyek.

## Batas yang diperiksa otomatis

`bun run test:arch` (juga bagian dari `bun run test` dan CI) memeriksa antara lain:

| Batas | Server | Web |
|---|---|---|
| Baris per berkas | 550 | 600 (`page.tsx` 80) |
| Baris per fungsi | 120 | — |
| `any`, `@ts-ignore`, `console` | ditolak | ditolak |
| `process.env` | hanya di `config/` | — |
| Skema input Zod | router, schema, `shared/validation.ts`, config | — |
| Audit dan notifikasi | wajib memakai `tx` mutasinya | — |
| Paket runtime | pustaka infrastruktur hanya di modul penanggung jawab | whitelist AGENTS.md 2.1 |

Mendekati batas berarti pecah berdasarkan tanggung jawab, bukan menaikkan angkanya.

## Integritas dan verifikasi

Migrasi yang sudah masuk `dev`/`main` tidak diedit. Tambahkan migrasi kompatibel, pertahankan data historis, dan uji constraint/invariant yang berubah. Review diff untuk efek samping terhadap fitur lain. Ikuti [matriks pengujian](AGENT-UNIT-TESTING.md).
