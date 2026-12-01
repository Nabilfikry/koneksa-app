/**
 * Cache in-memory sederhana dengan masa berlaku (TTL) untuk agregat baca-saja
 * (dashboard Pemda, statistik landing). Permintaan bersamaan untuk key yang sama
 * berbagi satu promise sehingga database hanya di-query sekali.
 */
export class TtlCache {
  private readonly entries = new Map<string, { expiresAt: number; value: Promise<unknown> }>();

  constructor(private readonly ttlMs: number) {}

  get<T>(key: string, load: () => Promise<T>): Promise<T> {
    const now = Date.now();
    const hit = this.entries.get(key);
    if (hit && hit.expiresAt > now) return hit.value as Promise<T>;

    const value = load();
    this.entries.set(key, { expiresAt: now + this.ttlMs, value });
    // Hasil gagal tidak boleh ikut di-cache.
    value.catch(() => {
      if (this.entries.get(key)?.value === value) this.entries.delete(key);
    });
    return value;
  }

  clear() {
    this.entries.clear();
  }
}
