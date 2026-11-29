"use client";

import { useState, type ReactNode } from "react";
import { useRouter } from "next/navigation";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { Send } from "lucide-react";
import { toast } from "sonner";
import { Field } from "@/components/koneksa/Field";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Input, NativeSelect, Textarea } from "@/components/ui/input";
import { COLLAB_TYPES, COLLAB_TYPE_LABEL, type CollabType } from "@/lib/domain";
import { errorMessage, fieldErrors } from "@/lib/errors";
import { useTRPC } from "@/lib/trpc/client";

interface NeedOption {
  id: string;
  type: CollabType;
  title: string;
}

/**
 * Form proposal kolaborasi (FR-12.1). Kebutuhan yang dipilih harus milik pihak UMKM.
 * Platform tidak memproses pembayaran atau transfer (BR-07).
 */
export function SendProposalDialog({
  receiver,
  needs = [],
  defaultNeedId,
  trigger,
}: {
  receiver: { id: string; name: string };
  needs?: NeedOption[];
  defaultNeedId?: string;
  trigger: ReactNode;
}) {
  const trpc = useTRPC();
  const qc = useQueryClient();
  const router = useRouter();
  const initialNeed = needs.find((n) => n.id === defaultNeedId) ?? null;
  const [open, setOpen] = useState(false);
  const [needId, setNeedId] = useState(initialNeed?.id ?? "");
  const [type, setType] = useState<CollabType>(initialNeed?.type ?? needs[0]?.type ?? "distribusi");
  const [title, setTitle] = useState(initialNeed ? initialNeed.title : "");
  const [message, setMessage] = useState("");
  const [errors, setErrors] = useState<Record<string, string>>({});

  const send = useMutation(
    trpc.proposal.send.mutationOptions({
      onSuccess: () => {
        toast.success(`Proposal terkirim ke ${receiver.name}.`);
        qc.invalidateQueries({ queryKey: trpc.proposal.pathKey() });
        setOpen(false);
        router.push("/app/proposal?box=outbox");
      },
      onError: (err) => {
        setErrors(fieldErrors(err));
        toast.error(errorMessage(err));
      },
    })
  );

  function onNeedChange(id: string) {
    setNeedId(id);
    const n = needs.find((x) => x.id === id);
    if (n) {
      setType(n.type);
      if (!title) setTitle(n.title);
    }
  }

  return (
    <Dialog open={open} onOpenChange={(o) => !send.isPending && setOpen(o)}>
      <DialogTrigger asChild>{trigger}</DialogTrigger>
      <DialogContent className="sm:max-w-xl">
        <DialogHeader>
          <DialogTitle>Kirim proposal ke {receiver.name}</DialogTitle>
          <DialogDescription>
            Hanya {receiver.name} yang dapat menerima atau menolak proposal ini. Jika diterima,
            kemitraan dibuat berstatus penyusunan kesepakatan.
          </DialogDescription>
        </DialogHeader>
        <form
          className="flex flex-col gap-4"
          onSubmit={(e) => {
            e.preventDefault();
            setErrors({});
            send.mutate({
              receiverOrgId: receiver.id,
              needId: needId || null,
              type,
              title,
              message,
            });
          }}
        >
          {needs.length ? (
            <Field
              id="p-need"
              label="Terkait kebutuhan"
              hint="Opsional. Menghubungkan proposal ke kebutuhan yang dipublikasikan."
            >
              <NativeSelect
                id="p-need"
                value={needId}
                onChange={(e) => onNeedChange(e.target.value)}
              >
                <option value="">Tidak terkait kebutuhan tertentu</option>
                {needs.map((n) => (
                  <option key={n.id} value={n.id}>
                    {COLLAB_TYPE_LABEL[n.type]} · {n.title}
                  </option>
                ))}
              </NativeSelect>
            </Field>
          ) : null}
          <Field id="p-type" label="Jenis kerja sama" required error={errors.type}>
            <NativeSelect
              id="p-type"
              value={type}
              onChange={(e) => setType(e.target.value as CollabType)}
            >
              {COLLAB_TYPES.map((t) => (
                <option key={t} value={t}>
                  {COLLAB_TYPE_LABEL[t]}
                </option>
              ))}
            </NativeSelect>
          </Field>
          <Field id="p-title" label="Judul proposal" required error={errors.title}>
            <Input
              id="p-title"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Contoh: Distribusi ke 60 gerai minimarket"
              maxLength={140}
              aria-invalid={!!errors.title}
            />
          </Field>
          <Field
            id="p-message"
            label="Rincian penawaran"
            required
            error={errors.message}
            hint="Jelaskan skema, wilayah, volume, dan harapan Anda (min. 20 karakter)."
          >
            <Textarea
              id="p-message"
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              rows={5}
              maxLength={3000}
              aria-invalid={!!errors.message}
            />
          </Field>
          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              onClick={() => setOpen(false)}
              disabled={send.isPending}
            >
              Batal
            </Button>
            <Button type="submit" loading={send.isPending}>
              {!send.isPending ? <Send /> : null} Kirim proposal
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
