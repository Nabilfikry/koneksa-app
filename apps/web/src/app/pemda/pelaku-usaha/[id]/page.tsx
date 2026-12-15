import type { Metadata } from "next";
import { AccountDetail } from "@/modules/monitoring/AccountDetail";

export const metadata: Metadata = { title: "Detail pelaku usaha" };

export default async function PemdaAccountPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return <AccountDetail userId={id} />;
}
