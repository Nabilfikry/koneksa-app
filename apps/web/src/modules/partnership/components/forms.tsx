"use client";

import { useState, type ReactNode } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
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
import { DatePicker } from "@/components/ui/date-picker";
import { Input, Textarea } from "@/components/ui/input";
import { errorMessage, fieldErrors } from "@/lib/errors";
import { useTRPC } from "@/lib/trpc/client";

function useInvalidate() {
  const trpc = useTRPC();
  const qc = useQueryClient();
  return () => {
    qc.invalidateQueries({ queryKey: trpc.partnership.pathKey() });
  };
}

/** FR-24.1: susun/revisi kesepakatan. Setiap simpan membuat versi baru. */
export function AgreementDialog({
  partnershipId,
  initial,
  trigger,
  nextVersion,
}: {
  partnershipId: string;
  initial?: {
    summary: string;
    scope: string;
    targets: string;
    startDate: string;
    endDate: string;
  } | null;
  trigger: ReactNode;
  nextVersion: number;
}) {
  const trpc = useTRPC();
  const invalidate = useInvalidate();
  const [open, setOpen] = useState(false);
  const [v, setV] = useState(
    initial ?? { summary: "", scope: "", targets: "", startDate: "", endDate: "" }
  );
  const [errors, setErrors] = useState<Record<string, string>>({});
  const m = useMutation(
    trpc.partnership.proposeAgreement.mutationOptions({
      onSuccess: (r) => {
        toast.success(`Kesepakatan versi ${r.version} diajukan. Menunggu persetujuan pihak lain.`);
        invalidate();
        setOpen(false);
      },
      onError: (err) => {
        setErrors(fieldErrors(err));
        toast.error(errorMessage(err));
      },
    })
  );
  const set =
    (k: keyof typeof v) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) =>
      setV((s) => ({ ...s, [k]: e.target.value }));

  return (
    <Dialog open={open} onOpenChange={(o) => !m.isPending && setOpen(o)}>
      <DialogTrigger asChild>{trigger}</DialogTrigger>
      <DialogContent className="sm:max-w-2xl">
        <DialogHeader>
          <DialogTitle>
            {initial ? `Revisi kesepakatan (versi ${nextVersion})` : "Susun kesepakatan"}
          </DialogTitle>
          <DialogDescription>
            Mengajukan versi ini berarti Anda menyetujuinya. Persetujuan versi sebelumnya tidak
            berlaku lagi; pihak lain perlu menyetujui versi {nextVersion}.
          </DialogDescription>
        </DialogHeader>
        <form
          className="grid gap-4 sm:grid-cols-2"
          onSubmit={(e) => {
            e.preventDefault();
            setErrors({});
            m.mutate({ partnershipId, ...v });
          }}
          noValidate
        >
          <Field
            id="ag-summary"
            label="Ringkasan kesepakatan"
            required
            error={errors.summary}
            className="sm:col-span-2"
          >
            <Textarea
              id="ag-summary"
              rows={3}
              value={v.summary}
              onChange={set("summary")}
              maxLength={1000}
              aria-invalid={!!errors.summary}
            />
          </Field>
          <Field
            id="ag-scope"
            label="Bentuk & ruang lingkup kerja sama"
            required
            error={errors.scope}
            className="sm:col-span-2"
          >
            <Textarea
              id="ag-scope"
              rows={3}
              value={v.scope}
              onChange={set("scope")}
              maxLength={2000}
              aria-invalid={!!errors.scope}
            />
          </Field>
          <Field id="ag-start" label="Tanggal mulai" required error={errors.startDate}>
            <DatePicker
              id="ag-start"
              value={v.startDate}
              onChange={(d) => setV((s) => ({ ...s, startDate: d }))}
              aria-invalid={!!errors.startDate}
            />
          </Field>
          <Field id="ag-end" label="Tanggal selesai" required error={errors.endDate}>
            <DatePicker
              id="ag-end"
              value={v.endDate}
              onChange={(d) => setV((s) => ({ ...s, endDate: d }))}
              aria-invalid={!!errors.endDate}
            />
          </Field>
          <Field
            id="ag-targets"
            label="Target kolaborasi"
            required
            error={errors.targets}
            hint="Contoh: 1.000 bungkus/minggu; retur maks. 3%"
            className="sm:col-span-2"
          >
            <Textarea
              id="ag-targets"
              rows={2}
              value={v.targets}
              onChange={set("targets")}
              maxLength={1000}
              aria-invalid={!!errors.targets}
            />
          </Field>
          <DialogFooter className="sm:col-span-2">
            <Button
              type="button"
              variant="outline"
              onClick={() => setOpen(false)}
              disabled={m.isPending}
            >
              Batal
            </Button>
            <Button type="submit" loading={m.isPending}>
              Ajukan versi {nextVersion}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

/** FR-25.1: catat progres saat kemitraan berjalan. */
export function ProgressDialog({
  partnershipId,
  lastPct,
  trigger,
}: {
  partnershipId: string;
  lastPct: number;
  trigger: ReactNode;
}) {
  const trpc = useTRPC();
  const invalidate = useInvalidate();
  const [open, setOpen] = useState(false);
  const [v, setV] = useState({ title: "", note: "", progressPct: lastPct });
  const [errors, setErrors] = useState<Record<string, string>>({});
  const m = useMutation(
    trpc.partnership.addProgress.mutationOptions({
      onSuccess: () => {
        toast.success("Progres dicatat.");
        invalidate();
        setOpen(false);
        setV({ title: "", note: "", progressPct: v.progressPct });
      },
      onError: (err) => {
        setErrors(fieldErrors(err));
        toast.error(errorMessage(err));
      },
    })
  );
  return (
    <Dialog open={open} onOpenChange={(o) => !m.isPending && setOpen(o)}>
      <DialogTrigger asChild>{trigger}</DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Catat progres</DialogTitle>
          <DialogDescription>
            Pembaruan terlihat oleh kedua pihak dan petugas Pemda (read-only).
          </DialogDescription>
        </DialogHeader>
        <form
          className="flex flex-col gap-4"
          onSubmit={(e) => {
            e.preventDefault();
            setErrors({});
            m.mutate({ partnershipId, ...v });
          }}
        >
          <Field id="pg-title" label="Judul aktivitas" required error={errors.title}>
            <Input
              id="pg-title"
              value={v.title}
              onChange={(e) => setV({ ...v, title: e.target.value })}
              maxLength={120}
              aria-invalid={!!errors.title}
            />
          </Field>
          <Field id="pg-note" label="Keterangan" required error={errors.note}>
            <Textarea
              id="pg-note"
              rows={3}
              value={v.note}
              onChange={(e) => setV({ ...v, note: e.target.value })}
              maxLength={1500}
              aria-invalid={!!errors.note}
            />
          </Field>
          <Field
            id="pg-pct"
            label={`Persentase progres: ${v.progressPct}%`}
            error={errors.progressPct}
          >
            <input
              id="pg-pct"
              type="range"
              min={0}
              max={100}
              step={5}
              value={v.progressPct}
              onChange={(e) => setV({ ...v, progressPct: Number(e.target.value) })}
              className="w-full accent-[var(--primary)]"
            />
          </Field>
          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              onClick={() => setOpen(false)}
              disabled={m.isPending}
            >
              Batal
            </Button>
            <Button type="submit" loading={m.isPending}>
              Simpan progres
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

/** FR-30.1: catat hasil & ajukan penyelesaian; pihak lain wajib mengonfirmasi. */
export function CompletionDialog({
  partnershipId,
  initial,
  trigger,
}: {
  partnershipId: string;
  initial?: { summary: string; realization: string; declaredValueIdr: number } | null;
  trigger: ReactNode;
}) {
  const trpc = useTRPC();
  const invalidate = useInvalidate();
  const [open, setOpen] = useState(false);
  const [v, setV] = useState({
    summary: initial?.summary ?? "",
    realization: initial?.realization ?? "",
    declaredValueIdr: initial ? String(initial.declaredValueIdr) : "",
  });
  const [errors, setErrors] = useState<Record<string, string>>({});
  const m = useMutation(
    trpc.partnership.requestCompletion.mutationOptions({
      onSuccess: () => {
        toast.success("Penyelesaian diajukan. Menunggu konfirmasi pihak lain.");
        invalidate();
        setOpen(false);
      },
      onError: (err) => {
        setErrors(fieldErrors(err));
        toast.error(errorMessage(err));
      },
    })
  );
  return (
    <Dialog open={open} onOpenChange={(o) => !m.isPending && setOpen(o)}>
      <DialogTrigger asChild>{trigger}</DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Catat hasil & ajukan penyelesaian</DialogTitle>
          <DialogDescription>
            Kemitraan menjadi selesai setelah pihak lain mengonfirmasi. Nilai bersifat deklaratif
            dan tidak diverifikasi sistem; KONEKSA tidak memproses pembayaran.
          </DialogDescription>
        </DialogHeader>
        <form
          className="flex flex-col gap-4"
          onSubmit={(e) => {
            e.preventDefault();
            setErrors({});
            m.mutate({
              partnershipId,
              summary: v.summary,
              realization: v.realization,
              declaredValueIdr: Number(v.declaredValueIdr.replace(/\D/g, "") || 0),
            });
          }}
        >
          <Field id="cp-summary" label="Ringkasan hasil" required error={errors.summary}>
            <Textarea
              id="cp-summary"
              rows={3}
              value={v.summary}
              onChange={(e) => setV({ ...v, summary: e.target.value })}
              maxLength={1000}
              aria-invalid={!!errors.summary}
            />
          </Field>
          <Field
            id="cp-real"
            label="Realisasi & pencapaian target"
            required
            error={errors.realization}
          >
            <Textarea
              id="cp-real"
              rows={3}
              value={v.realization}
              onChange={(e) => setV({ ...v, realization: e.target.value })}
              maxLength={1500}
              aria-invalid={!!errors.realization}
            />
          </Field>
          <Field
            id="cp-value"
            label="Nilai kerja sama (Rp, deklaratif)"
            error={errors.declaredValueIdr}
          >
            <Input
              id="cp-value"
              inputMode="numeric"
              value={v.declaredValueIdr}
              onChange={(e) => setV({ ...v, declaredValueIdr: e.target.value })}
              placeholder="0"
            />
          </Field>
          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              onClick={() => setOpen(false)}
              disabled={m.isPending}
            >
              Batal
            </Button>
            <Button type="submit" loading={m.isPending}>
              Ajukan penyelesaian
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
