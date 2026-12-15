import { Inject, Injectable } from "@nestjs/common";
import { TRPCError } from "@trpc/server";
import type { CreateFastifyContextOptions } from "@trpc/server/adapters/fastify";
import { fromNodeHeaders } from "better-auth/node";
import { AuthService } from "../auth/auth.service.js";
import { env } from "../config/env.js";
import { HealthService } from "../modules/health/health.service.js";
import { MailService } from "../modules/mail/mail.service.js";
import { createMediaRouter } from "../modules/media/media.router.js";
import { MediaService } from "../modules/media/media.service.js";
import { MonitoringService } from "../modules/monitoring/monitoring.service.js";
import { createMonitoringRouter } from "../modules/monitoring/monitoring.router.js";
import { createNotificationRouter } from "../modules/notification/notification.router.js";
import { NotificationService } from "../modules/notification/notification.service.js";
import { createOrganizationRouters } from "../modules/organization/organization.router.js";
import { OrganizationService } from "../modules/organization/organization.service.js";
import { createPartnershipRouter } from "../modules/partnership/partnership.router.js";
import { PartnershipService } from "../modules/partnership/partnership.service.js";
import { createProposalRouter } from "../modules/proposal/proposal.router.js";
import { ProposalService } from "../modules/proposal/proposal.service.js";
import {
  protectedProcedure,
  publicProcedure,
  router,
  type OrgRow,
  type TrpcContext,
} from "./trpc.js";

function buildRouter(deps: {
  auth: AuthService;
  notifications: NotificationService;
  health: HealthService;
  mail: MailService;
  orgs: OrganizationService;
  proposals: ProposalService;
  partnerships: PartnershipService;
  monitoring: MonitoringService;
  media: MediaService;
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
    }),

    media: createMediaRouter(deps.media),
    ...orgRouters,
    proposal: createProposalRouter(deps.proposals),
    partnership: createPartnershipRouter(deps.partnerships),
    monitoring: createMonitoringRouter({
      monitoring: deps.monitoring,
      partnerships: deps.partnerships,
      orgs: deps.orgs,
      auth: deps.auth,
    }),
    notification: createNotificationRouter(deps.notifications),

    /** Outbox email mode dev (MAIL_TRANSPORT=log). Diblokir di produksi dan saat SMTP aktif. */
    dev: router({
      outbox: protectedProcedure.query(({ ctx }) => {
        if (env.NODE_ENV === "production" || !deps.mail.isDevOutbox) {
          throw new TRPCError({ code: "NOT_FOUND", message: "Tidak tersedia" });
        }
        // Hanya email milik user login; tautan reset password (tanpa sesi) cukup dari log server.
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
    @Inject(NotificationService) notificationService: NotificationService,
    @Inject(MediaService) mediaService: MediaService
  ) {
    this.appRouter = buildRouter({
      auth: authService,
      notifications: notificationService,
      health: healthService,
      mail: mailService,
      orgs: orgService,
      proposals: proposalService,
      partnerships: partnershipService,
      monitoring: monitoringService,
      media: mediaService,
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
