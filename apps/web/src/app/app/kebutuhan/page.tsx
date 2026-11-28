import type { Metadata } from "next";
import { requireOrgType } from "@/lib/org";
import { NeedsView } from "./NeedsView";

export const metadata: Metadata = { title: "Kebutuhan kerja sama" };

export default async function NeedsPage() {
  await requireOrgType("umkm");
  return <NeedsView />;
}
