# KONEKSA Backend (NestJS + Fastify + tRPC)

Backend API KONEKSA menggunakan **NestJS** dengan HTTP adapter **Fastify**, **tRPC** untuk komunikasi internal Next.js ↔ NestJS, **Drizzle ORM** (PostgreSQL), dan **Better Auth**.

## Perintah

```bash
# Development server (watch mode pada port 4000)
bun run dev

# Build TypeScript ke dist/
bun run build

# Jalankan hasil build produksi
bun run start

# Typecheck & lint
bun run check
bun run lint

# Jalankan automated test (set TEST_DATABASE_URL ke Postgres LOKAL untuk integrasi; database dihapus ulang)
bun run test

# Database
bun run db:generate   # buat migrasi baru dari perubahan skema
bun run db:migrate    # terapkan migrasi ke DATABASE_URL
bun run db:seed       # data demo (hanya jika tabel users kosong)
```

Endpoint HTTP standar:

- `GET /` — Status API
- `GET /api/health` — Health check & konektivitas database
- `/api/auth/*` — Endpoint Better Auth (sign-up, sign-in, sign-out, get-session)
- `/trpc/*` — Router tRPC (`AppRouter`); daftar procedure: [API spec](../../docs/analysis/API-SPECIFICATION-GUIDE.md#6-procedure-aktif-koneksa-core)

Modul domain: `organization` (profil, produk, kebutuhan, direktori), `proposal`, `partnership`
(state machine `partnership.state.ts`), `monitoring` (agregat Pemda), `audit`, `mail` (mode dev).
