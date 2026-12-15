import { index, pgTable, text, timestamp, uuid } from "drizzle-orm/pg-core";
import { NOTIFICATION_KINDS } from "../../shared/domain.js";
import { users } from "./account.js";

/**
 * Pemilik: modul notification. Satu baris per penerima (fan-out saat dibuat) sehingga
 * status dibaca tersimpan per akun. Ditulis dalam transaksi yang sama dengan peristiwa
 * domain agar notifikasi tidak pernah muncul untuk aksi yang gagal.
 */
export const notifications = pgTable(
  "notifications",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    userId: text("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    kind: text("kind", { enum: NOTIFICATION_KINDS }).notNull(),
    title: text("title").notNull(),
    body: text("body").notNull().default(""),
    /** Tautan relatif di aplikasi web, misalnya `/app/kemitraan/<id>`. */
    link: text("link"),
    readAt: timestamp("read_at", { withTimezone: true }),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [
    index("notifications_user_created_idx").on(t.userId, t.createdAt),
    index("notifications_user_unread_idx").on(t.userId, t.readAt),
  ]
);
