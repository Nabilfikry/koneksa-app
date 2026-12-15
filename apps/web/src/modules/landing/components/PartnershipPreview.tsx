"use client";

import { useRef } from "react";
import { Check } from "lucide-react";
import { useInView } from "motion/react";
import * as m from "motion/react-m";
import { Progress } from "@/components/ui/progress";
import { PARTNERSHIP_STATUS_LABEL } from "@/lib/domain";
import { useCountUp } from "./use-count-up";

const PARTIES = [
  { initials: "KT", name: "Keripik Tempe Bu Sari", kind: "UMKM", tone: "bg-pop-yellow" },
  { initials: "DN", name: "Distribusi Nusantara", kind: "Mitra Industri", tone: "bg-pop-sky" },
];

const ACTIVITIES = [
  { date: "2 November", text: "Kesepakatan disetujui kedua pihak" },
  { date: "16 November", text: "Pengiriman pertama diterima gudang" },
  { date: "28 November", text: "Produk tampil di 36 dari 60 minimarket" },
];

const PROGRESS = 60;
/** Urutan cerita (detik): kedua pihak setuju, progres naik, lalu aktivitas tercatat. */
const APPROVE_AT = 0.5;
const PROGRESS_AT = 1.2;
const ACTIVITY_AT = 1.5;

/** Ilustrasi satu kemitraan. Selalu diberi label "Contoh" karena bukan data asli. */
export function PartnershipPreview() {
  const ref = useRef<HTMLElement>(null);
  const active = useInView(ref, { once: true, amount: 0.3 });
  const progress = useCountUp(PROGRESS, active, PROGRESS_AT);
  const state = active ? "show" : "hidden";

  return (
    <figure
      ref={ref}
      className="rounded-3xl border border-hairline bg-card p-3 text-left shadow-raised sm:p-5"
    >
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
            {PARTIES.map((p, i) => (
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
                <m.span
                  data-reveal
                  className="flex shrink-0 items-center gap-1 rounded-full bg-pop-lime px-2 py-1 text-xs font-semibold text-pop-ink"
                  initial="hidden"
                  animate={state}
                  variants={{ hidden: { opacity: 0, scale: 0.4 }, show: { opacity: 1, scale: 1 } }}
                  transition={{
                    type: "spring",
                    stiffness: 420,
                    damping: 18,
                    delay: APPROVE_AT + i * 0.35,
                  }}
                >
                  <Check className="size-3" aria-hidden="true" /> Setuju
                </m.span>
              </li>
            ))}
          </ul>
        </div>
        <div className="min-w-0 rounded-2xl bg-muted p-4 sm:p-5">
          <div className="flex items-baseline justify-between gap-3">
            <p className="text-sm font-semibold text-ink">Progres</p>
            <p className="font-display text-3xl font-semibold text-ink tabular-nums">{progress}%</p>
          </div>
          <Progress
            value={progress}
            aria-label={`Progres contoh ${PROGRESS} persen`}
            className="mt-2 bg-card"
            indicatorClassName="transition-none"
          />
          <ol className="mt-5 flex flex-col gap-2">
            {ACTIVITIES.map((a, i) => (
              <m.li
                data-reveal
                key={a.date}
                className="rounded-xl bg-card px-4 py-3 max-sm:[&:not(:last-child)]:hidden"
                initial="hidden"
                animate={state}
                variants={{ hidden: { opacity: 0, x: 24 }, show: { opacity: 1, x: 0 } }}
                transition={{ duration: 0.45, delay: ACTIVITY_AT + i * 0.25, ease: "easeOut" }}
              >
                <p className="text-xs text-ink-muted">{a.date}</p>
                <p className="text-sm font-medium text-ink">{a.text}</p>
              </m.li>
            ))}
          </ol>
        </div>
      </div>
    </figure>
  );
}
