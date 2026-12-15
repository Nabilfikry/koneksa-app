import { z } from "zod";
import {
  ACCOUNT_STAGES,
  COLLAB_TYPES,
  ORG_TYPES,
  PARTNERSHIP_STATUSES,
} from "../../shared/domain.js";
import { isoDate, requiredText, uuid } from "../../shared/validation.js";

const userId = z.string().min(1).max(64);

export const partnershipListInput = z.object({
  q: z.string().trim().max(100).optional(),
  status: z.enum(PARTNERSHIP_STATUSES).optional(),
  type: z.enum(COLLAB_TYPES).optional(),
  stalledOnly: z.boolean().optional(),
  from: isoDate("Tanggal awal").optional(),
  to: isoDate("Tanggal akhir").optional(),
});

export const accountListInput = z.object({
  role: z.enum(ORG_TYPES).optional(),
  stage: z.enum(ACCOUNT_STAGES).optional(),
  q: z.string().trim().max(80).optional(),
});

export const accountInput = z.object({ userId });

export const verifyInput = z.object({
  orgId: uuid,
  verified: z.boolean(),
  note: z.string().trim().max(500).optional(),
});
export type VerifyInput = z.infer<typeof verifyInput>;

export const remindInput = z.object({
  partnershipId: uuid,
  message: requiredText(5, 500, "Pesan"),
});

export const accountStatusInput = z.object({ userId, status: z.enum(["enabled", "disabled"]) });
