import type { Metadata } from "next";
import { getMe } from "@/lib/session";
import { OrgDashboard } from "./OrgDashboard";

export const metadata: Metadata = { title: "Dashboard" };

export default async function AppHome() {
  const me = (await getMe())!;
  return (
    <OrgDashboard
      name={me.name}
      org={{ id: me.org!.id, type: me.org!.type, name: me.org!.name, status: me.org!.status }}
    />
  );
}
