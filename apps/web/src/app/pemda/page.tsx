import type { Metadata } from "next";
import { PemdaDashboard } from "@/modules/monitoring/PemdaDashboard";

export const metadata: Metadata = { title: "Monitoring Pemda" };

export default function PemdaHome() {
  return <PemdaDashboard />;
}
