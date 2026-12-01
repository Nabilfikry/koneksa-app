import type { Metadata } from "next";
import { OrgDashboard } from "./OrgDashboard";

export const metadata: Metadata = { title: "Dashboard" };

export default function AppHome() {
  return <OrgDashboard />;
}
