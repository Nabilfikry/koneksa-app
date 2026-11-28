import { Inject, Injectable } from "@nestjs/common";
import { env } from "../../config/env.js";
import { DbService } from "../../db/db.service.js";

@Injectable()
export class HealthService {
  constructor(@Inject(DbService) private readonly dbService: DbService) {}

  async getStatus() {
    const dbStatus = await this.dbService.checkConnection();
    return {
      status: "ok",
      uptime: process.uptime(),
      timestamp: new Date().toISOString(),
      version: "1.0.0",
      environment: env.NODE_ENV,
      database: {
        connected: dbStatus.connected,
        ...(dbStatus.error ? { error: dbStatus.error } : {}),
      },
    };
  }
}
