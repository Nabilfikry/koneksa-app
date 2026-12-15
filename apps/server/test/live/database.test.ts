/**
 * `bun run test:db`: memeriksa database yang dikonfigurasi (`TEST_DATABASE_URL`, lalu `DATABASE_URL`).
 * Hanya membaca, di dalam transaksi READ ONLY, jadi aman untuk database bersama.
 */
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { after, describe, it } from "node:test";
import { is } from "drizzle-orm";
import { getTableConfig, PgTable } from "drizzle-orm/pg-core";
import { DbService } from "../../src/db/db.service.js";
import * as schema from "../../src/db/schema/index.js";

const journal = JSON.parse(readFileSync("drizzle/meta/_journal.json", "utf8")) as {
  entries: { tag: string; when: number }[];
};

describe("Database yang dikonfigurasi", () => {
  const db = new DbService();
  after(() => db.onModuleDestroy());

  it("bisa dihubungi", async () => {
    const { connected, error } = await db.checkConnection();
    assert.ok(connected, `Tidak bisa terhubung ke database: ${error}`);
  });

  it("semua migrasi sudah diterapkan", async () => {
    const applied = await db.client.begin("read only", async (tx) => {
      const [found] = await tx`select to_regclass('drizzle.__drizzle_migrations') as name`;
      if (!found?.name) return [];
      return tx<{ created_at: string }[]>`select created_at from drizzle.__drizzle_migrations`;
    });
    const times = new Set(applied.map((m) => Number(m.created_at)));
    assert.deepEqual(
      journal.entries.filter((e) => !times.has(e.when)).map((e) => e.tag),
      [],
      "Ada migrasi yang belum diterapkan. Jalankan `bun run db:migrate`."
    );
  });

  it("tabel dan kolom sesuai skema Drizzle", async () => {
    const rows = await db.client.begin(
      "read only",
      (tx) => tx<{ table_name: string; column_name: string }[]>`
        select table_name, column_name from information_schema.columns where table_schema = 'public'`
    );
    const actual = new Set(rows.map((r) => `${r.table_name}.${r.column_name}`));
    const expected = Object.values<unknown>(schema)
      .filter((t): t is PgTable => is(t, PgTable))
      .map(getTableConfig)
      .flatMap((t) => t.columns.map((c) => `${t.name}.${c.name}`));
    assert.ok(expected.length > 0);
    assert.deepEqual(
      expected.filter((c) => !actual.has(c)),
      [],
      "Ada kolom skema yang tidak ditemukan di database."
    );
  });
});
