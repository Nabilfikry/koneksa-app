import { Module } from "@nestjs/common";
import { OrganizationModule } from "../organization/index.js";
import { PartnershipModule } from "../partnership/index.js";
import { ProposalRouter } from "./proposal.router.js";
import { ProposalService } from "./proposal.service.js";

@Module({
  imports: [OrganizationModule, PartnershipModule],
  providers: [ProposalService, ProposalRouter],
  exports: [ProposalService, ProposalRouter],
})
export class ProposalModule {}
