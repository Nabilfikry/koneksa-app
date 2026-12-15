import { sql } from "drizzle-orm";
import {
  check,
  customType,
  index,
  integer,
  pgTable,
  text,
  timestamp,
  uuid,
} from "drizzle-orm/pg-core";
import { users } from "./account.js";

const bytea = customType<{ data: Buffer; driverData: Buffer }>({
  dataType: () => "bytea",
});

/**
 * Pemilik: modul media. Gambar unggahan yang sudah lolos validasi biner server.
 * Isinya ada di tepat satu tempat: object storage (`storage_key`) atau kolom `data`.
 */
export const mediaFiles = pgTable(
  "media_files",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    ownerUserId: text("owner_user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    mime: text("mime", { enum: ["image/jpeg", "image/png", "image/webp"] }).notNull(),
    width: integer("width").notNull(),
    height: integer("height").notNull(),
    sizeBytes: integer("size_bytes").notNull(),
    sha256: text("sha256").notNull(),
    /** Kunci objek di bucket `S3_BUCKET`. */
    storageKey: text("storage_key"),
    /** Dipakai bila object storage tidak dikonfigurasi, dan oleh unggahan lama. */
    data: bytea("data"),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [
    index("media_files_owner_idx").on(t.ownerUserId, t.sha256),
    check("media_files_one_location", sql`num_nonnulls(${t.storageKey}, ${t.data}) = 1`),
  ]
);
