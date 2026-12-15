import type { Metadata } from "next";
import { OrgTypeGate } from "@/lib/me";
import { NeedsView } from "@/modules/organization/NeedsView";

export const metadata: Metadata = { title: "Kebutuhan kerja sama" };

export default function NeedsPage() {
  return (
    <OrgTypeGate type="umkm">
      <NeedsView />
    </OrgTypeGate>
  );
}
