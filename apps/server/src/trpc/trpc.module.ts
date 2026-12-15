import { Module } from "@nestjs/common";
import { HealthModule } from "../modules/health/index.js";
import { MediaModule } from "../modules/media/index.js";
import { MonitoringModule } from "../modules/monitoring/index.js";
import { OrganizationModule } from "../modules/organization/index.js";
import { PartnershipModule } from "../modules/partnership/index.js";
import { ProposalModule } from "../modules/proposal/index.js";
import { TrpcService } from "./trpc.service.js";

@Module({
  imports: [
    HealthModule,
    MediaModule,
    OrganizationModule,
    ProposalModule,
    PartnershipModule,
    MonitoringModule,
  ],
  providers: [TrpcService],
  exports: [TrpcService],
})
export class TrpcModule {}
