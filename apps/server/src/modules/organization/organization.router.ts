import { TRPCError } from "@trpc/server";
import { z } from "zod";
import type { OrgType } from "../../shared/domain.js";
import {
  orgProcedure,
  protectedProcedure,
  publicProcedure,
  roleProcedure,
  router,
  umkmProcedure,
  verifiedOrgProcedure,
} from "../../trpc/trpc.js";
import {
  directorySearchInput,
  mitraSearchInput,
  needInput,
  orgProfileInput,
  productInput,
} from "./organization.schema.js";
import type { OrganizationService } from "./organization.service.js";

const id = z.string().uuid();

export function createOrganizationRouters(svc: OrganizationService) {
  const organization = router({
    /** Organisasi milik user login (null jika belum onboarding). */
    mine: protectedProcedure.query(async ({ ctx }) => (await ctx.loadOrg()) ?? null),

    upsertProfile: roleProcedure(["umkm", "mitra"])
      .input(orgProfileInput)
      .mutation(({ ctx, input }) =>
        svc.upsertProfile(
          { userId: ctx.user.id, role: ctx.user.role },
          ctx.user.role as OrgType,
          input
        )
      ),

    setPublished: verifiedOrgProcedure
      .input(z.object({ published: z.boolean() }))
      .mutation(({ ctx, input }) =>
        svc.setPublished(
          { userId: ctx.user.id, role: ctx.user.role, orgId: ctx.org.id },
          ctx.org.id,
          input.published
        )
      ),
  });

  const product = router({
    list: umkmProcedure
      .input(z.object({ status: z.enum(["active", "archived", "all"]).default("all") }).optional())
      .query(({ ctx, input }) => svc.listProducts(ctx.org.id, input?.status ?? "all")),
    create: umkmProcedure
      .input(productInput)
      .mutation(({ ctx, input }) => svc.createProduct(ctx.org.id, input)),
    update: umkmProcedure
      .input(z.object({ id, data: productInput }))
      .mutation(({ ctx, input }) => svc.updateProduct(ctx.org.id, input.id, input.data)),
    setArchived: umkmProcedure
      .input(z.object({ id, archived: z.boolean() }))
      .mutation(({ ctx, input }) => svc.setProductArchived(ctx.org.id, input.id, input.archived)),
  });

  const need = router({
    list: umkmProcedure.query(({ ctx }) => svc.listNeeds(ctx.org.id)),
    create: umkmProcedure
      .input(needInput)
      .mutation(({ ctx, input }) => svc.createNeed(ctx.org.id, input)),
    update: umkmProcedure
      .input(z.object({ id, data: needInput }))
      .mutation(({ ctx, input }) => svc.updateNeed(ctx.org.id, input.id, input.data)),
    setStatus: umkmProcedure
      .input(z.object({ id, status: z.enum(["open", "closed"]) }))
      .mutation(({ ctx, input }) => svc.setNeedStatus(ctx.org.id, input.id, input.status)),
  });

  const directory = router({
    search: publicProcedure
      .input(directorySearchInput)
      .query(({ input }) => svc.searchDirectory(input)),
    facets: publicProcedure.query(() => svc.directoryFacets()),
    bySlug: publicProcedure
      .input(z.object({ slug: z.string().min(1).max(80) }))
      .query(({ input }) => svc.publicProfile(input.slug)),
    /** Untuk UMKM memilih Mitra tujuan proposal. */
    mitra: orgProcedure.input(mitraSearchInput).query(({ ctx, input }) => {
      if (ctx.org.type !== "umkm") {
        throw new TRPCError({ code: "FORBIDDEN", message: "Fitur ini khusus akun UMKM." });
      }
      return svc.searchMitra(input);
    }),
  });

  return { organization, product, need, directory };
}
