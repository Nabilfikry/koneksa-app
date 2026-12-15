import { Inject, Injectable } from "@nestjs/common";
import {
  actorOf,
  pemdaProcedure,
  publicProcedure,
  roleProcedure,
  router,
} from "../../trpc/trpc.js";
import {
  accountInput,
  accountListInput,
  accountStatusInput,
  partnershipListInput,
  remindInput,
  verifyInput,
} from "./monitoring.schema.js";
import { MonitoringService } from "./monitoring.service.js";

function createMonitoringRouter(svc: MonitoringService) {
  return router({
    publicStats: publicProcedure.query(() => svc.publicStats()),
    summary: pemdaProcedure.query(() => svc.summary()),
    /** FR-29.1: read-only; detail lewat partnership.get. */
    partnerships: pemdaProcedure
      .input(partnershipListInput)
      .query(({ input }) => svc.partnershipList(input)),

    /** Semua akun UMKM/Mitra sejak registrasi (sebelum onboarding sekalipun). */
    accounts: pemdaProcedure
      .input(accountListInput.optional())
      .query(({ input }) => svc.accountList(input ?? {})),

    account: pemdaProcedure
      .input(accountInput)
      .query(({ input }) => svc.accountDetail(input.userId)),

    /** F21: verifikasi administratif (Pemda & Admin). */
    setVerified: pemdaProcedure
      .input(verifyInput)
      .mutation(({ ctx, input }) => svc.setVerified(actorOf(ctx), input)),

    /** Pengingat ke kedua pihak kemitraan; tidak mengubah status kemitraan. */
    remind: pemdaProcedure
      .input(remindInput)
      .mutation(({ ctx, input }) => svc.remind(actorOf(ctx), input.partnershipId, input.message)),

    /** Khusus Admin: menonaktifkan/mengaktifkan akun UMKM atau Mitra. */
    setAccountStatus: roleProcedure(["admin"])
      .input(accountStatusInput)
      .mutation(({ ctx, input }) => svc.setAccountStatus(actorOf(ctx), input.userId, input.status)),
  });
}

@Injectable()
export class MonitoringRouter {
  readonly router: ReturnType<typeof createMonitoringRouter>;

  constructor(@Inject(MonitoringService) svc: MonitoringService) {
    this.router = createMonitoringRouter(svc);
  }
}
