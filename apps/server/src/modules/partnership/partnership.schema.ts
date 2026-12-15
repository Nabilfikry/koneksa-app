import { z } from "zod";
import { isoDate, requiredText, uuid } from "../../shared/validation.js";

export const agreementInput = z
  .object({
    partnershipId: uuid,
    summary: requiredText(10, 1000, "Ringkasan"),
    scope: requiredText(10, 2000, "Bentuk & ruang lingkup"),
    targets: requiredText(5, 1000, "Target"),
    startDate: isoDate("Tanggal mulai"),
    endDate: isoDate("Tanggal selesai"),
  })
  .refine((v) => v.endDate > v.startDate, {
    message: "Tanggal selesai harus setelah tanggal mulai",
    path: ["endDate"],
  });
export type AgreementInput = z.infer<typeof agreementInput>;

export const progressInput = z.object({
  partnershipId: uuid,
  title: requiredText(3, 120, "Judul aktivitas"),
  note: requiredText(5, 1500, "Catatan"),
  progressPct: z.coerce.number().int().min(0).max(100),
});
export type ProgressInput = z.infer<typeof progressInput>;

export const completionInput = z.object({
  partnershipId: uuid,
  summary: requiredText(10, 1000, "Ringkasan hasil"),
  realization: requiredText(5, 1500, "Realisasi"),
  declaredValueIdr: z.coerce.number().int().min(0).max(1_000_000_000_000),
});
export type CompletionInput = z.infer<typeof completionInput>;
