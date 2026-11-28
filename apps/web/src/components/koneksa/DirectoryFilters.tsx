"use client";

import { useEffect, useState, useTransition } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { Loader2, Search, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input, NativeSelect } from "@/components/ui/input";
import { COLLAB_TYPES, COLLAB_TYPE_LABEL } from "@/lib/domain";

/** Filter direktori yang tersimpan di URL (bisa dibagikan, SSR-friendly). */
export function DirectoryFilters({
  categories,
  cities,
}: {
  categories: { value: string; count: number }[];
  cities: { value: string; count: number }[];
}) {
  const router = useRouter();
  const pathname = usePathname();
  const params = useSearchParams();
  const [pending, startTransition] = useTransition();
  const [q, setQ] = useState(params.get("q") ?? "");

  function update(next: Record<string, string | null>) {
    const sp = new URLSearchParams(params.toString());
    for (const [k, v] of Object.entries(next)) {
      if (v) sp.set(k, v);
      else sp.delete(k);
    }
    sp.delete("page");
    startTransition(() => router.replace(`${pathname}?${sp.toString()}`, { scroll: false }));
  }

  // Pencarian teks dengan jeda singkat agar tidak memicu request di setiap ketikan.
  useEffect(() => {
    const current = params.get("q") ?? "";
    if (q === current) return;
    const t = setTimeout(() => update({ q: q.trim() || null }), 350);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [q]);

  const hasFilter = ["q", "category", "needType", "city", "verified"].some((k) => params.get(k));

  return (
    <div className="rounded-xl bg-card p-4 shadow-card sm:p-5 dark:border dark:border-hairline">
      <div className="grid gap-3 md:grid-cols-[2fr_1fr_1fr_1fr]">
        <div className="relative">
          <label htmlFor="dir-q" className="sr-only">
            Cari nama UMKM
          </label>
          <Search
            className="pointer-events-none absolute top-1/2 left-3.5 size-4 -translate-y-1/2 text-ink-subtle"
            aria-hidden="true"
          />
          <Input
            id="dir-q"
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Cari nama atau deskripsi usaha…"
            className="pl-10"
          />
          {pending ? (
            <Loader2
              className="absolute top-1/2 right-3.5 size-4 -translate-y-1/2 animate-spin text-primary"
              aria-label="Memuat"
            />
          ) : null}
        </div>
        <div>
          <label htmlFor="dir-need" className="sr-only">
            Jenis kebutuhan
          </label>
          <NativeSelect
            id="dir-need"
            value={params.get("needType") ?? ""}
            onChange={(e) => update({ needType: e.target.value || null })}
          >
            <option value="">Semua kebutuhan</option>
            {COLLAB_TYPES.map((t) => (
              <option key={t} value={t}>
                Butuh {COLLAB_TYPE_LABEL[t].toLowerCase()}
              </option>
            ))}
          </NativeSelect>
        </div>
        <div>
          <label htmlFor="dir-cat" className="sr-only">
            Kategori
          </label>
          <NativeSelect
            id="dir-cat"
            value={params.get("category") ?? ""}
            onChange={(e) => update({ category: e.target.value || null })}
          >
            <option value="">Semua kategori</option>
            {categories.map((c) => (
              <option key={c.value} value={c.value}>
                {c.value} ({c.count})
              </option>
            ))}
          </NativeSelect>
        </div>
        <div>
          <label htmlFor="dir-city" className="sr-only">
            Kota
          </label>
          <NativeSelect
            id="dir-city"
            value={params.get("city") ?? ""}
            onChange={(e) => update({ city: e.target.value || null })}
          >
            <option value="">Semua lokasi</option>
            {cities.map((c) => (
              <option key={c.value} value={c.value}>
                {c.value} ({c.count})
              </option>
            ))}
          </NativeSelect>
        </div>
      </div>
      <div className="mt-3 flex flex-wrap items-center gap-2">
        <button
          type="button"
          onClick={() => update({ verified: params.get("verified") ? null : "1" })}
          aria-pressed={Boolean(params.get("verified"))}
          className={
            params.get("verified")
              ? "rounded-full bg-primary px-3.5 py-1.5 text-xs font-semibold text-white"
              : "rounded-full bg-muted px-3.5 py-1.5 text-xs font-semibold text-ink-muted hover:text-primary"
          }
        >
          Hanya terverifikasi
        </button>
        {hasFilter ? (
          <Button
            variant="ghost"
            size="sm"
            onClick={() => {
              setQ("");
              startTransition(() => router.replace(pathname, { scroll: false }));
            }}
          >
            <X /> Hapus filter
          </Button>
        ) : null}
      </div>
    </div>
  );
}
