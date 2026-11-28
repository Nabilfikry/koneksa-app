import { z } from "zod";
import { COLLAB_TYPES, PARTNERSHIP_STATUSES } from "../../shared/domain.js";

const text = (min: number, max: number, label: string) =>
  z
    .string()
    .trim()
    .min(min, `${label} minimal ${min} karakter`)
    .max(max, `${label} maksimal ${max} karakter`);

const isoDate = (label: string) => z.string().regex(/^\d{4}-\d{2}-\d{2}$/, `${label} wajib diisi`);

export const agreementInput = z
  .object({
    partnershipId: z.string().uuid(),
    summary: text(10, 1000, "Ringkasan"),
    scope: text(10, 2000, "Bentuk & ruang lingkup"),
    targets: text(5, 1000, "Target"),
    startDate: isoDate("Tanggal mulai"),
    endDate: isoDate("Tanggal selesai"),
  })
  .refine((v) => v.endDate > v.startDate, {
    message: "Tanggal selesai harus setelah tanggal mulai",
    path: ["endDate"],
  });
export type AgreementInput = z.infer<typeof agreementInput>;

export const progressInput = z.object({
  partnershipId: z.string().uuid(),
  title: text(3, 120, "Judul aktivitas"),
  note: text(5, 1500, "Catatan"),
  progressPct: z.coerce.number().int().min(0).max(100),
});
export type ProgressInput = z.infer<typeof progressInput>;

export const completionInput = z.object({
  partnershipId: z.string().uuid(),
  summary: text(10, 1000, "Ringkasan hasil"),
  realization: text(5, 1500, "Realisasi"),
  declaredValueIdr: z.coerce.number().int().min(0).max(1_000_000_000_000),
});
export type CompletionInput = z.infer<typeof completionInput>;

export const monitoringListInput = z.object({
  q: z.string().trim().max(100).optional(),
  status: z.enum(PARTNERSHIP_STATUSES).optional(),
  type: z.enum(COLLAB_TYPES).optional(),
  stalledOnly: z.boolean().optional(),
  from: isoDate("Tanggal awal").optional(),
  to: isoDate("Tanggal akhir").optional(),
});
export type MonitoringListInput = z.infer<typeof monitoringListInput>;
