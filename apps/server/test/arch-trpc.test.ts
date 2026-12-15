/** Kepatuhan antarmuka publik tRPC: daftar procedure, hak akses, validasi, dan kontrak web. */
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { after, before, describe, it } from "node:test";
import type { NestFastifyApplication } from "@nestjs/platform-fastify";
import { TRPCError } from "@trpc/server";
import { createNestApp } from "../src/app.bootstrap.js";
import type { ActiveOrg } from "../src/shared/active-org.js";
import type { Role } from "../src/shared/roles.js";
import type { TrpcContext } from "../src/trpc/trpc.js";
import { TrpcService } from "../src/trpc/trpc.service.js";
import { moduleNames, sources } from "./support/source.js";

type Access =
  "public" | "protected" | "orgRole" | "org" | "verifiedOrg" | "umkm" | "pemda" | "admin";

/**
 * Seluruh API publik tRPC beserta hak aksesnya. Procedure baru atau perubahan akses wajib
 * ditulis di sini, sehingga pembukaan akses selalu terlihat saat review.
 */
const PUBLIC_API: Record<string, Access> = {
  "health.status": "public",
  "auth.me": "protected",
  "dev.outbox": "protected",
  "media.upload": "protected",
  "organization.mine": "protected",
  "organization.upsertProfile": "orgRole",
  "organization.setPublished": "verifiedOrg",
  "product.list": "umkm",
  "product.create": "umkm",
  "product.update": "umkm",
  "product.setArchived": "umkm",
  "need.list": "umkm",
  "need.create": "umkm",
  "need.update": "umkm",
  "need.setStatus": "umkm",
  "directory.search": "public",
  "directory.facets": "public",
  "directory.bySlug": "public",
  "directory.mitra": "umkm",
  "proposal.list": "org",
  "proposal.get": "org",
  "proposal.pendingCount": "org",
  "proposal.send": "verifiedOrg",
  "proposal.respond": "verifiedOrg",
  "proposal.withdraw": "org",
  "partnership.list": "org",
  "partnership.get": "protected",
  "partnership.dashboard": "org",
  "partnership.proposeAgreement": "org",
  "partnership.approveAgreement": "org",
  "partnership.addProgress": "org",
  "partnership.requestCompletion": "org",
  "partnership.approveCompletion": "org",
  "partnership.rejectCompletion": "org",
  "partnership.cancel": "org",
  "monitoring.publicStats": "public",
  "monitoring.summary": "pemda",
  "monitoring.partnerships": "pemda",
  "monitoring.accounts": "pemda",
  "monitoring.account": "pemda",
  "monitoring.setVerified": "pemda",
  "monitoring.remind": "pemda",
  "monitoring.setAccountStatus": "admin",
  "notification.list": "protected",
  "notification.unreadCount": "protected",
  "notification.markRead": "protected",
};

const ROLES_WITH_ACCESS: Record<Access, readonly Role[]> = {
  public: ["umkm", "mitra", "pemda", "admin"],
  protected: ["umkm", "mitra", "pemda", "admin"],
  orgRole: ["umkm", "mitra"],
  org: ["umkm", "mitra"],
  verifiedOrg: ["umkm", "mitra"],
  umkm: ["umkm"],
  pemda: ["pemda", "admin"],
  admin: ["admin"],
};

interface ProcedureDef {
  _def: { type: "query" | "mutation" | "subscription"; inputs: unknown[] };
}

function context(role: Role | null, options: { verified?: boolean; org?: boolean } = {}) {
  const { verified = true, org = true } = options;
  const isOrg = role === "umkm" || role === "mitra";
  const activeOrg: ActiveOrg | null =
    isOrg && org ? { id: "org", type: role, name: "Org", slug: "org", status: "published" } : null;
  const ctx: TrpcContext = {
    user: role && {
      id: "user",
      name: "User",
      email: "user@koneksa.test",
      emailVerified: verified,
      role,
      accountStatus: "enabled",
      mustChangePassword: false,
      deletedAt: null,
    },
    sessionId: role && "session",
    headers: new Headers(),
    loadOrg: async () => activeOrg,
  };
  return ctx;
}

describe("Arsitektur: antarmuka publik tRPC", () => {
  let app: NestFastifyApplication;
  let trpc: TrpcService;
  let procedures: Record<string, ProcedureDef>;

  before(async () => {
    app = await createNestApp({ logger: false });
    trpc = app.get(TrpcService);
    procedures = trpc.appRouter._def.procedures as unknown as Record<string, ProcedureDef>;
  });

  after(async () => {
    await app?.close();
  });

  /** Kode error procedure; guard berjalan sebelum validasi input & resolver. */
  async function rejection(path: string, ctx: TrpcContext): Promise<string | null> {
    const [ns, name] = path.split(".") as [string, string];
    const caller = trpc.appRouter.createCaller(ctx) as unknown as Record<
      string,
      Record<string, (input?: unknown) => Promise<unknown>>
    >;
    try {
      await caller[ns]![name]!(undefined);
      return null;
    } catch (err) {
      return err instanceof TRPCError ? err.code : String(err);
    }
  }

  const pathsWith = (...access: Access[]) =>
    Object.keys(PUBLIC_API).filter((p) => access.includes(PUBLIC_API[p]!));

  it("daftar procedure sama persis dengan API yang disetujui", () => {
    assert.deepEqual(Object.keys(procedures).sort(), Object.keys(PUBLIC_API).sort());
  });

  it("procedure non-publik menolak pemanggil tanpa sesi", async () => {
    for (const path of Object.keys(PUBLIC_API).filter((p) => PUBLIC_API[p] !== "public")) {
      assert.equal(await rejection(path, context(null)), "UNAUTHORIZED", path);
    }
  });

  it("setiap role di luar hak akses ditolak (termasuk Pemda pada mutasi kemitraan)", async () => {
    for (const [path, access] of Object.entries(PUBLIC_API)) {
      for (const role of ["umkm", "mitra", "pemda", "admin"] as const) {
        if (ROLES_WITH_ACCESS[access].includes(role)) continue;
        assert.equal(await rejection(path, context(role)), "FORBIDDEN", `${path} sebagai ${role}`);
      }
    }
  });

  it("procedure organisasi mensyaratkan profil, dan aksi ke pihak lain mensyaratkan email", async () => {
    for (const path of pathsWith("org", "verifiedOrg", "umkm")) {
      const code = await rejection(path, context("umkm", { org: false }));
      assert.equal(code, "PRECONDITION_FAILED", path);
    }
    for (const path of pathsWith("verifiedOrg")) {
      const code = await rejection(path, context("umkm", { verified: false }));
      assert.equal(code, "FORBIDDEN", path);
    }
  });

  it("setiap mutasi memvalidasi input dengan Zod", () => {
    const unvalidated = Object.entries(procedures)
      .filter(([, p]) => p._def.type === "mutation" && p._def.inputs.length === 0)
      .map(([path]) => path);
    assert.deepEqual(unvalidated, []);
  });

  it("router hanya berisi validasi, guard, dan delegasi ke service modulnya sendiri", () => {
    const routers = sources.filter((f) => f.path.endsWith(".router.ts"));
    assert.ok(routers.length > 0);
    const violations = routers.flatMap((f) => [
      ...f.internal
        .filter((t) => t.startsWith("db/") || t.endsWith("/index.ts"))
        .map((t) => `${f.path} -> ${t}`),
      ...f.external.filter((t) => t.startsWith("drizzle-orm")).map((t) => `${f.path} -> ${t}`),
    ]);
    assert.deepEqual(violations, []);
  });

  it("procedure hanya didefinisikan di <modul>.router.ts", () => {
    const violations = sources
      .filter((f) => !f.path.endsWith(".router.ts") && f.path !== "trpc/trpc.ts")
      .filter((f) => /\b\w*[pP]rocedure\b[\s\S]{0,400}?\.(query|mutation)\(/.test(f.text))
      .map((f) => f.path);
    assert.deepEqual(violations, []);
    assert.ok(moduleNames.length > 0);
  });

  it("controller HTTP di luar tRPC terbatas pada health dan penyajian berkas", () => {
    const controllers = sources.filter((f) => /@Controller\(/.test(f.text)).map((f) => f.path);
    assert.deepEqual(controllers, [
      "modules/health/health.controller.ts",
      "modules/media/media.controller.ts",
    ]);
  });

  it("web hanya mendapat server/contract: tipe + konstanta domain tanpa kode server", () => {
    const pkg = JSON.parse(readFileSync("package.json", "utf8")) as { exports: object };
    assert.deepEqual(Object.keys(pkg.exports), ["./contract"]);
    const contract = sources.find((f) => f.path === "contract.ts")!;
    const runtimeExports = [...contract.text.matchAll(/^export (?!type\b).*from "(.+)";$/gm)];
    assert.deepEqual(
      runtimeExports.map((m) => m[1]),
      ["./shared/domain.js"]
    );
  });
});
