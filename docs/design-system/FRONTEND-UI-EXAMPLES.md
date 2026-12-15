# Contoh Implementasi UI Frontend — Koneksa Platform

Dokumen ini memetakan **contoh UI** di direktori [`docs/design-system/examples/`](examples/) sebagai blueprint visual dan interaksi bagi developer dan AI coding agent saat mengimplementasikan halaman maupun komponen **Next.js App Router + React + Tailwind CSS v4 + shadcn/ui** di `apps/web`.

> [!IMPORTANT]
> Berkas di `examples/` ditulis untuk **stack lama (Vue 3 + Inertia + Tailwind v3 + Blade)**. Perlakukan sebagai **referensi tata letak, hierarki, copy, dan pola interaksi**, bukan kode untuk disalin. Saat mengimplementasikan, **porting** ke React / Next.js dan gunakan komponen shadcn/ui.

> **Wajib bagi Seluruh AI Agent di Semua Device Developer**:
> 1. **Periksa Contoh Sebelum Koding**: Sebelum mengimplementasikan halaman atau komponen UI di `apps/web/src/`, buka dokumen ini dan pelajari berkas blueprint terkait.
> 2. **Keseragaman Visual Antar-Developer**: Seluruh antarmuka mengacu pada pola *Modern Bento Dashboard*, `AppShell`, palet MaterialM (biru `#00A1FF` + pastel), dan *progressive disclosure* yang sama, serta desain Figma.
> 3. **Mindset Pragmatis & Minimal Diff (`ponytail`)**: Gunakan kembali komponen yang sudah ada di `apps/web/src/components/` terlebih dahulu. Jangan menambah pustaka atau lapisan abstraksi yang tidak perlu.

---

## 1. Aturan Porting Vue → React / Next.js

| Pola Vue (contoh) | Padanan React / Next.js App Router |
| :--- | :--- |
| `<script setup>`, `ref()`, `reactive()` | `useState(...)` |
| `computed()` | `useMemo(...)` atau derived expression langsung |
| `watch()` / `onMounted` side-effect | `useEffect(...)` (hanya untuk sinkronisasi eksternal) |
| `defineProps()` / `defineEmits()` | Props TypeScript (`interface Props { ...; onAction?: () => void }`) |
| `v-if` / `v-for` / `v-model` | Ternary / `arr.map(...)` / controlled `value` + `onChange` |
| `<slot>` / named slots | `children: ReactNode` / render props |
| `:aria-expanded="..."` | `aria-expanded={...}` |
| `<Transition>` | `motion/react` (`<motion.div>`) atau transisi CSS Tailwind |
| Inertia `useForm` / `router.visit` | `useMutation` (tRPC + TanStack Query) / `useRouter().push()` |
| `usePage().props` | Props dari Server Component (`createServerTrpcClient`) atau `useQuery` |
| Primitif `Components/ui/sidebar/*.vue` | `apps/web/src/modules/shell/AppShell.tsx` |
| Breeze `PrimaryButton`, `TextInput`, `InputLabel` | `Button`, `Input`, `Label` shadcn/ui (`@/components/ui/*`) |
| Grafik batang manual (div) | **Recharts** (`ResponsiveContainer`, `BarChart`) |
| Tabel manual | **TanStack Table** (`@tanstack/react-table`) + `Table` shadcn/ui |

---

## 2. Peta Berkas Contoh → Lokasi Target di `apps/web`

### 2.1 Token, CSS & Root Layout
| Berkas Contoh | Target | Catatan |
| :--- | :--- | :--- |
| [`examples/tailwind.config.js`](examples/tailwind.config.js) | Blok `@theme inline` di `apps/web/src/app/globals.css` | Ambil **nilai** warna, font, shadow; Tailwind v4 tidak memakai `tailwind.config.js`. |
| [`examples/css/app.css`](examples/css/app.css) | `apps/web/src/app/globals.css` | CSS variables `:root`, `--sidebar-*` shadcn/ui, aturan `prefers-reduced-motion`. |
| [`examples/views/app.blade.php`](examples/views/app.blade.php) | `apps/web/src/app/layout.tsx` | Pemuatan font `Inter` & `JetBrains Mono` via `next/font/google`, `TRPCReactProvider`, dan `Toaster`. |

### 2.2 Komponen
| Berkas Contoh | Target | Fungsi & Cakupan |
| :--- | :--- | :--- |
| [`examples/Components/ui/sidebar/`](examples/Components/ui/sidebar/) | `apps/web/src/modules/shell/AppShell.tsx` | Sidebar yang dapat diciutkan ke ikon, drawer mobile, dropdown profil. Pintasan `Ctrl/Cmd+B`, pencarian `/`, dan panduan `?` dari contoh tidak diimplementasikan. |
| [`examples/Components/KoneksaLogo.vue`](examples/Components/KoneksaLogo.vue) | `apps/web/src/components/koneksa/Logo.tsx` | Logo SVG biru primer; prop `showWordmark` untuk sidebar terlipat. |
| [`examples/Components/StatCard.vue`](examples/Components/StatCard.vue) | `apps/web/src/components/koneksa/StatCard.tsx` | Kartu KPI pastel (`bg-light*`) dengan ikon bulat; prop `href` membuatnya dapat diklik. |
| [`examples/Components/StatusBadge.vue`](examples/Components/StatusBadge.vue) | `apps/web/src/components/koneksa/StatusBadge.tsx` | Pill semantik dengan titik untuk `neutral`, `primary`, `secondary`, `success`, `warning`, `error`, `info`. |
| [`examples/Components/EvaluationHeaderBar.vue`](examples/Components/EvaluationHeaderBar.vue) | (tidak dibuat) | Top switcher bar khusus mode pratinjau/evaluasi lintas role. |
| [`PrimaryButton.vue`](examples/Components/PrimaryButton.vue), [`SecondaryButton.vue`](examples/Components/SecondaryButton.vue), [`TextInput.vue`](examples/Components/TextInput.vue), [`InputLabel.vue`](examples/Components/InputLabel.vue) | `Button`, `Input`, `Label` shadcn/ui | Tersedia di `apps/web/src/components/ui/`. |

### 2.3 Layout & Halaman
| Berkas Contoh | Target | Cakupan Kebutuhan (FR) & Pola UI/UX |
| :--- | :--- | :--- |
| [`examples/Layouts/GuestLayout.vue`](examples/Layouts/GuestLayout.vue) | `apps/web/src/app/(auth)/layout.tsx` | Layout autentikasi. |
| [`examples/Layouts/EvaluationPanelLayout.vue`](examples/Layouts/EvaluationPanelLayout.vue) | `apps/web/src/modules/shell/AppShell.tsx` | Shell dashboard MaterialM (sidebar, drawer & navigasi bawah mobile). |
| [`examples/Pages/Landing/Index.vue`](examples/Pages/Landing/Index.vue) | `apps/web/src/app/(public)/page.tsx` + `apps/web/src/modules/landing/LandingPage.tsx` | Landing publik dengan statistik dari `monitoring.publicStats`. |
| [`examples/Pages/Auth/Login.vue`](examples/Pages/Auth/Login.vue) & [`Register.vue`](examples/Pages/Auth/Register.vue) | `apps/web/src/app/(auth)/login/page.tsx` & `register/page.tsx` | Masuk & daftar akun (Better Auth) untuk UMKM / Mitra (`FR-01.1`, `FR-01.2`). |
| [`examples/Pages/Evaluasi/UmkmPanel.vue`](examples/Pages/Evaluasi/UmkmPanel.vue) | `apps/web/src/app/app/` (organisasi UMKM) | Panel UMKM (`FR-04`–`FR-09`, `FR-22`–`FR-23`). |
| [`examples/Pages/Evaluasi/MitraPanel.vue`](examples/Pages/Evaluasi/MitraPanel.vue) | `apps/web/src/app/app/` (organisasi Mitra) | Panel Mitra Industri (`FR-10`–`FR-12`, `FR-16`–`FR-18`, `FR-24`–`FR-30`). |
| [`examples/Pages/Evaluasi/PemdaPanel.vue`](examples/Pages/Evaluasi/PemdaPanel.vue) | `apps/web/src/app/pemda/` | Panel Pemerintah Daerah (`FR-13`–`FR-15`, `FR-19`–`FR-21`, `FR-26`–`FR-29`). |
| [`examples/Pages/Evaluasi/AdminPanel.vue`](examples/Pages/Evaluasi/AdminPanel.vue) | (belum dibuat; admin memakai `/pemda`) | Panel Superadmin (`FR-03`, `FR-31`, `FR-32`). |

---

## 3. Panduan Pemakaian untuk AI Coding Agent

1. **Jangan Mengubah Contoh Tanpa Permintaan**: Berkas di `examples/` adalah referensi; terapkan polanya pada komponen/halaman di `apps/web/src/`.
2. **Aktifkan Token Saat Fitur UI Dimulai**: Token sudah dipetakan ke `@theme inline` dan variabel shadcn/ui di `apps/web/src/app/globals.css`.
3. **Pertahankan Progressive Disclosure & IxD Ramah Awam**:
   - Tampilan awal kartu dan tabel tetap minimalis (4 KPI di baris atas, 6 di dashboard Pemda, 4–5 kolom tabel utama).
   - Gunakan tombol `Rincian ▾` / `Tutup ▴` atau `Dialog` untuk informasi sekunder.
   - Pertahankan istilah Bahasa Indonesia yang ramah pengguna awam.
4. **Data dari Server**: Gunakan tRPC (`createServerTrpcClient` di Server Component atau `useTRPC` + TanStack Query di Client Component); jangan menaruh data mock statis di halaman produksi setelah fitur terhubung ke backend.

---

## 4. Standar Interaktivitas & Pencegahan AI Slop (Strict Whitelist)

### 4.1 Strict Library Whitelist
Hanya gunakan dependensi yang telah disediakan di `apps/web`:
- **Komponen Primitif**: `shadcn/ui` (`@/components/ui/*`) berbasis `radix-ui`. Dilarang membuat tombol/modal manual.
- **Styling**: `Tailwind CSS v4` + token KONEKSA.
- **Icons**: `lucide-react`.
- **Notifikasi Toast**: `sonner`.
- **Charts**: `recharts`.
- **Tabel Data**: `@tanstack/react-table`.
- **Animasi & Micro-interactions**: `motion` (`motion/react`) dan CSS transitions.
- **Dilarang keras menginstal UI library eksternal baru** tanpa persetujuan PM.

### 4.2 Ciri "AI Slop" yang Dilarang Keras
- Dilarang layout monoton tanpa hierarki visual dan card polos tanpa hover lift.
- Dilarang palet warna gradien ungu-biru AI klise; gunakan token KONEKSA acuan MaterialM ([DESIGN-TOKENS.md](DESIGN-TOKENS.md)).
- Dilarang aksi tanpa feedback (tombol submit wajib memiliki spinner/loading state dan toast `sonner`).
- Dilarang empty state membosankan dengan teks polos "Data kosong"; wajib gunakan `EmptyState`.
- Dilarang teks placeholder seperti "Lorem Ipsum".
- Wajib format angka dalam Rupiah (`formatRupiah` `id-ID`) dan tanggal lokal Indonesia (`formatDateId`).
