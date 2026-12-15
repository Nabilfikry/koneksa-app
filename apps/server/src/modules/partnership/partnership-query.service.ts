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
import { DbService } from "../../db/db.service.js";
import {
  agreementVersions,
  approvals,
  partnershipResults,
  partnerships,
  progressUpdates,
} from "../../db/schema/partnership.js";
import {
  PARTNERSHIP_STATUSES,
  STALLED_DAYS,
  type CollabType,
  type PartnershipStatus,
} from "../../shared/domain.js";
import { AuditService } from "../audit/index.js";
import { OrganizationService } from "../organization/index.js";

type PartnershipRow = typeof partnerships.$inferSelect;

/** Filter daftar kemitraan lintas organisasi (dipakai modul monitoring). */
export interface PartnershipFilter {
  q?: string;
  status?: PartnershipStatus;
  type?: CollabType;
  stalledOnly?: boolean;
  from?: string;
  to?: string;
}

const stalledCutoff = () => new Date(Date.now() - STALLED_DAYS * 24 * 60 * 60 * 1000);

/** Semua bacaan kemitraan: daftar, detail, dashboard, dan agregat. Tidak pernah menulis. */
@Injectable()
export class PartnershipQueryService {
  constructor(
    @Inject(DbService) private readonly dbService: DbService,
    @Inject(AuditService) private readonly audit: AuditService,
    @Inject(OrganizationService) private readonly orgs: OrganizationService
  ) {}

  private get db() {
    return this.dbService.db;
  }

  async findIdByProposal(proposalId: string) {
    const row = await this.db.query.partnerships.findFirst({
      where: eq(partnerships.proposalId, proposalId),
      columns: { id: true },
    });
    return row?.id ?? null;
  }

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
      PARTNERSHIP_STATUSES.map((s) => [s, rows.filter((r) => r.status === s).length])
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
  async monitoringList(input: PartnershipFilter) {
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

  /** Jumlah kemitraan per organisasi (total & yang masih aktif) untuk daftar pelaku usaha. */
  async countsByOrgs(orgIds: string[]) {
    const out = new Map<string, { total: number; active: number; completed: number }>();
    if (orgIds.length === 0) return out;
    const rows = await this.db
      .select({
        umkm: partnerships.umkmOrgId,
        mitra: partnerships.mitraOrgId,
        status: partnerships.status,
      })
      .from(partnerships)
      .where(or(inArray(partnerships.umkmOrgId, orgIds), inArray(partnerships.mitraOrgId, orgIds)));
    const wanted = new Set(orgIds);
    for (const r of rows) {
      for (const id of [r.umkm, r.mitra]) {
        if (!wanted.has(id)) continue;
        const c = out.get(id) ?? { total: 0, active: 0, completed: 0 };
        c.total++;
        if (r.status === "completed") c.completed++;
        else if (r.status !== "cancelled") c.active++;
        out.set(id, c);
      }
    }
    return out;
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
