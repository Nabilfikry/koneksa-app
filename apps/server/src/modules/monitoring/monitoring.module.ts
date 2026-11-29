import { Module } from "@nestjs/common";
import { OrganizationModule } from "../organization/organization.module.js";
import { PartnershipModule } from "../partnership/partnership.module.js";
import { ProposalModule } from "../proposal/proposal.module.js";
import { MonitoringService } from "./monitoring.service.js";

@Module({
  imports: [OrganizationModule, ProposalModule, PartnershipModule],
  providers: [MonitoringService],
  exports: [MonitoringService],
})
export class MonitoringModule {}
