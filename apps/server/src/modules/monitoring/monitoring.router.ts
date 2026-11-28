import { pemdaProcedure, publicProcedure, router } from "../../trpc/trpc.js";
import { monitoringListInput } from "../partnership/partnership.schema.js";
import type { PartnershipService } from "../partnership/partnership.service.js";
import type { MonitoringService } from "./monitoring.service.js";

export function createMonitoringRouter(svc: MonitoringService, partnerships: PartnershipService) {
  return router({
    publicStats: publicProcedure.query(() => svc.publicStats()),
    summary: pemdaProcedure.query(() => svc.summary()),
    /** FR-29.1: read-only; detail lewat partnership.get. */
    partnerships: pemdaProcedure
      .input(monitoringListInput)
      .query(({ input }) => partnerships.monitoringList(input)),
  });
}
