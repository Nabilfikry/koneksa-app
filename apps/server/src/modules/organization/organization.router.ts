import { Inject, Injectable } from "@nestjs/common";
import { z } from "zod";
import type { OrgType } from "../../shared/domain.js";
import { uuid } from "../../shared/validation.js";
import {
  actorOf,
  orgActorOf,
  protectedProcedure,
  publicProcedure,
  roleProcedure,
  router,
  umkmProcedure,
  verifiedOrgProcedure,
} from "../../trpc/trpc.js";
import { DirectoryService } from "./directory.service.js";
import { NeedService } from "./need.service.js";
import {
  directorySearchInput,
  mitraSearchInput,
  needInput,
  orgProfileInput,
  productInput,
} from "./organization.schema.js";
import { OrganizationService } from "./organization.service.js";
import { ProductService } from "./product.service.js";

interface Services {
  orgs: OrganizationService;
  products: ProductService;
  needs: NeedService;
  directory: DirectoryService;
}

function createOrganizationRouters({ orgs, products, needs, directory }: Services) {
  const organization = router({
    /** Organisasi milik user login (null jika belum onboarding). */
    mine: protectedProcedure.query(
      async ({ ctx }) => (await orgs.findByOwner(ctx.user.id)) ?? null
    ),

    upsertProfile: roleProcedure(["umkm", "mitra"])
      .input(orgProfileInput)
      .mutation(({ ctx, input }) =>
        orgs.upsertProfile(actorOf(ctx), ctx.user.role as OrgType, input)
      ),

    setPublished: verifiedOrgProcedure
      .input(z.object({ published: z.boolean() }))
      .mutation(({ ctx, input }) =>
        orgs.setPublished(orgActorOf(ctx), ctx.org.id, input.published)
      ),
  });

  const product = router({
    list: umkmProcedure
      .input(z.object({ status: z.enum(["active", "archived", "all"]).default("all") }).optional())
      .query(({ ctx, input }) => products.list(ctx.org.id, input?.status ?? "all")),
    create: umkmProcedure
      .input(productInput)
      .mutation(({ ctx, input }) => products.create(ctx.org.id, input)),
    update: umkmProcedure
      .input(z.object({ id: uuid, data: productInput }))
      .mutation(({ ctx, input }) => products.update(ctx.org.id, input.id, input.data)),
    setArchived: umkmProcedure
      .input(z.object({ id: uuid, archived: z.boolean() }))
      .mutation(({ ctx, input }) => products.setArchived(ctx.org.id, input.id, input.archived)),
  });

  const need = router({
    list: umkmProcedure.query(({ ctx }) => needs.list(ctx.org.id)),
    create: umkmProcedure
      .input(needInput)
      .mutation(({ ctx, input }) => needs.create(ctx.org.id, input)),
    update: umkmProcedure
      .input(z.object({ id: uuid, data: needInput }))
      .mutation(({ ctx, input }) => needs.update(ctx.org.id, input.id, input.data)),
    setStatus: umkmProcedure
      .input(z.object({ id: uuid, status: z.enum(["open", "closed"]) }))
      .mutation(({ ctx, input }) => needs.setStatus(ctx.org.id, input.id, input.status)),
  });

  const directoryRouter = router({
    search: publicProcedure
      .input(directorySearchInput)
      .query(({ input }) => directory.search(input)),
    facets: publicProcedure.query(() => directory.facets()),
    bySlug: publicProcedure
      .input(z.object({ slug: z.string().min(1).max(80) }))
      .query(({ input }) => directory.publicProfile(input.slug)),
    /** Untuk UMKM memilih Mitra tujuan proposal. */
    mitra: umkmProcedure.input(mitraSearchInput).query(({ input }) => directory.searchMitra(input)),
  });

  return { organization, product, need, directory: directoryRouter };
}

/** Empat namespace tRPC milik modul ini: organization, product, need, directory. */
@Injectable()
export class OrganizationRouter {
  readonly routers: ReturnType<typeof createOrganizationRouters>;

  constructor(
    @Inject(OrganizationService) orgs: OrganizationService,
    @Inject(ProductService) products: ProductService,
    @Inject(NeedService) needs: NeedService,
    @Inject(DirectoryService) directory: DirectoryService
  ) {
    this.routers = createOrganizationRouters({ orgs, products, needs, directory });
  }
}
