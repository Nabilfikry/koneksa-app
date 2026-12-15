/** Bentuk SQL lintas modul: subquery organisasi harus terkorelasi ke `"users"."id"`. */
import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { drizzle } from "drizzle-orm/postgres-js";
import type { DbService } from "../src/db/db.service.js";
import { AccountService } from "../src/modules/account/index.js";
import { OrganizationService } from "../src/modules/organization/index.js";

const dbService = { db: drizzle.mock() } as unknown as DbService;
const accounts = new AccountService(dbService, null as never);
const orgs = new OrganizationService(
  dbService,
  null as never,
  null as never,
  null as never,
  null as never
);
const correlation = {
  stage: orgs.stageSql.bind(orgs),
  nameMatches: orgs.nameMatchesSql.bind(orgs),
};

describe("Query akun pelaku usaha lintas modul", () => {
  const query = accounts.searchBusinessQuery({ stage: "verified", q: "batik" }, correlation);

  it("filter tahap & nama organisasi terkorelasi ke id akun", () => {
    const { sql, params } = query.items.toSQL();
    assert.equal(sql.match(/owner_user_id" = "users"\."id"/g)?.length, 2, sql);
    assert.ok(params.includes("verified"));
    assert.ok(params.includes("%batik%"));
  });

  it("hitungan per tahap tetap terkorelasi walau Drizzle membuang nama tabel di SELECT", () => {
    const { sql } = query.stages.toSQL();
    assert.match(sql, /owner_user_id" = "users"\."id"/);
    assert.match(sql, /group by 1/);
  });

  it("tahap dari baris termuat konsisten dengan definisi SQL", () => {
    const verifiedAt = new Date();
    assert.equal(orgs.stageOf(null), "registered");
    assert.equal(orgs.stageOf({ status: "draft", verifiedAt: null }), "onboarded");
    assert.equal(orgs.stageOf({ status: "published", verifiedAt: null }), "published");
    assert.equal(orgs.stageOf({ status: "published", verifiedAt }), "verified");
  });
});
