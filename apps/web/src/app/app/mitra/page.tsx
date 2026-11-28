import type { Metadata } from "next";
import { requireOrgType } from "@/lib/org";
import { MitraSearchView } from "./MitraSearchView";

export const metadata: Metadata = { title: "Cari Mitra" };

export default async function MitraSearchPage() {
  const me = await requireOrgType("umkm");
  return <MitraSearchView published={me.org!.status === "published"} />;
}
