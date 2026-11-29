import { TRPCError } from "@trpc/server";
import { z } from "zod";
import { PARTNERSHIP_STATUSES } from "../../shared/domain.js";
import { orgProcedure, protectedProcedure, router } from "../../trpc/trpc.js";
import { agreementInput, completionInput, progressInput } from "./partnership.schema.js";
import type { PartnershipService } from "./partnership.service.js";

const id = z.string().uuid();
const reason = z.string().trim().min(5, "Alasan minimal 5 karakter").max(500);

export function createPartnershipRouter(svc: PartnershipService) {
  const actorOf = (ctx: { user: { id: string; role: string }; org: { id: string } }) => ({
    userId: ctx.user.id,
    role: ctx.user.role,
    orgId: ctx.org.id,
  });

  return router({
    list: orgProcedure
      .input(z.object({ status: z.enum(PARTNERSHIP_STATUSES).optional() }).optional())
      .query(({ ctx, input }) => svc.listForOrg(ctx.org.id, input?.status)),

    /** Anggota kemitraan atau Pemda (read-only, FR-25.2 / FR-29.2). */
    get: protectedProcedure.input(z.object({ id })).query(async ({ ctx, input }) => {
      if (ctx.user.role === "pemda" || ctx.user.role === "admin")
        return svc.getDetail(input.id, null);
      const org = await ctx.loadOrg();
      if (!org) throw new TRPCError({ code: "NOT_FOUND", message: "Kemitraan tidak ditemukan" });
      return svc.getDetail(input.id, org.id);
    }),

    dashboard: orgProcedure.query(({ ctx }) => svc.orgDashboard(ctx.org.id)),

    proposeAgreement: orgProcedure
      .input(agreementInput)
      .mutation(({ ctx, input }) => svc.proposeAgreement(actorOf(ctx), input)),

    approveAgreement: orgProcedure
      .input(z.object({ id, version: z.number().int().min(1) }))
      .mutation(({ ctx, input }) => svc.approveAgreement(actorOf(ctx), input.id, input.version)),

    addProgress: orgProcedure
      .input(progressInput)
      .mutation(({ ctx, input }) => svc.addProgress(actorOf(ctx), input)),

    requestCompletion: orgProcedure
      .input(completionInput)
      .mutation(({ ctx, input }) => svc.requestCompletion(actorOf(ctx), input)),

    approveCompletion: orgProcedure
      .input(z.object({ id }))
      .mutation(({ ctx, input }) => svc.approveCompletion(actorOf(ctx), input.id)),

    rejectCompletion: orgProcedure
      .input(z.object({ id, reason }))
      .mutation(({ ctx, input }) => svc.rejectCompletion(actorOf(ctx), input.id, input.reason)),

    cancel: orgProcedure
      .input(z.object({ id, reason }))
      .mutation(({ ctx, input }) => svc.cancel(actorOf(ctx), input.id, input.reason)),
  });
}
