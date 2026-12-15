import { Inject, Injectable } from "@nestjs/common";
import { publicProcedure, router } from "../../trpc/trpc.js";
import { HealthService } from "./health.service.js";

function createHealthRouter(svc: HealthService) {
  return router({
    status: publicProcedure.query(() => svc.getStatus()),
  });
}

@Injectable()
export class HealthRouter {
  readonly router: ReturnType<typeof createHealthRouter>;

  constructor(@Inject(HealthService) svc: HealthService) {
    this.router = createHealthRouter(svc);
  }
}
