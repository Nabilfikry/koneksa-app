import { Inject, Injectable } from "@nestjs/common";
import { TRPCError } from "@trpc/server";
import {
  and,
  arrayContains,
  asc,
  count,
  desc,
  eq,
  exists,
  ilike,
  inArray,
  isNotNull,
  isNull,
  or,
  sql,
  type SQL,
} from "drizzle-orm";
import { DbService } from "../../db/db.service.js";
import { businessNeeds, organizations, products } from "../../db/schema/organization.js";
import type { CollabType, OrgType } from "../../shared/domain.js";
import { AccountService } from "../account/index.js";
import type { DirectorySearchInput, MitraSearchInput } from "./organization.schema.js";

/**
 * Kolom publik eksplisit (keamanan #4): kolom baru tidak ikut bocor ke direktori.
 * Kontak telepon dan alamat lengkap tidak termasuk data publik.
 */
const publicOrgColumns = {
  id: organizations.id,
  type: organizations.type,
  name: organizations.name,
  slug: organizations.slug,
  category: organizations.category,
  city: organizations.city,
  description: organizations.description,
  logoUrl: organizations.logoUrl,
  partnerKind: organizations.partnerKind,
  supportTypes: organizations.supportTypes,
  supportOffered: organizations.supportOffered,
  productionCapacity: organizations.productionCapacity,
  foundedYear: organizations.foundedYear,
  verifiedAt: organizations.verifiedAt,
};

/** Direktori publik & profil antar pihak (FR-10, FR-11, FR-23.2). Hanya membaca. */
@Injectable()
export class DirectoryService {
  constructor(
    @Inject(DbService) private readonly dbService: DbService,
    @Inject(AccountService) private readonly accounts: AccountService
  ) {}

  private get db() {
    return this.dbService.db;
  }

  /** Hanya organisasi yang terlihat publik: published + akun pemilik aktif & tidak terhapus. */
  private visibleCondition(type: OrgType): SQL {
    return and(
      eq(organizations.type, type),
      eq(organizations.status, "published"),
      this.accounts.isActive(organizations.ownerUserId)
    )!;
  }

  async search(input: DirectorySearchInput) {
    const conds: SQL[] = [this.visibleCondition("umkm")];
    if (input.q) {
      const like = `%${input.q}%`;
      conds.push(or(ilike(organizations.name, like), ilike(organizations.description, like))!);
    }
    if (input.category) conds.push(eq(organizations.category, input.category));
    if (input.city) conds.push(eq(organizations.city, input.city));
    if (input.verifiedOnly) conds.push(isNotNull(organizations.verifiedAt));
    if (input.needType) {
      conds.push(
        exists(
          this.db
            .select({ one: sql`1` })
            .from(businessNeeds)
            .where(
              and(
                eq(businessNeeds.orgId, organizations.id),
                eq(businessNeeds.type, input.needType),
                eq(businessNeeds.status, "open")
              )
            )
        )
      );
    }
    const where = and(...conds);
    const [{ total }] = (await this.db
      .select({ total: count() })
      .from(organizations)
      .where(where)) as [{ total: number }];
    const rows = await this.db
      .select(publicOrgColumns)
      .from(organizations)
      .where(where)
      .orderBy(sql`${organizations.verifiedAt} is null`, asc(organizations.name))
      .limit(input.pageSize)
      .offset((input.page - 1) * input.pageSize);

    const ids = rows.map((r) => r.id);
    const needs = ids.length
      ? await this.db
          .select({ orgId: businessNeeds.orgId, type: businessNeeds.type })
          .from(businessNeeds)
          .where(and(inArray(businessNeeds.orgId, ids), eq(businessNeeds.status, "open")))
      : [];
    const productCounts = ids.length
      ? await this.db
          .select({ orgId: products.orgId, n: count() })
          .from(products)
          .where(and(inArray(products.orgId, ids), isNull(products.archivedAt)))
          .groupBy(products.orgId)
      : [];
    // Foto sampul kartu: gambar produk aktif pertama milik UMKM (bila ada).
    const productImages = ids.length
      ? await this.db
          .select({ orgId: products.orgId, imageUrl: products.imageUrl })
          .from(products)
          .where(
            and(
              inArray(products.orgId, ids),
              isNull(products.archivedAt),
              isNotNull(products.imageUrl)
            )
          )
          .orderBy(asc(products.name))
      : [];
    const needMap = new Map<string, CollabType[]>();
    for (const n of needs) {
      const list = needMap.get(n.orgId) ?? [];
      if (!list.includes(n.type)) list.push(n.type);
      needMap.set(n.orgId, list);
    }
    const pcMap = new Map(productCounts.map((p) => [p.orgId, Number(p.n)]));
    const coverMap = new Map<string, string>();
    for (const p of productImages) {
      if (p.imageUrl && !coverMap.has(p.orgId)) coverMap.set(p.orgId, p.imageUrl);
    }

    return {
      total: Number(total),
      page: input.page,
      pageSize: input.pageSize,
      items: rows.map((r) => ({
        ...r,
        openNeedTypes: needMap.get(r.id) ?? [],
        productCount: pcMap.get(r.id) ?? 0,
        coverUrl: coverMap.get(r.id) ?? null,
      })),
    };
  }

  async facets() {
    const visible = this.visibleCondition("umkm");
    const [categories, cities] = await Promise.all([
      this.db
        .select({ value: organizations.category, n: count() })
        .from(organizations)
        .where(visible)
        .groupBy(organizations.category)
        .orderBy(asc(organizations.category)),
      this.db
        .select({ value: organizations.city, n: count() })
        .from(organizations)
        .where(visible)
        .groupBy(organizations.city)
        .orderBy(asc(organizations.city)),
    ]);
    return {
      categories: categories.map((c) => ({ value: c.value, count: Number(c.n) })),
      cities: cities.map((c) => ({ value: c.value, count: Number(c.n) })),
    };
  }

  /** FR-11.1: detail publik. Tidak memuat kontak, alamat lengkap, proposal, atau transaksi. */
  async publicProfile(slug: string) {
    const [org] = await this.db
      .select(publicOrgColumns)
      .from(organizations)
      .where(and(eq(organizations.slug, slug), this.visibleCondition("umkm")));
    if (!org) throw new TRPCError({ code: "NOT_FOUND", message: "Profil UMKM tidak ditemukan" });
    return { ...org, ...(await this.catalog(org.id)) };
  }

  /**
   * Profil pihak lawan dalam proposal/kemitraan. Kedua pihak sudah saling terhubung, jadi
   * tidak dibatasi status publikasi; tetap hanya kolom publik (tanpa kontak & alamat).
   */
  async counterpartProfile(orgId: string) {
    const [org] = await this.db
      .select(publicOrgColumns)
      .from(organizations)
      .where(eq(organizations.id, orgId));
    if (!org) return null;
    const catalog = org.type === "umkm" ? await this.catalog(org.id) : { products: [], needs: [] };
    return { ...org, ...catalog };
  }

  /** Produk aktif & kebutuhan terbuka sebuah UMKM (data publik). */
  private async catalog(orgId: string) {
    const [productRows, needRows] = await Promise.all([
      this.db
        .select({
          id: products.id,
          name: products.name,
          priceIdr: products.priceIdr,
          unit: products.unit,
          description: products.description,
          imageUrl: products.imageUrl,
          minOrderQty: products.minOrderQty,
          wholesalePriceIdr: products.wholesalePriceIdr,
          netContent: products.netContent,
          shelfLife: products.shelfLife,
          leadTimeDays: products.leadTimeDays,
        })
        .from(products)
        .where(and(eq(products.orgId, orgId), isNull(products.archivedAt)))
        .orderBy(asc(products.name)),
      this.db
        .select({
          id: businessNeeds.id,
          type: businessNeeds.type,
          title: businessNeeds.title,
          description: businessNeeds.description,
          volume: businessNeeds.volume,
          region: businessNeeds.region,
          budget: businessNeeds.budget,
          deadline: businessNeeds.deadline,
          createdAt: businessNeeds.createdAt,
        })
        .from(businessNeeds)
        .where(and(eq(businessNeeds.orgId, orgId), eq(businessNeeds.status, "open")))
        .orderBy(desc(businessNeeds.createdAt)),
    ]);
    return { products: productRows, needs: needRows };
  }

  /** Daftar Mitra terpublikasi untuk UMKM yang ingin mengirim proposal (FR-12.1, FR-16.2). */
  async searchMitra(input: MitraSearchInput) {
    const conds: SQL[] = [this.visibleCondition("mitra")];
    if (input.q) conds.push(ilike(organizations.name, `%${input.q}%`));
    if (input.supportType)
      conds.push(arrayContains(organizations.supportTypes, [input.supportType]));
    if (input.partnerKind) conds.push(eq(organizations.partnerKind, input.partnerKind));
    return (
      this.db
        .select(publicOrgColumns)
        .from(organizations)
        .where(and(...conds))
        // Mitra terverifikasi Pemda tampil lebih dulu, sama seperti direktori UMKM.
        .orderBy(sql`${organizations.verifiedAt} is null`, asc(organizations.name))
    );
  }

  /** Dipakai proposal: tujuan harus organisasi terpublikasi dengan tipe berlawanan. */
  async findVisibleCounterpart(orgId: string, type: OrgType) {
    const [row] = await this.db
      .select({ id: organizations.id, type: organizations.type, name: organizations.name })
      .from(organizations)
      .where(and(eq(organizations.id, orgId), this.visibleCondition(type)));
    return row ?? null;
  }

  /** Jumlah organisasi yang tampil publik (statistik landing). */
  async publicCounts() {
    const [u, m] = await Promise.all([
      this.db.select({ n: count() }).from(organizations).where(this.visibleCondition("umkm")),
      this.db.select({ n: count() }).from(organizations).where(this.visibleCondition("mitra")),
    ]);
    return { umkm: Number(u[0]?.n ?? 0), mitra: Number(m[0]?.n ?? 0) };
  }
}
