import { Module } from "@nestjs/common";
import { OrganizationModule } from "../organization/organization.module.js";
import { PartnershipModule } from "../partnership/partnership.module.js";
import { ProposalService } from "./proposal.service.js";

@Module({
  imports: [OrganizationModule, PartnershipModule],
  providers: [ProposalService],
  exports: [ProposalService],
})
export class ProposalModule {}
