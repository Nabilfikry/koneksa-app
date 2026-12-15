import { Module } from "@nestjs/common";
import { OrganizationModule } from "../organization/index.js";
import { PartnershipModule } from "../partnership/index.js";
import { ProposalModule } from "../proposal/index.js";
import { MonitoringRouter } from "./monitoring.router.js";
import { MonitoringService } from "./monitoring.service.js";

@Module({
  imports: [OrganizationModule, ProposalModule, PartnershipModule],
  providers: [MonitoringService, MonitoringRouter],
  exports: [MonitoringService, MonitoringRouter],
})
export class MonitoringModule {}
