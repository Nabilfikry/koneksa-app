import type { Metadata } from "next";
import { ProposalDetail } from "@/modules/proposal/ProposalDetail";

export const metadata: Metadata = { title: "Detail proposal" };

export default async function ProposalDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return <ProposalDetail id={id} />;
}
