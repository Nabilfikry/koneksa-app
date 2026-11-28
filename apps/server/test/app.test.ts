import assert from "node:assert/strict";
import { after, before, describe, it } from "node:test";
import { createTRPCClient, httpBatchLink, TRPCClientError } from "@trpc/client";
import type { NestFastifyApplication } from "@nestjs/platform-fastify";
import superjson from "superjson";
import { createNestApp } from "../src/app.bootstrap.js";
import type { AppRouter } from "../src/index.js";
import {
  assertAuthenticated,
  assertOwnership,
  assertRole,
  type SessionUser,
} from "../src/auth/roles.js";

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

  it("tRPC ping.hello returns greeting via NestJS DI", async () => {
    const res = await client.ping.hello.query({ name: "Bandung" });
    assert.equal(res.message, "Halo Bandung, KONEKSA NestJS + tRPC aktif");
    assert.ok(res.timestamp);
  });

  it("tRPC ping.echo echoes valid text and rejects empty input", async () => {
    const ok = await client.ping.echo.mutate({ text: "Halo KONEKSA" });
    assert.equal(ok.received, "Halo KONEKSA");
    assert.equal(ok.length, 12);

    await assert.rejects(
      () => client.ping.echo.mutate({ text: "" }),
      (err: unknown) => err instanceof TRPCClientError && err.data?.code === "BAD_REQUEST"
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
