import type { Metadata } from "next";
import { Suspense } from "react";
import { MonitoringList } from "./MonitoringList";

export const metadata: Metadata = { title: "Daftar kemitraan" };

export default function PemdaPartnershipsPage() {
  return (
    <Suspense>
      <MonitoringList />
    </Suspense>
  );
}
