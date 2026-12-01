import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { loadEnv, vercelOrigins } from "../src/config/env.js";

const SECRET = "s".repeat(40);
const base = { NODE_ENV: "production", BETTER_AUTH_SECRET: SECRET, DATABASE_URL: "postgres://x/y" };
const production = {
  ...base,
  VERCEL: "1",
  VERCEL_ENV: "production",
  VERCEL_PROJECT_PRODUCTION_URL: "koneksa.vercel.app",
  VERCEL_URL: "koneksa-abc.vercel.app",
};
const preview = {
  ...base,
  VERCEL: "1",
  VERCEL_ENV: "preview",
  VERCEL_BRANCH_URL: "koneksa-git-fitur.vercel.app",
  VERCEL_URL: "koneksa-def.vercel.app",
};

describe("Konfigurasi env untuk deploy Vercel", () => {
  it("menurunkan URL publik dari domain produksi Vercel", () => {
    const env = loadEnv(production);
    assert.equal(env.BETTER_AUTH_URL, "https://koneksa.vercel.app");
    assert.equal(env.APP_URL, "https://koneksa.vercel.app");
    assert.equal(env.CORS_ORIGIN, "https://koneksa.vercel.app");
  });

  it("memakai URL branch untuk preview dan mempercayai URL deployment", () => {
    assert.equal(loadEnv(preview).BETTER_AUTH_URL, "https://koneksa-git-fitur.vercel.app");
    assert.deepEqual(vercelOrigins(preview), [
      "https://koneksa-git-fitur.vercel.app",
      "https://koneksa-def.vercel.app",
    ]);
  });

  it("nilai yang diisi manual (mis. domain kustom) tetap diutamakan", () => {
    assert.equal(
      loadEnv({ ...production, APP_URL: "https://koneksa.id" }).APP_URL,
      "https://koneksa.id"
    );
  });

  it("tidak mengubah apa pun di luar Vercel", () => {
    assert.deepEqual(vercelOrigins({}), []);
    assert.equal(loadEnv({}).BETTER_AUTH_URL, "http://localhost:4000");
  });

  it("menolak secret default saat produksi", () => {
    assert.throws(() => loadEnv({ NODE_ENV: "production" }), /BETTER_AUTH_SECRET/);
  });
});
