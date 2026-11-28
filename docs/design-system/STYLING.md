# Strategi styling (React + Next.js + Tailwind v4 + shadcn/ui)

Dokumen ini menggantikan `STYLED-COMPONENTS.md` dari stack lama (Vue + styled-components).
Ikuti [baseline UI](BASELINE-DESIGN.md) dan [design tokens](DESIGN-TOKENS.md).

## Urutan pilihan styling

1. **Komponen shadcn/ui** di `apps/web/src/components/ui/` (Button, Card, Input, Label,
   Dialog, DropdownMenu, Table, Avatar, Badge, Separator, Skeleton, dll.). Komponen ini
   disalin ke repo berbasis `radix-ui`, sehingga boleh disesuaikan seperlunya sambil menjaga
   API-nya tetap idiomatik.
2. **Utility class Tailwind v4** dengan token dari `@theme inline` di `apps/web/src/app/globals.css`
   (mis. `bg-canvas`, `border-hairline`, `text-ink`, `bg-primary-600`). Gabungkan class
   kondisional dengan helper `cn()` (`clsx` + `tailwind-merge`) di `@/lib/utils`.
3. **Varian komponen** memakai `class-variance-authority` (`cva`, bawaan shadcn/ui) bila satu
   komponen punya beberapa gaya, bukan rangkaian `if` class manual.
4. **CSS variables / inline style** hanya untuk nilai dinamis yang tidak praktis dengan utility.

## Larangan

- Jangan memakai styled-components, CSS-in-JS runtime, atau komponen Svelte/Vue (`shadcn-svelte`, `shadcn-vue`).
- Jangan membuat `tailwind.config.js`; konfigurasi Tailwind v4 berada di `apps/web/src/app/globals.css` (`@theme inline`).
- Jangan menulis warna hex langsung di markup JSX bila token sudah tersedia.

Penambahan library styling lain adalah perubahan dependensi yang memerlukan otorisasi dan
[evaluasi stack](../tech-stack/STACK-ADDITION-GUIDELINES.md).
