# Baseline Desain KONEKSA (acuan MaterialM)

Referensi visual: **MaterialM React Tailwind** — dashboard admin bergaya Material dengan kartu
putih lembut, biru primer `#00A1FF`, kartu statistik pastel, dan navigasi pill membulat.
Token ada di [DESIGN-TOKENS.md](DESIGN-TOKENS.md); komponen generik di `apps/web/src/components/`, komponen fitur di `apps/web/src/modules/`.

## 1. Pola tata letak

### 1.1 Shell dashboard (`modules/shell/AppShell.tsx`)
- **Desktop (≥ lg)**: sidebar tetap 270px (dapat diciutkan ke 84px ala rail ikon MaterialM),
  logo di atas, label grup huruf kapital kecil, item navigasi `rounded-full` dengan state aktif
  `bg-lightprimary text-primary`, kartu profil ungu muda + tombol keluar di bawah.
- **Header**: sticky dan blur, tombol ciutkan sidebar, toggle tema, lonceng notifikasi
  (`modules/notification/NotificationBell.tsx`: daftar notifikasi dan jumlah belum dibaca), avatar dengan menu akun.
- **Mobile (< lg)**: tombol hamburger membuka drawer (`Sheet`) berisi navigasi yang sama,
  ditambah **navigasi bawah** 4 item + "Menu" (aman untuk notch, `pb-safe`).
- Konten dibatasi `max-w-[1400px]`, padding `px-4 sm:px-6`. Tidak boleh ada scroll horizontal di 375px.

### 1.2 Kepala halaman (`PageHeader`)
Kartu `rounded-xl` berlatar `bg-lightprimary` (prop `tone` untuk warna lain) berisi judul, breadcrumb, deskripsi singkat, aksi di kanan,
dan ornamen lingkaran tipis di kanan bawah (setara banner breadcrumb MaterialM).

### 1.3 Kartu statistik (`StatCard`)
Kartu pastel (`bg-light*`) dengan ikon dalam lingkaran berwarna solid, angka besar, dan label.
Dipakai berjajar 2 kolom di mobile, 4–6 kolom di desktop.

### 1.4 Kartu sambutan
Kartu biru solid (`bg-primary`) dengan lingkaran dekoratif putih transparan dan dua metrik
dalam pill kaca (`bg-white/15`) — padanan kartu "Welcome" MaterialM.

### 1.5 Grafik (`components/koneksa/charts.tsx`, Recharts)
Donut dengan total di tengah (padanan "Product Sales"), area chart bergradasi biru untuk tren,
bar horizontal untuk distribusi kategori/jenis. Tooltip memakai token kartu.

## 2. Interaksi & umpan balik

- Hover kartu: `-translate-y-0.5/1` + `shadow-raised`; focus-visible `ring-[3px] ring-primary/25`.
- Tombol memakai prop `loading` (spinner + disabled). Semua mutasi memberi toast `sonner`.
- Aksi penting/destruktif melalui `ConfirmDialog`; penolakan/pembatalan mewajibkan alasan.
- Empty state memakai `EmptyState` (ikon, penjelasan, CTA). Skeleton saat memuat.
- Animasi menghormati `prefers-reduced-motion` (aturan global di `globals.css`).

## 3. Mobile-first

- Form satu kolom di mobile, dua kolom ≥ md; dropdown memakai `Select`
  (Radix, `components/ui/select.tsx`) dan tanggal memakai `DatePicker` (`components/ui/date-picker.tsx`).
- Daftar (proposal, kemitraan) berupa kartu bertumpuk di mobile dan baris lebar di desktop.
- Filter status berupa chip yang dapat di-scroll horizontal (`scrollbar-none`).
- Dialog dibatasi `max-h-[90dvh]` dan dapat di-scroll.

## 4. Bahasa & format

Bahasa Indonesia baku. `formatRupiah` → `Rp 15.000.000`; `formatDateId` → `28 November 2026`
(`apps/web/src/lib/format.ts`). Nilai hasil kemitraan selalu diberi label **deklaratif**.
