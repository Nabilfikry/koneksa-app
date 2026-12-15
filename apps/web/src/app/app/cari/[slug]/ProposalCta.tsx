"use client";

import type { ComponentProps } from "react";
import Link from "next/link";
import { Send } from "lucide-react";
import { SendProposalDialog } from "@/components/koneksa/SendProposalDialog";
import { Button } from "@/components/ui/button";
import { useMyOrg } from "@/lib/me";

/** Aksi kirim proposal; Mitra yang profilnya belum terbit diarahkan untuk mempublikasikannya. */
export function ProposalCta(
  props: Pick<ComponentProps<typeof SendProposalDialog>, "receiver" | "needs">
) {
  const org = useMyOrg();
  if (org.status !== "published") {
    return (
      <Button variant="outline" asChild>
        <Link href="/app/profil">Publikasikan profil untuk mengirim proposal</Link>
      </Button>
    );
  }
  return (
    <SendProposalDialog
      {...props}
      trigger={
        <Button>
          <Send /> Kirim proposal
        </Button>
      }
    />
  );
}
