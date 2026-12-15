import { Inject, Injectable } from "@nestjs/common";
import { TRPCError } from "@trpc/server";
import { env } from "../../config/env.js";
import { protectedProcedure, router } from "../../trpc/trpc.js";
import { MailService } from "./mail.service.js";

/** Outbox email mode dev (MAIL_TRANSPORT=log). Diblokir di produksi dan saat SMTP aktif. */
function createDevMailRouter(svc: MailService) {
  return router({
    outbox: protectedProcedure.query(({ ctx }) => {
      if (env.NODE_ENV === "production" || !svc.isDevOutbox) {
        throw new TRPCError({ code: "NOT_FOUND", message: "Tidak tersedia" });
      }
      // Hanya email milik user login; tautan reset password (tanpa sesi) cukup dari log server.
      return svc.listOutbox(ctx.user.email);
    }),
  });
}

@Injectable()
export class DevMailRouter {
  readonly router: ReturnType<typeof createDevMailRouter>;

  constructor(@Inject(MailService) svc: MailService) {
    this.router = createDevMailRouter(svc);
  }
}
