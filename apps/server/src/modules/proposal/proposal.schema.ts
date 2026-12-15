import { z } from "zod";
import { COLLAB_TYPES, PROPOSAL_STATUSES } from "../../shared/domain.js";
import { optionalIsoDate, optionalText, requiredText, uuid } from "../../shared/validation.js";

export const sendProposalInput = z.object({
  receiverOrgId: uuid,
  needId: uuid.optional().nullable(),
  type: z.enum(COLLAB_TYPES, { message: "Pilih jenis kerja sama" }),
  title: requiredText(5, 140, "Judul"),
  message: requiredText(20, 3000, "Pesan"),
  region: optionalText(120),
  volume: optionalText(160),
  pricingTerms: optionalText(300),
  durationMonths: z.coerce
    .number()
    .int("Durasi harus bilangan bulat")
    .min(1, "Durasi minimal 1 bulan")
    .max(60, "Durasi maksimal 60 bulan")
    .optional()
    .nullable(),
  targetStart: optionalIsoDate,
});
export type SendProposalInput = z.infer<typeof sendProposalInput>;

export const listProposalInput = z.object({
  box: z.enum(["inbox", "outbox", "all"]).default("all"),
  status: z.enum(PROPOSAL_STATUSES).optional(),
});
