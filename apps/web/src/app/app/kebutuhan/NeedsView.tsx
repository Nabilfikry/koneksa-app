"use client";

import { useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { Lock, LockOpen, Pencil, Plus, Target } from "lucide-react";
import { toast } from "sonner";
import { EmptyState } from "@/components/koneksa/EmptyState";
import { Field } from "@/components/koneksa/Field";
import { NeedFacts } from "@/components/koneksa/TradeDetails";
import { PageHeader } from "@/components/koneksa/PageHeader";
import { StatusBadge } from "@/components/koneksa/StatusBadge";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { DatePicker } from "@/components/ui/date-picker";
import { Input, Textarea } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import { COLLAB_TYPES, COLLAB_TYPE_LABEL, type CollabType } from "@/lib/domain";
import { errorMessage, fieldErrors } from "@/lib/errors";
import { formatDateId } from "@/lib/format";
import { useTRPC } from "@/lib/trpc/client";
import { useHydratedQuery } from "@/lib/hydration";

type Need = {
  id: string;
  type: CollabType;
  title: string;
  description: string;
  volume: string | null;
  region: string | null;
  budget: string | null;
  deadline: string | null;
  status: "open" | "closed";
  createdAt: Date;
};

function NeedDialog({
  need,
  open,
  onOpenChange,
}: {
  need: Need | null;
  open: boolean;
  onOpenChange: (o: boolean) => void;
}) {
  const trpc = useTRPC();
  const qc = useQueryClient();
  const [v, setV] = useState({
    type: need?.type ?? ("distribusi" as CollabType),
    title: need?.title ?? "",
    description: need?.description ?? "",
    volume: need?.volume ?? "",
    region: need?.region ?? "",
    budget: need?.budget ?? "",
    deadline: need?.deadline ?? "",
  });
  const [errors, setErrors] = useState<Record<string, string>>({});
  const opts = {
    onSuccess: () => {
      toast.success(need ? "Kebutuhan diperbarui." : "Kebutuhan dipublikasikan.");
      qc.invalidateQueries({ queryKey: trpc.need.pathKey() });
      onOpenChange(false);
    },
    onError: (err: unknown) => {
      setErrors(fieldErrors(err));
      toast.error(errorMessage(err));
    },
  };
  const create = useMutation(trpc.need.create.mutationOptions(opts));
  const update = useMutation(trpc.need.update.mutationOptions(opts));
  const pending = create.isPending || update.isPending;

  return (
    <Dialog open={open} onOpenChange={(o) => !pending && onOpenChange(o)}>
      <DialogContent className="max-h-[90dvh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>{need ? "Ubah kebutuhan" : "Kebutuhan baru"}</DialogTitle>
          <DialogDescription>
            Kebutuhan berstatus terbuka dapat ditemukan Mitra lewat filter direktori.
          </DialogDescription>
        </DialogHeader>
        <form
          className="flex flex-col gap-4"
          onSubmit={(e) => {
            e.preventDefault();
            setErrors({});
            const data = {
              ...v,
              volume: v.volume || null,
              region: v.region || null,
              budget: v.budget || null,
              deadline: v.deadline || null,
            };
            if (need) update.mutate({ id: need.id, data });
            else create.mutate(data);
          }}
        >
          <Field id="n-type" label="Jenis kerja sama" required error={errors.type}>
            <Select
              id="n-type"
              value={v.type}
              onValueChange={(t) => setV({ ...v, type: t as CollabType })}
              options={COLLAB_TYPES.map((t) => ({ value: t, label: COLLAB_TYPE_LABEL[t] }))}
            />
          </Field>
          <Field id="n-title" label="Judul" required error={errors.title}>
            <Input
              id="n-title"
              value={v.title}
              onChange={(e) => setV({ ...v, title: e.target.value })}
              placeholder="Contoh: Distributor ke minimarket Jabodetabek"
              maxLength={120}
              aria-invalid={!!errors.title}
            />
          </Field>
          <Field
            id="n-desc"
            label="Deskripsi"
            required
            error={errors.description}
            hint="Jelaskan latar belakang dan syarat lain yang Anda harapkan."
          >
            <Textarea
              id="n-desc"
              rows={4}
              value={v.description}
              onChange={(e) => setV({ ...v, description: e.target.value })}
              maxLength={1500}
              aria-invalid={!!errors.description}
            />
          </Field>
          <fieldset className="grid gap-4 rounded-xl border border-hairline p-4 sm:grid-cols-2">
            <legend className="px-1 text-sm font-semibold text-ink">
              Rincian kebutuhan (opsional, disarankan)
            </legend>
            <Field id="n-volume" label="Volume / target" error={errors.volume}>
              <Input
                id="n-volume"
                value={v.volume}
                onChange={(e) => setV({ ...v, volume: e.target.value })}
                placeholder="Contoh: 50–100 gerai, 1.200 bungkus/minggu"
                maxLength={160}
              />
            </Field>
            <Field id="n-region" label="Wilayah" error={errors.region}>
              <Input
                id="n-region"
                value={v.region}
                onChange={(e) => setV({ ...v, region: e.target.value })}
                placeholder="Contoh: Jabodetabek"
                maxLength={120}
              />
            </Field>
            <Field
              id="n-budget"
              label="Anggaran / nilai"
              error={errors.budget}
              hint="Terutama untuk kebutuhan pendanaan."
            >
              <Input
                id="n-budget"
                value={v.budget}
                onChange={(e) => setV({ ...v, budget: e.target.value })}
                placeholder="Contoh: Rp 50–100 juta"
                maxLength={120}
              />
            </Field>
            <Field id="n-deadline" label="Batas waktu" error={errors.deadline}>
              <DatePicker
                id="n-deadline"
                clearable
                value={v.deadline}
                onChange={(d) => setV({ ...v, deadline: d })}
              />
            </Field>
          </fieldset>
          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              onClick={() => onOpenChange(false)}
              disabled={pending}
            >
              Batal
            </Button>
            <Button type="submit" loading={pending}>
              {need ? "Simpan" : "Publikasikan"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

export function NeedsView() {
  const trpc = useTRPC();
  const qc = useQueryClient();
  const list = useHydratedQuery(trpc.need.list.queryOptions());
  const [editing, setEditing] = useState<Need | null>(null);
  const [open, setOpen] = useState(false);
  const [key, setKey] = useState(0);
  // Optimistic: status kartu langsung berubah; dikembalikan bila server menolak.
  // Menutup kebutuhan bisa diurungkan dari toast tanpa dialog konfirmasi.
  const listKey = trpc.need.list.queryKey();
  const toggle = useMutation(
    trpc.need.setStatus.mutationOptions({
      onMutate: async ({ id, status }) => {
        await qc.cancelQueries({ queryKey: listKey });
        const previous = qc.getQueryData(listKey);
        qc.setQueryData(listKey, (old) => old?.map((n) => (n.id === id ? { ...n, status } : n)));
        return { previous };
      },
      onError: (err, _vars, ctx) => {
        qc.setQueryData(listKey, ctx?.previous);
        toast.error(errorMessage(err));
      },
      onSuccess: (r, vars) => {
        if (r.status === "open") {
          toast.success("Kebutuhan dibuka kembali.");
        } else {
          toast.success("Kebutuhan ditutup.", {
            action: {
              label: "Urungkan",
              onClick: () => toggle.mutate({ id: vars.id, status: "open" }),
            },
          });
        }
      },
      onSettled: () => qc.invalidateQueries({ queryKey: trpc.need.pathKey() }),
    })
  );
  const openDialog = (n: Need | null) => {
    setEditing(n);
    setKey((k) => k + 1);
    setOpen(true);
  };

  return (
    <>
      <PageHeader
        title="Kebutuhan Kerja Sama"
        description="Publikasikan kebutuhan agar pencarian Mitra punya konteks bisnis, bukan sekadar daftar nama."
        crumbs={[{ label: "Dashboard", href: "/app" }, { label: "Kebutuhan" }]}
        actions={
          <Button onClick={() => openDialog(null)}>
            <Plus /> Kebutuhan baru
          </Button>
        }
      />
      {list.isLoading ? (
        <div className="grid gap-5 md:grid-cols-2">
          {Array.from({ length: 2 }).map((_, i) => (
            <Skeleton key={i} className="h-44 rounded-xl" />
          ))}
        </div>
      ) : list.data?.length ? (
        <div className="grid gap-5 md:grid-cols-2">
          {list.data.map((n) => (
            <article
              key={n.id}
              className="flex flex-col rounded-xl bg-card p-5 shadow-card transition hover:shadow-raised dark:border dark:border-hairline"
            >
              <div className="flex items-center justify-between gap-2">
                <span className="rounded-full bg-lightprimary px-3 py-1 text-xs font-semibold text-primary">
                  {COLLAB_TYPE_LABEL[n.type]}
                </span>
                <StatusBadge tone={n.status === "open" ? "success" : "neutral"}>
                  {n.status === "open" ? "Terbuka" : "Ditutup"}
                </StatusBadge>
              </div>
              <h3 className="mt-3 text-lg font-semibold text-ink">{n.title}</h3>
              <p className="mt-1.5 text-sm leading-relaxed text-ink-muted">{n.description}</p>
              <NeedFacts n={n} />
              <p className="mt-3 text-xs text-ink-subtle">Dibuat {formatDateId(n.createdAt)}</p>
              <div className="mt-4 flex gap-2">
                <Button variant="soft" size="sm" onClick={() => openDialog(n)}>
                  <Pencil /> Ubah
                </Button>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() =>
                    toggle.mutate({ id: n.id, status: n.status === "open" ? "closed" : "open" })
                  }
                >
                  {n.status === "open" ? (
                    <>
                      <Lock /> Tutup
                    </>
                  ) : (
                    <>
                      <LockOpen /> Buka kembali
                    </>
                  )}
                </Button>
              </div>
            </article>
          ))}
        </div>
      ) : (
        <EmptyState
          icon={Target}
          title="Belum ada kebutuhan"
          description="Contoh: mencari distributor, reseller, private label, pendanaan, atau pendampingan. Kebutuhan terbuka membuat profil Anda muncul di filter Mitra."
          action={
            <Button onClick={() => openDialog(null)}>
              <Plus /> Buat kebutuhan pertama
            </Button>
          }
        />
      )}
      <NeedDialog key={key} need={editing} open={open} onOpenChange={setOpen} />
    </>
  );
}
