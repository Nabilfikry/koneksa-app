# Strategi styling (Svelte + Tailwind v4 + shadcn-svelte)

Dokumen ini menggantikan `STYLED-COMPONENTS.md` dari stack lama (Vue + styled-components).
Ikuti [baseline UI](BASELINE-DESIGN.md) dan [design tokens](DESIGN-TOKENS.md).

## Urutan pilihan styling

1. **Komponen shadcn-svelte** di `apps/web/src/lib/components/ui/` (Button, Card, Input,
   Dialog, Sidebar, Table, Chart, dll.). Komponen ini disalin ke repo, jadi boleh disesuaikan
   seperlunya — tetapi jaga API-nya agar tetap kompatibel dengan dokumentasi shadcn-svelte.
2. **Utility class Tailwind v4** dengan token dari `@theme` (mis. `bg-canvas`,
   `border-hairline`, `text-ink`, `bg-primary-600`). Gabungkan class kondisional dengan helper
   `cn()` (`clsx` + `tailwind-merge`) yang dibuat oleh shadcn-svelte.
3. **Varian komponen** memakai `tailwind-variants` (bawaan shadcn-svelte) bila satu komponen
   punya beberapa gaya, bukan rangkaian `if` class manual.
4. **`<style>` scoped Svelte** atau CSS variables hanya untuk kasus yang tidak praktis dengan
   utility (mis. animasi keyframe khusus, nilai dinamis via `style:--var={value}`).

## Larangan

- Jangan memakai styled-components, CSS-in-JS, atau komponen React/Vue (shadcn/ui, shadcn-vue).
- Jangan membuat `tailwind.config.js`; konfigurasi Tailwind v4 berada di CSS (`@theme`, `@plugin`).
- Jangan menulis warna hex langsung di markup bila token sudah tersedia.

Penambahan library styling lain adalah perubahan dependensi yang memerlukan otorisasi dan
[evaluasi stack](../tech-stack/STACK-ADDITION-GUIDELINES.md).
