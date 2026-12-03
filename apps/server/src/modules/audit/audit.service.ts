import { Inject, Injectable } from "@nestjs/common";
import { and, asc, desc, eq, inArray } from "drizzle-orm";
import { DbService, type DbExecutor } from "../../db/db.service.js";
import { auditLogs } from "../../db/schema/index.js";

export interface AuditActor {
  userId: string;
  role: string;
  orgId?: string | null;
}

export interface AuditEntry {
  module: string;
  action: string;
  entity: string;
  entityId: string;
  meta?: Record<string, unknown>;
}

/**
 * FR-32.1: pencatatan audit trail otomatis. Selalu dipanggil dengan `tx` yang sama
 * dengan perubahan status agar keduanya tersimpan atau gagal bersama.
 * Jangan pernah memasukkan password/token ke `meta`.
 */
@Injectable()
export class AuditService {
  constructor(@Inject(DbService) private readonly dbService: DbService) {}

  async record(tx: DbExecutor, actor: AuditActor, entry: AuditEntry): Promise<void> {
    await tx.insert(auditLogs).values({
      actorId: actor.userId,
      actorRole: actor.role,
      actorOrgId: actor.orgId ?? null,
      module: entry.module,
      action: entry.action,
      entity: entry.entity,
      entityId: entry.entityId,
      meta: entry.meta ?? {},
    });
  }

  /** Waktu terakhir sebuah aksi dicatat untuk entitas (dipakai pembatas frekuensi). */
  async lastAt(tx: DbExecutor, entity: string, entityId: string, action: string) {
    const [row] = await tx
      .select({ createdAt: auditLogs.createdAt })
      .from(auditLogs)
      .where(
        and(
          eq(auditLogs.entity, entity),
          eq(auditLogs.entityId, entityId),
          eq(auditLogs.action, action)
        )
      )
      .orderBy(desc(auditLogs.createdAt))
      .limit(1);
    return row?.createdAt ?? null;
  }

  /** Riwayat kronologis untuk satu atau beberapa entitas (tab Riwayat kemitraan). */
  async listForEntities(entity: string, entityIds: string[]) {
    if (entityIds.length === 0) return [];
    return this.dbService.db
      .select({
        id: auditLogs.id,
        action: auditLogs.action,
        actorOrgId: auditLogs.actorOrgId,
        actorRole: auditLogs.actorRole,
        meta: auditLogs.meta,
        createdAt: auditLogs.createdAt,
      })
      .from(auditLogs)
      .where(and(eq(auditLogs.entity, entity), inArray(auditLogs.entityId, entityIds)))
      .orderBy(asc(auditLogs.createdAt));
  }
}
