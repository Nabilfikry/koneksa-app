import { initTRPC } from "@trpc/server";
import superjson from "superjson";
import { ZodError } from "zod";
import { assertAuthenticated, assertRole, type Role, type SessionUser } from "../auth/roles.js";

export interface TrpcContext {
  user: SessionUser | null;
  sessionId: string | null;
  headers: Headers;
}

export const t = initTRPC.context<TrpcContext>().create({
  transformer: superjson,
  errorFormatter({ shape, error }) {
    return {
      ...shape,
      data: {
        ...shape.data,
        zodError: error.cause instanceof ZodError ? error.cause.flatten().fieldErrors : null,
      },
    };
  },
});

export const router = t.router;
export const publicProcedure = t.procedure;

export const protectedProcedure = t.procedure.use(({ ctx, next }) => {
  assertAuthenticated(ctx.user);
  return next({
    ctx: {
      ...ctx,
      user: ctx.user,
    },
  });
});

export function roleProcedure(allowedRoles: readonly Role[]) {
  return protectedProcedure.use(({ ctx, next }) => {
    assertRole(ctx.user, allowedRoles);
    return next({ ctx });
  });
}
