"use client";

import type { ReactNode } from "react";
import * as m from "motion/react-m";

const TAGS = { div: m.div, li: m.li };

/** Jeda antar elemen yang muncul berurutan dalam satu kelompok (detik). */
const STAGGER = 0.09;

/**
 * Memunculkan isi sekali saat masuk layar. Jangan beri kelas `transition` pada elemen ini:
 * transisi CSS akan bertabrakan dengan `transform` dari Motion; taruh di elemen anaknya.
 */
export function Reveal({
  as = "div",
  index = 0,
  from = "below",
  className,
  children,
}: {
  as?: keyof typeof TAGS;
  /** Urutan dalam kelompok; makin besar makin belakangan muncul. */
  index?: number;
  from?: "below" | "scale";
  className?: string;
  children: ReactNode;
}) {
  const Tag = TAGS[as];
  return (
    <Tag
      data-reveal
      className={className}
      initial={from === "scale" ? { opacity: 0, scale: 0.94 } : { opacity: 0, y: 28 }}
      whileInView={from === "scale" ? { opacity: 1, scale: 1 } : { opacity: 1, y: 0 }}
      viewport={{ once: true, amount: 0.2 }}
      transition={{ duration: 0.6, delay: index * STAGGER, ease: [0.22, 1, 0.36, 1] }}
    >
      {children}
    </Tag>
  );
}
