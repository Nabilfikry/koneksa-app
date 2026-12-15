import { Inject, Injectable } from "@nestjs/common";
import { TRPCError } from "@trpc/server";
import { and, asc, desc, eq, inArray } from "drizzle-orm";
import { DbService } from "../../db/db.service.js";
import { businessNeeds } from "../../db/schema/organization.js";
import type { NeedInput } from "./organization.schema.js";

/** Kebutuhan kolaborasi UMKM (FR-04.2, FR-23.1). */
@Injectable()
export class NeedService {
  constructor(@Inject(DbService) private readonly dbService: DbService) {}

  private get db() {
    return this.dbService.db;
  }

  list(orgId: string) {
    return this.db
      .select()
      .from(businessNeeds)
      .where(eq(businessNeeds.orgId, orgId))
      .orderBy(asc(businessNeeds.status), desc(businessNeeds.createdAt));
  }

  async create(orgId: string, input: NeedInput) {
    const [row] = await this.db
      .insert(businessNeeds)
      .values({ ...input, orgId })
      .returning();
    return row!;
  }

  private async owned(orgId: string, needId: string) {
    const row = await this.db.query.businessNeeds.findFirst({
      where: and(eq(businessNeeds.id, needId), eq(businessNeeds.orgId, orgId)),
    });
    if (!row) throw new TRPCError({ code: "NOT_FOUND", message: "Kebutuhan tidak ditemukan" });
    return row;
  }

  async update(orgId: string, needId: string, input: NeedInput) {
    await this.owned(orgId, needId);
    const [row] = await this.db
      .update(businessNeeds)
      .set({ ...input, updatedAt: new Date() })
      .where(and(eq(businessNeeds.id, needId), eq(businessNeeds.orgId, orgId)))
      .returning();
    return row!;
  }

  async setStatus(orgId: string, needId: string, status: "open" | "closed") {
    await this.owned(orgId, needId);
    const [row] = await this.db
      .update(businessNeeds)
      .set({ status, updatedAt: new Date() })
      .where(and(eq(businessNeeds.id, needId), eq(businessNeeds.orgId, orgId)))
      .returning();
    return row!;
  }

  /** Dipakai modul proposal: kebutuhan harus milik UMKM tujuan dan masih terbuka. */
  async findOpen(needId: string, umkmOrgId: string) {
    const [row] = await this.db
      .select({ id: businessNeeds.id, type: businessNeeds.type, title: businessNeeds.title })
      .from(businessNeeds)
      .where(
        and(
          eq(businessNeeds.id, needId),
          eq(businessNeeds.orgId, umkmOrgId),
          eq(businessNeeds.status, "open")
        )
      );
    return row ?? null;
  }

  async titles(ids: string[]) {
    if (ids.length === 0) return new Map<string, string>();
    const rows = await this.db
      .select({ id: businessNeeds.id, title: businessNeeds.title })
      .from(businessNeeds)
      .where(inArray(businessNeeds.id, ids));
    return new Map(rows.map((r) => [r.id, r.title]));
  }
}
