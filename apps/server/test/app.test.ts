import assert from "node:assert/strict";
import { createServer } from "node:http";
import { after, before, describe, it } from "node:test";
import { createTRPCClient, httpBatchLink, TRPCClientError } from "@trpc/client";
import type { NestFastifyApplication } from "@nestjs/platform-fastify";
import superjson from "superjson";
import { createNestApp } from "../src/app.bootstrap.js";
import type { AppRouter } from "../src/contract.js";
import handler from "../src/main.js";
import {
  assertAuthenticated,
  assertOwnership,
  assertRole,
  type SessionUser,
} from "../src/shared/roles.js";

describe("NestJS + Fastify + tRPC Foundation", () => {
  let app: NestFastifyApplication;
  let baseUrl: string;
  let client: ReturnType<typeof createTRPCClient<AppRouter>>;

  before(async () => {
    process.env.NODE_ENV = "test";
    app = await createNestApp({ logger: false });
    await app.listen(0, "127.0.0.1");
    const address = app.getHttpServer().address();
    const port = typeof address === "object" && address ? address.port : 4001;
    baseUrl = `http://127.0.0.1:${port}`;
    client = createTRPCClient<AppRouter>({
      links: [
        httpBatchLink({
          url: `${baseUrl}/trpc`,
          transformer: superjson,
        }),
      ],
    });
  });

  after(async () => {
    await app.close();
  });

  it("GET / returns KONEKSA API running status", async () => {
    const res = await fetch(`${baseUrl}/`);
    assert.equal(res.status, 200);
    const body = (await res.json()) as { name: string; status: string };
    assert.equal(body.name, "KONEKSA API");
    assert.equal(body.status, "running");
  });

  it("GET /api/health returns 200 with ok status", async () => {
    const res = await fetch(`${baseUrl}/api/health`);
    assert.equal(res.status, 200);
    const body = (await res.json()) as {
      status: string;
      version: string;
      database: { connected: boolean };
    };
    assert.equal(body.status, "ok");
    assert.equal(body.version, "1.0.0");
    assert.equal(typeof body.database.connected, "boolean");
  });

  it("tRPC validates input with Zod and returns BAD_REQUEST", async () => {
    await assert.rejects(
      () => client.directory.search.query({ page: 0 }),
      (err: unknown) => err instanceof TRPCClientError && err.data?.code === "BAD_REQUEST"
    );
  });

  it("Pemda monitoring rejects unauthenticated caller", async () => {
    await assert.rejects(
      () => client.monitoring.summary.query(),
      (err: unknown) => err instanceof TRPCClientError && err.data?.code === "UNAUTHORIZED"
    );
  });

  it("tRPC protected procedure rejects unauthenticated caller with UNAUTHORIZED", async () => {
    await assert.rejects(
      () => client.auth.me.query(),
      (err: unknown) => err instanceof TRPCClientError && err.data?.code === "UNAUTHORIZED"
    );
  });
});

describe("RBAC and Ownership Guards", () => {
  const baseUser: SessionUser = {
    id: "user-1",
    name: "Pelaku UMKM",
    email: "umkm@bandung.id",
    emailVerified: true,
    role: "umkm",
    accountStatus: "enabled",
    mustChangePassword: false,
    deletedAt: null,
  };

  it("rejects null, disabled, and soft-deleted accounts", () => {
    assert.throws(() => assertAuthenticated(null), { message: /Autentikasi diperlukan/ });
    assert.throws(() => assertAuthenticated({ ...baseUser, accountStatus: "disabled" }), {
      message: /Akun dinonaktifkan/,
    });
    assert.throws(() => assertAuthenticated({ ...baseUser, deletedAt: new Date() }), {
      message: /Akun dinonaktifkan/,
    });
  });

  it("enforces role permissions", () => {
    assert.doesNotThrow(() => assertRole(baseUser, ["umkm", "mitra"]));
    assert.throws(() => assertRole(baseUser, ["pemda"]), { message: /izin/ });
  });

  it("enforces resource ownership while allowing admin override", () => {
    assert.doesNotThrow(() => assertOwnership("user-1", "user-1", "umkm"));
    assert.throws(() => assertOwnership("user-2", "user-1", "umkm"), {
      message: /tidak ditemukan/,
    });
    assert.doesNotThrow(() => assertOwnership("user-2", "admin-1", "admin"));
  });
});

describe("Vercel Serverless Handler (src/main.ts)", () => {
  it("serves HTTP and tRPC requests via default-exported Node handler", async () => {
    process.env.NODE_ENV = "test";
    const server = createServer((req, res) => {
      void handler(req, res);
    });
    await new Promise<void>((resolve) => server.listen(0, "127.0.0.1", resolve));
    const address = server.address();
    const port = typeof address === "object" && address ? address.port : 4002;
    const url = `http://127.0.0.1:${port}`;
    try {
      const rootRes = await fetch(`${url}/`);
      assert.equal(rootRes.status, 200);
      const rootBody = (await rootRes.json()) as { name: string; status: string };
      assert.equal(rootBody.name, "KONEKSA API");
      assert.equal(rootBody.status, "running");

      const trpcClient = createTRPCClient<AppRouter>({
        links: [httpBatchLink({ url: `${url}/trpc`, transformer: superjson })],
      });
      await assert.rejects(
        () => trpcClient.auth.me.query(),
        (err: unknown) => err instanceof TRPCClientError && err.data?.code === "UNAUTHORIZED"
      );
    } finally {
      await new Promise<void>((resolve, reject) =>
        server.close((err) => (err ? reject(err) : resolve()))
      );
    }
  });
});
