import { Inject, Injectable } from "@nestjs/common";
import { TRPCError } from "@trpc/server";
import { and, eq } from "drizzle-orm";
import { DbService, isUniqueViolation, type DbTx } from "../../db/db.service.js";
import {
  agreementVersions,
  approvals,
  partnershipResults,
  partnerships,
  progressUpdates,
} from "../../db/schema/partnership.js";
import {
  REMINDER_COOLDOWN_HOURS,
  type CollabType,
  type PartnershipStatus,
} from "../../shared/domain.js";
import { AuditService, type AuditActor } from "../audit/index.js";
import { NotificationService, type NotificationInput } from "../notification/index.js";
import { OrganizationService } from "../organization/index.js";
import type { AgreementInput, CompletionInput, ProgressInput } from "./partnership.schema.js";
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
/**
 * Pemilik tabel: partnerships, agreement_versions, approvals, progress_updates, partnership_results.
 * Setiap mutasi status: transaksi + SELECT … FOR UPDATE + cek state machine + audit dalam tx yang sama.
 */
@Injectable()
export class PartnershipService {
  constructor(
    @Inject(DbService) private readonly dbService: DbService,
    @Inject(AuditService) private readonly audit: AuditService,
    @Inject(OrganizationService) private readonly orgs: OrganizationService,
    @Inject(NotificationService) private readonly notifications: NotificationService
  ) {}

  private get db() {
    return this.dbService.db;
  }

  /**
   * Memberi tahu pihak kemitraan. `to: "other"` = pihak selain aktor; `"both"` = keduanya.
   * `build` menerima nama organisasi aktor agar judul notifikasi jelas.
   */
  private async notifyParties(
    tx: DbTx,
    p: Pick<PartnershipRow, "id" | "umkmOrgId" | "mitraOrgId">,
    actorOrgId: string | null,
    to: "other" | "both",
    build: (actorName: string) => NotificationInput
  ) {
    const [owners, names] = await Promise.all([
      this.orgs.ownerIds([p.umkmOrgId, p.mitraOrgId], tx),
      this.orgs.summaries([p.umkmOrgId, p.mitraOrgId], tx),
    ]);
    const targets =
      to === "both"
        ? [p.umkmOrgId, p.mitraOrgId]
        : [actorOrgId === p.umkmOrgId ? p.mitraOrgId : p.umkmOrgId];
    const actorName = actorOrgId ? (names.get(actorOrgId)?.name ?? "Mitra Anda") : "Pemda";
    await this.notifications.toUsers(
      tx,
      targets.map((o) => owners.get(o)).filter((x): x is string => !!x),
      { link: `/app/kemitraan/${p.id}`, ...build(actorName) }
    );
  }

  private async notifyStaff(
    tx: DbTx,
    p: { id: string; title: string },
    n: Omit<NotificationInput, "link">
  ) {
    await this.notifications.toStaff(tx, { ...n, link: `/pemda/kemitraan/${p.id}` });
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
    await this.notifyStaff(
      tx,
      { id: row!.id, title: p.title },
      {
        kind: "partnership_created",
        title: `Kemitraan baru: ${p.title}`,
        body: "Proposal diterima; para pihak sedang menyusun kesepakatan.",
      }
    );
    return row!;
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
      await this.notifyParties(tx, p, actor.orgId, "other", (name) => ({
        kind: "agreement_proposed",
        title:
          version === 1
            ? `${name} mengajukan kesepakatan`
            : `${name} merevisi kesepakatan (versi ${version})`,
        body: `"${p.title}" — tinjau dan setujui versi ${version}.`,
      }));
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
        await this.notifyParties(tx, p, actor.orgId, "other", (name) => ({
          kind: "partnership_started",
          title: `${name} menyetujui kesepakatan — kemitraan berjalan`,
          body: `"${p.title}" — catat progres secara berkala.`,
        }));
        await this.notifyStaff(tx, p, {
          kind: "partnership_started",
          title: `Kemitraan mulai berjalan: ${p.title}`,
          body: "Kedua pihak menyetujui kesepakatan.",
        });
      } else {
        await tx
          .update(partnerships)
          .set({ lastActivityAt: new Date() })
          .where(eq(partnerships.id, p.id));
        await this.notifyParties(tx, p, actor.orgId, "other", (name) => ({
          kind: "agreement_approved",
          title: `${name} menyetujui kesepakatan versi ${version}`,
          body: `"${p.title}" — persetujuan Anda dibutuhkan agar kemitraan berjalan.`,
        }));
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
      await this.notifyParties(tx, p, actor.orgId, "other", (name) => ({
        kind: "progress_added",
        title: `${name} mencatat progres ${input.progressPct}%`,
        body: input.title,
      }));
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
      await this.notifyParties(tx, p, actor.orgId, "other", (name) => ({
        kind: "completion_requested",
        title: `${name} mengajukan penyelesaian kemitraan`,
        body: `"${p.title}" — tinjau hasil lalu konfirmasi atau tolak.`,
      }));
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
      await this.notifyParties(tx, p, actor.orgId, "other", (name) => ({
        kind: "completion_approved",
        title: `${name} mengonfirmasi kemitraan selesai`,
        body: `"${p.title}" tercatat selesai.`,
      }));
      await this.notifyStaff(tx, p, {
        kind: "partnership_completed",
        title: `Kemitraan selesai: ${p.title}`,
        body: "Hasil dikonfirmasi kedua pihak.",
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
      await this.notifyParties(tx, p, actor.orgId, "other", (name) => ({
        kind: "completion_rejected",
        title: `${name} menolak klaim penyelesaian`,
        body: `Alasan: ${reason}`,
      }));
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
      await this.notifyParties(tx, p, actor.orgId, "other", (name) => ({
        kind: "partnership_cancelled",
        title: `${name} membatalkan kemitraan`,
        body: `"${p.title}" — alasan: ${reason}`,
      }));
      await this.notifyStaff(tx, p, {
        kind: "partnership_cancelled",
        title: `Kemitraan dibatalkan: ${p.title}`,
        body: `Alasan: ${reason}`,
      });
      return { id: p.id };
    });
  }

  /**
   * Pemda mengirim pengingat ke kedua pihak. Bukan mutasi kemitraan: status dan
   * `last_activity_at` tidak berubah (indikator macet tetap jujur); hanya audit + notifikasi.
   */
  async sendReminder(actor: AuditActor, partnershipId: string, message: string) {
    return this.db.transaction(async (tx) => {
      const [p] = await tx
        .select()
        .from(partnerships)
        .where(eq(partnerships.id, partnershipId))
        .for("update");
      if (!p) throw new TRPCError({ code: "NOT_FOUND", message: "Kemitraan tidak ditemukan" });
      if (p.status === "completed" || p.status === "cancelled") {
        throw new TRPCError({
          code: "CONFLICT",
          message: "Pengingat hanya untuk kemitraan yang belum selesai.",
        });
      }
      const last = await this.audit.lastAt(tx, "partnership", p.id, "pemda.remind");
      const cooldownMs = REMINDER_COOLDOWN_HOURS * 60 * 60 * 1000;
      if (last && Date.now() - last.getTime() < cooldownMs) {
        throw new TRPCError({
          code: "TOO_MANY_REQUESTS",
          message: `Pengingat sudah dikirim dalam ${REMINDER_COOLDOWN_HOURS} jam terakhir.`,
        });
      }
      await this.audit.record(tx, actor, {
        module: MODULE,
        action: "pemda.remind",
        entity: "partnership",
        entityId: p.id,
        meta: { reason: message, status: p.status },
      });
      await this.notifyParties(tx, p, null, "both", () => ({
        kind: "pemda_reminder",
        title: `Pengingat dari Pemda: ${p.title}`,
        body: message,
      }));
      return { id: p.id };
    });
  }
}
