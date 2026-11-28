import { DashboardShell } from "@/components/layouts/DashboardShell";

export default function DashboardRouteLayout({ children }: { children: React.ReactNode }) {
  return <DashboardShell>{children}</DashboardShell>;
}
