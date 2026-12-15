import type { QueryClient, QueryKey } from "@tanstack/react-query";

/**
 * Mencari satu entitas (berdasarkan `id`) di semua cache yang sudah dimuat, misalnya di
 * daftar kemitraan, dashboard (`recent`, `tasks[].partnership`), atau monitoring Pemda.
 * Dipakai untuk menampilkan ringkasan seketika saat halaman detail belum selesai dimuat.
 */
export function findById<T>(qc: QueryClient, keys: QueryKey[], id: string): T | undefined {
  const visit = (value: unknown, depth: number): T | undefined => {
    if (!value || typeof value !== "object" || depth > 3) return undefined;
    if (Array.isArray(value)) {
      for (const item of value) {
        const hit = visit(item, depth + 1);
        if (hit) return hit;
      }
      return undefined;
    }
    const record = value as Record<string, unknown>;
    if (record.id === id && typeof record.title === "string") return record as T;
    for (const child of Object.values(record)) {
      if (child && typeof child === "object") {
        const hit = visit(child, depth + 1);
        if (hit) return hit;
      }
    }
    return undefined;
  };
  for (const key of keys) {
    for (const [, data] of qc.getQueriesData({ queryKey: key })) {
      const hit = visit(data, 0);
      if (hit) return hit;
    }
  }
  return undefined;
}

/** Props handler untuk `<Link>`: memicu prefetch di hover, fokus keyboard, dan sentuhan. */
export function intentProps(run: () => void) {
  return { onMouseEnter: run, onFocus: run, onTouchStart: run };
}
