import { sql } from "drizzle-orm";
import {
  check,
  date,
  index,
  integer,
  pgTable,
  text,
  timestamp,
  uniqueIndex,
  uuid,
} from "drizzle-orm/pg-core";
import { COLLAB_TYPES, PROPOSAL_STATUSES } from "../../shared/domain.js";
import { users } from "./account.js";
import { businessNeeds, organizations } from "./organization.js";

/** Pemilik: modul proposal. */
export const proposals = pgTable(
  "proposals",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    senderOrgId: uuid("sender_org_id")
      .notNull()
      .references(() => organizations.id, { onDelete: "cascade" }),
    receiverOrgId: uuid("receiver_org_id")
      .notNull()
      .references(() => organizations.id, { onDelete: "cascade" }),
    needId: uuid("need_id").references(() => businessNeeds.id, { onDelete: "set null" }),
    senderUserId: text("sender_user_id")
      .notNull()
      .references(() => users.id),
    type: text("type", { enum: COLLAB_TYPES }).notNull(),
    title: text("title").notNull(),
    message: text("message").notNull(),
    // Rincian penawaran terstruktur (opsional) agar penerima menilai tanpa membaca teks bebas.
    region: text("region"),
    volume: text("volume"),
    pricingTerms: text("pricing_terms"),
    durationMonths: integer("duration_months"),
    targetStart: date("target_start", { mode: "string" }),
    status: text("status", { enum: PROPOSAL_STATUSES }).notNull().default("pending"),
    responseNote: text("response_note"),
    respondedBy: text("responded_by").references(() => users.id),
    respondedAt: timestamp("responded_at", { withTimezone: true }),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [
    check("proposals_sender_not_receiver", sql`${t.senderOrgId} <> ${t.receiverOrgId}`),
    // Satu proposal pending per pasangan pengirim-penerima + kebutuhan.
    uniqueIndex("proposals_one_pending_idx")
      .on(
        t.senderOrgId,
        t.receiverOrgId,
        sql`coalesce(${t.needId}, '00000000-0000-0000-0000-000000000000'::uuid)`
      )
      .where(sql`status = 'pending'`),
    index("proposals_receiver_idx").on(t.receiverOrgId, t.status),
    index("proposals_sender_idx").on(t.senderOrgId, t.status),
  ]
);
