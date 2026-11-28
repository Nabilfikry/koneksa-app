import { Inject, Injectable } from "@nestjs/common";
import type { CreateFastifyContextOptions } from "@trpc/server/adapters/fastify";
import { fromNodeHeaders } from "better-auth/node";
import { z } from "zod";
import { AuthService } from "../auth/auth.service.js";
import { HealthService } from "../modules/health/health.service.js";
import { PingService } from "../modules/ping/ping.service.js";
import {
  protectedProcedure,
  publicProcedure,
  roleProcedure,
  router,
  type TrpcContext,
} from "./trpc.js";

@Injectable()
export class TrpcService {
  readonly appRouter;

  constructor(
    @Inject(AuthService) private readonly authService: AuthService,
    @Inject(HealthService) private readonly healthService: HealthService,
    @Inject(PingService) private readonly pingService: PingService
  ) {
    this.appRouter = router({
      health: router({
        status: publicProcedure.query(() => this.healthService.getStatus()),
      }),

      ping: router({
        hello: publicProcedure
          .input(z.object({ name: z.string().min(1).default("KONEKSA") }).optional())
          .query(({ input }) => this.pingService.hello(input?.name ?? "KONEKSA")),

        echo: publicProcedure
          .input(z.object({ text: z.string().min(1, "Teks wajib diisi") }))
          .mutation(({ input }) => this.pingService.echo(input.text)),

        ownedNote: protectedProcedure
          .input(z.object({ noteId: z.string().min(1) }))
          .query(({ ctx, input }) =>
            this.pingService.getOwnedNote(input.noteId, ctx.user.id, ctx.user.role)
          ),
      }),

      auth: router({
        me: protectedProcedure.query(({ ctx }) => ({
          id: ctx.user.id,
          name: ctx.user.name,
          email: ctx.user.email,
          role: ctx.user.role,
          accountStatus: ctx.user.accountStatus,
          mustChangePassword: ctx.user.mustChangePassword,
        })),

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
    });
  }

  async createContext({ req }: CreateFastifyContextOptions): Promise<TrpcContext> {
    const headers = fromNodeHeaders(req.headers);
    const session = await this.authService.resolveSession(headers);
    if (!session) {
      return { user: null, sessionId: null, headers };
    }
    return {
      user: session.user,
      sessionId: session.sessionId,
      headers,
    };
  }
}

export type AppRouter = TrpcService["appRouter"];
