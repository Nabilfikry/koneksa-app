/** Format Rupiah Indonesia, contoh: Rp 15.000.000 */
export function formatRupiah(amount: number): string {
  return new Intl.NumberFormat("id-ID", {
    style: "currency",
    currency: "IDR",
    maximumFractionDigits: 0,
  })
    .format(amount)
    .replace(/ /g, " ");
}

/** Rupiah ringkas untuk kartu statistik, contoh: Rp 141,6 jt */
export function formatRupiahCompact(amount: number): string {
  if (amount >= 1_000_000_000)
    return `Rp ${(amount / 1_000_000_000).toLocaleString("id-ID", { maximumFractionDigits: 1 })} M`;
  if (amount >= 1_000_000)
    return `Rp ${(amount / 1_000_000).toLocaleString("id-ID", { maximumFractionDigits: 1 })} jt`;
  if (amount >= 1_000)
    return `Rp ${(amount / 1_000).toLocaleString("id-ID", { maximumFractionDigits: 0 })} rb`;
  return formatRupiah(amount);
}

const toDate = (d: Date | string) => (typeof d === "string" ? new Date(d) : d);

/** Format tanggal Indonesia, contoh: 28 November 2026 */
export function formatDateId(date: Date | string): string {
  return new Intl.DateTimeFormat("id-ID", {
    day: "numeric",
    month: "long",
    year: "numeric",
  }).format(toDate(date));
}

export function formatDateShort(date: Date | string): string {
  return new Intl.DateTimeFormat("id-ID", {
    day: "numeric",
    month: "short",
    year: "numeric",
  }).format(toDate(date));
}

export function formatDateTime(date: Date | string): string {
  return new Intl.DateTimeFormat("id-ID", {
    day: "numeric",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  }).format(toDate(date));
}

export function timeAgo(date: Date | string): string {
  const diff = Date.now() - toDate(date).getTime();
  const m = Math.round(diff / 60000);
  if (m < 1) return "baru saja";
  if (m < 60) return `${m} menit lalu`;
  const h = Math.round(m / 60);
  if (h < 24) return `${h} jam lalu`;
  const days = Math.round(h / 24);
  if (days < 31) return `${days} hari lalu`;
  return formatDateShort(date);
}

export function daysSince(date: Date | string): number {
  return Math.floor((Date.now() - toDate(date).getTime()) / 86_400_000);
}

export function initials(name: string): string {
  const words = name
    .replace(/^(PT|CV|UD)\s+/i, "")
    .split(/\s+/)
    .filter((w) => /[A-Za-z0-9]/.test(w[0] ?? ""));
  return words
    .slice(0, 2)
    .map((w) => w[0]!.toUpperCase())
    .join("");
}

export function monthLabel(yyyyMm: string): string {
  const [y, m] = yyyyMm.split("-").map(Number);
  return new Intl.DateTimeFormat("id-ID", { month: "short" }).format(new Date(y!, (m ?? 1) - 1, 1));
}
