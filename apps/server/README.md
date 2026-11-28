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

# Jalankan automated test (set TEST_DATABASE_URL untuk integrasi Postgres)
bun run test
```

Endpoint HTTP standar:

- `GET /` — Status API
- `GET /api/health` — Health check & konektivitas database
- `/api/auth/*` — Endpoint Better Auth (sign-up, sign-in, sign-out, get-session)
- `/trpc/*` — Router tRPC (`AppRouter`)
