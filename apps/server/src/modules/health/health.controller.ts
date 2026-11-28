import { Controller, Get, Inject } from "@nestjs/common";
import { HealthService } from "./health.service.js";

@Controller()
export class HealthController {
  constructor(@Inject(HealthService) private readonly healthService: HealthService) {}

  @Get()
  getRoot() {
    return {
      name: "KONEKSA API",
      status: "running",
      docs: "/api/health",
    };
  }

  @Get("api/health")
  async getHealth() {
    return this.healthService.getStatus();
  }
}
