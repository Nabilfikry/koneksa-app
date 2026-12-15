import { Injectable } from "@nestjs/common";
import { protectedProcedure, router } from "../../trpc/trpc.js";

function createAuthRouter() {
  return router({
    /** Profil sesi + ringkasan organisasi milik pemanggil. */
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
  });
}

@Injectable()
export class AuthRouter {
  readonly router = createAuthRouter();
}
