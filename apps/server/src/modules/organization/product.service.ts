import { Inject, Injectable } from "@nestjs/common";
import { TRPCError } from "@trpc/server";
import { and, asc, count, desc, eq, isNotNull, isNull } from "drizzle-orm";
import { DbService } from "../../db/db.service.js";
import { products } from "../../db/schema/organization.js";
import { ImageCleanupService } from "./image-cleanup.service.js";
import type { ProductInput } from "./organization.schema.js";

/** Produk UMKM (FR-05.1, FR-05.2 versi ringan). */
@Injectable()
export class ProductService {
  constructor(
    @Inject(DbService) private readonly dbService: DbService,
    @Inject(ImageCleanupService) private readonly images: ImageCleanupService
  ) {}

  private get db() {
    return this.dbService.db;
  }

  list(orgId: string, status: "active" | "archived" | "all" = "all") {
    const cond =
      status === "active"
        ? and(eq(products.orgId, orgId), isNull(products.archivedAt))
        : status === "archived"
          ? and(eq(products.orgId, orgId), isNotNull(products.archivedAt))
          : eq(products.orgId, orgId);
    return this.db.select().from(products).where(cond).orderBy(desc(products.createdAt));
  }

  async create(orgId: string, input: ProductInput) {
    const [row] = await this.db
      .insert(products)
      .values({ ...input, orgId })
      .returning();
    if (input.imageUrl) await this.images.prune(orgId);
    return row!;
  }

  private async owned(orgId: string, productId: string) {
    const row = await this.db.query.products.findFirst({
      where: and(eq(products.id, productId), eq(products.orgId, orgId)),
    });
    // Bukan milik sendiri -> NOT_FOUND agar keberadaan data tidak bocor.
    if (!row) throw new TRPCError({ code: "NOT_FOUND", message: "Produk tidak ditemukan" });
    return row;
  }

  async update(orgId: string, productId: string, input: ProductInput) {
    const before = await this.owned(orgId, productId);
    const [row] = await this.db
      .update(products)
      .set({ ...input, updatedAt: new Date() })
      .where(and(eq(products.id, productId), eq(products.orgId, orgId)))
      .returning();
    if (before.imageUrl !== row!.imageUrl) await this.images.prune(orgId);
    return row!;
  }

  async setArchived(orgId: string, productId: string, archived: boolean) {
    await this.owned(orgId, productId);
    const [row] = await this.db
      .update(products)
      .set({ archivedAt: archived ? new Date() : null, updatedAt: new Date() })
      .where(and(eq(products.id, productId), eq(products.orgId, orgId)))
      .returning();
    return row!;
  }

  async countActive(orgId: string) {
    const [r] = await this.db
      .select({ n: count() })
      .from(products)
      .where(and(eq(products.orgId, orgId), isNull(products.archivedAt)));
    return Number(r?.n ?? 0);
  }

  /** Ringkasan semua produk (termasuk arsip) untuk peninjauan Pemda. */
  listForReview(orgId: string) {
    return this.db
      .select({
        id: products.id,
        name: products.name,
        priceIdr: products.priceIdr,
        unit: products.unit,
        archivedAt: products.archivedAt,
      })
      .from(products)
      .where(eq(products.orgId, orgId))
      .orderBy(asc(products.name));
  }
}
