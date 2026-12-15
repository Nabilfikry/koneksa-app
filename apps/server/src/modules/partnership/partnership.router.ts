import { Inject, Injectable } from "@nestjs/common";
import { TRPCError } from "@trpc/server";
import { z } from "zod";
import { PARTNERSHIP_STATUSES } from "../../shared/domain.js";
import { requiredText, uuid } from "../../shared/validation.js";
import { orgActorOf, orgProcedure, protectedProcedure, router } from "../../trpc/trpc.js";
import { agreementInput, completionInput, progressInput } from "./partnership.schema.js";
import { PartnershipQueryService } from "./partnership-query.service.js";
import { PartnershipService } from "./partnership.service.js";

const reason = requiredText(5, 500, "Alasan");

function createPartnershipRouter(svc: PartnershipService, queries: PartnershipQueryService) {
  return router({
    list: orgProcedure
      .input(z.object({ status: z.enum(PARTNERSHIP_STATUSES).optional() }).optional())
      .query(({ ctx, input }) => queries.listForOrg(ctx.org.id, input?.status)),

    /** Anggota kemitraan atau Pemda (read-only, FR-25.2 / FR-29.2). */
    get: protectedProcedure.input(z.object({ id: uuid })).query(async ({ ctx, input }) => {
      if (ctx.user.role === "pemda" || ctx.user.role === "admin")
        return queries.getDetail(input.id, null);
      const org = await ctx.loadOrg();
      if (!org) throw new TRPCError({ code: "NOT_FOUND", message: "Kemitraan tidak ditemukan" });
      return queries.getDetail(input.id, org.id);
    }),

    dashboard: orgProcedure.query(({ ctx }) => queries.orgDashboard(ctx.org.id)),

    proposeAgreement: orgProcedure
      .input(agreementInput)
      .mutation(({ ctx, input }) => svc.proposeAgreement(orgActorOf(ctx), input)),

    approveAgreement: orgProcedure
      .input(z.object({ id: uuid, version: z.number().int().min(1) }))
      .mutation(({ ctx, input }) => svc.approveAgreement(orgActorOf(ctx), input.id, input.version)),

    addProgress: orgProcedure
      .input(progressInput)
      .mutation(({ ctx, input }) => svc.addProgress(orgActorOf(ctx), input)),

    requestCompletion: orgProcedure
      .input(completionInput)
      .mutation(({ ctx, input }) => svc.requestCompletion(orgActorOf(ctx), input)),

    approveCompletion: orgProcedure
      .input(z.object({ id: uuid }))
      .mutation(({ ctx, input }) => svc.approveCompletion(orgActorOf(ctx), input.id)),

    rejectCompletion: orgProcedure
      .input(z.object({ id: uuid, reason }))
      .mutation(({ ctx, input }) => svc.rejectCompletion(orgActorOf(ctx), input.id, input.reason)),

    cancel: orgProcedure
      .input(z.object({ id: uuid, reason }))
      .mutation(({ ctx, input }) => svc.cancel(orgActorOf(ctx), input.id, input.reason)),
  });
}

@Injectable()
export class PartnershipRouter {
  readonly router: ReturnType<typeof createPartnershipRouter>;

  constructor(
    @Inject(PartnershipService) svc: PartnershipService,
    @Inject(PartnershipQueryService) queries: PartnershipQueryService
  ) {
    this.router = createPartnershipRouter(svc, queries);
  }
}
