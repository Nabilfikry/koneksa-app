"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { Save } from "lucide-react";
import { toast } from "sonner";
import { Field } from "@/components/koneksa/Field";
import { ImageInput } from "@/components/koneksa/ImageInput";
import { Button } from "@/components/ui/button";
import { Input, NativeSelect, Textarea } from "@/components/ui/input";
import {
  CATEGORIES,
  COLLAB_TYPES,
  COLLAB_TYPE_LABEL,
  PARTNER_KINDS,
  PARTNER_KIND_LABEL,
  type CollabType,
  type PartnerKind,
} from "@/lib/domain";
import { errorMessage, fieldErrors } from "@/lib/errors";
import { useTRPC } from "@/lib/trpc/client";
import { cn } from "@/lib/utils";

export interface OrgProfileValues {
  name: string;
  category: string;
  city: string;
  address: string | null;
  description: string;
  contactPhone: string | null;
  logoUrl: string | null;
  productionCapacity: string | null;
  foundedYear: number | null;
  partnerKind: PartnerKind | null;
  supportTypes: CollabType[];
  supportOffered: string | null;
}

/** Form profil organisasi (FR-04.1 UMKM, FR-16.1/16.2 Mitra). */
export function OrgProfileForm({
  type,
  initial,
  redirectTo,
  submitLabel = "Simpan profil",
}: {
  type: "umkm" | "mitra";
  initial?: Partial<OrgProfileValues> | null;
  redirectTo?: string;
  submitLabel?: string;
}) {
  const trpc = useTRPC();
  const qc = useQueryClient();
  const router = useRouter();
  const [v, setV] = useState({
    name: initial?.name ?? "",
    category: initial?.category ?? (type === "mitra" ? "Lainnya" : ""),
    city: initial?.city ?? "",
    address: initial?.address ?? "",
    description: initial?.description ?? "",
    contactPhone: initial?.contactPhone ?? "",
    logoUrl: initial?.logoUrl ?? "",
    productionCapacity: initial?.productionCapacity ?? "",
    foundedYear: initial?.foundedYear ? String(initial.foundedYear) : "",
    partnerKind: initial?.partnerKind ?? "",
    supportTypes: initial?.supportTypes ?? ([] as CollabType[]),
    supportOffered: initial?.supportOffered ?? "",
  });
  const [errors, setErrors] = useState<Record<string, string>>({});
  const set =
    (k: keyof typeof v) =>
    (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) =>
      setV((s) => ({ ...s, [k]: e.target.value }));

  const save = useMutation(
    trpc.organization.upsertProfile.mutationOptions({
      onSuccess: () => {
        toast.success("Profil tersimpan.");
        qc.invalidateQueries({ queryKey: trpc.organization.pathKey() });
        qc.invalidateQueries({ queryKey: trpc.auth.pathKey() });
        // Onboarding pindah ke area /app yang layout-nya perlu sesi terbaru dari server;
        // di halaman profil cukup invalidasi cache tanpa merender ulang seluruh halaman.
        if (redirectTo) {
          router.replace(redirectTo);
          router.refresh();
        }
      },
      onError: (err) => {
        setErrors(fieldErrors(err));
        toast.error(errorMessage(err));
      },
    })
  );

  function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setErrors({});
    save.mutate({
      name: v.name,
      category: v.category as (typeof CATEGORIES)[number],
      city: v.city,
      address: v.address || null,
      description: v.description,
      contactPhone: v.contactPhone || null,
      logoUrl: v.logoUrl || null,
      productionCapacity: type === "umkm" ? v.productionCapacity || null : null,
      foundedYear: type === "umkm" && v.foundedYear ? Number(v.foundedYear) : null,
      partnerKind: type === "mitra" ? ((v.partnerKind || null) as PartnerKind | null) : null,
      supportTypes: type === "mitra" ? v.supportTypes : [],
      supportOffered: type === "mitra" ? v.supportOffered || null : null,
    });
  }

  const toggleSupport = (t: CollabType) =>
    setV((s) => ({
      ...s,
      supportTypes: s.supportTypes.includes(t)
        ? s.supportTypes.filter((x) => x !== t)
        : [...s.supportTypes, t],
    }));

  return (
    <form onSubmit={onSubmit} className="grid gap-5 md:grid-cols-2" noValidate>
      <Field
        id="org-name"
        label={type === "umkm" ? "Nama usaha" : "Nama organisasi"}
        required
        error={errors.name}
        className="md:col-span-2"
      >
        <Input
          id="org-name"
          value={v.name}
          onChange={set("name")}
          maxLength={100}
          aria-invalid={!!errors.name}
        />
      </Field>
      {type === "mitra" ? (
        <Field id="org-kind" label="Jenis organisasi" required error={errors.partnerKind}>
          <NativeSelect id="org-kind" value={v.partnerKind} onChange={set("partnerKind")}>
            <option value="">Pilih jenis</option>
            {PARTNER_KINDS.map((k) => (
              <option key={k} value={k}>
                {PARTNER_KIND_LABEL[k]}
              </option>
            ))}
          </NativeSelect>
        </Field>
      ) : null}
      <Field
        id="org-category"
        label={type === "umkm" ? "Kategori usaha" : "Sektor"}
        required
        error={errors.category}
      >
        <NativeSelect
          id="org-category"
          value={v.category}
          onChange={set("category")}
          aria-invalid={!!errors.category}
        >
          <option value="">Pilih kategori</option>
          {CATEGORIES.map((c) => (
            <option key={c} value={c}>
              {c}
            </option>
          ))}
        </NativeSelect>
      </Field>
      <Field id="org-city" label="Kota / kabupaten" required error={errors.city}>
        <Input
          id="org-city"
          value={v.city}
          onChange={set("city")}
          placeholder="Contoh: Kota Bandung"
          aria-invalid={!!errors.city}
        />
      </Field>
      {type === "umkm" ? (
        <>
          <Field
            id="org-capacity"
            label="Kapasitas produksi"
            hint="Contoh: 1.200 bungkus / minggu"
            error={errors.productionCapacity}
          >
            <Input
              id="org-capacity"
              value={v.productionCapacity}
              onChange={set("productionCapacity")}
            />
          </Field>
          <Field id="org-year" label="Tahun berdiri" error={errors.foundedYear}>
            <Input
              id="org-year"
              type="number"
              inputMode="numeric"
              min={1950}
              max={2100}
              value={v.foundedYear}
              onChange={set("foundedYear")}
            />
          </Field>
        </>
      ) : null}
      <Field
        id="org-desc"
        label="Deskripsi"
        required
        error={errors.description}
        hint="Minimal 20 karakter. Tampil di profil publik."
        className="md:col-span-2"
      >
        <Textarea
          id="org-desc"
          rows={4}
          value={v.description}
          onChange={set("description")}
          maxLength={1500}
          aria-invalid={!!errors.description}
        />
      </Field>
      {type === "mitra" ? (
        <>
          <fieldset className="md:col-span-2">
            <legend className="mb-2 text-sm font-semibold text-ink">
              Jenis dukungan yang ditawarkan
            </legend>
            <div className="flex flex-wrap gap-2">
              {COLLAB_TYPES.map((t) => {
                const on = v.supportTypes.includes(t);
                return (
                  <button
                    key={t}
                    type="button"
                    aria-pressed={on}
                    onClick={() => toggleSupport(t)}
                    className={cn(
                      "rounded-full border px-4 py-2 text-sm font-medium transition",
                      on
                        ? "border-primary bg-primary text-white"
                        : "border-hairline text-ink-muted hover:border-primary hover:text-primary"
                    )}
                  >
                    {COLLAB_TYPE_LABEL[t]}
                  </button>
                );
              })}
            </div>
          </fieldset>
          <Field
            id="org-support"
            label="Rincian dukungan"
            className="md:col-span-2"
            error={errors.supportOffered}
          >
            <Textarea
              id="org-support"
              rows={3}
              value={v.supportOffered}
              onChange={set("supportOffered")}
              maxLength={600}
            />
          </Field>
        </>
      ) : null}
      <Field
        id="org-phone"
        label="Telepon kontak"
        hint="Tidak ditampilkan di direktori publik."
        error={errors.contactPhone}
      >
        <Input
          id="org-phone"
          type="tel"
          inputMode="tel"
          value={v.contactPhone}
          onChange={set("contactPhone")}
        />
      </Field>
      <Field
        id="org-logo"
        label="Logo / foto usaha"
        hint="Opsional. Tempel URL https:// atau unggah file."
        error={errors.logoUrl}
      >
        <ImageInput
          id="org-logo"
          value={v.logoUrl}
          onChange={(x) => setV((p) => ({ ...p, logoUrl: x }))}
          maxSide={800}
          invalid={!!errors.logoUrl}
        />
      </Field>
      <Field
        id="org-address"
        label="Alamat"
        hint="Tidak ditampilkan di direktori publik."
        className="md:col-span-2"
        error={errors.address}
      >
        <Input id="org-address" value={v.address} onChange={set("address")} />
      </Field>
      <div className="flex justify-end md:col-span-2">
        <Button type="submit" size="lg" loading={save.isPending} className="w-full sm:w-auto">
          {!save.isPending ? <Save /> : null} {submitLabel}
        </Button>
      </div>
    </form>
  );
}
