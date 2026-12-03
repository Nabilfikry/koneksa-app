import { z } from "zod";
import type { AuthService } from "../../auth/auth.service.js";
import { ACCOUNT_STAGES, ORG_TYPES } from "../../shared/domain.js";
import { pemdaProcedure, publicProcedure, roleProcedure, router } from "../../trpc/trpc.js";
import type { OrganizationService } from "../organization/organization.service.js";
import { monitoringListInput } from "../partnership/partnership.schema.js";
import type { PartnershipService } from "../partnership/partnership.service.js";
import type { MonitoringService } from "./monitoring.service.js";

const actorOf = (ctx: { user: { id: string; role: string } }) => ({
  userId: ctx.user.id,
  role: ctx.user.role,
  orgId: null,
});

export function createMonitoringRouter(deps: {
  monitoring: MonitoringService;
  partnerships: PartnershipService;
  orgs: OrganizationService;
  auth: AuthService;
}) {
  const { monitoring: svc, partnerships, orgs, auth } = deps;
  return router({
    publicStats: publicProcedure.query(() => svc.publicStats()),
    summary: pemdaProcedure.query(() => svc.summary()),
    /** FR-29.1: read-only; detail lewat partnership.get. */
    partnerships: pemdaProcedure
      .input(monitoringListInput)
      .query(({ input }) => partnerships.monitoringList(input)),

    /** Semua akun UMKM/Mitra sejak registrasi (sebelum onboarding sekalipun). */
    accounts: pemdaProcedure
      .input(
        z
          .object({
            role: z.enum(ORG_TYPES).optional(),
            stage: z.enum(ACCOUNT_STAGES).optional(),
            q: z.string().trim().max(80).optional(),
          })
          .optional()
      )
      .query(({ input }) => svc.accounts(input ?? {})),

    account: pemdaProcedure
      .input(z.object({ userId: z.string().min(1).max(64) }))
      .query(({ input }) => svc.account(input.userId)),

    /** F21: verifikasi administratif (Pemda & Admin). */
    setVerified: pemdaProcedure
      .input(
        z.object({
          orgId: z.string().uuid(),
          verified: z.boolean(),
          note: z.string().trim().max(500).optional(),
        })
      )
      .mutation(async ({ ctx, input }) => {
        const res = await orgs.setVerified(
          actorOf(ctx),
          input.orgId,
          input.verified,
          input.note || undefined
        );
        svc.invalidate();
        return res;
      }),

    /** Pengingat ke kedua pihak kemitraan; tidak mengubah status kemitraan. */
    remind: pemdaProcedure
      .input(
        z.object({
          partnershipId: z.string().uuid(),
          message: z.string().trim().min(5, "Pesan minimal 5 karakter").max(500),
        })
      )
      .mutation(({ ctx, input }) =>
        partnerships.sendReminder(actorOf(ctx), input.partnershipId, input.message)
      ),

    /** Khusus Admin: menonaktifkan/mengaktifkan akun UMKM atau Mitra. */
    setAccountStatus: roleProcedure(["admin"])
      .input(
        z.object({ userId: z.string().min(1).max(64), status: z.enum(["enabled", "disabled"]) })
      )
      .mutation(async ({ ctx, input }) => {
        const res = await auth.setAccountStatus(actorOf(ctx), input.userId, input.status);
        svc.invalidate();
        return res;
      }),
  });
}
