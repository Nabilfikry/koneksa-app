import { date, index, integer, pgTable, text, timestamp, uuid } from "drizzle-orm/pg-core";
import { COLLAB_TYPES, ORG_TYPES, PARTNER_KINDS } from "../../shared/domain.js";
import { users } from "./account.js";

/** Pemilik: modul organization. UMKM dan Mitra disimpan di satu tabel dengan kolom `type`. */
export const organizations = pgTable(
  "organizations",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    // FR-04.1 / FR-16.1: satu akun = satu organisasi.
    ownerUserId: text("owner_user_id")
      .notNull()
      .unique()
      .references(() => users.id, { onDelete: "cascade" }),
    type: text("type", { enum: ORG_TYPES }).notNull(),
    name: text("name").notNull(),
    slug: text("slug").notNull().unique(),
    category: text("category").notNull(),
    city: text("city").notNull(),
    address: text("address"),
    description: text("description").notNull().default(""),
    logoUrl: text("logo_url"),
    contactPhone: text("contact_phone"),
    // Mitra (FR-16.2)
    partnerKind: text("partner_kind", { enum: PARTNER_KINDS }),
    supportTypes: text("support_types", { enum: COLLAB_TYPES }).array().notNull().default([]),
    supportOffered: text("support_offered"),
    // UMKM
    productionCapacity: text("production_capacity"),
    foundedYear: integer("founded_year"),
    status: text("status", { enum: ["draft", "published"] })
      .notNull()
      .default("draft"),
    // Diisi verifikasi administratif (F21, tahap berikutnya). BR-12: bukan sertifikasi legal.
    verifiedAt: timestamp("verified_at", { withTimezone: true }),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [
    index("organizations_type_status_idx").on(t.type, t.status),
    index("organizations_category_idx").on(t.category),
  ]
);

export const products = pgTable(
  "products",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    orgId: uuid("org_id")
      .notNull()
      .references(() => organizations.id, { onDelete: "cascade" }),
    name: text("name").notNull(),
    priceIdr: integer("price_idr").notNull(),
    unit: text("unit").notNull().default("pcs"),
    description: text("description").notNull().default(""),
    imageUrl: text("image_url"),
    // Data niaga untuk calon Mitra (opsional).
    minOrderQty: integer("min_order_qty"),
    wholesalePriceIdr: integer("wholesale_price_idr"),
    netContent: text("net_content"),
    shelfLife: text("shelf_life"),
    leadTimeDays: integer("lead_time_days"),
    archivedAt: timestamp("archived_at", { withTimezone: true }),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [index("products_org_idx").on(t.orgId)]
);

export const businessNeeds = pgTable(
  "business_needs",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    orgId: uuid("org_id")
      .notNull()
      .references(() => organizations.id, { onDelete: "cascade" }),
    type: text("type", { enum: COLLAB_TYPES }).notNull(),
    title: text("title").notNull(),
    description: text("description").notNull().default(""),
    // Rincian kebutuhan terstruktur (opsional).
    volume: text("volume"),
    region: text("region"),
    budget: text("budget"),
    deadline: date("deadline", { mode: "string" }),
    status: text("status", { enum: ["open", "closed"] })
      .notNull()
      .default("open"),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [
    index("business_needs_type_status_idx").on(t.type, t.status),
    index("business_needs_org_idx").on(t.orgId),
  ]
);
