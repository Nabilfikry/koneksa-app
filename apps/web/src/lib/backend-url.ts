/**
 * Base URL NestJS untuk panggilan dari sisi server Next.js (SSR, Route Handler).
 *
 * - Vercel Services: `BACKEND_INTERNAL_URL` disuntikkan otomatis oleh binding service
 *   `web` -> `api` (lihat `vercel.json`); jangan diisi manual di dashboard.
 * - Lokal: diisi di `apps/web/.env` (`http://127.0.0.1:4000`).
 *
 * Browser tidak memakai ini: browser selalu memanggil `/trpc` dan `/api/auth` di origin
 * yang sama (di Vercel diarahkan langsung ke service `api` oleh rewrites).
 */
export function backendUrl(path: string): string {
  const base =
    process.env.BACKEND_INTERNAL_URL || process.env.NEXT_PUBLIC_API_URL || "http://localhost:4000";
  return `${base.replace(/\/+$/, "")}/${path.replace(/^\/+/, "")}`;
}
