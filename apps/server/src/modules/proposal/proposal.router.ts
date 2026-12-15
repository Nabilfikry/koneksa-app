import { Inject, Injectable } from "@nestjs/common";
import { z } from "zod";
import { uuid } from "../../shared/validation.js";
import { orgActorOf, orgProcedure, router, verifiedOrgProcedure } from "../../trpc/trpc.js";
import { listProposalInput, sendProposalInput } from "./proposal.schema.js";
import { ProposalService } from "./proposal.service.js";

function createProposalRouter(svc: ProposalService) {
  return router({
    list: orgProcedure
      .input(listProposalInput.optional())
      .query(({ ctx, input }) => svc.list(ctx.org.id, input?.box ?? "all", input?.status)),

    get: orgProcedure
      .input(z.object({ id: uuid }))
      .query(({ ctx, input }) => svc.get(ctx.org.id, input.id)),

    send: verifiedOrgProcedure
      .input(sendProposalInput)
      .mutation(({ ctx, input }) => svc.send(orgActorOf(ctx), ctx.org, input)),

    respond: verifiedOrgProcedure
      .input(
        z.object({
          id: uuid,
          decision: z.enum(["accepted", "rejected"]),
          note: z.string().trim().max(500).optional(),
        })
      )
      .mutation(({ ctx, input }) =>
        svc.respond(orgActorOf(ctx), ctx.org, input.id, input.decision, input.note || undefined)
      ),

    withdraw: orgProcedure
      .input(z.object({ id: uuid }))
      .mutation(({ ctx, input }) => svc.withdraw(orgActorOf(ctx), ctx.org.id, input.id)),

    pendingCount: orgProcedure.query(({ ctx }) => svc.pendingInboxCount(ctx.org.id)),
  });
}

@Injectable()
export class ProposalRouter {
  readonly router: ReturnType<typeof createProposalRouter>;

  constructor(@Inject(ProposalService) svc: ProposalService) {
    this.router = createProposalRouter(svc);
  }
}
