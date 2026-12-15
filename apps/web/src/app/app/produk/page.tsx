import type { Metadata } from "next";
import { OrgTypeGate } from "@/lib/me";
import { ProductsView } from "@/modules/organization/ProductsView";

export const metadata: Metadata = { title: "Produk" };

export default function ProductsPage() {
  return (
    <OrgTypeGate type="umkm">
      <ProductsView />
    </OrgTypeGate>
  );
}
