import { Inject, Injectable } from "@nestjs/common";
import { TRPCError } from "@trpc/server";
import { count, desc, eq, ilike, inArray, isNotNull, sql, type SQL } from "drizzle-orm";
import { DbService, type DbExecutor } from "../../db/db.service.js";
import { organizations } from "../../db/schema/organization.js";
import type { AccountStage, OrgType } from "../../shared/domain.js";
import { AuditService, type AuditActor } from "../audit/index.js";
import { NotificationService } from "../notification/index.js";
import { ImageCleanupService } from "./image-cleanup.service.js";
import type { OrgProfileInput } from "./organization.schema.js";
import { ProductService } from "./product.service.js";

function slugify(input: string): string {
  return input
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 60);
}

const summaryColumns = {
  id: organizations.id,
  type: organizations.type,
  name: organizations.name,
  slug: organizations.slug,
  category: organizations.category,
  city: organizations.city,
  logoUrl: organizations.logoUrl,
  status: organizations.status,
  verifiedAt: organizations.verifiedAt,
};

const ORG_LABEL: Record<OrgType, string> = { umkm: "UMKM", mitra: "Mitra Industri" };

/** Profil organisasi, publikasi, dan verifikasi (FR-04, FR-16, F21). */
@Injectable()
export class OrganizationService {
  constructor(
    @Inject(DbService) private readonly dbService: DbService,
    @Inject(AuditService) private readonly audit: AuditService,
    @Inject(NotificationService) private readonly notifications: NotificationService,
    @Inject(ProductService) private readonly products: ProductService,
    @Inject(ImageCleanupService) private readonly images: ImageCleanupService
  ) {}

  private get db() {
    return this.dbService.db;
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
  async summaries(ids: string[], db: DbExecutor = this.db) {
    if (ids.length === 0) return new Map<string, OrgSummary>();
    const rows = await db
      .select(summaryColumns)
      .from(organizations)
      .where(inArray(organizations.id, ids));
    return new Map(rows.map((r) => [r.id, r]));
  }

  private async uniqueSlug(db: DbExecutor, name: string, exceptId?: string) {
    const base = slugify(name) || "organisasi";
    for (let i = 0; i < 50; i++) {
      const candidate = i === 0 ? base : `${base}-${i + 1}`;
      const hit = await db.query.organizations.findFirst({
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

    const saved = await this.db.transaction(async (tx) => {
      if (existing) {
        const slug =
          existing.name === input.name
            ? existing.slug
            : await this.uniqueSlug(tx, input.name, existing.id);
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
          slug: await this.uniqueSlug(tx, input.name),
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
    if ((existing?.logoUrl ?? null) !== saved.logoUrl) await this.images.prune(saved.id);
    return saved;
  }

  /** FR-04.2: publikasi diatur pemilik; draft tidak muncul di direktori. */
  async setPublished(actor: AuditActor, orgId: string, published: boolean) {
    const org = await this.getById(orgId);
    if (!org) throw new TRPCError({ code: "NOT_FOUND", message: "Organisasi tidak ditemukan" });
    if (published) {
      const missing: string[] = [];
      if (org.description.length < 20) missing.push("deskripsi");
      if (org.type === "umkm") {
        const n = await this.products.countActive(orgId);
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
  async ownerIds(orgIds: string[], db: DbExecutor = this.db) {
    if (orgIds.length === 0) return new Map<string, string>();
    const rows = await db
      .select({ id: organizations.id, owner: organizations.ownerUserId })
      .from(organizations)
      .where(inArray(organizations.id, orgIds));
    return new Map(rows.map((r) => [r.id, r.owner]));
  }

  // ---------- Tahap onboarding & agregat untuk monitoring ----------

  /** Ringkasan organisasi per akun pemilik. */
  async summariesByOwner(userIds: string[]) {
    if (userIds.length === 0) return new Map<string, OrgSummary>();
    const rows = await this.db
      .select({ owner: organizations.ownerUserId, org: summaryColumns })
      .from(organizations)
      .where(inArray(organizations.ownerUserId, userIds));
    return new Map(rows.map((r) => [r.owner, r.org]));
  }

  /** Tahap akun dari organisasinya; padanan `stageSql` untuk baris yang sudah dimuat. */
  stageOf(org: Pick<OrgSummary, "status" | "verifiedAt"> | null | undefined): AccountStage {
    if (!org) return "registered";
    if (org.verifiedAt) return "verified";
    return org.status === "published" ? "published" : "onboarded";
  }

  /** Tahap akun sebagai subquery terkorelasi; `accountId` harus kolom berkualifikasi tabel. */
  stageSql(accountId: SQL): SQL<AccountStage> {
    return sql<AccountStage>`coalesce((
      select case
        when ${organizations.verifiedAt} is not null then 'verified'
        when ${organizations.status} = 'published' then 'published'
        else 'onboarded' end
      from ${organizations}
      where ${organizations.ownerUserId} = ${accountId}
    ), 'registered')`;
  }

  /** Kondisi "nama organisasi milik akun mengandung `q`". */
  nameMatchesSql(accountId: SQL, q: string): SQL {
    return sql`exists (
      select 1 from ${organizations}
      where ${organizations.ownerUserId} = ${accountId}
        and ${organizations.name} ilike ${`%${q}%`}
    )`;
  }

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
