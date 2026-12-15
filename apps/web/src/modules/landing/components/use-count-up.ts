"use client";

import { useEffect, useState } from "react";
import { animate, useReducedMotion } from "motion/react";

/** Angka yang naik dari 0 ke `value` saat `active`. Render server langsung memakai nilai akhir. */
export function useCountUp(value: number, active: boolean, delay = 0) {
  const reduced = useReducedMotion();
  const [current, setCurrent] = useState(value);
  useEffect(() => {
    if (!active || reduced) return;
    const controls = animate(0, value, {
      duration: 1.2,
      delay,
      ease: "easeOut",
      onPlay: () => setCurrent(0),
      onUpdate: (v) => setCurrent(Math.round(v)),
    });
    return () => controls.stop();
  }, [value, active, delay, reduced]);
  return reduced ? value : current;
}
