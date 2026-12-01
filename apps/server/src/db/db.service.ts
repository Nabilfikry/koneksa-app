import { Injectable, type OnModuleDestroy } from "@nestjs/common";
import { drizzle, type PostgresJsDatabase } from "drizzle-orm/postgres-js";
import postgres from "postgres";
import { env, loadEnv } from "../config/env.js";
import * as schema from "./schema/index.js";

export type Db = PostgresJsDatabase<typeof schema>;
export type DbTx = Parameters<Parameters<Db["transaction"]>[0]>[0];
/** Koneksi biasa atau transaksi; dipakai method service yang bisa ikut transaksi modul lain. */
export type DbExecutor = Db | DbTx;

/** Kode error PostgreSQL unique_violation. */
export function isUniqueViolation(err: unknown): boolean {
  const e = err as { code?: string; cause?: { code?: string } };
  return e?.code === "23505" || e?.cause?.code === "23505";
}

@Injectable()
export class DbService implements OnModuleDestroy {
  readonly client: postgres.Sql;
  readonly db: PostgresJsDatabase<typeof schema>;

  constructor() {
    const currentEnv = loadEnv();
    const url = process.env.TEST_DATABASE_URL || currentEnv.DATABASE_URL || env.DATABASE_URL;
    // Di Vercel setiap instance function punya pool sendiri; pool kecil + pooler Neon
    // mencegah koneksi database habis saat banyak instance berjalan bersamaan.
    const serverless = Boolean(process.env.VERCEL);
    this.client = postgres(url, {
      max: serverless ? 3 : currentEnv.NODE_ENV === "production" ? 20 : 5,
      connect_timeout: currentEnv.NODE_ENV === "test" ? 2 : 10,
      idle_timeout: serverless ? 20 : undefined,
      // PgBouncer (URL "-pooler" Neon) mode transaksi: hindari named prepared statement.
      prepare: !url.includes("-pooler"),
    });
    this.db = drizzle(this.client, { schema });
  }

  /**
   * Verifies PostgreSQL connectivity gracefully for health checks.
   */
  async checkConnection(): Promise<{ connected: boolean; error?: string }> {
    try {
      await this.client`SELECT 1`;
      return { connected: true };
    } catch (err) {
      return {
        connected: false,
        error: err instanceof Error ? err.message : String(err),
      };
    }
  }

  async onModuleDestroy(): Promise<void> {
    await this.client.end();
  }
}
