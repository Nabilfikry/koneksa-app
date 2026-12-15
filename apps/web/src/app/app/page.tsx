import type { Metadata } from "next";
import { OrgDashboard } from "@/modules/dashboard/OrgDashboard";

export const metadata: Metadata = { title: "Dashboard" };

export default function AppHome() {
  return <OrgDashboard />;
}
