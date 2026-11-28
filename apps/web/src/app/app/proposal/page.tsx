import type { Metadata } from "next";
import { Suspense } from "react";
import { getMe } from "@/lib/session";
import { ProposalsView } from "./ProposalsView";

export const metadata: Metadata = { title: "Proposal" };

export default async function ProposalsPage() {
  const me = (await getMe())!;
  return (
    <Suspense>
      <ProposalsView orgType={me.org!.type} />
    </Suspense>
  );
}
