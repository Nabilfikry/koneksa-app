import { Inject, Injectable } from "@nestjs/common";
import { and, count, desc, eq, inArray, isNull } from "drizzle-orm";
import { DbService, type DbExecutor } from "../../db/db.service.js";
import { notifications, users } from "../../db/schema/index.js";
import type { NotificationKind } from "../../shared/domain.js";

export interface NotificationInput {
  kind: NotificationKind;
  title: string;
  body?: string;
  link?: string | null;
}

type Listener = (kind: NotificationKind) => void;

/**
 * Pemilik tabel: notifications. Penghubung aktivitas antar role: setiap peristiwa domain
 * (akun baru, proposal, kesepakatan, progres, verifikasi, pengingat Pemda) memanggil
 * `toUsers`/`toStaff` di dalam transaksi peristiwa tersebut.
 */
@Injectable()
export class NotificationService {
  private readonly listeners = new Set<Listener>();

  constructor(@Inject(DbService) private readonly dbService: DbService) {}

  private get db() {
    return this.dbService.db;
  }

  /** Modul baca-saja (monitoring) berlangganan agar cache agregatnya segera dibuang. */
  subscribe(fn: Listener): () => void {
    this.listeners.add(fn);
    return () => this.listeners.delete(fn);
  }

  private emit(kind: NotificationKind) {
    for (const fn of this.listeners) fn(kind);
  }

  async toUsers(tx: DbExecutor, userIds: readonly string[], n: NotificationInput) {
    const ids = [...new Set(userIds.filter(Boolean))];
    if (ids.length === 0) return;
    await tx.insert(notifications).values(
      ids.map((userId) => ({
        userId,
        kind: n.kind,
        title: n.title,
        body: n.body ?? "",
        link: n.link ?? null,
      }))
    );
    this.emit(n.kind);
  }

  /** Semua akun Pemda & Admin yang aktif (fan-out; jumlahnya kecil). */
  async toStaff(tx: DbExecutor, n: NotificationInput) {
    const staff = await tx
      .select({ id: users.id })
      .from(users)
      .where(
        and(
          inArray(users.role, ["pemda", "admin"]),
          eq(users.accountStatus, "enabled"),
          isNull(users.deletedAt)
        )
      );
    await this.toUsers(
      tx,
      staff.map((s) => s.id),
      n
    );
  }

  list(userId: string, limit = 20) {
    return this.db
      .select({
        id: notifications.id,
        kind: notifications.kind,
        title: notifications.title,
        body: notifications.body,
        link: notifications.link,
        readAt: notifications.readAt,
        createdAt: notifications.createdAt,
      })
      .from(notifications)
      .where(eq(notifications.userId, userId))
      .orderBy(desc(notifications.createdAt))
      .limit(limit);
  }

  async unreadCount(userId: string) {
    const [r] = await this.db
      .select({ n: count() })
      .from(notifications)
      .where(and(eq(notifications.userId, userId), isNull(notifications.readAt)));
    return Number(r?.n ?? 0);
  }

  /** Hanya notifikasi milik pemanggil yang dapat ditandai (filter userId). */
  async markRead(userId: string, ids?: string[]) {
    const conds = [eq(notifications.userId, userId), isNull(notifications.readAt)];
    if (ids?.length) conds.push(inArray(notifications.id, ids));
    await this.db
      .update(notifications)
      .set({ readAt: new Date() })
      .where(and(...conds));
    return { ok: true };
  }
}
