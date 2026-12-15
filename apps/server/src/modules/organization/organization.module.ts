import { Module } from "@nestjs/common";
import { DirectoryService } from "./directory.service.js";
import { NeedService } from "./need.service.js";
import { OrganizationRouter } from "./organization.router.js";
import { OrganizationService } from "./organization.service.js";
import { ProductService } from "./product.service.js";

/** Pemilik tabel: organizations, products, business_needs. */
@Module({
  providers: [
    OrganizationService,
    ProductService,
    NeedService,
    DirectoryService,
    OrganizationRouter,
  ],
  exports: [OrganizationService, ProductService, NeedService, DirectoryService, OrganizationRouter],
})
export class OrganizationModule {}
