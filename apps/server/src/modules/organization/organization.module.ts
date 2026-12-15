import { Module } from "@nestjs/common";
import { MediaModule } from "../media/index.js";
import { DirectoryService } from "./directory.service.js";
import { ImageCleanupService } from "./image-cleanup.service.js";
import { NeedService } from "./need.service.js";
import { OrganizationRouter } from "./organization.router.js";
import { OrganizationService } from "./organization.service.js";
import { ProductService } from "./product.service.js";

/** Pemilik tabel: organizations, products, business_needs. */
@Module({
  imports: [MediaModule],
  providers: [
    ImageCleanupService,
    OrganizationService,
    ProductService,
    NeedService,
    DirectoryService,
    OrganizationRouter,
  ],
  exports: [OrganizationService, ProductService, NeedService, DirectoryService, OrganizationRouter],
})
export class OrganizationModule {}
