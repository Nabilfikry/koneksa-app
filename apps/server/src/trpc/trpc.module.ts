import { Module } from "@nestjs/common";
import { HealthModule } from "../modules/health/health.module.js";
import { PingModule } from "../modules/ping/ping.module.js";
import { TrpcService } from "./trpc.service.js";

@Module({
  imports: [HealthModule, PingModule],
  providers: [TrpcService],
  exports: [TrpcService],
})
export class TrpcModule {}
