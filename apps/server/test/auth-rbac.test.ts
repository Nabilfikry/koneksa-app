import assert from "node:assert/strict";
import { after, before, describe, it } from "node:test";
import { createTRPCClient, httpBatchLink, TRPCClientError } from "@trpc/client";
import type { NestFastifyApplication } from "@nestjs/platform-fastify";
import { eq } from "drizzle-orm";
import postgres from "postgres";
import superjson from "superjson";
import { createNestApp } from "../src/app.bootstrap.js";
import { DbService } from "../src/db/db.service.js";
import { users } from "../src/db/schema/index.js";
import type { AppRouter } from "../src/index.js";

const dbUrl = process.env.TEST_DATABASE_URL || process.env.DATABASE_URL || "";
const isLocalTestDb =
  dbUrl.includes("localhost") || dbUrl.includes("127.0.0.1") || dbUrl.includes("@postgres:");

describe(
  "Better Auth + Session Persistence + RBAC Integration (PostgreSQL)",
  { skip: !isLocalTestDb },
  () => {
    let app: NestFastifyApplication;
    let baseUrl: string;
    let sessionCookie = "";

    before(async () => {
      process.env.NODE_ENV = "test";
      process.env.DATABASE_URL = dbUrl;

      const sql = postgres(dbUrl);
      await sql.unsafe(`
      CREATE TABLE IF NOT EXISTS users (
        id TEXT PRIMARY KEY,
        name TEXT NOT NULL,
        email TEXT NOT NULL UNIQUE,
        email_verified BOOLEAN NOT NULL DEFAULT FALSE,
        image TEXT,
        role TEXT NOT NULL DEFAULT 'umkm',
        account_status TEXT NOT NULL DEFAULT 'enabled',
        phone TEXT,
        avatar_path TEXT,
        must_change_password BOOLEAN NOT NULL DEFAULT FALSE,
        deleted_at TIMESTAMPTZ,
        created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
        updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
      );
      CREATE TABLE IF NOT EXISTS sessions (
        id TEXT PRIMARY KEY,
        user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
        token TEXT NOT NULL UNIQUE,
        expires_at TIMESTAMPTZ NOT NULL,
        ip_address TEXT,
        user_agent TEXT,
        created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
        updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
      );
      CREATE TABLE IF NOT EXISTS accounts (
        id TEXT PRIMARY KEY,
        user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
        account_id TEXT NOT NULL,
        provider_id TEXT NOT NULL,
        access_token TEXT,
        refresh_token TEXT,
        access_token_expires_at TIMESTAMPTZ,
        refresh_token_expires_at TIMESTAMPTZ,
        scope TEXT,
        id_token TEXT,
        password TEXT,
        created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
        updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
      );
      CREATE TABLE IF NOT EXISTS verifications (
        id TEXT PRIMARY KEY,
        identifier TEXT NOT NULL,
        value TEXT NOT NULL,
        expires_at TIMESTAMPTZ NOT NULL,
        created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
        updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
      );
      DELETE FROM users WHERE email IN ('umkm-test@koneksa.id', 'admin-escalate@koneksa.id');
    `);
      await sql.end();

      app = await createNestApp({ logger: false });
      await app.listen(0, "127.0.0.1");
      const address = app.getHttpServer().address();
      const port = typeof address === "object" && address ? address.port : 4002;
      baseUrl = `http://127.0.0.1:${port}`;
      process.env.BETTER_AUTH_URL = baseUrl;
    });

    after(async () => {
      await app.close();
    });

    function makeClient() {
      return createTRPCClient<AppRouter>({
        links: [
          httpBatchLink({
            url: `${baseUrl}/trpc`,
            transformer: superjson,
            headers() {
              return sessionCookie ? { cookie: sessionCookie } : {};
            },
          }),
        ],
      });
    }

    it("blocks public sign-up with privileged role (admin/pemda) per FR-01.1", async () => {
      const res = await fetch(`${baseUrl}/api/auth/sign-up/email`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Origin: "http://localhost:3000",
        },
        body: JSON.stringify({
          name: "Attacker",
          email: "admin-escalate@koneksa.id",
          password: "Password123!",
          role: "admin",
        }),
      });
      assert.equal(res.status, 400);
    });

    it("signs up UMKM user, persists session cookie, enforces RBAC & ownership, and signs out", async () => {
      const signUpRes = await fetch(`${baseUrl}/api/auth/sign-up/email`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Origin: "http://localhost:3000",
        },
        body: JSON.stringify({
          name: "Siti UMKM",
          email: "umkm-test@koneksa.id",
          password: "Password123!",
          role: "umkm",
        }),
      });
      assert.equal(signUpRes.status, 200);
      const cookies = signUpRes.headers.getSetCookie();
      assert.ok(cookies.length > 0);
      sessionCookie = cookies.map((c) => c.split(";")[0]).join("; ");

      const client = makeClient();
      const me = await client.auth.me.query();
      assert.equal(me.email, "umkm-test@koneksa.id");
      assert.equal(me.role, "umkm");

      // Wrong role rejected
      await assert.rejects(
        () => client.auth.pemdaOrAdmin.query(),
        (err: unknown) => err instanceof TRPCClientError && err.data?.code === "FORBIDDEN"
      );

      // Non-owner rejected with NOT_FOUND
      await assert.rejects(
        () => client.ping.ownedNote.query({ noteId: "note-1" }),
        (err: unknown) => err instanceof TRPCClientError && err.data?.code === "NOT_FOUND"
      );

      // Disabled account blocked even with active session cookie
      const dbService = app.get(DbService);
      await dbService.db
        .update(users)
        .set({ accountStatus: "disabled" })
        .where(eq(users.email, "umkm-test@koneksa.id"));

      await assert.rejects(
        () => client.auth.me.query(),
        (err: unknown) => err instanceof TRPCClientError && err.data?.code === "FORBIDDEN"
      );

      // Sign out clears session
      const signOutRes = await fetch(`${baseUrl}/api/auth/sign-out`, {
        method: "POST",
        headers: {
          Origin: "http://localhost:3000",
          cookie: sessionCookie,
        },
      });
      assert.equal(signOutRes.status, 200);
    });
  }
);
