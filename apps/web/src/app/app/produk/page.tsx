import type { Metadata } from "next";
import { requireOrgType } from "@/lib/org";
import { ProductsView } from "./ProductsView";

export const metadata: Metadata = { title: "Produk" };

export default async function ProductsPage() {
  await requireOrgType("umkm");
  return <ProductsView />;
}
