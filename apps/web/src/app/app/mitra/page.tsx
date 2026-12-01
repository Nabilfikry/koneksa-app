import type { Metadata } from "next";
import { OrgTypeGate } from "@/lib/me";
import { MitraSearchView } from "./MitraSearchView";

export const metadata: Metadata = { title: "Cari Mitra" };

export default function MitraSearchPage() {
  return (
    <OrgTypeGate type="umkm">
      <MitraSearchView />
    </OrgTypeGate>
  );
}
