"use client";

import { useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { Archive, ArchiveRestore, Package, Pencil, Plus } from "lucide-react";
import { toast } from "sonner";
import { ConfirmDialog } from "@/components/koneksa/ConfirmDialog";
import { EmptyState } from "@/components/koneksa/EmptyState";
import { Field } from "@/components/koneksa/Field";
import { ImageInput } from "@/components/koneksa/ImageInput";
import { ProductFacts } from "@/components/koneksa/TradeDetails";
import { PageHeader } from "@/components/koneksa/PageHeader";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input, Textarea } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { errorMessage, fieldErrors } from "@/lib/errors";
import { formatRupiah } from "@/lib/format";
import { useTRPC } from "@/lib/trpc/client";
import { useHydratedQuery } from "@/lib/hydration";

type Product = {
  id: string;
  name: string;
  priceIdr: number;
  unit: string;
  description: string;
  imageUrl: string | null;
  minOrderQty: number | null;
  wholesalePriceIdr: number | null;
  netContent: string | null;
  shelfLife: string | null;
  leadTimeDays: number | null;
  archivedAt: Date | null;
};

const toInt = (s: string) => (s.trim() === "" ? null : Number(s.replace(/\D/g, "")));

function ProductDialog({
  product,
  open,
  onOpenChange,
}: {
  product: Product | null;
  open: boolean;
  onOpenChange: (o: boolean) => void;
}) {
  const trpc = useTRPC();
  const qc = useQueryClient();
  const [v, setV] = useState({
    name: product?.name ?? "",
    priceIdr: product ? String(product.priceIdr) : "",
    unit: product?.unit ?? "pcs",
    description: product?.description ?? "",
    imageUrl: product?.imageUrl ?? "",
    minOrderQty: product?.minOrderQty != null ? String(product.minOrderQty) : "",
    wholesalePriceIdr: product?.wholesalePriceIdr != null ? String(product.wholesalePriceIdr) : "",
    netContent: product?.netContent ?? "",
    shelfLife: product?.shelfLife ?? "",
    leadTimeDays: product?.leadTimeDays != null ? String(product.leadTimeDays) : "",
  });
  const [errors, setErrors] = useState<Record<string, string>>({});
  const opts = {
    onSuccess: () => {
      toast.success(product ? "Produk diperbarui." : "Produk ditambahkan.");
      qc.invalidateQueries({ queryKey: trpc.product.pathKey() });
      onOpenChange(false);
    },
    onError: (err: unknown) => {
      setErrors(fieldErrors(err));
      toast.error(errorMessage(err));
    },
  };
  const create = useMutation(trpc.product.create.mutationOptions(opts));
  const update = useMutation(trpc.product.update.mutationOptions(opts));
  const pending = create.isPending || update.isPending;

  function submit(e: React.FormEvent) {
    e.preventDefault();
    setErrors({});
    const data = {
      name: v.name,
      priceIdr: Number(v.priceIdr.replace(/\D/g, "")),
      unit: v.unit || "pcs",
      description: v.description,
      imageUrl: v.imageUrl || null,
      minOrderQty: toInt(v.minOrderQty),
      wholesalePriceIdr: toInt(v.wholesalePriceIdr),
      netContent: v.netContent || null,
      shelfLife: v.shelfLife || null,
      leadTimeDays: toInt(v.leadTimeDays),
    };
    if (product) update.mutate({ id: product.id, data });
    else create.mutate(data);
  }

  return (
    <Dialog open={open} onOpenChange={(o) => !pending && onOpenChange(o)}>
      <DialogContent className="max-h-[90dvh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>{product ? "Ubah produk" : "Tambah produk"}</DialogTitle>
          <DialogDescription>
            Produk aktif tampil di profil publik Anda. Stok dan kasir tidak dicatat di KONEKSA Core.
          </DialogDescription>
        </DialogHeader>
        <form onSubmit={submit} className="flex flex-col gap-4" noValidate>
          <Field id="pr-name" label="Nama produk" required error={errors.name}>
            <Input
              id="pr-name"
              value={v.name}
              onChange={(e) => setV({ ...v, name: e.target.value })}
              maxLength={100}
              aria-invalid={!!errors.name}
            />
          </Field>
          <div className="grid grid-cols-[1fr_120px] gap-3">
            <Field id="pr-price" label="Harga (Rp)" required error={errors.priceIdr}>
              <Input
                id="pr-price"
                inputMode="numeric"
                value={v.priceIdr}
                onChange={(e) => setV({ ...v, priceIdr: e.target.value })}
                placeholder="18000"
                aria-invalid={!!errors.priceIdr}
              />
            </Field>
            <Field id="pr-unit" label="Satuan" error={errors.unit}>
              <Input
                id="pr-unit"
                value={v.unit}
                onChange={(e) => setV({ ...v, unit: e.target.value })}
                maxLength={20}
              />
            </Field>
          </div>
          <fieldset className="grid gap-4 rounded-xl border border-hairline p-4 sm:grid-cols-2">
            <legend className="px-1 text-sm font-semibold text-ink">
              Info untuk calon Mitra (opsional, disarankan)
            </legend>
            <Field
              id="pr-moq"
              label="Minimal order"
              error={errors.minOrderQty}
              hint={`Jumlah minimum per pesanan (dalam ${v.unit || "satuan"}).`}
            >
              <Input
                id="pr-moq"
                inputMode="numeric"
                value={v.minOrderQty}
                onChange={(e) => setV({ ...v, minOrderQty: e.target.value })}
                placeholder="Contoh: 50"
              />
            </Field>
            <Field
              id="pr-wholesale"
              label="Harga grosir (Rp)"
              error={errors.wholesalePriceIdr}
              hint="Harga untuk Mitra, maksimal sama dengan harga eceran."
            >
              <Input
                id="pr-wholesale"
                inputMode="numeric"
                value={v.wholesalePriceIdr}
                onChange={(e) => setV({ ...v, wholesalePriceIdr: e.target.value })}
                placeholder="Contoh: 14000"
              />
            </Field>
            <Field id="pr-net" label="Netto / ukuran" error={errors.netContent}>
              <Input
                id="pr-net"
                value={v.netContent}
                onChange={(e) => setV({ ...v, netContent: e.target.value })}
                placeholder="Contoh: 200 g"
                maxLength={40}
              />
            </Field>
            <Field id="pr-shelf" label="Masa simpan" error={errors.shelfLife}>
              <Input
                id="pr-shelf"
                value={v.shelfLife}
                onChange={(e) => setV({ ...v, shelfLife: e.target.value })}
                placeholder="Contoh: 6 bulan"
                maxLength={40}
              />
            </Field>
            <Field
              id="pr-lead"
              label="Lead time (hari)"
              error={errors.leadTimeDays}
              hint="Waktu dari pesanan sampai siap kirim. Isi 0 bila siap kirim."
              className="sm:col-span-2"
            >
              <Input
                id="pr-lead"
                inputMode="numeric"
                value={v.leadTimeDays}
                onChange={(e) => setV({ ...v, leadTimeDays: e.target.value })}
                placeholder="Contoh: 3"
              />
            </Field>
          </fieldset>
          <Field id="pr-desc" label="Deskripsi" error={errors.description}>
            <Textarea
              id="pr-desc"
              rows={3}
              value={v.description}
              onChange={(e) => setV({ ...v, description: e.target.value })}
              maxLength={1000}
            />
          </Field>
          <Field
            id="pr-img"
            label="Foto produk"
            hint="Opsional. Tempel URL https:// atau unggah file."
            error={errors.imageUrl}
          >
            <ImageInput
              id="pr-img"
              value={v.imageUrl}
              onChange={(x) => setV({ ...v, imageUrl: x })}
              invalid={!!errors.imageUrl}
            />
          </Field>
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
              {product ? "Simpan perubahan" : "Tambah produk"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

export function ProductsView() {
  const trpc = useTRPC();
  const qc = useQueryClient();
  const [tab, setTab] = useState<"active" | "archived">("active");
  const [editing, setEditing] = useState<Product | null>(null);
  const [dialogKey, setDialogKey] = useState(0);
  const [open, setOpen] = useState(false);
  const list = useHydratedQuery(trpc.product.list.queryOptions({ status: tab }));
  // Optimistic: produk langsung pindah dari tab aktif/arsip; dikembalikan bila server menolak.
  // Pengarsipan bisa diurungkan dari toast.
  const listKey = trpc.product.list.queryKey({ status: tab });
  const archive = useMutation(
    trpc.product.setArchived.mutationOptions({
      onMutate: async ({ id }) => {
        await qc.cancelQueries({ queryKey: listKey });
        const previous = qc.getQueryData(listKey);
        qc.setQueryData(listKey, (old) => old?.filter((p) => p.id !== id));
        return { previous };
      },
      onError: (err, _vars, ctx) => {
        qc.setQueryData(listKey, ctx?.previous);
        toast.error(errorMessage(err));
      },
      onSuccess: (r, vars) => {
        if (r.archivedAt) {
          toast.success("Produk diarsipkan.", {
            action: {
              label: "Urungkan",
              onClick: () => archive.mutate({ id: vars.id, archived: false }),
            },
          });
        } else {
          toast.success("Produk diaktifkan kembali.");
        }
      },
      onSettled: () => qc.invalidateQueries({ queryKey: trpc.product.pathKey() }),
    })
  );

  const openDialog = (p: Product | null) => {
    setEditing(p);
    setDialogKey((k) => k + 1);
    setOpen(true);
  };

  return (
    <>
      <PageHeader
        title="Produk"
        description="Katalog ringkas agar Mitra mengetahui apa yang Anda produksi."
        crumbs={[{ label: "Dashboard", href: "/app" }, { label: "Produk" }]}
        actions={
          <Button onClick={() => openDialog(null)}>
            <Plus /> Tambah produk
          </Button>
        }
      />
      <Tabs value={tab} onValueChange={(v) => setTab(v as typeof tab)} className="mb-5">
        <TabsList>
          <TabsTrigger value="active">Aktif</TabsTrigger>
          <TabsTrigger value="archived">Diarsipkan</TabsTrigger>
        </TabsList>
      </Tabs>

      {list.isLoading ? (
        <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-3">
          {Array.from({ length: 3 }).map((_, i) => (
            <Skeleton key={i} className="h-64 rounded-xl" />
          ))}
        </div>
      ) : list.data?.length ? (
        <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-3">
          {list.data.map((p) => (
            <article
              key={p.id}
              className="group flex flex-col overflow-hidden rounded-xl bg-card shadow-card transition hover:-translate-y-1 hover:shadow-raised dark:border dark:border-hairline"
            >
              <div className="relative flex h-40 items-center justify-center bg-lightprimary">
                {p.imageUrl ? (
                  // eslint-disable-next-line @next/next/no-img-element -- URL foto milik pengguna
                  <img src={p.imageUrl} alt="" className="size-full object-cover" />
                ) : (
                  <Package className="size-12 text-primary/60" aria-hidden="true" />
                )}
              </div>
              <div className="flex flex-1 flex-col p-5">
                <h3 className="font-semibold text-ink">{p.name}</h3>
                <p className="mt-1 text-lg font-bold text-primary">
                  {formatRupiah(p.priceIdr)}{" "}
                  <span className="text-sm font-normal text-ink-subtle">/ {p.unit}</span>
                </p>
                {p.description ? (
                  <p className="mt-2 line-clamp-2 text-sm text-ink-muted">{p.description}</p>
                ) : null}
                <ProductFacts p={p} />
                {p.minOrderQty == null && p.wholesalePriceIdr == null && !p.archivedAt ? (
                  <p className="mt-2 text-xs text-ink-subtle">
                    Lengkapi minimal order dan harga grosir agar Mitra lebih mudah menilai.
                  </p>
                ) : null}
                <div className="mt-auto flex gap-2 pt-4">
                  <Button variant="soft" size="sm" onClick={() => openDialog(p)}>
                    <Pencil /> Ubah
                  </Button>
                  {p.archivedAt ? (
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => archive.mutate({ id: p.id, archived: false })}
                    >
                      <ArchiveRestore /> Aktifkan
                    </Button>
                  ) : (
                    <ConfirmDialog
                      title="Arsipkan produk?"
                      description={`"${p.name}" tidak akan tampil di profil publik. Anda bisa mengaktifkannya kembali kapan saja.`}
                      confirmLabel="Arsipkan"
                      tone="destructive"
                      onConfirm={async () => archive.mutate({ id: p.id, archived: true })}
                      trigger={
                        <Button variant="soft-error" size="sm">
                          <Archive /> Arsipkan
                        </Button>
                      }
                    />
                  )}
                </div>
              </div>
            </article>
          ))}
        </div>
      ) : (
        <EmptyState
          icon={Package}
          title={tab === "active" ? "Belum ada produk aktif" : "Tidak ada produk diarsipkan"}
          description={
            tab === "active"
              ? "Tambahkan minimal satu produk agar profil usaha dapat dipublikasikan ke direktori."
              : "Produk yang Anda arsipkan akan muncul di sini."
          }
          action={
            tab === "active" ? (
              <Button onClick={() => openDialog(null)}>
                <Plus /> Tambah produk pertama
              </Button>
            ) : undefined
          }
        />
      )}
      <ProductDialog key={dialogKey} product={editing} open={open} onOpenChange={setOpen} />
    </>
  );
}
