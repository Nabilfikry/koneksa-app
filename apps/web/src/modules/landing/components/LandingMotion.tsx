"use client";

import type { ReactNode } from "react";
import { domAnimation, LazyMotion, MotionConfig } from "motion/react";

/**
 * Pembungkus animasi landing page. `reducedMotion="user"` mematikan gerakan (tersisa perubahan
 * opasitas) bagi pengguna yang meminta gerak minimal; tanpa JavaScript semua isi tetap terlihat.
 */
export function LandingMotion({ children }: { children: ReactNode }) {
  return (
    <LazyMotion features={domAnimation} strict>
      <MotionConfig reducedMotion="user">
        <noscript>
          <style>{`[data-reveal]{opacity:1!important;transform:none!important}`}</style>
        </noscript>
        {children}
      </MotionConfig>
    </LazyMotion>
  );
}
