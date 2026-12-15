# Deploy ke Vercel (Vercel Services)

Web (Next.js) dan API (NestJS) dideploy sebagai **satu project Vercel** dengan
[Vercel Services](https://vercel.com/docs/services) (Beta). Keduanya berbagi satu domain,
sehingga cookie sesi Better Auth berlaku tanpa konfigurasi lintas domain.

## Arsitektur

```text
browser ──► https://<domain>
             ├─ /trpc/*      ─► service "api"  (NestJS, apps/server)
             ├─ /api/auth/*  ─► service "api"
             ├─ /api/uploads/* ► service "api"  (gambar unggahan)
             ├─ /api/health  ─► service "api"
             └─ /*           ─► service "web"  (Next.js, apps/web)

web (SSR, getMe di layout) ──binding BACKEND_INTERNAL_URL──► api   (jaringan internal)
```

Konfigurasi ada di [`vercel.json`](../../vercel.json):

- Service `api` memakai framework `nestjs` dengan entrypoint `src/main.ts` (`apps/server`). Route NestJS tetap
  `/trpc`, `/api/auth/*`, `/api/uploads/*`, dan `/api/health`; Vercel meneruskan path asli tanpa mengubahnya.
- Service `web` membangun `apps/server` terlebih dahulu karena mengimpor tipe `AppRouter`.
- `BACKEND_INTERNAL_URL` **disuntikkan oleh binding**; jangan diisi manual di Vercel.
  Binding hanya tersedia saat runtime function (bukan saat build atau di middleware
  `src/proxy.ts`). Semua pemakaiannya melalui `src/lib/backend-url.ts`.
- Route Handler proxy di web (`/trpc`, `/api/auth`, `/api/health`) dan `rewrites` `/api/uploads` di
  `next.config.ts` hanya dipakai saat development lokal.

## Langkah setup

1. **Import repo** di Vercel. Root Directory = root repo (tempat `vercel.json`).
2. **Build and Deployment → Framework Preset: `Services`.**
3. **Node.js Version: 24.x.**
4. **Environment Variables** (Production & Preview):

   | Variabel | Isi |
   |---|---|
   | `DATABASE_URL` | URL Neon **pooler** (`...-pooler...neon.tech`) |
   | `BETTER_AUTH_SECRET` | string acak ≥ 32 karakter (`openssl rand -base64 32`) |

   Opsional: `BETTER_AUTH_URL`, `APP_URL`, `CORS_ORIGIN`. Isi hanya bila memakai domain
   kustom. Tanpa itu, nilainya diturunkan otomatis dari `VERCEL_PROJECT_PRODUCTION_URL`
   (production) atau `VERCEL_BRANCH_URL` (preview) oleh `apps/server/src/config/env.ts`.
   Server menolak start di produksi bila `BETTER_AUTH_SECRET` masih nilai default dev.
5. **Migrasi database**. Jalankan dari lokal sebelum deploy pertama dan setiap ada migrasi
   baru, karena build Vercel tidak menjalankan migrasi. Pakai URL **langsung** (bukan pooler):

   ```powershell
   $env:DATABASE_URL="<url-neon-langsung>"; bun run db:migrate
   ```

   Untuk data demo: `bun run db:seed` dengan env yang sama.
6. **Deploy**, lalu cek `https://<domain>/api/health` (harus `database.connected: true`) dan
   login dengan akun demo.

Region function ditetapkan `sin1` (Singapura) di `vercel.json`, sama dengan Neon
`ap-southeast-1`. Jangan diubah tanpa memindahkan database.

## Penyesuaian runtime serverless

- Pool PostgreSQL per instance dibatasi `max: 3` saat `VERCEL` aktif, dan prepared statement
  dimatikan untuk URL pooler (PgBouncer mode transaksi). Lihat `apps/server/src/db/db.service.ts`.
- Cache in-memory (agregat monitoring 10 detik, rate limit Better Auth) berlaku per instance.

## Keterbatasan yang diketahui

- **Email**: isi `MAIL_TRANSPORT=smtp`, `SMTP_USER`, `SMTP_PASS` (App Password Gmail), dan
  `MAIL_FROM` di Environment Variables. Tanpa itu dipakai mode `log`: email tidak terkirim dan
  pengguna baru tidak bisa publikasi atau kirim proposal. Akun seed sudah terverifikasi.
  Gmail membatasi jumlah email harian; untuk pemakaian besar gunakan penyedia email khusus.
- **Gambar unggahan**: isi `S3_BUCKET`, `AWS_ENDPOINT_URL_S3`, `AWS_REGION`, `AWS_ACCESS_KEY_ID`, dan
  `AWS_SECRET_ACCESS_KEY` agar disimpan di object storage. Tanpa `S3_BUCKET`, gambar disimpan di
  PostgreSQL. Setelah dipakai, jangan mengosongkan atau mengganti bucket: gambar lama tetap dibaca dari sana.
- **Vercel Services masih Beta.** Dukungan NestJS + adapter Fastify dengan entrypoint ESM hasil
  build belum dijelaskan eksplisit di dokumentasi Vercel. Jika service `api` gagal di-deploy,
  alternatifnya `runtime: "container"` (Dockerfile) atau menjalankan NestJS di dalam Route
  Handler Next.js.
- **Cold start**: instance baru mem-boot NestJS (ratusan ms). Fluid compute memakai ulang instance.
