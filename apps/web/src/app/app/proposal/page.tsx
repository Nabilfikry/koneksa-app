import type { Metadata } from "next";
import { Suspense } from "react";
import { ProposalsView } from "./ProposalsView";

export const metadata: Metadata = { title: "Proposal" };

export default function ProposalsPage() {
  return (
    <Suspense>
      <ProposalsView />
    </Suspense>
  );
}
