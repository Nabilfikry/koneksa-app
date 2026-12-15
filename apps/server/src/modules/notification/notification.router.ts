import { Inject, Injectable } from "@nestjs/common";
import { z } from "zod";
import { protectedProcedure, router } from "../../trpc/trpc.js";
import { NotificationService } from "./notification.service.js";

function createNotificationRouter(svc: NotificationService) {
  return router({
    list: protectedProcedure
      .input(z.object({ limit: z.number().int().min(1).max(50).default(20) }).optional())
      .query(({ ctx, input }) => svc.list(ctx.user.id, input?.limit ?? 20)),
    unreadCount: protectedProcedure.query(({ ctx }) => svc.unreadCount(ctx.user.id)),
    /** Tanpa `ids` = tandai semua sudah dibaca. */
    markRead: protectedProcedure
      .input(z.object({ ids: z.array(z.string().uuid()).max(50).optional() }))
      .mutation(({ ctx, input }) => svc.markRead(ctx.user.id, input.ids)),
  });
}

@Injectable()
export class NotificationRouter {
  readonly router: ReturnType<typeof createNotificationRouter>;

  constructor(@Inject(NotificationService) svc: NotificationService) {
    this.router = createNotificationRouter(svc);
  }
}
