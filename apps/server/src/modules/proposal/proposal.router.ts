import { z } from "zod";
import { orgProcedure, router, verifiedOrgProcedure } from "../../trpc/trpc.js";
import { listProposalInput, sendProposalInput, type ProposalService } from "./proposal.service.js";

const id = z.string().uuid();

export function createProposalRouter(svc: ProposalService) {
  return router({
    list: orgProcedure
      .input(listProposalInput.optional())
      .query(({ ctx, input }) => svc.list(ctx.org.id, input?.box ?? "all", input?.status)),

    get: orgProcedure
      .input(z.object({ id }))
      .query(({ ctx, input }) => svc.get(ctx.org.id, input.id)),

    send: verifiedOrgProcedure
      .input(sendProposalInput)
      .mutation(({ ctx, input }) =>
        svc.send({ userId: ctx.user.id, role: ctx.user.role, orgId: ctx.org.id }, ctx.org, input)
      ),

    respond: verifiedOrgProcedure
      .input(
        z.object({
          id,
          decision: z.enum(["accepted", "rejected"]),
          note: z.string().trim().max(500).optional(),
        })
      )
      .mutation(({ ctx, input }) =>
        svc.respond(
          { userId: ctx.user.id, role: ctx.user.role, orgId: ctx.org.id },
          ctx.org,
          input.id,
          input.decision,
          input.note || undefined
        )
      ),

    withdraw: orgProcedure
      .input(z.object({ id }))
      .mutation(({ ctx, input }) =>
        svc.withdraw(
          { userId: ctx.user.id, role: ctx.user.role, orgId: ctx.org.id },
          ctx.org.id,
          input.id
        )
      ),

    pendingCount: orgProcedure.query(({ ctx }) => svc.pendingInboxCount(ctx.org.id)),
  });
}
