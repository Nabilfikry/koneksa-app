"use client";

import { useRouter } from "next/navigation";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { Check, Undo2, X } from "lucide-react";
import { toast } from "sonner";
import { ConfirmDialog } from "@/components/koneksa/ConfirmDialog";
import { Button } from "@/components/ui/button";
import { errorMessage } from "@/lib/errors";
import { useTRPC } from "@/lib/trpc/client";

/** Aksi proposal sesuai peran: penerima menerima/menolak, pengirim menarik (FR-12.2). */
export function ProposalActions({
  id,
  direction,
  status,
  counterpartName,
  size = "sm",
}: {
  id: string;
  direction: "inbox" | "outbox";
  status: string;
  counterpartName: string;
  size?: "sm" | "default";
}) {
  const trpc = useTRPC();
  const qc = useQueryClient();
  const router = useRouter();
  const refresh = () => {
    qc.invalidateQueries({ queryKey: trpc.proposal.pathKey() });
    qc.invalidateQueries({ queryKey: trpc.partnership.pathKey() });
    router.refresh();
  };
  const respond = useMutation(
    trpc.proposal.respond.mutationOptions({
      onSuccess: (r) => {
        refresh();
        if (r.status === "accepted" && r.partnershipId) {
          toast.success("Proposal diterima. Kemitraan dibuat; lanjutkan menyusun kesepakatan.");
          router.push(`/app/kemitraan/${r.partnershipId}`);
        } else {
          toast.success("Proposal ditolak.");
        }
      },
      onError: (err) => toast.error(errorMessage(err)),
    })
  );
  const withdraw = useMutation(
    trpc.proposal.withdraw.mutationOptions({
      onSuccess: () => {
        refresh();
        toast.success("Proposal ditarik.");
      },
      onError: (err) => toast.error(errorMessage(err)),
    })
  );

  if (status !== "pending") return null;

  if (direction === "outbox") {
    return (
      <ConfirmDialog
        title="Tarik proposal?"
        description={`Proposal ke ${counterpartName} akan ditarik dan tidak dapat direspons lagi.`}
        confirmLabel="Tarik proposal"
        tone="destructive"
        onConfirm={() => withdraw.mutateAsync({ id })}
        trigger={
          <Button variant="outline" size={size}>
            <Undo2 /> Tarik
          </Button>
        }
      />
    );
  }

  return (
    <div className="flex flex-wrap gap-2">
      <ConfirmDialog
        title="Terima proposal?"
        description={`Kemitraan dengan ${counterpartName} akan dibuat dengan status penyusunan kesepakatan. Kemitraan baru berjalan setelah kedua pihak menyetujui kesepakatan.`}
        confirmLabel="Terima proposal"
        onConfirm={() => respond.mutateAsync({ id, decision: "accepted" })}
        trigger={
          <Button variant="success" size={size}>
            <Check /> Terima
          </Button>
        }
      />
      <ConfirmDialog
        title="Tolak proposal?"
        description={`Proposal dari ${counterpartName} akan ditolak. Alasan akan terlihat oleh pengirim.`}
        confirmLabel="Tolak proposal"
        tone="destructive"
        reasonLabel="Alasan penolakan"
        onConfirm={(note) => respond.mutateAsync({ id, decision: "rejected", note })}
        trigger={
          <Button variant="soft-error" size={size}>
            <X /> Tolak
          </Button>
        }
      />
    </div>
  );
}
