import { Module } from "@nestjs/common";
import { OrganizationModule } from "../organization/organization.module.js";
import { PartnershipService } from "./partnership.service.js";

@Module({
  imports: [OrganizationModule],
  providers: [PartnershipService],
  exports: [PartnershipService],
})
export class PartnershipModule {}
