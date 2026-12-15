import { Logger } from "@nestjs/common";
import { initTRPC, TRPCError } from "@trpc/server";
import superjson from "superjson";
import { ZodError } from "zod";
import { env } from "../config/env.js";
import type { ActiveOrg } from "../shared/active-org.js";
import { TransitionError } from "../shared/errors.js";
import { assertAuthenticated, assertRole, type Role, type SessionUser } from "../shared/roles.js";

const logger = new Logger("tRPC");

export interface TrpcContext {
  user: SessionUser | null;
  sessionId: string | null;
  headers: Headers;
  /** Memuat organisasi milik user login (lazy, sekali per request). */
  loadOrg: () => Promise<ActiveOrg | null>;
}

const t = initTRPC.context<TrpcContext>().create({
  transformer: superjson,
  errorFormatter({ shape, error }) {
    // Detail database/stack tidak pernah dikirim ke client.
    const isInternal = error.code === "INTERNAL_SERVER_ERROR";
    // Galat validasi: kunci = nama field terakhir (juga untuk input bersarang `data.*`),
    // dan pesan toast berupa kalimat pertama, bukan JSON mentah.
    const zodError =
      error.cause instanceof ZodError
        ? error.cause.issues.reduce<Record<string, string[]>>((acc, issue) => {
            const key = String(issue.path[issue.path.length - 1] ?? "_");
            (acc[key] ??= []).push(issue.message);
            return acc;
          }, {})
        : null;
    const firstIssue = error.cause instanceof ZodError ? error.cause.issues[0]?.message : null;
    return {
      ...shape,
      message: isInternal
        ? "Terjadi kesalahan pada server. Coba lagi."
        : (firstIssue ?? shape.message),
      data: {
        ...shape.data,
        stack: undefined,
        zodError,
      },
    };
  },
});

export const router = t.router;

/** TransitionError dari state machine -> 409 CONFLICT dengan pesan yang jelas. */
const mapDomainErrors = t.middleware(async ({ next }) => {
  const res = await next();
  if (!res.ok && res.error.cause instanceof TransitionError) {
    throw new TRPCError({ code: "CONFLICT", message: res.error.cause.message });
  }
  return res;
});

/** Procedure di atas `TRPC_SLOW_MS` dicatat ke log agar bottleneck terlihat tanpa APM. */
const timing = t.middleware(async ({ path, type, next }) => {
  const start = performance.now();
  const res = await next();
  const ms = performance.now() - start;
  if (ms >= env.TRPC_SLOW_MS && env.NODE_ENV !== "test") {
    logger.warn(`lambat: ${type} ${path} ${ms.toFixed(0)}ms`);
  }
  return res;
});

export const publicProcedure = t.procedure.use(timing).use(mapDomainErrors);

export const protectedProcedure = publicProcedure.use(({ ctx, next }) => {
  assertAuthenticated(ctx.user);
  return next({ ctx: { ...ctx, user: ctx.user } });
});

export function roleProcedure(allowedRoles: readonly Role[]) {
  return protectedProcedure.use(({ ctx, next }) => {
    assertRole(ctx.user, allowedRoles);
    return next({ ctx });
  });
}

/** UMKM/Mitra dengan profil organisasi; `ctx.org` dipakai untuk semua filter kepemilikan. */
export const orgProcedure = roleProcedure(["umkm", "mitra"]).use(async ({ ctx, next }) => {
  const org = await ctx.loadOrg();
  if (!org) {
    throw new TRPCError({
      code: "PRECONDITION_FAILED",
      message: "Lengkapi profil organisasi terlebih dahulu.",
    });
  }
  return next({ ctx: { ...ctx, org } });
});

/** Aksi yang terlihat pihak lain (publikasi, proposal) mensyaratkan email terverifikasi. */
export const verifiedOrgProcedure = orgProcedure.use(({ ctx, next }) => {
  if (!ctx.user.emailVerified) {
    throw new TRPCError({
      code: "FORBIDDEN",
      message: "Verifikasi email Anda terlebih dahulu untuk melakukan aksi ini.",
    });
  }
  return next();
});

export const umkmProcedure = orgProcedure.use(({ ctx, next }) => {
  if (ctx.org.type !== "umkm") {
    throw new TRPCError({ code: "FORBIDDEN", message: "Fitur ini khusus akun UMKM." });
  }
  return next();
});

export const pemdaProcedure = roleProcedure(["pemda", "admin"]);

/** Aktor audit dari konteks; varian `org` dipakai procedure yang bertindak atas nama organisasi. */
export const actorOf = (ctx: { user: SessionUser }) => ({
  userId: ctx.user.id,
  role: ctx.user.role,
  orgId: null,
});

export const orgActorOf = (ctx: { user: SessionUser; org: ActiveOrg }) => ({
  userId: ctx.user.id,
  role: ctx.user.role,
  orgId: ctx.org.id,
});
