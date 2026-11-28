import { Inject, Injectable } from "@nestjs/common";
import { TRPCError } from "@trpc/server";
import type { CreateFastifyContextOptions } from "@trpc/server/adapters/fastify";
import { fromNodeHeaders } from "better-auth/node";
import { z } from "zod";
import { AuthService } from "../auth/auth.service.js";
import { env } from "../config/env.js";
import { HealthService } from "../modules/health/health.service.js";
import { MailService } from "../modules/mail/mail.service.js";
import { MonitoringService } from "../modules/monitoring/monitoring.service.js";
import { createMonitoringRouter } from "../modules/monitoring/monitoring.router.js";
import { createOrganizationRouters } from "../modules/organization/organization.router.js";
import { OrganizationService } from "../modules/organization/organization.service.js";
import { createPartnershipRouter } from "../modules/partnership/partnership.router.js";
import { PartnershipService } from "../modules/partnership/partnership.service.js";
import { PingService } from "../modules/ping/ping.service.js";
import { createProposalRouter } from "../modules/proposal/proposal.router.js";
import { ProposalService } from "../modules/proposal/proposal.service.js";
import {
  protectedProcedure,
  publicProcedure,
  roleProcedure,
  router,
  type OrgRow,
  type TrpcContext,
} from "./trpc.js";

function buildRouter(deps: {
  health: HealthService;
  mail: MailService;
  orgs: OrganizationService;
  proposals: ProposalService;
  partnerships: PartnershipService;
  monitoring: MonitoringService;
  ping: PingService;
}) {
  const orgRouters = createOrganizationRouters(deps.orgs);
  return router({
    health: router({
      status: publicProcedure.query(() => deps.health.getStatus()),
    }),

    auth: router({
      me: protectedProcedure.query(async ({ ctx }) => {
        const org = await ctx.loadOrg();
        return {
          id: ctx.user.id,
          name: ctx.user.name,
          email: ctx.user.email,
          emailVerified: ctx.user.emailVerified,
          role: ctx.user.role,
          accountStatus: ctx.user.accountStatus,
          mustChangePassword: ctx.user.mustChangePassword,
          org: org
            ? { id: org.id, type: org.type, name: org.name, slug: org.slug, status: org.status }
            : null,
        };
      }),
      // Procedure contoh fondasi (dihapus pada branch cleanup).
      adminOnly: roleProcedure(["admin"]).query(({ ctx }) => ({
        ok: true,
        actorEmail: ctx.user.email,
        role: ctx.user.role,
      })),
      pemdaOrAdmin: roleProcedure(["pemda", "admin"]).query(({ ctx }) => ({
        ok: true,
        role: ctx.user.role,
      })),
    }),

    ...orgRouters,
    proposal: createProposalRouter(deps.proposals),
    partnership: createPartnershipRouter(deps.partnerships),
    monitoring: createMonitoringRouter(deps.monitoring, deps.partnerships),

    /** Contoh fondasi (dihapus pada branch cleanup). */
    ping: router({
      hello: publicProcedure
        .input(z.object({ name: z.string().min(1).default("KONEKSA") }).optional())
        .query(({ input }) => deps.ping.hello(input?.name ?? "KONEKSA")),
      echo: publicProcedure
        .input(z.object({ text: z.string().min(1, "Teks wajib diisi") }))
        .mutation(({ input }) => deps.ping.echo(input.text)),
      ownedNote: protectedProcedure
        .input(z.object({ noteId: z.string().min(1) }))
        .query(({ ctx, input }) =>
          deps.ping.getOwnedNote(input.noteId, ctx.user.id, ctx.user.role)
        ),
    }),

    /** Outbox email mode dev (MAIL_TRANSPORT=log). Diblokir di produksi. */
    dev: router({
      outbox: protectedProcedure.query(({ ctx }) => {
        if (env.NODE_ENV === "production") {
          throw new TRPCError({ code: "NOT_FOUND", message: "Tidak tersedia" });
        }
        return deps.mail.listOutbox(ctx.user.email);
      }),
    }),
  });
}

@Injectable()
export class TrpcService {
  readonly appRouter: ReturnType<typeof buildRouter>;

  constructor(
    @Inject(AuthService) private readonly authService: AuthService,
    @Inject(HealthService) healthService: HealthService,
    @Inject(MailService) mailService: MailService,
    @Inject(OrganizationService) private readonly orgService: OrganizationService,
    @Inject(ProposalService) proposalService: ProposalService,
    @Inject(PartnershipService) partnershipService: PartnershipService,
    @Inject(MonitoringService) monitoringService: MonitoringService,
    @Inject(PingService) pingService: PingService
  ) {
    this.appRouter = buildRouter({
      health: healthService,
      mail: mailService,
      orgs: orgService,
      proposals: proposalService,
      partnerships: partnershipService,
      monitoring: monitoringService,
      ping: pingService,
    });
  }

  async createContext({ req }: CreateFastifyContextOptions): Promise<TrpcContext> {
    const headers = fromNodeHeaders(req.headers);
    const session = await this.authService.resolveSession(headers);
    let orgPromise: Promise<OrgRow | null> | null = null;
    const loadOrg = () => {
      if (!session) return Promise.resolve(null);
      orgPromise ??= this.orgService.findByOwner(session.user.id).then((o) => o ?? null);
      return orgPromise;
    };
    return {
      user: session?.user ?? null,
      sessionId: session?.sessionId ?? null,
      headers,
      loadOrg,
    };
  }
}

export type AppRouter = TrpcService["appRouter"];
