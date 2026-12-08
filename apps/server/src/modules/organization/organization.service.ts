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
  gte,
  ilike,
  inArray,
  isNotNull,
  isNull,
  or,
  sql,
  type SQL,
} from "drizzle-orm";
import { DbService, type DbExecutor } from "../../db/db.service.js";
import { businessNeeds, organizations, products, users } from "../../db/schema/index.js";
import type { AccountStage, CollabType, OrgType } from "../../shared/domain.js";
import { AuditService, type AuditActor } from "../audit/audit.service.js";
import { NotificationService } from "../notification/notification.service.js";
import type {
  DirectorySearchInput,
  OrgProfileInput,
  needInput,
  productInput,
} from "./organization.schema.js";
import type { z } from "zod";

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

function slugify(input: string): string {
  return input
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 60);
}

const ORG_LABEL: Record<OrgType, string> = { umkm: "UMKM", mitra: "Mitra Industri" };

/** Pemilik tabel: organizations, products, business_needs. */
@Injectable()
export class OrganizationService {
  constructor(
    @Inject(DbService) private readonly dbService: DbService,
    @Inject(AuditService) private readonly audit: AuditService,
    @Inject(NotificationService) private readonly notifications: NotificationService
  ) {}

  private get db() {
    return this.dbService.db;
  }

  /** Hanya organisasi yang terlihat publik: published + akun pemilik aktif & tidak terhapus. */
  private visibleCondition(type: OrgType): SQL {
    return and(
      eq(organizations.type, type),
      eq(organizations.status, "published"),
      exists(
        this.db
          .select({ one: sql`1` })
          .from(users)
          .where(
            and(
              eq(users.id, organizations.ownerUserId),
              eq(users.accountStatus, "enabled"),
              isNull(users.deletedAt)
            )
          )
      )
    )!;
  }

  // ---------- Profil (FR-04.1, FR-16.1) ----------

  findByOwner(userId: string) {
    return this.db.query.organizations.findFirst({
      where: eq(organizations.ownerUserId, userId),
    });
  }

  async getById(id: string) {
    return this.db.query.organizations.findFirst({ where: eq(organizations.id, id) });
  }

  /** Ringkasan beberapa organisasi untuk modul lain (proposal, kemitraan). */
  async summaries(ids: string[]) {
    if (ids.length === 0) return new Map<string, OrgSummary>();
    const rows = await this.db
      .select({
        id: organizations.id,
        type: organizations.type,
        name: organizations.name,
        slug: organizations.slug,
        category: organizations.category,
        city: organizations.city,
        logoUrl: organizations.logoUrl,
        status: organizations.status,
        verifiedAt: organizations.verifiedAt,
      })
      .from(organizations)
      .where(inArray(organizations.id, ids));
    return new Map(rows.map((r) => [r.id, r]));
  }

  private async uniqueSlug(name: string, exceptId?: string) {
    const base = slugify(name) || "organisasi";
    for (let i = 0; i < 50; i++) {
      const candidate = i === 0 ? base : `${base}-${i + 1}`;
      const hit = await this.db.query.organizations.findFirst({
        where: eq(organizations.slug, candidate),
        columns: { id: true },
      });
      if (!hit || hit.id === exceptId) return candidate;
    }
    return `${base}-${crypto.randomUUID().slice(0, 6)}`;
  }

  async upsertProfile(actor: AuditActor, type: OrgType, input: OrgProfileInput) {
    const existing = await this.findByOwner(actor.userId);
    const values = {
      name: input.name,
      category: input.category,
      city: input.city,
      address: input.address,
      description: input.description,
      contactPhone: input.contactPhone,
      logoUrl: input.logoUrl,
      productionCapacity: type === "umkm" ? input.productionCapacity : null,
      foundedYear: type === "umkm" ? (input.foundedYear ?? null) : null,
      partnerKind: type === "mitra" ? (input.partnerKind ?? null) : null,
      supportTypes: type === "mitra" ? input.supportTypes : [],
      supportOffered: type === "mitra" ? input.supportOffered : null,
    };
    if (type === "mitra" && !values.partnerKind) {
      throw new TRPCError({ code: "BAD_REQUEST", message: "Pilih jenis organisasi Mitra." });
    }

    return this.db.transaction(async (tx) => {
      if (existing) {
        const slug =
          existing.name === input.name
            ? existing.slug
            : await this.uniqueSlug(input.name, existing.id);
        const [row] = await tx
          .update(organizations)
          .set({ ...values, slug, updatedAt: new Date() })
          .where(eq(organizations.id, existing.id))
          .returning();
        await this.audit.record(
          tx,
          { ...actor, orgId: row!.id },
          {
            module: "organization",
            action: "organization.update",
            entity: "organization",
            entityId: row!.id,
          }
        );
        return row!;
      }
      const [row] = await tx
        .insert(organizations)
        .values({
          ...values,
          ownerUserId: actor.userId,
          type,
          slug: await this.uniqueSlug(input.name),
        })
        .returning();
      await this.audit.record(
        tx,
        { ...actor, orgId: row!.id },
        {
          module: "organization",
          action: "organization.create",
          entity: "organization",
          entityId: row!.id,
        }
      );
      await this.notifications.toStaff(tx, {
        kind: "org_onboarded",
        title: `${ORG_LABEL[type]} melengkapi profil: ${row!.name}`,
        body: `${row!.category} · ${row!.city}. Profil masih draf sampai dipublikasikan pemilik.`,
        link: `/pemda/pelaku-usaha/${actor.userId}`,
      });
      return row!;
    });
  }

  /** FR-04.2: publikasi diatur pemilik; draft tidak muncul di direktori. */
  async setPublished(actor: AuditActor, orgId: string, published: boolean) {
    const org = await this.getById(orgId);
    if (!org) throw new TRPCError({ code: "NOT_FOUND", message: "Organisasi tidak ditemukan" });
    if (published) {
      const missing: string[] = [];
      if (org.description.length < 20) missing.push("deskripsi");
      if (org.type === "umkm") {
        const [{ n }] = (await this.db
          .select({ n: count() })
          .from(products)
          .where(and(eq(products.orgId, orgId), isNull(products.archivedAt)))) as [{ n: number }];
        if (n === 0) missing.push("minimal satu produk aktif");
      }
      if (missing.length) {
        throw new TRPCError({
          code: "PRECONDITION_FAILED",
          message: `Profil belum lengkap: ${missing.join(", ")}.`,
        });
      }
    }
    return this.db.transaction(async (tx) => {
      const [row] = await tx
        .update(organizations)
        .set({ status: published ? "published" : "draft", updatedAt: new Date() })
        .where(eq(organizations.id, orgId))
        .returning({ id: organizations.id, status: organizations.status });
      await this.audit.record(tx, actor, {
        module: "organization",
        action: published ? "organization.publish" : "organization.unpublish",
        entity: "organization",
        entityId: orgId,
      });
      if (published && org.status !== "published") {
        await this.notifications.toStaff(tx, {
          kind: "org_published",
          title: `${ORG_LABEL[org.type]} terpublikasi: ${org.name}`,
          body: org.verifiedAt
            ? "Profil kini tampil di direktori."
            : "Profil kini tampil di direktori dan siap diverifikasi administratif.",
          link: `/pemda/pelaku-usaha/${org.ownerUserId}`,
        });
      }
      return row!;
    });
  }

  /**
   * F21: verifikasi administratif oleh Pemda/Admin (BR-12: bukan sertifikasi legal).
   * Mengisi/mengosongkan `verified_at`, dicatat di audit, dan diberitahukan ke pemilik.
   */
  async setVerified(actor: AuditActor, orgId: string, verified: boolean, note?: string) {
    return this.db.transaction(async (tx) => {
      const [org] = await tx
        .select()
        .from(organizations)
        .where(eq(organizations.id, orgId))
        .for("update");
      if (!org) throw new TRPCError({ code: "NOT_FOUND", message: "Organisasi tidak ditemukan" });
      if (verified === Boolean(org.verifiedAt)) {
        throw new TRPCError({
          code: "CONFLICT",
          message: verified ? "Organisasi sudah terverifikasi." : "Organisasi belum terverifikasi.",
        });
      }
      if (verified && org.status !== "published") {
        throw new TRPCError({
          code: "PRECONDITION_FAILED",
          message: "Hanya profil yang sudah dipublikasikan yang dapat diverifikasi.",
        });
      }
      const now = new Date();
      const [row] = await tx
        .update(organizations)
        .set({ verifiedAt: verified ? now : null, updatedAt: now })
        .where(eq(organizations.id, orgId))
        .returning({ id: organizations.id, verifiedAt: organizations.verifiedAt });
      await this.audit.record(tx, actor, {
        module: "organization",
        action: verified ? "organization.verify" : "organization.unverify",
        entity: "organization",
        entityId: orgId,
        meta: note ? { reason: note } : {},
      });
      await this.notifications.toUsers(tx, [org.ownerUserId], {
        kind: verified ? "org_verified" : "org_unverified",
        title: verified
          ? "Profil Anda terverifikasi Pemda"
          : "Status verifikasi profil Anda dicabut",
        body:
          note ??
          (verified
            ? "Badge terverifikasi kini tampil di direktori dan profil publik."
            : "Hubungi Pemda untuk informasi lebih lanjut."),
        link: "/app/profil",
      });
      return row!;
    });
  }

  /** Pemilik akun tiap organisasi, untuk penerima notifikasi modul lain. */
  async ownerIds(orgIds: string[]) {
    if (orgIds.length === 0) return new Map<string, string>();
    const rows = await this.db
      .select({ id: organizations.id, owner: organizations.ownerUserId })
      .from(organizations)
      .where(inArray(organizations.id, orgIds));
    return new Map(rows.map((r) => [r.id, r.owner]));
  }

  // ---------- Monitoring pelaku usaha (Pemda) ----------

  private stageExpr() {
    return sql<AccountStage>`case
      when ${organizations.id} is null then 'registered'
      when ${organizations.verifiedAt} is not null then 'verified'
      when ${organizations.status} = 'published' then 'published'
      else 'onboarded' end`;
  }

  /**
   * Semua akun UMKM/Mitra, termasuk yang baru mendaftar dan belum onboarding, sehingga
   * Pemda melihat pelaku usaha sejak detik pertama registrasi.
   */
  async accountsForMonitoring(input: { role?: OrgType; stage?: AccountStage; q?: string }) {
    const stage = this.stageExpr();
    const conds: SQL[] = [inArray(users.role, ["umkm", "mitra"]), isNull(users.deletedAt)];
    if (input.role) conds.push(eq(users.role, input.role));
    if (input.q) {
      const like = `%${input.q}%`;
      conds.push(
        or(ilike(users.name, like), ilike(users.email, like), ilike(organizations.name, like))!
      );
    }
    const base = and(...conds);
    const [rows, stageCounts] = await Promise.all([
      this.db
        .select({
          userId: users.id,
          name: users.name,
          email: users.email,
          role: users.role,
          emailVerified: users.emailVerified,
          accountStatus: users.accountStatus,
          registeredAt: users.createdAt,
          stage,
          org: {
            id: organizations.id,
            name: organizations.name,
            slug: organizations.slug,
            category: organizations.category,
            city: organizations.city,
            logoUrl: organizations.logoUrl,
            status: organizations.status,
            verifiedAt: organizations.verifiedAt,
          },
        })
        .from(users)
        .leftJoin(organizations, eq(organizations.ownerUserId, users.id))
        .where(input.stage ? and(base, sql`${stage} = ${input.stage}`) : base)
        .orderBy(desc(users.createdAt))
        .limit(300),
      this.db
        .select({ stage, n: count() })
        .from(users)
        .leftJoin(organizations, eq(organizations.ownerUserId, users.id))
        .where(base)
        .groupBy(sql`1`),
    ]);
    return {
      items: rows.map((r) => ({ ...r, org: r.org?.id ? r.org : null })),
      stages: Object.fromEntries(stageCounts.map((s) => [s.stage, Number(s.n)])) as Partial<
        Record<AccountStage, number>
      >,
    };
  }

  /** Detail satu akun pelaku usaha untuk Pemda (termasuk kontak, untuk pembinaan). */
  async accountDetail(userId: string) {
    const [row] = await this.db
      .select({
        userId: users.id,
        name: users.name,
        email: users.email,
        phone: users.phone,
        role: users.role,
        emailVerified: users.emailVerified,
        accountStatus: users.accountStatus,
        registeredAt: users.createdAt,
        stage: this.stageExpr(),
      })
      .from(users)
      .leftJoin(organizations, eq(organizations.ownerUserId, users.id))
      .where(
        and(eq(users.id, userId), inArray(users.role, ["umkm", "mitra"]), isNull(users.deletedAt))
      );
    if (!row) throw new TRPCError({ code: "NOT_FOUND", message: "Akun tidak ditemukan" });
    const org = (await this.findByOwner(userId)) ?? null;
    if (!org) return { ...row, org: null, products: [], needs: [] };
    const [productRows, needRows] = await Promise.all([
      this.db
        .select({
          id: products.id,
          name: products.name,
          priceIdr: products.priceIdr,
          unit: products.unit,
          archivedAt: products.archivedAt,
        })
        .from(products)
        .where(eq(products.orgId, org.id))
        .orderBy(asc(products.name)),
      this.listNeeds(org.id),
    ]);
    return { ...row, org, products: productRows, needs: needRows };
  }

  /** Corong pendaftaran untuk dashboard Pemda. */
  async accountFunnel() {
    const weekAgo = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000);
    const base = and(inArray(users.role, ["umkm", "mitra"]), isNull(users.deletedAt));
    const [byStage, newWeek, latest] = await Promise.all([
      this.db
        .select({ role: users.role, stage: this.stageExpr(), n: count() })
        .from(users)
        .leftJoin(organizations, eq(organizations.ownerUserId, users.id))
        .where(base)
        .groupBy(sql`1`, sql`2`),
      this.db
        .select({ n: count() })
        .from(users)
        .where(and(base, gte(users.createdAt, weekAgo))),
      this.db
        .select({
          userId: users.id,
          name: users.name,
          role: users.role,
          registeredAt: users.createdAt,
          stage: this.stageExpr(),
          orgName: organizations.name,
        })
        .from(users)
        .leftJoin(organizations, eq(organizations.ownerUserId, users.id))
        .where(base)
        .orderBy(desc(users.createdAt))
        .limit(6),
    ]);
    return {
      byStage: byStage.map((r) => ({
        role: r.role as OrgType,
        stage: r.stage,
        count: Number(r.n),
      })),
      newLast7Days: Number(newWeek[0]?.n ?? 0),
      latest,
    };
  }

  // ---------- Produk (FR-05.1, FR-05.2 versi ringan) ----------

  listProducts(orgId: string, status: "active" | "archived" | "all" = "all") {
    const cond =
      status === "active"
        ? and(eq(products.orgId, orgId), isNull(products.archivedAt))
        : status === "archived"
          ? and(eq(products.orgId, orgId), isNotNull(products.archivedAt))
          : eq(products.orgId, orgId);
    return this.db.select().from(products).where(cond).orderBy(desc(products.createdAt));
  }

  async createProduct(orgId: string, input: z.infer<typeof productInput>) {
    const [row] = await this.db
      .insert(products)
      .values({ ...input, orgId })
      .returning();
    return row!;
  }

  private async ownedProduct(orgId: string, productId: string) {
    const row = await this.db.query.products.findFirst({
      where: and(eq(products.id, productId), eq(products.orgId, orgId)),
    });
    // Bukan milik sendiri -> NOT_FOUND agar keberadaan data tidak bocor.
    if (!row) throw new TRPCError({ code: "NOT_FOUND", message: "Produk tidak ditemukan" });
    return row;
  }

  async updateProduct(orgId: string, productId: string, input: z.infer<typeof productInput>) {
    await this.ownedProduct(orgId, productId);
    const [row] = await this.db
      .update(products)
      .set({ ...input, updatedAt: new Date() })
      .where(and(eq(products.id, productId), eq(products.orgId, orgId)))
      .returning();
    return row!;
  }

  async setProductArchived(orgId: string, productId: string, archived: boolean) {
    await this.ownedProduct(orgId, productId);
    const [row] = await this.db
      .update(products)
      .set({ archivedAt: archived ? new Date() : null, updatedAt: new Date() })
      .where(and(eq(products.id, productId), eq(products.orgId, orgId)))
      .returning();
    return row!;
  }

  // ---------- Kebutuhan kolaborasi (FR-04.2, FR-23.1) ----------

  listNeeds(orgId: string) {
    return this.db
      .select()
      .from(businessNeeds)
      .where(eq(businessNeeds.orgId, orgId))
      .orderBy(asc(businessNeeds.status), desc(businessNeeds.createdAt));
  }

  async createNeed(orgId: string, input: z.infer<typeof needInput>) {
    const [row] = await this.db
      .insert(businessNeeds)
      .values({ ...input, orgId })
      .returning();
    return row!;
  }

  private async ownedNeed(orgId: string, needId: string) {
    const row = await this.db.query.businessNeeds.findFirst({
      where: and(eq(businessNeeds.id, needId), eq(businessNeeds.orgId, orgId)),
    });
    if (!row) throw new TRPCError({ code: "NOT_FOUND", message: "Kebutuhan tidak ditemukan" });
    return row;
  }

  async updateNeed(orgId: string, needId: string, input: z.infer<typeof needInput>) {
    await this.ownedNeed(orgId, needId);
    const [row] = await this.db
      .update(businessNeeds)
      .set({ ...input, updatedAt: new Date() })
      .where(and(eq(businessNeeds.id, needId), eq(businessNeeds.orgId, orgId)))
      .returning();
    return row!;
  }

  async setNeedStatus(orgId: string, needId: string, status: "open" | "closed") {
    await this.ownedNeed(orgId, needId);
    const [row] = await this.db
      .update(businessNeeds)
      .set({ status, updatedAt: new Date() })
      .where(and(eq(businessNeeds.id, needId), eq(businessNeeds.orgId, orgId)))
      .returning();
    return row!;
  }

  /** Dipakai modul proposal: kebutuhan harus milik UMKM tujuan dan masih terbuka. */
  async findOpenNeed(db: DbExecutor, needId: string, umkmOrgId: string) {
    const [row] = await db
      .select({ id: businessNeeds.id, type: businessNeeds.type, title: businessNeeds.title })
      .from(businessNeeds)
      .where(
        and(
          eq(businessNeeds.id, needId),
          eq(businessNeeds.orgId, umkmOrgId),
          eq(businessNeeds.status, "open")
        )
      );
    return row ?? null;
  }

  async needTitles(ids: string[]) {
    if (ids.length === 0) return new Map<string, string>();
    const rows = await this.db
      .select({ id: businessNeeds.id, title: businessNeeds.title })
      .from(businessNeeds)
      .where(inArray(businessNeeds.id, ids));
    return new Map(rows.map((r) => [r.id, r.title]));
  }

  // ---------- Direktori publik (FR-10, FR-11, FR-23.2) ----------

  async searchDirectory(input: DirectorySearchInput) {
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

  async directoryFacets() {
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
  async searchMitra(input: { q?: string; supportType?: CollabType; partnerKind?: string }) {
    const conds: SQL[] = [this.visibleCondition("mitra")];
    if (input.q) conds.push(ilike(organizations.name, `%${input.q}%`));
    if (input.supportType)
      conds.push(arrayContains(organizations.supportTypes, [input.supportType]));
    if (input.partnerKind) {
      conds.push(eq(organizations.partnerKind, input.partnerKind as never));
    }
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

  // ---------- Agregat untuk monitoring & landing ----------

  async countsForMonitoring() {
    const [byType, byCategory, verified] = await Promise.all([
      this.db
        .select({ type: organizations.type, status: organizations.status, n: count() })
        .from(organizations)
        .groupBy(organizations.type, organizations.status),
      this.db
        .select({ category: organizations.category, n: count() })
        .from(organizations)
        .where(eq(organizations.type, "umkm"))
        .groupBy(organizations.category)
        .orderBy(desc(count())),
      this.db
        .select({ type: organizations.type, n: count() })
        .from(organizations)
        .where(isNotNull(organizations.verifiedAt))
        .groupBy(organizations.type),
    ]);
    const sum = (type: OrgType, status?: string) =>
      byType
        .filter((r) => r.type === type && (!status || r.status === status))
        .reduce((a, r) => a + Number(r.n), 0);
    return {
      umkmTotal: sum("umkm"),
      umkmPublished: sum("umkm", "published"),
      mitraTotal: sum("mitra"),
      mitraPublished: sum("mitra", "published"),
      umkmVerified: Number(verified.find((r) => r.type === "umkm")?.n ?? 0),
      mitraVerified: Number(verified.find((r) => r.type === "mitra")?.n ?? 0),
      umkmByCategory: byCategory.map((r) => ({ category: r.category, count: Number(r.n) })),
    };
  }

  async idsByName(q: string) {
    const rows = await this.db
      .select({ id: organizations.id })
      .from(organizations)
      .where(ilike(organizations.name, `%${q}%`))
      .limit(200);
    return rows.map((r) => r.id);
  }

  async publicCounts() {
    const [u, m] = await Promise.all([
      this.db.select({ n: count() }).from(organizations).where(this.visibleCondition("umkm")),
      this.db.select({ n: count() }).from(organizations).where(this.visibleCondition("mitra")),
    ]);
    return { umkm: Number(u[0]?.n ?? 0), mitra: Number(m[0]?.n ?? 0) };
  }
}

export interface OrgSummary {
  id: string;
  type: OrgType;
  name: string;
  slug: string;
  category: string;
  city: string;
  logoUrl: string | null;
  status: "draft" | "published";
  verifiedAt: Date | null;
}
