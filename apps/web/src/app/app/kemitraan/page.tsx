import type { Metadata } from "next";
import { getMe } from "@/lib/session";
import { PartnershipsView } from "./PartnershipsView";

export const metadata: Metadata = { title: "Kemitraan" };

export default async function PartnershipsPage() {
  const me = (await getMe())!;
  return <PartnershipsView orgId={me.org!.id} />;
}
