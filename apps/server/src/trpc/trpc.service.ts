import { Inject, Injectable } from "@nestjs/common";
import type { CreateFastifyContextOptions } from "@trpc/server/adapters/fastify";
import { fromNodeHeaders } from "better-auth/node";
import { AuthRouter, AuthService } from "../modules/auth/index.js";
import { HealthRouter } from "../modules/health/index.js";
import { DevMailRouter } from "../modules/mail/index.js";
import { MediaRouter } from "../modules/media/index.js";
import { MonitoringRouter } from "../modules/monitoring/index.js";
import { NotificationRouter } from "../modules/notification/index.js";
import { OrganizationRouter, OrganizationService } from "../modules/organization/index.js";
import { PartnershipRouter } from "../modules/partnership/index.js";
import { ProposalRouter } from "../modules/proposal/index.js";
import type { ActiveOrg } from "../shared/active-org.js";
import { router, type TrpcContext } from "./trpc.js";

/** Titik perakitan API: hanya menggabungkan router milik modul, tanpa procedure atau logika. */
function buildRouter(modules: {
  auth: AuthRouter;
  devMail: DevMailRouter;
  health: HealthRouter;
  media: MediaRouter;
  monitoring: MonitoringRouter;
  notification: NotificationRouter;
  organization: OrganizationRouter;
  partnership: PartnershipRouter;
  proposal: ProposalRouter;
}) {
  return router({
    health: modules.health.router,
    auth: modules.auth.router,
    media: modules.media.router,
    ...modules.organization.routers,
    proposal: modules.proposal.router,
    partnership: modules.partnership.router,
    monitoring: modules.monitoring.router,
    notification: modules.notification.router,
    dev: modules.devMail.router,
  });
}

@Injectable()
export class TrpcService {
  readonly appRouter: ReturnType<typeof buildRouter>;

  constructor(
    @Inject(AuthService) private readonly authService: AuthService,
    @Inject(OrganizationService) private readonly orgService: OrganizationService,
    @Inject(AuthRouter) auth: AuthRouter,
    @Inject(DevMailRouter) devMail: DevMailRouter,
    @Inject(HealthRouter) health: HealthRouter,
    @Inject(MediaRouter) media: MediaRouter,
    @Inject(MonitoringRouter) monitoring: MonitoringRouter,
    @Inject(NotificationRouter) notification: NotificationRouter,
    @Inject(OrganizationRouter) organization: OrganizationRouter,
    @Inject(PartnershipRouter) partnership: PartnershipRouter,
    @Inject(ProposalRouter) proposal: ProposalRouter
  ) {
    this.appRouter = buildRouter({
      auth,
      devMail,
      health,
      media,
      monitoring,
      notification,
      organization,
      partnership,
      proposal,
    });
  }

  async createContext({ req }: CreateFastifyContextOptions): Promise<TrpcContext> {
    const headers = fromNodeHeaders(req.headers);
    const session = await this.authService.resolveSession(headers);
    let orgPromise: Promise<ActiveOrg | null> | null = null;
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
