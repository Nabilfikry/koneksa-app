import type { Metadata } from "next";
import { PartnershipDetail } from "@/modules/partnership/PartnershipDetail";

export const metadata: Metadata = { title: "Detail kemitraan" };

export default async function PartnershipPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return <PartnershipDetail id={id} basePath="/app" />;
}
