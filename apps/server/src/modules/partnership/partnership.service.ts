import { Inject, Injectable } from "@nestjs/common";
import { TRPCError } from "@trpc/server";
import {
  and,
  asc,
  count,
  desc,
  eq,
  gte,
  inArray,
  lt,
  lte,
  or,
  sql,
  sum,
  type SQL,
} from "drizzle-orm";
import { DbService, isUniqueViolation, type DbTx } from "../../db/db.service.js";
import {
  agreementVersions,
  approvals,
  partnershipResults,
  partnerships,
  progressUpdates,
} from "../../db/schema/index.js";
import { STALLED_DAYS, type CollabType, type PartnershipStatus } from "../../shared/domain.js";
import { AuditService, type AuditActor } from "../audit/audit.service.js";
import { OrganizationService } from "../organization/organization.service.js";
import type {
  AgreementInput,
  CompletionInput,
  MonitoringListInput,
  ProgressInput,
} from "./partnership.schema.js";
import {
  assertTransition,
  canApproveCompletion,
  isAgreementFullyApproved,
} from "./partnership.state.js";

type PartnershipRow = typeof partnerships.$inferSelect;
interface OrgActor extends AuditActor {
  orgId: string;
}

const MODULE = "partnership";
const stalledCutoff = () => new Date(Date.now() - STALLED_DAYS * 24 * 60 * 60 * 1000);

/**
 * Pemilik tabel: partnerships, agreement_versions, approvals, progress_updates, partnership_results.
 * Setiap mutasi status: transaksi + SELECT … FOR UPDATE + cek state machine + audit dalam tx yang sama.
 */
@Injectable()
export class PartnershipService {
  constructor(
    @Inject(DbService) private readonly dbService: DbService,
    @Inject(AuditService) private readonly audit: AuditService,
    @Inject(OrganizationService) private readonly orgs: OrganizationService
  ) {}

  private get db() {
    return this.dbService.db;
  }

  /** Dipanggil modul proposal di dalam transaksi `accept` (FR-12.2 -> FR-17.1). */
  async createFromProposal(
    tx: DbTx,
    actor: OrgActor,
    p: {
      proposalId: string;
      umkmOrgId: string;
      mitraOrgId: string;
      type: CollabType;
      title: string;
    }
  ) {
    const [row] = await tx
      .insert(partnerships)
      .values({ ...p, status: "drafting" })
      .returning({ id: partnerships.id });
    await this.audit.record(tx, actor, {
      module: MODULE,
      action: "partnership.create",
      entity: "partnership",
      entityId: row!.id,
      meta: { status: "drafting", proposalId: p.proposalId },
    });
    return row!;
  }

  async findIdByProposal(proposalId: string) {
    const row = await this.db.query.partnerships.findFirst({
      where: eq(partnerships.proposalId, proposalId),
      columns: { id: true },
    });
    return row?.id ?? null;
  }

  /** Mengunci baris kemitraan dan memastikan aktor adalah salah satu pihak. */
  private async lockAsMember(tx: DbTx, partnershipId: string, orgId: string) {
    const [row] = await tx
      .select()
      .from(partnerships)
      .where(eq(partnerships.id, partnershipId))
      .for("update");
    if (!row || (row.umkmOrgId !== orgId && row.mitraOrgId !== orgId)) {
      throw new TRPCError({ code: "NOT_FOUND", message: "Kemitraan tidak ditemukan" });
    }
    return row;
  }

  // ---------- Kesepakatan (FR-24.1) ----------

  async proposeAgreement(actor: OrgActor, input: AgreementInput) {
    return this.db.transaction(async (tx) => {
      const p = await this.lockAsMember(tx, input.partnershipId, actor.orgId);
      assertTransition(p.status, "awaiting_approval");
      const version = p.currentVersion + 1;
      await tx.insert(agreementVersions).values({
        partnershipId: p.id,
        version,
        summary: input.summary,
        scope: input.scope,
        targets: input.targets,
        startDate: input.startDate,
        endDate: input.endDate,
        createdByOrgId: actor.orgId,
        createdBy: actor.userId,
      });
      // Mengajukan versi = menyetujui versi itu; pihak lain wajib menyetujui ulang.
      await tx.insert(approvals).values({
        partnershipId: p.id,
        subject: "agreement",
        version,
        orgId: actor.orgId,
        userId: actor.userId,
      });
      await tx
        .update(partnerships)
        .set({ status: "awaiting_approval", currentVersion: version, lastActivityAt: new Date() })
        .where(eq(partnerships.id, p.id));
      await this.audit.record(tx, actor, {
        module: MODULE,
        action: "agreement.propose",
        entity: "partnership",
        entityId: p.id,
        meta: { version, from: p.status, to: "awaiting_approval" },
      });
      return { id: p.id, version };
    });
  }

  async approveAgreement(actor: OrgActor, partnershipId: string, version: number) {
    return this.db.transaction(async (tx) => {
      const p = await this.lockAsMember(tx, partnershipId, actor.orgId);
      if (p.status !== "awaiting_approval") {
        throw new TRPCError({
          code: "CONFLICT",
          message: "Tidak ada kesepakatan yang menunggu persetujuan.",
        });
      }
      if (version !== p.currentVersion) {
        throw new TRPCError({
          code: "CONFLICT",
          message: `Kesepakatan sudah direvisi ke versi ${p.currentVersion}. Tinjau versi terbaru.`,
        });
      }
      try {
        await tx.insert(approvals).values({
          partnershipId: p.id,
          subject: "agreement",
          version,
          orgId: actor.orgId,
          userId: actor.userId,
        });
      } catch (err) {
        if (isUniqueViolation(err)) {
          throw new TRPCError({ code: "CONFLICT", message: "Anda sudah menyetujui versi ini." });
        }
        throw err;
      }
      const rows = await tx
        .select({ orgId: approvals.orgId, version: approvals.version })
        .from(approvals)
        .where(and(eq(approvals.partnershipId, p.id), eq(approvals.subject, "agreement")));
      const fully = isAgreementFullyApproved(rows, p.currentVersion, p);
      await this.audit.record(tx, actor, {
        module: MODULE,
        action: "agreement.approve",
        entity: "partnership",
        entityId: p.id,
        meta: { version },
      });
      if (fully) {
        assertTransition(p.status, "ongoing");
        const now = new Date();
        await tx
          .update(partnerships)
          .set({ status: "ongoing", startedAt: now, lastActivityAt: now })
          .where(eq(partnerships.id, p.id));
        await this.audit.record(tx, actor, {
          module: MODULE,
          action: "partnership.start",
          entity: "partnership",
          entityId: p.id,
          meta: { from: "awaiting_approval", to: "ongoing", version },
        });
      } else {
        await tx
          .update(partnerships)
          .set({ lastActivityAt: new Date() })
          .where(eq(partnerships.id, p.id));
      }
      return { id: p.id, status: (fully ? "ongoing" : p.status) as PartnershipStatus };
    });
  }

  // ---------- Progres (FR-25.1) ----------

  async addProgress(actor: OrgActor, input: ProgressInput) {
    return this.db.transaction(async (tx) => {
      const p = await this.lockAsMember(tx, input.partnershipId, actor.orgId);
      if (p.status !== "ongoing") {
        throw new TRPCError({
          code: "CONFLICT",
          message: "Progres hanya dapat dicatat saat kemitraan berjalan.",
        });
      }
      const [row] = await tx
        .insert(progressUpdates)
        .values({
          partnershipId: p.id,
          orgId: actor.orgId,
          authorId: actor.userId,
          title: input.title,
          note: input.note,
          progressPct: input.progressPct,
        })
        .returning();
      await tx
        .update(partnerships)
        .set({ lastActivityAt: new Date() })
        .where(eq(partnerships.id, p.id));
      await this.audit.record(tx, actor, {
        module: MODULE,
        action: "progress.add",
        entity: "partnership",
        entityId: p.id,
        meta: { progressPct: input.progressPct },
      });
      return row!;
    });
  }

  // ---------- Hasil & penyelesaian (FR-30.1) ----------

  async requestCompletion(actor: OrgActor, input: CompletionInput) {
    return this.db.transaction(async (tx) => {
      const p = await this.lockAsMember(tx, input.partnershipId, actor.orgId);
      assertTransition(p.status, "completion_requested");
      const round = p.completionRound + 1;
      const now = new Date();
      await tx
        .insert(partnershipResults)
        .values({
          partnershipId: p.id,
          summary: input.summary,
          realization: input.realization,
          declaredValueIdr: input.declaredValueIdr,
          createdBy: actor.userId,
        })
        .onConflictDoUpdate({
          target: partnershipResults.partnershipId,
          set: {
            summary: input.summary,
            realization: input.realization,
            declaredValueIdr: input.declaredValueIdr,
            createdBy: actor.userId,
            updatedAt: now,
          },
        });
      await tx.insert(approvals).values({
        partnershipId: p.id,
        subject: "completion",
        version: round,
        orgId: actor.orgId,
        userId: actor.userId,
      });
      await tx
        .update(partnerships)
        .set({
          status: "completion_requested",
          completionRound: round,
          completionRequestedBy: actor.orgId,
          lastActivityAt: now,
        })
        .where(eq(partnerships.id, p.id));
      await this.audit.record(tx, actor, {
        module: MODULE,
        action: "completion.request",
        entity: "partnership",
        entityId: p.id,
        meta: { from: p.status, to: "completion_requested", round },
      });
      return { id: p.id };
    });
  }

  async approveCompletion(actor: OrgActor, partnershipId: string) {
    return this.db.transaction(async (tx) => {
      const p = await this.lockAsMember(tx, partnershipId, actor.orgId);
      assertTransition(p.status, "completed");
      if (!canApproveCompletion(p.completionRequestedBy, actor.orgId)) {
        throw new TRPCError({
          code: "FORBIDDEN",
          message: "Penyelesaian harus dikonfirmasi oleh pihak lain.",
        });
      }
      await tx.insert(approvals).values({
        partnershipId: p.id,
        subject: "completion",
        version: p.completionRound,
        orgId: actor.orgId,
        userId: actor.userId,
      });
      const now = new Date();
      await tx
        .update(partnerships)
        .set({ status: "completed", completedAt: now, lastActivityAt: now })
        .where(eq(partnerships.id, p.id));
      await this.audit.record(tx, actor, {
        module: MODULE,
        action: "completion.approve",
        entity: "partnership",
        entityId: p.id,
        meta: { from: p.status, to: "completed", round: p.completionRound },
      });
      return { id: p.id };
    });
  }

  async rejectCompletion(actor: OrgActor, partnershipId: string, reason: string) {
    return this.db.transaction(async (tx) => {
      const p = await this.lockAsMember(tx, partnershipId, actor.orgId);
      assertTransition(p.status, "ongoing");
      if (!canApproveCompletion(p.completionRequestedBy, actor.orgId)) {
        throw new TRPCError({
          code: "FORBIDDEN",
          message: "Penolakan penyelesaian dilakukan oleh pihak lain.",
        });
      }
      await tx
        .update(partnerships)
        .set({ status: "ongoing", completionRequestedBy: null, lastActivityAt: new Date() })
        .where(eq(partnerships.id, p.id));
      await this.audit.record(tx, actor, {
        module: MODULE,
        action: "completion.reject",
        entity: "partnership",
        entityId: p.id,
        meta: { from: p.status, to: "ongoing", reason },
      });
      return { id: p.id };
    });
  }

  /** Pembatalan hanya sebelum berjalan; setelah ongoing perlu mekanisme dua pihak (tahap berikutnya). */
  async cancel(actor: OrgActor, partnershipId: string, reason: string) {
    return this.db.transaction(async (tx) => {
      const p = await this.lockAsMember(tx, partnershipId, actor.orgId);
      assertTransition(p.status, "cancelled");
      const now = new Date();
      await tx
        .update(partnerships)
        .set({ status: "cancelled", cancelledAt: now, lastActivityAt: now })
        .where(eq(partnerships.id, p.id));
      await this.audit.record(tx, actor, {
        module: MODULE,
        action: "partnership.cancel",
        entity: "partnership",
        entityId: p.id,
        meta: { from: p.status, to: "cancelled", reason },
      });
      return { id: p.id };
    });
  }

  // ---------- Bacaan ----------

  private async decorate(rows: PartnershipRow[]) {
    const orgIds = [...new Set(rows.flatMap((r) => [r.umkmOrgId, r.mitraOrgId]))];
    const ids = rows.map((r) => r.id);
    // Ringkasan organisasi & progres terakhir independen -> dijalankan paralel.
    const [summaries, latest] = await Promise.all([
      this.orgs.summaries(orgIds),
      ids.length
        ? this.db
            .selectDistinctOn([progressUpdates.partnershipId], {
              partnershipId: progressUpdates.partnershipId,
              progressPct: progressUpdates.progressPct,
            })
            .from(progressUpdates)
            .where(inArray(progressUpdates.partnershipId, ids))
            .orderBy(progressUpdates.partnershipId, desc(progressUpdates.createdAt))
        : Promise.resolve([]),
    ]);
    const pct = new Map(latest.map((l) => [l.partnershipId, l.progressPct]));
    const cutoff = stalledCutoff();
    return rows.map((r) => ({
      ...r,
      umkm: summaries.get(r.umkmOrgId) ?? null,
      mitra: summaries.get(r.mitraOrgId) ?? null,
      progressPct: r.status === "completed" ? 100 : (pct.get(r.id) ?? 0),
      stalled: r.status === "ongoing" && r.lastActivityAt < cutoff,
    }));
  }

  /** FR-17.1: daftar kemitraan milik organisasi. */
  async listForOrg(orgId: string, status?: PartnershipStatus) {
    const conds: SQL[] = [
      or(eq(partnerships.umkmOrgId, orgId), eq(partnerships.mitraOrgId, orgId))!,
    ];
    if (status) conds.push(eq(partnerships.status, status));
    const rows = await this.db
      .select()
      .from(partnerships)
      .where(and(...conds))
      .orderBy(desc(partnerships.lastActivityAt));
    return this.decorate(rows);
  }

  /**
   * FR-24.2 / FR-25.2 / FR-29.2: detail lengkap. `viewerOrgId` null = Pemda (read-only).
   */
  async getDetail(partnershipId: string, viewerOrgId: string | null) {
    const p = await this.db.query.partnerships.findFirst({
      where: eq(partnerships.id, partnershipId),
    });
    if (!p || (viewerOrgId && p.umkmOrgId !== viewerOrgId && p.mitraOrgId !== viewerOrgId)) {
      throw new TRPCError({ code: "NOT_FOUND", message: "Kemitraan tidak ditemukan" });
    }
    const [[decorated], versions, approvalRows, progress, result, timeline] = await Promise.all([
      this.decorate([p]),
      this.db
        .select()
        .from(agreementVersions)
        .where(eq(agreementVersions.partnershipId, p.id))
        .orderBy(desc(agreementVersions.version)),
      this.db
        .select()
        .from(approvals)
        .where(eq(approvals.partnershipId, p.id))
        .orderBy(asc(approvals.createdAt)),
      this.db
        .select()
        .from(progressUpdates)
        .where(eq(progressUpdates.partnershipId, p.id))
        .orderBy(desc(progressUpdates.createdAt)),
      this.db.query.partnershipResults.findFirst({
        where: eq(partnershipResults.partnershipId, p.id),
      }),
      this.audit.listForEntities("partnership", [p.id]),
    ]);
    const side =
      viewerOrgId === p.umkmOrgId ? "umkm" : viewerOrgId === p.mitraOrgId ? "mitra" : null;
    return {
      ...decorated!,
      versions,
      approvals: approvalRows.map((a) => ({
        subject: a.subject,
        version: a.version,
        orgId: a.orgId,
        createdAt: a.createdAt,
      })),
      progress,
      result: result ?? null,
      timeline,
      viewer: { orgId: viewerOrgId, side, readOnly: viewerOrgId === null },
    };
  }

  // ---------- Agregat dashboard & monitoring (FR-19, FR-29, FR-30.2) ----------

  async orgDashboard(orgId: string) {
    // Persetujuan milik org diambil paralel dengan daftar kemitraan (bukan menunggu daftar dulu).
    const [rows, myApprovals] = await Promise.all([
      this.listForOrg(orgId),
      this.db
        .select({ partnershipId: approvals.partnershipId, version: approvals.version })
        .from(approvals)
        .innerJoin(partnerships, eq(partnerships.id, approvals.partnershipId))
        .where(
          and(
            eq(approvals.orgId, orgId),
            eq(approvals.subject, "agreement"),
            eq(partnerships.status, "awaiting_approval")
          )
        ),
    ]);
    const byStatus = Object.fromEntries(
      (
        [
          "drafting",
          "awaiting_approval",
          "ongoing",
          "completion_requested",
          "completed",
          "cancelled",
        ] as const
      ).map((s) => [s, rows.filter((r) => r.status === s).length])
    ) as Record<PartnershipStatus, number>;

    const approvedSet = new Set(myApprovals.map((a) => `${a.partnershipId}:${a.version}`));

    type TaskKind =
      "approve_agreement" | "confirm_completion" | "draft_agreement" | "update_progress";
    const tasks: { kind: TaskKind; partnership: (typeof rows)[number] }[] = [];
    for (const r of rows) {
      if (r.status === "awaiting_approval" && !approvedSet.has(`${r.id}:${r.currentVersion}`)) {
        tasks.push({ kind: "approve_agreement", partnership: r });
      } else if (r.status === "completion_requested" && r.completionRequestedBy !== orgId) {
        tasks.push({ kind: "confirm_completion", partnership: r });
      } else if (r.status === "drafting") {
        tasks.push({ kind: "draft_agreement", partnership: r });
      } else if (r.stalled) {
        tasks.push({ kind: "update_progress", partnership: r });
      }
    }

    return { byStatus, total: rows.length, tasks, recent: rows.slice(0, 5) };
  }

  async monitoringSummary() {
    const cutoff = stalledCutoff();
    const [byStatus, byType, stalled, trend, results] = await Promise.all([
      this.db
        .select({ status: partnerships.status, n: count() })
        .from(partnerships)
        .groupBy(partnerships.status),
      this.db
        .select({ type: partnerships.type, n: count() })
        .from(partnerships)
        .groupBy(partnerships.type)
        .orderBy(desc(count())),
      this.db
        .select({ n: count() })
        .from(partnerships)
        .where(and(eq(partnerships.status, "ongoing"), lt(partnerships.lastActivityAt, cutoff))),
      this.db
        .select({
          month: sql<string>`to_char(date_trunc('month', ${partnerships.createdAt}), 'YYYY-MM')`,
          n: count(),
        })
        .from(partnerships)
        .where(gte(partnerships.createdAt, sql`date_trunc('month', now()) - interval '5 months'`))
        .groupBy(sql`1`)
        .orderBy(sql`1`),
      this.db
        .select({ n: count(), value: sum(partnershipResults.declaredValueIdr) })
        .from(partnershipResults)
        .innerJoin(partnerships, eq(partnerships.id, partnershipResults.partnershipId))
        .where(eq(partnerships.status, "completed")),
    ]);
    return {
      byStatus: byStatus.map((r) => ({ status: r.status, count: Number(r.n) })),
      byType: byType.map((r) => ({ type: r.type, count: Number(r.n) })),
      stalledCount: Number(stalled[0]?.n ?? 0),
      monthly: trend.map((r) => ({ month: r.month, count: Number(r.n) })),
      completedCount: Number(results[0]?.n ?? 0),
      declaredValueIdr: Number(results[0]?.value ?? 0),
    };
  }

  /** FR-29.1: daftar & filter kemitraan untuk Pemda. */
  async monitoringList(input: MonitoringListInput) {
    const conds: SQL[] = [];
    if (input.status) conds.push(eq(partnerships.status, input.status));
    if (input.type) conds.push(eq(partnerships.type, input.type));
    if (input.stalledOnly) {
      conds.push(
        eq(partnerships.status, "ongoing"),
        lt(partnerships.lastActivityAt, stalledCutoff())
      );
    }
    if (input.from) conds.push(gte(partnerships.createdAt, new Date(`${input.from}T00:00:00`)));
    if (input.to) conds.push(lte(partnerships.createdAt, new Date(`${input.to}T23:59:59`)));
    if (input.q) {
      // Nama pihak dicari lewat service pemilik tabel organizations.
      const orgIds = await this.orgs.idsByName(input.q);
      const byTitle = sql`${partnerships.title} ilike ${`%${input.q}%`}`;
      conds.push(
        orgIds.length
          ? or(
              byTitle,
              inArray(partnerships.umkmOrgId, orgIds),
              inArray(partnerships.mitraOrgId, orgIds)
            )!
          : byTitle
      );
    }
    const rows = await this.db
      .select()
      .from(partnerships)
      .where(conds.length ? and(...conds) : undefined)
      .orderBy(desc(partnerships.lastActivityAt))
      .limit(200);
    return this.decorate(rows);
  }

  /** Kemitraan berjalan tanpa aktivitas > STALLED_DAYS hari. */
  async stalled(limit = 10) {
    const rows = await this.db
      .select()
      .from(partnerships)
      .where(
        and(eq(partnerships.status, "ongoing"), lt(partnerships.lastActivityAt, stalledCutoff()))
      )
      .orderBy(asc(partnerships.lastActivityAt))
      .limit(limit);
    return this.decorate(rows);
  }

  async publicCounts() {
    const rows = await this.db
      .select({ status: partnerships.status, n: count() })
      .from(partnerships)
      .groupBy(partnerships.status);
    const get = (s: PartnershipStatus) => Number(rows.find((r) => r.status === s)?.n ?? 0);
    return { ongoing: get("ongoing") + get("completion_requested"), completed: get("completed") };
  }
}
