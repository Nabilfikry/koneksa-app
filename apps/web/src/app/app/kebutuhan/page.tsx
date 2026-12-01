import type { Metadata } from "next";
import { OrgTypeGate } from "@/lib/me";
import { NeedsView } from "./NeedsView";

export const metadata: Metadata = { title: "Kebutuhan kerja sama" };

export default function NeedsPage() {
  return (
    <OrgTypeGate type="umkm">
      <NeedsView />
    </OrgTypeGate>
  );
}
