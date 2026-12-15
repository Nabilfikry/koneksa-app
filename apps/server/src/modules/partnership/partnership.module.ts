import { Module } from "@nestjs/common";
import { OrganizationModule } from "../organization/index.js";
import { PartnershipQueryService } from "./partnership-query.service.js";
import { PartnershipRouter } from "./partnership.router.js";
import { PartnershipService } from "./partnership.service.js";

@Module({
  imports: [OrganizationModule],
  providers: [PartnershipService, PartnershipQueryService, PartnershipRouter],
  exports: [PartnershipService, PartnershipQueryService, PartnershipRouter],
})
export class PartnershipModule {}
