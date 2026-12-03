import type { Metadata } from "next";
import { Suspense } from "react";
import { AccountsList } from "./AccountsList";

export const metadata: Metadata = { title: "Pelaku usaha" };

export default function PemdaAccountsPage() {
  return (
    <Suspense>
      <AccountsList />
    </Suspense>
  );
}
