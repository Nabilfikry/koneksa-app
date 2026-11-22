# Contoh Implementasi UI Frontend — Koneksa Platform

Dokumen ini memetakan **contoh UI** di direktori [`docs/design-system/examples/`](examples/) sebagai blueprint visual dan interaksi bagi developer dan AI coding agent saat mengimplementasikan halaman maupun komponen **SvelteKit + Svelte 5 / Tailwind v4 / shadcn-svelte** di `apps/web`.

> [!IMPORTANT]
> Berkas di `examples/` ditulis untuk **stack lama (Vue 3 + Inertia + Tailwind v3 + Blade)**. Perlakukan sebagai **referensi tata letak, hierarki, copy, dan pola interaksi**, bukan kode untuk disalin. Saat mengimplementasikan, **porting** ke Svelte 5 (runes) dan gunakan komponen shadcn-svelte.

> **Wajib bagi Seluruh AI Agent di Semua Device Developer**:
> 1. **Periksa Contoh Sebelum Koding**: Sebelum mengimplementasikan halaman atau komponen UI di `apps/web/src/`, buka dokumen ini dan pelajari berkas blueprint terkait.
> 2. **Keseragaman Visual Antar-Developer**: Seluruh antarmuka mengacu pada pola *Modern Bento Dashboard*, `sidebar` shadcn-svelte, palet Indigo/Cyan, dan *progressive disclosure* yang sama, serta desain Figma.
> 3. **Mindset Pragmatis & Minimal Diff (`ponytail`)**: Gunakan kembali komponen yang sudah ada di `apps/web/src/lib/components/` terlebih dahulu. Jangan menambah pustaka atau lapisan abstraksi yang tidak perlu.

---

## 1. Aturan Porting Vue → Svelte 5

| Pola Vue (contoh) | Padanan Svelte 5 / SvelteKit |
| :--- | :--- |
| `<script setup>`, `ref()`, `reactive()` | `let x = $state(...)` |
| `computed()` | `$derived(...)` / `$derived.by(() => ...)` |
| `watch()` / `onMounted` side-effect | `$effect(...)` (hanya bila perlu) |
| `defineProps()` / `defineEmits()` | `let { a, onchange } = $props()` (callback props, bukan event) |
| `v-if` / `v-for` / `v-model` | `{#if}` / `{#each ... (key)}` / `bind:value` |
| `<slot>` / named slots | `{@render children?.()}` / snippet props |
| `:aria-expanded="..."` | `aria-expanded={...}` |
| `<Transition>` | `transition:slide` / `transition:fade` dari `svelte/transition` |
| Inertia `useForm` / `router.visit` | Form action SvelteKit + `use:enhance`, `goto()` |
| `usePage().props` | `data` dari `+page.server.ts` (`let { data } = $props()`) |
| Primitif `Components/ui/sidebar/*.vue` | Komponen `sidebar` shadcn-svelte |
| Breeze `PrimaryButton`, `TextInput`, `InputLabel` | `Button`, `Input`, `Label` shadcn-svelte |
| Grafik batang manual (div) | LayerChart via komponen `chart` shadcn-svelte |
| Tabel manual | TanStack Table via pola `data-table` shadcn-svelte |

---

## 2. Peta Berkas Contoh → Lokasi Target di `apps/web`

### 2.1 Token, CSS & Root HTML
| Berkas Contoh | Target | Catatan |
| :--- | :--- | :--- |
| [`examples/tailwind.config.js`](examples/tailwind.config.js) | Blok `@theme` di CSS global (`apps/web/src/routes/layout.css`) | Ambil **nilai** warna, font, shadow; Tailwind v4 tidak memakai berkas config. Lihat [DESIGN-TOKENS.md](DESIGN-TOKENS.md). |
| [`examples/css/app.css`](examples/css/app.css) | CSS global yang sama | CSS variables `:root`, `--sidebar-*` shadcn-svelte, `.bg-grid-paas`, aturan `prefers-reduced-motion`. |
| [`examples/views/app.blade.php`](examples/views/app.blade.php) | `apps/web/src/app.html` | Pemuatan font `Inter` & `JetBrains Mono` serta class dasar `bg-canvas font-sans text-ink antialiased`. |

### 2.2 Komponen
| Berkas Contoh | Target | Fungsi & Cakupan |
| :--- | :--- | :--- |
| [`examples/Components/ui/sidebar/`](examples/Components/ui/sidebar/) | `apps/web/src/lib/components/ui/sidebar/` (dipasang via shadcn-svelte) | Sidebar composable: collapse ke ikon (`collapsible="icon"`), pintasan `Ctrl/Cmd+B`, drawer mobile. Jangan porting manual; pakai komponen shadcn-svelte lalu sesuaikan token. |
| [`examples/Components/KoneksaLogo.vue`](examples/Components/KoneksaLogo.vue) | `apps/web/src/lib/components/KoneksaLogo.svelte` | Logo SVG bergradasi Indigo–Cyan; prop `showWordmark` untuk sidebar terlipat. |
| [`examples/Components/StatCard.vue`](examples/Components/StatCard.vue) | `apps/web/src/lib/components/StatCard.svelte` | Kartu KPI bento (`rounded-2xl border border-hairline bg-white p-5 shadow-xs`) di atas `Card` shadcn-svelte. |
| [`examples/Components/StatusBadge.vue`](examples/Components/StatusBadge.vue) | `apps/web/src/lib/components/StatusBadge.svelte` (atau varian `Badge` shadcn-svelte) | Pill semantik dengan titik untuk `neutral`, `primary`, `secondary`, `success`, `warning`, `danger`, `info`. |
| [`examples/Components/EvaluationHeaderBar.vue`](examples/Components/EvaluationHeaderBar.vue) | `apps/web/src/lib/components/EvaluationHeaderBar.svelte` | Top switcher bar khusus mode pratinjau/evaluasi lintas role. |
| [`PrimaryButton.vue`](examples/Components/PrimaryButton.vue), [`SecondaryButton.vue`](examples/Components/SecondaryButton.vue), [`TextInput.vue`](examples/Components/TextInput.vue), [`InputLabel.vue`](examples/Components/InputLabel.vue) | `Button`, `Input`, `Label` shadcn-svelte | Tidak perlu dibuat ulang; cukup sesuaikan token `primary-600`, `border-hairline`, `ring-primary-500`. |

### 2.3 Layout
| Berkas Contoh | Target | Fungsi & Cakupan |
| :--- | :--- | :--- |
| [`examples/Layouts/EvaluationPanelLayout.vue`](examples/Layouts/EvaluationPanelLayout.vue) | `apps/web/src/routes/(app)/+layout.svelte` (atau layout per role) | Shell dashboard `Sidebar.Provider` + `Sidebar.Root` + `Sidebar.Inset`: grup menu **Menu** & **Umum**, top bar dengan pencarian kapsul, tombol **Panduan (`?`)** untuk onboarding 3 langkah, dan pill profil. |
| [`examples/Layouts/GuestLayout.vue`](examples/Layouts/GuestLayout.vue) | `apps/web/src/routes/(auth)/+layout.svelte` | Layout autentikasi (`rounded-xl border border-hairline bg-white p-6 shadow-paas`) dengan aksen garis gradasi Indigo–Cyan. |

### 2.4 Halaman (Landing, Auth, dan 4 Panel Role)
| Berkas Contoh | Target | Cakupan Kebutuhan (FR) & Pola UI/UX |
| :--- | :--- | :--- |
| [`examples/Pages/Landing/Index.vue`](examples/Pages/Landing/Index.vue) | `apps/web/src/routes/+page.svelte` | Landing publik: hero dengan pratinjau metrik ekosistem, direktori 4 peran, dan kapabilitas platform. |
| [`examples/Pages/Auth/Login.vue`](examples/Pages/Auth/Login.vue) & [`Register.vue`](examples/Pages/Auth/Register.vue) | `apps/web/src/routes/(auth)/login/+page.svelte` & `register/+page.svelte` | Masuk & daftar akun (Better Auth) dengan pemilih peran Pelaku UMKM / Mitra Industri (`FR-01.1`, `FR-01.2`). |
| [`examples/Pages/Evaluasi/UmkmPanel.vue`](examples/Pages/Evaluasi/UmkmPanel.vue) | `apps/web/src/routes/(app)/umkm/+page.svelte` | **Panel UMKM** (`FR-04`–`FR-09`): 4 `StatCard`, bento 7+5 (*Analitik Omzet Harian* dengan grafik LayerChart + *Tawaran Kerja Sama* & *Status Pendaftaran Program* yang dapat dibuka/tutup), serta tabel *Daftar Produk & Stok* dengan pencarian `/` dan **`Rincian ▾`** per baris. |
| [`examples/Pages/Evaluasi/MitraPanel.vue`](examples/Pages/Evaluasi/MitraPanel.vue) | `apps/web/src/routes/(app)/mitra/+page.svelte` | **Panel Mitra Industri** (`FR-10`–`FR-12`, `FR-16`–`FR-18`): pencarian & filter sektor UMKM, kartu katalog dengan **`Rincian ▾`**, panel *Fokus Kolaborasi*, dialog pengajuan kemitraan, dan tabel monitoring. |
| [`examples/Pages/Evaluasi/PemdaPanel.vue`](examples/Pages/Evaluasi/PemdaPanel.vue) | `apps/web/src/routes/(app)/pemda/+page.svelte` | **Panel Pemerintah Daerah** (`FR-13`–`FR-15`, `FR-19`–`FR-21`): bento 5+7 (*Sebaran Sektor UMKM* & *Kuota Program*), tabel *Antrean Verifikasi UMKM* dengan **`Lihat NIB ▾`**. |
| [`examples/Pages/Evaluasi/AdminPanel.vue`](examples/Pages/Evaluasi/AdminPanel.vue) | `apps/web/src/routes/(app)/admin/+page.svelte` | **Panel Superadmin** (`FR-03`, `FR-31`, `FR-32`): tabel *Daftar Akun Pengguna* dengan **`Rincian ▾`**, form *Tambah Petugas Pemda*, lipatan *Riwayat Log Keamanan*. |

Nama route group `(app)` / `(auth)` adalah usulan; ikuti struktur aktual di `apps/web/src/routes/` bila sudah ada.

---

## 3. Panduan Pemakaian untuk AI Coding Agent

1. **Jangan Mengubah Contoh Tanpa Permintaan**: Berkas di `examples/` adalah referensi; terapkan polanya pada komponen/halaman di `apps/web/src/`.
2. **Aktifkan Token Saat Fitur UI Dimulai**: Pastikan token sudah dipetakan ke `@theme` dan variabel shadcn-svelte di CSS global sebelum merender komponen hasil porting.
3. **Pertahankan Progressive Disclosure & IxD Ramah Awam**:
   - Tampilan awal kartu dan tabel tetap minimalis (maksimal 4 KPI di baris atas, 4–5 kolom tabel utama).
   - Gunakan state `let expandedId = $state<string | null>(null)` dengan tombol `Rincian ▾` / `Tutup ▴` (`aria-expanded={expandedId === row.id}`) dan `transition:slide` untuk menyembunyikan informasi sekunder.
   - Pertahankan istilah Bahasa Indonesia yang ramah pengguna awam dan panduan 3 langkah pada shell aplikasi.
4. **Data dari Server**: Data halaman berasal dari `load` (`+page.server.ts`) yang memanggil API lewat Eden Treaty; jangan menaruh data contoh statis di halaman produksi.

---

## 4. Standar Interaktivitas & Pencegahan AI Slop (Strict Whitelist)

Seluruh UI frontend wajib memiliki standar estetika dan interaktivitas tinggi:

### 4.1 Strict Library Whitelist
Hanya gunakan dependensi yang telah disediakan di `apps/web`:
- **Komponen Primitif**: `shadcn-svelte` (`$lib/components/ui/*`). Dilarang membuat tombol/modal manual.
- **Styling**: `Tailwind CSS v4` + tokens KONEKSA.
- **Icons**: `lucide-svelte`.
- **Notifikasi Toast**: `svelte-sonner`.
- **Charts**: `layerchart` (responsive, animated, interactive tooltips).
- **Tabel Data**: `@tanstack/svelte-table` (sorting, filtering, pagination).
- **Animasi & Micro-interactions**: Svelte 5 Native Transitions (`fly`, `fade`, `slide`) dan `gsap` (stagger timeline, entrance animations).
- **Dilarang keras menginstal UI library eksternal baru** tanpa persetujuan PM.

### 4.2 Ciri "AI Slop" yang Dilarang Keras
- Dilarang layout monoton tanpa hierarki visual dan card polos tanpa hover lift.
- Dilarang palet warna gradien ungu-biru AI klise; gunakan warna brand KONEKSA (Indigo & Cyan).
- Dilarang aksi tanpa feedback (tombol submit wajib memiliki spinner/loading state dan toast konfirmasi).
- Dilarang empty state membosankan dengan teks polos "Data kosong"; wajib sertakan ilustrasi/icon tematik, deskripsi ramah, dan tombol aksi (CTA).
- Dilarang teks placeholder seperti "Lorem Ipsum".
- Wajib format angka dalam Rupiah (`id-ID`) dan tanggal lokal Indonesia.
