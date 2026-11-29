import type { Metadata } from "next";
import { PartnershipDetail } from "@/components/koneksa/partnership/PartnershipDetail";

export const metadata: Metadata = { title: "Detail kemitraan" };

/** FR-29.2: detail read-only untuk Pemda (server mengembalikan viewer.readOnly = true). */
export default async function PemdaPartnershipPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  return <PartnershipDetail id={id} basePath="/pemda" />;
}
