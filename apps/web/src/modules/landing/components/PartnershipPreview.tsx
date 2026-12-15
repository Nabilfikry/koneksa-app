import { Check } from "lucide-react";
import { Progress } from "@/components/ui/progress";
import { PARTNERSHIP_STATUS_LABEL } from "@/lib/domain";

const PARTIES = [
  { initials: "KT", name: "Keripik Tempe Bu Sari", kind: "UMKM", tone: "bg-pop-yellow" },
  { initials: "DN", name: "Distribusi Nusantara", kind: "Mitra Industri", tone: "bg-pop-sky" },
];

const ACTIVITIES = [
  { date: "2 November", text: "Kesepakatan disetujui kedua pihak" },
  { date: "16 November", text: "Pengiriman pertama diterima gudang" },
  { date: "28 November", text: "Produk tampil di 36 dari 60 minimarket" },
];

/** Ilustrasi statis satu kemitraan. Selalu diberi label "Contoh" karena bukan data asli. */
export function PartnershipPreview() {
  return (
    <figure className="rounded-3xl border border-hairline bg-card p-3 text-left shadow-raised sm:p-5">
      <figcaption className="flex flex-wrap items-center justify-between gap-2 px-2 pb-4">
        <span className="rounded-full bg-pop-lilac px-3 py-1 text-xs font-semibold text-pop-ink">
          Contoh tampilan
        </span>
        <span className="rounded-full border border-hairline px-3 py-1 text-xs font-semibold text-ink">
          Status: {PARTNERSHIP_STATUS_LABEL.ongoing}
        </span>
      </figcaption>
      <div className="grid gap-3 md:grid-cols-[1fr_1.2fr]">
        <div className="min-w-0 rounded-2xl bg-muted p-4 sm:p-5">
          <p className="font-display text-xl leading-snug font-semibold text-ink">
            Distribusi keripik ke 60 minimarket
          </p>
          <p className="mt-5 text-sm font-semibold text-ink">Persetujuan dua pihak</p>
          <ul className="mt-3 flex flex-col gap-2">
            {PARTIES.map((p) => (
              <li key={p.name} className="flex items-center gap-3 rounded-xl bg-card p-3">
                <span
                  aria-hidden="true"
                  className={`flex size-9 shrink-0 items-center justify-center rounded-full text-xs font-bold text-pop-ink ${p.tone}`}
                >
                  {p.initials}
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block text-sm leading-tight font-semibold text-ink">
                    {p.name}
                  </span>
                  <span className="block text-xs text-ink-muted">{p.kind}</span>
                </span>
                <span className="flex shrink-0 items-center gap-1 rounded-full bg-pop-lime px-2 py-1 text-xs font-semibold text-pop-ink">
                  <Check className="size-3" aria-hidden="true" /> Setuju
                </span>
              </li>
            ))}
          </ul>
        </div>
        <div className="min-w-0 rounded-2xl bg-muted p-4 sm:p-5">
          <div className="flex items-baseline justify-between gap-3">
            <p className="text-sm font-semibold text-ink">Progres</p>
            <p className="font-display text-3xl font-semibold text-ink tabular-nums">60%</p>
          </div>
          <Progress value={60} aria-label="Progres contoh 60 persen" className="mt-2 bg-card" />
          <ol className="mt-5 flex flex-col gap-2">
            {ACTIVITIES.map((a) => (
              <li
                key={a.date}
                className="rounded-xl bg-card px-4 py-3 max-sm:[&:not(:last-child)]:hidden"
              >
                <p className="text-xs text-ink-muted">{a.date}</p>
                <p className="text-sm font-medium text-ink">{a.text}</p>
              </li>
            ))}
          </ol>
        </div>
      </div>
    </figure>
  );
}
