import {
  bigint,
  date,
  index,
  integer,
  pgTable,
  text,
  timestamp,
  unique,
  uuid,
} from "drizzle-orm/pg-core";
import { COLLAB_TYPES, PARTNERSHIP_STATUSES } from "../../shared/domain.js";
import { users } from "./account.js";
import { organizations } from "./organization.js";
import { proposals } from "./proposal.js";

/** Pemilik: modul partnership (kemitraan, kesepakatan, persetujuan, progres, hasil). */
export const partnerships = pgTable(
  "partnerships",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    // Satu proposal maksimal satu kemitraan.
    proposalId: uuid("proposal_id")
      .notNull()
      .unique()
      .references(() => proposals.id),
    umkmOrgId: uuid("umkm_org_id")
      .notNull()
      .references(() => organizations.id),
    mitraOrgId: uuid("mitra_org_id")
      .notNull()
      .references(() => organizations.id),
    type: text("type", { enum: COLLAB_TYPES }).notNull(),
    title: text("title").notNull(),
    status: text("status", { enum: PARTNERSHIP_STATUSES }).notNull().default("drafting"),
    currentVersion: integer("current_version").notNull().default(0),
    // Naik setiap kali salah satu pihak mengajukan penyelesaian.
    completionRound: integer("completion_round").notNull().default(0),
    completionRequestedBy: uuid("completion_requested_by").references(() => organizations.id),
    lastActivityAt: timestamp("last_activity_at", { withTimezone: true }).notNull().defaultNow(),
    startedAt: timestamp("started_at", { withTimezone: true }),
    completedAt: timestamp("completed_at", { withTimezone: true }),
    cancelledAt: timestamp("cancelled_at", { withTimezone: true }),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [
    index("partnerships_status_idx").on(t.status),
    index("partnerships_umkm_idx").on(t.umkmOrgId),
    index("partnerships_mitra_idx").on(t.mitraOrgId),
  ]
);

/** Versi kesepakatan. Versi lama tidak pernah diubah. */
export const agreementVersions = pgTable(
  "agreement_versions",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    partnershipId: uuid("partnership_id")
      .notNull()
      .references(() => partnerships.id, { onDelete: "cascade" }),
    version: integer("version").notNull(),
    summary: text("summary").notNull(),
    scope: text("scope").notNull(),
    startDate: date("start_date").notNull(),
    endDate: date("end_date").notNull(),
    targets: text("targets").notNull(),
    createdByOrgId: uuid("created_by_org_id")
      .notNull()
      .references(() => organizations.id),
    createdBy: text("created_by")
      .notNull()
      .references(() => users.id),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [unique("agreement_versions_unique").on(t.partnershipId, t.version)]
);

/** Satu baris per persetujuan; terikat versi sehingga revisi membatalkan persetujuan lama. */
export const approvals = pgTable(
  "approvals",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    partnershipId: uuid("partnership_id")
      .notNull()
      .references(() => partnerships.id, { onDelete: "cascade" }),
    subject: text("subject", { enum: ["agreement", "completion"] }).notNull(),
    version: integer("version").notNull(),
    orgId: uuid("org_id")
      .notNull()
      .references(() => organizations.id),
    userId: text("user_id")
      .notNull()
      .references(() => users.id),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [
    unique("approvals_one_per_org_version").on(t.partnershipId, t.subject, t.version, t.orgId),
  ]
);

export const progressUpdates = pgTable(
  "progress_updates",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    partnershipId: uuid("partnership_id")
      .notNull()
      .references(() => partnerships.id, { onDelete: "cascade" }),
    orgId: uuid("org_id")
      .notNull()
      .references(() => organizations.id),
    authorId: text("author_id")
      .notNull()
      .references(() => users.id),
    title: text("title").notNull(),
    note: text("note").notNull(),
    progressPct: integer("progress_pct").notNull(),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [index("progress_updates_partnership_idx").on(t.partnershipId, t.createdAt)]
);

export const partnershipResults = pgTable("partnership_results", {
  id: uuid("id").primaryKey().defaultRandom(),
  partnershipId: uuid("partnership_id")
    .notNull()
    .unique()
    .references(() => partnerships.id, { onDelete: "cascade" }),
  summary: text("summary").notNull(),
  realization: text("realization").notNull(),
  // Deklaratif (BR-04): diisi para pihak, tidak diverifikasi sistem.
  declaredValueIdr: bigint("declared_value_idr", { mode: "number" }).notNull().default(0),
  createdBy: text("created_by")
    .notNull()
    .references(() => users.id),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
});
