import { Suspense } from "react";
import type { Metadata } from "next";
import { PartnershipsView } from "@/modules/partnership/PartnershipsView";

export const metadata: Metadata = { title: "Kemitraan" };

export default function PartnershipsPage() {
  return (
    <Suspense>
      <PartnershipsView />
    </Suspense>
  );
}
