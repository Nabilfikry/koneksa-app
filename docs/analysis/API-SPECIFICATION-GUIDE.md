# Kontrak API (Elysia + Eden Treaty)

Arsitektur: **SvelteKit (`apps/web`) ⇄ Eden Treaty ⇄ Elysia REST API (`apps/server`) ⇄
Drizzle ⇄ PostgreSQL**. Better Auth di-mount di Elysia. Seluruh autentikasi, otorisasi
(RBAC + ownership) dan validasi ditegakkan di server Elysia (`NFR-01`, `NFR-05`);
SvelteKit hanya menyajikan UI dan boleh melakukan redirect demi UX.

## 1. Topologi dan cara memanggil API

- Satu domain di produksi: reverse proxy meneruskan `/api/*` ke Elysia dan sisanya ke
  SvelteKit, sehingga cookie sesi Better Auth berlaku tanpa konfigurasi CORS lintas domain.
  Di lokal, gunakan proxy Vite atau set `trustedOrigins`/CORS yang sesuai.
- `apps/server/src/index.ts` mengekspor `export type App = typeof app`. Web membuat klien
  `treaty<App>(...)` di `apps/web/src/lib/api.ts`; jangan menulis tipe request/response manual.
- **Pengambilan data halaman**: di `+page.server.ts` / `+layout.server.ts` lewat Eden,
  meneruskan header `cookie` dari request SvelteKit.
- **Mutasi form**: form actions SvelteKit + `use:enhance` yang memanggil API lewat Eden,
  lalu mengembalikan `fail(status, { errors })` atau redirect. Panggilan Eden dari browser
  hanya untuk interaksi dinamis (pencarian langsung, tabel, chart).
- `hooks.server.ts` boleh membaca sesi (`/api/auth/get-session`) untuk redirect UX;
  ini **bukan** pengganti otorisasi server.

## 2. Autentikasi (Better Auth)

- Endpoint bawaan Better Auth berada di `/api/auth/*` (sign-up, sign-in, sign-out,
  get-session, change-password, reset password). Jangan membuat endpoint login paralel.
- Registrasi publik hanya untuk role `umkm` dan `mitra` (`FR-01.1`); validasi ini ada di server
  (hook Better Auth), bukan di form saja. Akun `pemda` dibuat Superadmin lewat endpoint admin.
- Akun `disabled`, terhapus (*soft delete*), atau `must_change_password = true` dibatasi
  di server sesuai [ERD bagian 4](RANCANGAN_ERD_KONEKSA.md#4-spesifikasi-detail-tabel-inti-autentikasi-superadmin--audit-fr-01fr-03-fr-31fr-32).

## 3. Konvensi endpoint domain

- Prefix `/api/v1`, resource plural kebab-case mengikuti ERD: `products`, `sales`,
  `collaboration-proposals`, `collaboration-updates`, `mediation-requests`,
  `verification-requests`, `programs`, `program-applications`, `audit-logs`.
  Endpoint per role boleh dikelompokkan (mis. `/api/v1/umkm/products`) bila mempermudah guard.
- Setiap modul Elysia mendefinisikan skema `body`, `query`, `params` dan `response`
  dengan `t` (TypeBox) agar validasi dan tipe Eden konsisten.
- Respons sukses: `{ data }`; daftar berpaginasi: `{ data, meta: { page, perPage, total } }`.
- Respons error: `{ message, errors? }` dengan `errors` berupa `{ field: string[] }`
  untuk validasi. Format diseragamkan lewat `onError` global; jangan membocorkan stack trace,
  pesan SQL, atau data sensitif (`NFR-05`).
- Kode status: `200` sukses, `201` resource dibuat, `204` hapus tanpa body,
  `401` belum login, `403` role/ownership tidak sesuai, `404` tidak ditemukan atau
  disembunyikan demi privasi, `409` konflik status (mis. pendaftaran ganda, kuota penuh),
  `422` validasi gagal.

## 4. RBAC, ownership dan audit

- **RBAC (`BR-01`, `NFR-01`)**: macro/guard Elysia (mis. `{ auth: true, role: ['pemda'] }`)
  memeriksa sesi valid, `account_status = 'enabled'`, belum terhapus, dan role
  (`umkm`, `mitra`, `pemda`, `admin`).
- **Ownership**: service memfilter query berdasarkan pemilik (mis. `business_id` milik user login)
  dan mengembalikan `404` untuk resource milik pihak lain. Jangan hanya menyembunyikan tombol di UI.
- **Data keluaran**: jangan mengirim hash password, token sesi, atau data keuangan privat UMKM
  kepada pihak yang tidak berhak (`NFR-04`). Definisikan skema `response` untuk membatasi field.
- **Audit trail (`BR-15`, `NFR-08`, `FR-31.2`, `FR-32.1`)**: mutasi yang mengubah status akun,
  membuat akun Pemda, memutuskan verifikasi UMKM, menyeleksi peserta program, mengubah status
  kemitraan, atau tindakan administratif lintas role wajib menulis `audit_logs` beserta
  `actor_id` **di dalam transaksi yang sama** dengan mutasinya.

## 5. Arsitektur Modular Monolith & Best Practice Dual Interface

Backend KONEKSA menerapkan arsitektur **Modular Monolith** dengan pola **Dual Interface**:

```text
┌────────────────────────────────────────────────────────────────────────┐
│                      FRONTEND (apps/web)                               │
│              SvelteKit 5 + Eden Treaty ($lib/api)                      │
└───────────────────────────────────┬────────────────────────────────────┘
                                    │ (1) External HTTP Interface
                                    │     (/api/v1/<domain>)
                                    ▼
┌────────────────────────────────────────────────────────────────────────┐
│                    BACKEND (apps/server/src/modules)                   │
│                                                                        │
│  ┌────────────────────────┐         (2) Internal Public Service Call   │
│  │     Modul PROPOSAL     │ ─────────────────────────────────────────┐ │
│  │  (src/modules/         │                                          │ │
│  │   proposal/service.ts) │                                          │ │
│  └────────────────────────┘                                          │ │
│                                                                      ▼ │
│                                         ┌────────────────────────────┐ │
│                                         │        Modul PROGRAM       │ │
│                                         │    (src/modules/program/)  │ │
│                                         │                            │ │
│                                         │ - index.ts (Elysia Subroute│ │
│                                         │ - service.ts (ProgramServic│ │
│                                         │   Export Public Interface) │ │
│                                         └──────────────┬─────────────┘ │
│                                                        │               │
│                                                        ▼               │
│                                         ┌────────────────────────────┐ │
│                                         │  Database: programs Table  │ │
│                                         └────────────────────────────┘ │
└────────────────────────────────────────────────────────────────────────┘
```

### 5.1. Dua Jalur Akses (Dual Interface Pattern)
1. **External HTTP Interface (Akses dari Frontend)**:
   - Didefinisikan di `apps/server/src/modules/<domain>/index.ts` sebagai sub-router Elysia dengan prefix `/v1/<domain>`.
   - Wajib memiliki skema validasi tipe input/output menggunakan TypeBox (`t.Object`).
   - Diproteksi menggunakan plugin auth & macro role jika membutuhkan otorisasi (`auth: true, roles: ['...']`).
   - Frontend mengonsumsi modul ini secara type-safe melalui Eden Treaty (`api.api.v1.<domain>.<method>()`).
2. **Internal Public Service Interface (Akses Antar-Modul Backend)**:
   - Tiap modul mengekspor service publik di `apps/server/src/modules/<domain>/service.ts`.
   - Modul lain **DILARANG KERAS** meng-query tabel database milik modul lain secara langsung atau mengimpor file privat internal modul lain.
   - Modul lain **WAJIB** memanggil method publik dari service modul pemilik domain:
     ```ts
     // Contoh pemanggilan in-process type-safe antar-modul
     import { programService } from '../program/service';

     export class ProposalService {
       async submitProposal(programId: string, payload: CreateProposalDto) {
         // Validasi status program melalui service publik modul program
         const isEligible = await programService.checkProgramEligibility(programId);
         if (!isEligible) throw new Error('Program tidak menerima pengajuan');
         // ...
       }
     }
     ```
   - *Keuntungan*: In-process memory call (0ms network overhead), compile-time type-safety, dan business rules domain program tetap terenkapsulasi di dalam modul program.

### 5.2. Struktur Standar File Modul
```text
apps/server/src/modules/<domain>/
├── index.ts        # Controller / Sub-router Elysia (External API) + re-export Public Service
├── service.ts      # Business logic & Public Service methods (Internal API antar-modul)
├── schema.ts       # Validasi Elysia (TypeBox t.Object) & DTO input/output
├── types.ts        # Tipe TypeScript domain & interface internal
└── [domain].test.ts# Automated unit & integration tests untuk modul tersebut
```

### 5.3. Aturan Kepemilikan Data (Data Ownership)
- Setiap tabel database di `apps/server/src/db/schema/` dimiliki secara eksklusif oleh **satu modul**.
- Hanya service modul pemilik yang boleh melakukan mutasi (`INSERT`, `UPDATE`, `DELETE`) pada tabel miliknya.
- Modul lain yang memerlukan data agregasi harus memintanya melalui method publik service pemilik.

Kontrak request/response, izin, filter dan paginasi per endpoint ditulis pada tugas/PR;
contoh nama di dokumen ini bukan klaim bahwa endpoint sudah diimplementasikan.
Periksa rute aktual di `apps/server/src/`. Untuk skema data dan invariant bisnis, baca
[ERD kanonis](RANCANGAN_ERD_KONEKSA.md).
