# Stack aktif dan status integrasi

Dokumen ini memuat **stack final KONEKSA** dan status integrasinya di repo.
Sumber versi aktual: `bun.lock`; `package.json` tiap workspace hanya menyatakan rentang.
Snapshot diperiksa 22 November 2026. Konfirmasi lagi sebelum memakai API sebuah paket;
jangan menganggap snapshot ini selamanya terbaru.

## 1. Stack final (keputusan tim)

| No | Kebutuhan | Teknologi | Lokasi / catatan |
|---|---|---|---|
| 1 | Frontend | SvelteKit + TypeScript | `apps/web` (Svelte 5, runes mode) |
| 2 | Backend | Elysia.js + Bun | `apps/server` |
| 3 | Database | PostgreSQL | Lokal & produksi via Docker |
| 4 | ORM | Drizzle ORM | Skema & migrasi di `apps/server` (drizzle-kit) |
| 5 | Authentication | Better Auth | Di-mount pada Elysia, adapter Drizzle (`provider: "pg"`) |
| 6 | Authorization | RBAC + Ownership (server-side) | Macro/guard Elysia + pemeriksaan kepemilikan di service |
| 7 | UI Framework | Tailwind CSS | v4, konfigurasi CSS-first (`@theme`) |
| 8 | UI Components | shadcn-svelte | `apps/web/src/lib/components/ui/` |
| 9 | Data Visualization | LayerChart | Dipakai juga oleh komponen `chart` shadcn-svelte |
| 10 | Advanced Charts | Apache ECharts (opsional) | Hanya jika LayerChart tidak memadai |
| 11 | Data Tables | TanStack Table | `@tanstack/table-core` via pola `data-table` shadcn-svelte |
| 12 | Animation | Svelte Transitions | `svelte/transition`, `svelte/animate`, `svelte/motion` |
| 13 | Advanced Animation | GSAP (opsional) | Hanya untuk animasi kompleks (mis. landing page) |
| 14 | API Integration | Eden Treaty | `@elysiajs/eden`; tipe end-to-end dari `App` Elysia |
| 15 | Containerization | Docker | Dockerfile per app + Docker Compose (web, server, postgres) |
| 16 | Deployment | VPS | Reverse proxy satu domain: `/api/*` → server, lainnya → web |
| 17 | UI/UX Design | Figma | Sumber desain visual |
| 18 | System Modeling | Visual Paradigm | UML (use case, activity, sequence, class/ERD) |
| 19 | Project Management | Jira | Project key `KSA` |
| 20 | Version Control | Git + GitHub | Branch `main` (rilis) dan `dev` (integrasi) |
| 21 | Development Tools | Visual Studio Code | Ekstensi Svelte, Tailwind CSS IntelliSense, ESLint, Prettier |

Tidak ada stack lain yang berlaku. Laravel, Inertia, Vue, PHP, MySQL, Breeze, PHPUnit,
Pint dan styled-components **bukan** bagian proyek ini lagi; rujukan ke stack lama
hanya boleh muncul sebagai catatan historis (mis. log Sprint 1).

## 2. Struktur repo

~~~text
koneksa-app/
├── package.json        # Bun workspaces: apps/*
├── bun.lock
├── apps/
│   ├── web/            # SvelteKit + TypeScript + Tailwind v4
│   └── server/         # Elysia + Bun (API, Better Auth, Drizzle)
└── docs/
~~~

## 3. Status integrasi saat ini

### Terpasang dan aktif

| Komponen | Versi terkunci | Catatan |
|---|---|---|
| Bun | runtime lokal 1.4.x | Package manager & runtime server |
| Elysia | 1.4.32 | `apps/server/src/index.ts` masih contoh "Hello Elysia" |
| bun-types | 1.4.5 | Dev dependency server |
| SvelteKit | 3.4.0 | Adapter masih `@sveltejs/adapter-auto` |
| Svelte | 5.59.1 | Runes dipaksa aktif di `vite.config.ts` |
| Vite | 8.3.8 | |
| Tailwind CSS | 4.3.5 | `@tailwindcss/vite`; CSS di `apps/web/src/routes/layout.css` + plugin `forms` dan `typography`. Tidak ada `tailwind.config.js` |
| TypeScript | 6.0.3 | |
| ESLint + Prettier | lihat lockfile | `bun run lint`, `bun run format` di `apps/web` |

### Bagian dari stack final, **belum terpasang/terintegrasi**

- PostgreSQL + Drizzle ORM (`drizzle-orm`, `drizzle-kit`, driver PostgreSQL), skema dan migrasi.
- Better Auth (+ tabel auth Drizzle) dan macro RBAC/ownership di Elysia.
- Eden Treaty (`@elysiajs/eden`) dan ekspor `type App` dari server ke web.
- shadcn-svelte (`components.json`, `bits-ui`, ikon `@lucide/svelte`), LayerChart,
  `@tanstack/table-core`.
- Opsional: Apache ECharts dan GSAP — pasang hanya bila ada kebutuhan konkret.
- `@sveltejs/adapter-node` (diperlukan untuk menjalankan web di container VPS).
- Dockerfile, `docker-compose.yml`, konfigurasi reverse proxy dan workflow CI GitHub.
- Test runner: `apps/server` belum punya test (script `test` masih placeholder);
  web belum punya Vitest/Playwright.

Jangan mengimpor paket di atas seolah sudah tersedia. Pemasangan mengikuti
[prosedur stack](STACK-ADDITION-GUIDELINES.md); paket yang tercantum di tabel stack final
sudah disetujui sebagai pilihan teknologi, tetapi tetap dipasang lewat tugas/PR yang jelas.

## 4. Perintah yang tersedia

~~~bash
bun install                 # dari root repo
bun run dev:web             # SvelteKit dev server (apps/web)
bun run dev:server          # Elysia dengan --watch (apps/server)

# di apps/web
bun run check               # svelte-kit sync + svelte-check
bun run lint                # prettier --check + eslint
bun run build               # vite build
~~~

Perintah yang **belum** tersedia sampai diintegrasikan: `bun test` yang bermakna di server,
`drizzle-kit generate/migrate`, `docker compose up`. Perintah dev berjalan lama.
Lihat [testing](../guidelines/AGENT-UNIT-TESTING.md) sebelum memilih pemeriksaan.

## 5. Prasyarat runtime

- Bun 1.4.x (lihat `bun --version`); server memakai API Bun, jangan menjalankannya dengan Node.
- Vite 8 untuk web; bila tool tertentu memerlukan Node, gunakan Node ^20.19.0 atau >=22.12.0.
- PostgreSQL versi yang sama di lokal (Docker) dan produksi; tentukan versi pada `docker-compose.yml`.
