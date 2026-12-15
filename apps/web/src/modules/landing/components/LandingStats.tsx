"use client";

import { useRef } from "react";
import { useInView } from "motion/react";
import { Reveal } from "./Reveal";
import { useCountUp } from "./use-count-up";

function Stat({ label, value, active }: { label: string; value: number; active: boolean }) {
  const current = useCountUp(value, active);
  return (
    <>
      <dt className="text-sm text-ink-muted">{label}</dt>
      <dd className="font-display text-3xl font-semibold text-ink tabular-nums">
        {/* Pembaca layar mendapat nilai akhir, bukan angka yang sedang bergerak. */}
        <span className="sr-only">{value}</span>
        <span aria-hidden="true">{current}</span>
      </dd>
    </>
  );
}

export function LandingStats({ items }: { items: { label: string; value: number }[] }) {
  const ref = useRef<HTMLDListElement>(null);
  const active = useInView(ref, { once: true, amount: 0.2 });
  return (
    <dl ref={ref} className="mt-10 grid grid-cols-2 gap-6 sm:grid-cols-4">
      {items.map((s, i) => (
        <Reveal key={s.label} index={i} className="flex flex-col-reverse">
          <Stat label={s.label} value={s.value} active={active} />
        </Reveal>
      ))}
    </dl>
  );
}
