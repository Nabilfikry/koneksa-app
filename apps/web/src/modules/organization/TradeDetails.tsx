import {
  CalendarClock,
  Coins,
  Hourglass,
  MapPin,
  Package,
  Scale,
  Timer,
  Wallet,
} from "lucide-react";
import type { ComponentType } from "react";
import { formatDateId, formatRupiah } from "@/lib/format";

type Item = { icon: ComponentType<{ className?: string }>; label: string; value: string };

function Facts({ items }: { items: Item[] }) {
  if (!items.length) return null;
  return (
    <dl className="mt-2 flex flex-wrap gap-x-4 gap-y-1.5 text-xs text-ink-muted">
      {items.map((i) => (
        <div key={i.label} className="inline-flex items-center gap-1">
          <i.icon className="size-3.5 shrink-0 text-ink-subtle" aria-hidden="true" />
          <dt className="sr-only">{i.label}</dt>
          <dd>
            <span className="text-ink-subtle">{i.label}: </span>
            <span className="font-medium text-ink">{i.value}</span>
          </dd>
        </div>
      ))}
    </dl>
  );
}

export interface ProductTrade {
  minOrderQty?: number | null;
  wholesalePriceIdr?: number | null;
  netContent?: string | null;
  shelfLife?: string | null;
  leadTimeDays?: number | null;
  unit: string;
}

/** Data niaga produk yang dibutuhkan calon Mitra: MOQ, harga grosir, netto, masa simpan, lead time. */
export function ProductFacts({ p }: { p: ProductTrade }) {
  const items: Item[] = [];
  if (p.minOrderQty)
    items.push({
      icon: Package,
      label: "Min. order",
      value: `${p.minOrderQty.toLocaleString("id-ID")} ${p.unit}`,
    });
  if (p.wholesalePriceIdr != null)
    items.push({
      icon: Coins,
      label: "Harga grosir",
      value: `${formatRupiah(p.wholesalePriceIdr)} / ${p.unit}`,
    });
  if (p.netContent) items.push({ icon: Scale, label: "Netto", value: p.netContent });
  if (p.shelfLife) items.push({ icon: Hourglass, label: "Masa simpan", value: p.shelfLife });
  if (p.leadTimeDays != null)
    items.push({
      icon: Timer,
      label: "Lead time",
      value: p.leadTimeDays === 0 ? "Siap kirim" : `${p.leadTimeDays} hari`,
    });
  return <Facts items={items} />;
}

export interface NeedTrade {
  volume?: string | null;
  region?: string | null;
  budget?: string | null;
  deadline?: string | null;
}

/** True bila batas waktu kebutuhan sudah lewat (hari ini masih berlaku). */
export function isPastDeadline(deadline?: string | null) {
  return !!deadline && deadline < new Date().toISOString().slice(0, 10);
}

/** Rincian kebutuhan: volume, wilayah, anggaran, batas waktu. */
export function NeedFacts({ n }: { n: NeedTrade }) {
  const items: Item[] = [];
  if (n.volume) items.push({ icon: Package, label: "Volume", value: n.volume });
  if (n.region) items.push({ icon: MapPin, label: "Wilayah", value: n.region });
  if (n.budget) items.push({ icon: Wallet, label: "Anggaran", value: n.budget });
  if (n.deadline)
    items.push({
      icon: CalendarClock,
      label: isPastDeadline(n.deadline) ? "Batas waktu (lewat)" : "Batas waktu",
      value: formatDateId(n.deadline),
    });
  return <Facts items={items} />;
}
