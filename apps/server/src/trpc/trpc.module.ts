import { Module } from "@nestjs/common";
import { HealthModule } from "../modules/health/health.module.js";
import { MediaModule } from "../modules/media/media.module.js";
import { MonitoringModule } from "../modules/monitoring/monitoring.module.js";
import { OrganizationModule } from "../modules/organization/organization.module.js";
import { PartnershipModule } from "../modules/partnership/partnership.module.js";
import { ProposalModule } from "../modules/proposal/proposal.module.js";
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
