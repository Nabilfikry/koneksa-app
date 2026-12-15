import { Inject, Injectable } from "@nestjs/common";
import { TRPCError } from "@trpc/server";
import { drizzleAdapter } from "better-auth/adapters/drizzle";
import {
  and,
  count,
  desc,
  eq,
  exists,
  gte,
  ilike,
  inArray,
  isNull,
  or,
  sql,
  type SQL,
  type SQLWrapper,
} from "drizzle-orm";
import { DbService, type DbExecutor } from "../../db/db.service.js";
import { accounts, sessions, users, verifications } from "../../db/schema/account.js";
import { ORG_TYPES, type AccountStage, type OrgType } from "../../shared/domain.js";
import { AuditService, type AuditActor } from "../audit/index.js";

const WEEK_MS = 7 * 24 * 60 * 60 * 1000;

/**
 * Rujukan `"users"."id"` yang selalu berkualifikasi. Drizzle membuang nama tabel dari kolom
 * di SELECT satu tabel, sehingga `users.id` akan salah terbaca di dalam subquery terkorelasi.
 */
const accountIdRef = sql`${users}.${sql.identifier(users.id.name)}`;

/**
 * Fragmen SQL dari modul pemilik organisasi, dikorelasikan ke id akun. Dengan ini filter dan
 * agregat tetap satu query tanpa modul account mengetahui tabel `organizations`.
 */
export interface OrganizationCorrelation {
  stage: (accountId: SQL) => SQL<AccountStage>;
  nameMatches: (accountId: SQL, q: string) => SQL;
}

export interface BusinessAccountFilter {
  role?: OrgType;
  stage?: AccountStage;
  q?: string;
}

/** Pemilik tabel: users, sessions, accounts, verifications (ditulis juga oleh Better Auth). */
@Injectable()
export class AccountService {
  constructor(
    @Inject(DbService) private readonly dbService: DbService,
    @Inject(AuditService) private readonly audit: AuditService
  ) {}

  private get db() {
    return this.dbService.db;
  }

  /** Adapter penyimpanan Better Auth; tabelnya tidak pernah keluar dari modul ini. */
  betterAuthDatabase() {
    return drizzleAdapter(this.db, {
      provider: "pg",
      usePlural: true,
      schema: { users, sessions, accounts, verifications },
    });
  }

  /** Kondisi SQL "akun aktif dan tidak terhapus" untuk kolom id akun di tabel modul lain. */
  isActive(accountId: SQLWrapper): SQL {
    return exists(
      this.db
        .select({ one: sql`1` })
        .from(users)
        .where(
          and(eq(users.id, accountId), eq(users.accountStatus, "enabled"), isNull(users.deletedAt))
        )
    );
  }

  /** Semua akun Pemda & Admin yang aktif (penerima notifikasi staf). */
  async activeStaffIds(db: DbExecutor = this.db): Promise<string[]> {
    const rows = await db
      .select({ id: users.id })
      .from(users)
      .where(
        and(
          inArray(users.role, ["pemda", "admin"]),
          eq(users.accountStatus, "enabled"),
          isNull(users.deletedAt)
        )
      );
    return rows.map((r) => r.id);
  }

  /**
   * Admin menonaktifkan/mengaktifkan akun UMKM atau Mitra. Menonaktifkan mencabut semua
   * sesi; karena cookie cache sesi, akses benar-benar berhenti paling lambat 5 menit.
   */
  async setStatus(actor: AuditActor, userId: string, status: "enabled" | "disabled") {
    return this.db.transaction(async (tx) => {
      const [target] = await tx
        .select({ id: users.id, role: users.role })
        .from(users)
        .where(eq(users.id, userId))
        .for("update");
      if (!target || !(ORG_TYPES as readonly string[]).includes(target.role)) {
        throw new TRPCError({ code: "NOT_FOUND", message: "Akun pelaku usaha tidak ditemukan" });
      }
      await tx
        .update(users)
        .set({ accountStatus: status, updatedAt: new Date() })
        .where(eq(users.id, userId));
      if (status === "disabled") {
        await tx.delete(sessions).where(eq(sessions.userId, userId));
      }
      await this.audit.record(tx, actor, {
        module: "auth",
        action: status === "disabled" ? "account.disable" : "account.enable",
        entity: "user",
        entityId: userId,
      });
      return { id: userId, accountStatus: status };
    });
  }

  // ---------- Bacaan pelaku usaha (monitoring Pemda) ----------

  private get businessOnly() {
    return and(inArray(users.role, [...ORG_TYPES]), isNull(users.deletedAt));
  }

  searchBusinessQuery(input: BusinessAccountFilter, org: OrganizationCorrelation) {
    const stage = org.stage(accountIdRef);
    const conds: (SQL | undefined)[] = [this.businessOnly];
    if (input.role) conds.push(eq(users.role, input.role));
    if (input.q) {
      const like = `%${input.q}%`;
      conds.push(
        or(
          ilike(users.name, like),
          ilike(users.email, like),
          org.nameMatches(accountIdRef, input.q)
        )
      );
    }
    const base = and(...conds);
    return {
      items: this.db
        .select({
          userId: users.id,
          name: users.name,
          email: users.email,
          role: users.role,
          emailVerified: users.emailVerified,
          accountStatus: users.accountStatus,
          registeredAt: users.createdAt,
        })
        .from(users)
        .where(input.stage ? and(base, sql`${stage} = ${input.stage}`) : base)
        .orderBy(desc(users.createdAt))
        .limit(300),
      stages: this.db
        .select({ stage, n: count() })
        .from(users)
        .where(base)
        .groupBy(sql`1`),
    };
  }

  /** Akun UMKM/Mitra sejak registrasi, beserta hitungan per tahap untuk filter yang sama. */
  async searchBusiness(input: BusinessAccountFilter, org: OrganizationCorrelation) {
    const query = this.searchBusinessQuery(input, org);
    const [items, stages] = await Promise.all([query.items, query.stages]);
    return {
      items,
      stages: Object.fromEntries(stages.map((s) => [s.stage, Number(s.n)])) as Partial<
        Record<AccountStage, number>
      >,
    };
  }

  /** Satu akun pelaku usaha termasuk kontak (untuk pembinaan Pemda). */
  async findBusiness(userId: string) {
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
      })
      .from(users)
      .where(and(eq(users.id, userId), this.businessOnly));
    if (!row) throw new TRPCError({ code: "NOT_FOUND", message: "Akun tidak ditemukan" });
    return row;
  }

  /** Corong pendaftaran: jumlah per role & tahap, pendaftar 7 hari terakhir, dan 6 terbaru. */
  async businessFunnel(stageOf: OrganizationCorrelation["stage"]) {
    const base = this.businessOnly;
    const [byStage, newWeek, latest] = await Promise.all([
      this.db
        .select({ role: users.role, stage: stageOf(accountIdRef), n: count() })
        .from(users)
        .where(base)
        .groupBy(sql`1`, sql`2`),
      this.db
        .select({ n: count() })
        .from(users)
        .where(and(base, gte(users.createdAt, new Date(Date.now() - WEEK_MS)))),
      this.db
        .select({
          userId: users.id,
          name: users.name,
          role: users.role,
          registeredAt: users.createdAt,
        })
        .from(users)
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
}
