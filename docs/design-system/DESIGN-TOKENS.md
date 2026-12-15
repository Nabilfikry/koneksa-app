# Spesifikasi Design Tokens — KONEKSA (acuan MaterialM)

Acuan visual: **MaterialM React Tailwind** (https://materialm-react-tailwind-main.netlify.app/),
diterjemahkan ke token KONEKSA. Sumber kebenaran token adalah `apps/web/src/app/globals.css`
(Tailwind CSS v4, *CSS-first*: `:root` / `.dark` + `@theme inline`). Tidak ada `tailwind.config.js`.

Aturan: **selalu pakai token**, jangan menulis hex langsung di komponen. Dark mode bekerja
karena semua utilitas memetakan ke CSS variable.

## 1. Warna

Nilai di 1.1 adalah mode terang; padanan gelapnya ada di blok `.dark` pada `globals.css`.

### 1.1 Palet utama (light)

| Token Tailwind | Variabel | Nilai | Pemakaian |
|---|---|---|---|
| `primary` | `--primary` | `#00A1FF` | Aksi utama, item navigasi aktif, link, grafik utama |
| `primary-emphasis` | `--primary-emphasis` | `#0088DB` | Hover tombol primer |
| `lightprimary` | `--lightprimary` | `#E5F5FF` | Latar pill navigasi aktif, PageHeader, chip kebutuhan |
| `secondary` / `lightsecondary` | `--secondary` | `#8965E5` / `#F1EBFF` | Kartu profil sidebar, aksen sekunder, chip dukungan Mitra |
| `success` / `lightsuccess` | `--success` | `#00CEB6` / `#E3FBF8` | Selesai, terima, disetujui |
| `warning` / `lightwarning` | `--warning` | `#FFB900` / `#FFF6DF` | Menunggu persetujuan, banner verifikasi email |
| `error` / `lighterror` | `--error` | `#FF6692` / `#FFECF2` | Tolak, batalkan, macet |
| `info` / `lightinfo` | `--info` | `#46CAEB` / `#E5F8FD` | Penyusunan, catatan informatif |
| `success-`, `warning-`, `error-`, `info-emphasis` | `--success-emphasis` dst. | lebih gelap | Teks di atas latar `light*` (kontras AA) |

### 1.2 Permukaan & teks

| Token | Light | Dark | Pemakaian |
|---|---|---|---|
| `canvas` (`background`) | `#F2F6FA` | `#111C2D` | Latar aplikasi |
| `card` | `#FFFFFF` | `#1A2537` | Kartu, sidebar, header, dialog |
| `ink` (`foreground`) | `#2A3547` | `#E3E9F2` | Teks utama |
| `ink-muted` | `#5A6A85` | `#A4B2C8` | Teks sekunder (bodytext MaterialM) |
| `ink-subtle` | `#7C8FAC` | `#8394B0` | Label kecil, placeholder |
| `hairline` (`border`) | `#E0E6EB` | `#2A3851` | Border 1px, divider |
| `muted` | `#EFF4FA` | `#223047` | Latar tab, chip netral, track progres |

### 1.3 Grafik

`chart-1` … `chart-6` = primary, secondary, success, warning, error, info. Warna status kemitraan
di grafik: `PARTNERSHIP_CHART_COLOR` (`apps/web/src/lib/domain.ts`).

### 1.4 Permukaan publik (landing, header, footer)

Landing memakai gaya yang lebih hangat daripada dashboard (referensi tata letak: Taskly).
Kelas `.public-surface` mengganti nilai `canvas`, `card`, `muted`, `hairline`, `ink*`; dashboard
tidak memakainya.

| Token | Pemakaian |
|---|---|
| `bg-ink text-canvas` | Tombol utama dan panel ajakan |
| `brand-ink` | Teks biru kecil (lolos kontras AA); `primary` tetap warna merek pada logo |
| `pop-yellow`, `pop-lilac`, `pop-lime`, `pop-sky` | Aksen pastel: sorotan judul, ikon, label |
| `pop-ink` | Teks gelap di atas aksen `pop-*`, juga saat dark mode |
| `font-display` | Judul (Bricolage Grotesque); isi memakai Figtree |

Variabel font ada di `apps/web/src/lib/public-fonts.ts` dan dipasang bersama `.public-surface`.

## 2. Tipografi

* Font: **Inter** (`next/font`, variabel `--font-inter`) dan **JetBrains Mono** (`--font-jetbrains-mono`) untuk teks mono; angka memakai `tabular-nums`.
* Judul halaman `text-xl sm:text-2xl font-semibold`; judul kartu `text-lg font-semibold`;
  nilai statistik `text-2xl font-semibold`; label bagian sidebar `text-[11px] font-bold uppercase tracking-[0.12em]`.

## 3. Bentuk & elevasi

| Token | Nilai | Pemakaian |
|---|---|---|
| `rounded-xl` | 16px | Kartu, PageHeader, StatCard |
| `rounded-2xl` | ~19px | Dialog, kartu auth |
| `rounded-full` | — | **Semua tombol**, pill navigasi, badge status, chip |
| `shadow-card` | `0 1px 4px rgb(133 146 173 / .2)` | Kartu default (MaterialM `shadow-md`) |
| `shadow-raised` | `0 12px 30px -2px rgb(58 75 116 / .14)` | Hover kartu, dropdown, dialog |

Di dark mode kartu memakai `border-hairline` alih-alih bayangan.

## 4. Status → warna (konsisten di seluruh UI)

| Status kemitraan | Tone | | Status proposal | Tone |
|---|---|---|---|---|
| `drafting` | info | | `pending` | warning |
| `awaiting_approval` | warning | | `accepted` | success |
| `ongoing` | primary | | `rejected` | error |
| `completion_requested` | secondary | | `withdrawn` | neutral |
| `completed` | success | | | |
| `cancelled` | neutral | | | |

Pemetaan kode: `PARTNERSHIP_TONE`, `PROPOSAL_TONE` di `apps/web/src/lib/domain.ts`.
