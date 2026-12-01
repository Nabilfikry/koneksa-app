import { Inject, Injectable } from "@nestjs/common";
import { TRPCError } from "@trpc/server";
import { and, count, desc, eq, or, type SQL } from "drizzle-orm";
import { z } from "zod";
import { DbService, isUniqueViolation, type DbTx } from "../../db/db.service.js";
import { proposals } from "../../db/schema/index.js";
import {
  COLLAB_TYPES,
  PROPOSAL_STATUSES,
  type OrgType,
  type ProposalStatus,
} from "../../shared/domain.js";
import type { OrgRow } from "../../trpc/trpc.js";
import { AuditService, type AuditActor } from "../audit/audit.service.js";
import { OrganizationService } from "../organization/organization.service.js";
import { assertProposalTransition } from "../partnership/partnership.state.js";
import { PartnershipService } from "../partnership/partnership.service.js";

const text = (min: number, max: number, label: string) =>
  z
    .string()
    .trim()
    .min(min, `${label} minimal ${min} karakter`)
    .max(max, `${label} maksimal ${max} karakter`);

export const sendProposalInput = z.object({
  receiverOrgId: z.string().uuid(),
  needId: z.string().uuid().optional().nullable(),
  type: z.enum(COLLAB_TYPES, { message: "Pilih jenis kerja sama" }),
  title: text(5, 140, "Judul"),
  message: text(20, 3000, "Pesan"),
});
export type SendProposalInput = z.infer<typeof sendProposalInput>;

export const listProposalInput = z.object({
  box: z.enum(["inbox", "outbox", "all"]).default("all"),
  status: z.enum(PROPOSAL_STATUSES).optional(),
});

const MODULE = "proposal";

/** Pemilik tabel: proposals (FR-12.1, FR-12.2, FR-17.1). */
@Injectable()
export class ProposalService {
  constructor(
    @Inject(DbService) private readonly dbService: DbService,
    @Inject(AuditService) private readonly audit: AuditService,
    @Inject(OrganizationService) private readonly orgs: OrganizationService,
    @Inject(PartnershipService) private readonly partnerships: PartnershipService
  ) {}

  private get db() {
    return this.dbService.db;
  }

  async send(actor: AuditActor, sender: OrgRow, input: SendProposalInput) {
    if (sender.status !== "published") {
      throw new TRPCError({
        code: "PRECONDITION_FAILED",
        message: "Publikasikan profil organisasi Anda sebelum mengirim proposal.",
      });
    }
    // Satu pihak UMKM, satu pihak Mitra.
    const counterpartType: OrgType = sender.type === "umkm" ? "mitra" : "umkm";
    const receiver = await this.orgs.findVisibleCounterpart(input.receiverOrgId, counterpartType);
    if (!receiver) {
      throw new TRPCError({
        code: "BAD_REQUEST",
        message:
          counterpartType === "umkm"
            ? "Proposal hanya dapat dikirim ke UMKM yang terpublikasi."
            : "Proposal hanya dapat dikirim ke Mitra Industri yang terpublikasi.",
      });
    }
    const umkmOrgId = sender.type === "umkm" ? sender.id : receiver.id;
    if (input.needId) {
      const need = await this.orgs.findOpenNeed(this.db, input.needId, umkmOrgId);
      if (!need) {
        throw new TRPCError({
          code: "BAD_REQUEST",
          message: "Kebutuhan tidak ditemukan atau sudah ditutup.",
        });
      }
    }
    try {
      return await this.db.transaction(async (tx) => {
        const [row] = await tx
          .insert(proposals)
          .values({
            senderOrgId: sender.id,
            receiverOrgId: receiver.id,
            needId: input.needId ?? null,
            senderUserId: actor.userId,
            type: input.type,
            title: input.title,
            message: input.message,
          })
          .returning();
        await this.audit.record(tx, actor, {
          module: MODULE,
          action: "proposal.send",
          entity: "proposal",
          entityId: row!.id,
          meta: { receiverOrgId: receiver.id, type: input.type },
        });
        return row!;
      });
    } catch (err) {
      if (isUniqueViolation(err)) {
        throw new TRPCError({
          code: "CONFLICT",
          message: "Masih ada proposal yang menunggu respons untuk pihak dan kebutuhan yang sama.",
        });
      }
      throw err;
    }
  }

  private async lock(tx: DbTx, id: string, orgId: string) {
    const [row] = await tx.select().from(proposals).where(eq(proposals.id, id)).for("update");
    if (!row || (row.senderOrgId !== orgId && row.receiverOrgId !== orgId)) {
      throw new TRPCError({ code: "NOT_FOUND", message: "Proposal tidak ditemukan" });
    }
    return row;
  }

  /**
   * FR-12.2: hanya penerima; accept membuat kemitraan `drafting` dalam transaksi yang sama.
   */
  async respond(
    actor: AuditActor & { orgId: string },
    org: OrgRow,
    id: string,
    decision: "accepted" | "rejected",
    note?: string
  ) {
    return this.db.transaction(async (tx) => {
      const p = await this.lock(tx, id, org.id);
      if (p.receiverOrgId !== org.id) {
        throw new TRPCError({
          code: "FORBIDDEN",
          message: "Hanya penerima yang dapat merespons proposal.",
        });
      }
      assertProposalTransition(p.status, decision);
      await tx
        .update(proposals)
        .set({
          status: decision,
          responseNote: note ?? null,
          respondedBy: actor.userId,
          respondedAt: new Date(),
        })
        .where(eq(proposals.id, p.id));
      await this.audit.record(tx, actor, {
        module: MODULE,
        action: decision === "accepted" ? "proposal.accept" : "proposal.reject",
        entity: "proposal",
        entityId: p.id,
        meta: { from: p.status, to: decision },
      });
      let partnershipId: string | null = null;
      if (decision === "accepted") {
        const umkmOrgId = org.type === "umkm" ? org.id : p.senderOrgId;
        const mitraOrgId = org.type === "mitra" ? org.id : p.senderOrgId;
        const created = await this.partnerships.createFromProposal(tx, actor, {
          proposalId: p.id,
          umkmOrgId,
          mitraOrgId,
          type: p.type,
          title: p.title,
        });
        partnershipId = created.id;
      }
      return { id: p.id, status: decision, partnershipId };
    });
  }

  async withdraw(actor: AuditActor & { orgId: string }, orgId: string, id: string) {
    return this.db.transaction(async (tx) => {
      const p = await this.lock(tx, id, orgId);
      if (p.senderOrgId !== orgId) {
        throw new TRPCError({
          code: "FORBIDDEN",
          message: "Hanya pengirim yang dapat menarik proposal.",
        });
      }
      assertProposalTransition(p.status, "withdrawn");
      await tx
        .update(proposals)
        .set({ status: "withdrawn", respondedAt: new Date(), respondedBy: actor.userId })
        .where(eq(proposals.id, p.id));
      await this.audit.record(tx, actor, {
        module: MODULE,
        action: "proposal.withdraw",
        entity: "proposal",
        entityId: p.id,
        meta: { from: p.status, to: "withdrawn" },
      });
      return { id: p.id };
    });
  }

  private async decorate(orgId: string, rows: (typeof proposals.$inferSelect)[]) {
    const orgIds = [...new Set(rows.flatMap((r) => [r.senderOrgId, r.receiverOrgId]))];
    const [summaries, needTitles] = await Promise.all([
      this.orgs.summaries(orgIds),
      this.orgs.needTitles(rows.map((r) => r.needId).filter((x): x is string => !!x)),
    ]);
    return rows.map((r) => ({
      ...r,
      direction: (r.receiverOrgId === orgId ? "inbox" : "outbox") as "inbox" | "outbox",
      sender: summaries.get(r.senderOrgId) ?? null,
      receiver: summaries.get(r.receiverOrgId) ?? null,
      needTitle: r.needId ? (needTitles.get(r.needId) ?? null) : null,
    }));
  }

  async list(orgId: string, box: "inbox" | "outbox" | "all", status?: ProposalStatus) {
    const conds: SQL[] = [
      box === "inbox"
        ? eq(proposals.receiverOrgId, orgId)
        : box === "outbox"
          ? eq(proposals.senderOrgId, orgId)
          : or(eq(proposals.receiverOrgId, orgId), eq(proposals.senderOrgId, orgId))!,
    ];
    if (status) conds.push(eq(proposals.status, status));
    const rows = await this.db
      .select()
      .from(proposals)
      .where(and(...conds))
      .orderBy(desc(proposals.createdAt));
    return this.decorate(orgId, rows);
  }

  async get(orgId: string, id: string) {
    const row = await this.db.query.proposals.findFirst({ where: eq(proposals.id, id) });
    if (!row || (row.senderOrgId !== orgId && row.receiverOrgId !== orgId)) {
      throw new TRPCError({ code: "NOT_FOUND", message: "Proposal tidak ditemukan" });
    }
    const [[decorated], partnership] = await Promise.all([
      this.decorate(orgId, [row]),
      row.status === "accepted" ? this.partnerships.findIdByProposal(row.id) : null,
    ]);
    return { ...decorated!, partnershipId: partnership };
  }

  async pendingInboxCount(orgId: string) {
    const [r] = await this.db
      .select({ n: count() })
      .from(proposals)
      .where(and(eq(proposals.receiverOrgId, orgId), eq(proposals.status, "pending")));
    return Number(r?.n ?? 0);
  }

  async monitoringCounts() {
    const rows = await this.db
      .select({ status: proposals.status, n: count() })
      .from(proposals)
      .groupBy(proposals.status);
    return rows.map((r) => ({ status: r.status, count: Number(r.n) }));
  }
}
