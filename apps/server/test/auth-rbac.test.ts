/**
 * Integrasi dengan PostgreSQL sungguhan (CI: postgres:17). Dilewati jika TEST_DATABASE_URL
 * tidak menunjuk ke database lokal, agar tidak pernah menyentuh database Neon bersama.
 * Mencakup: registrasi + RBAC (FR-01), onboarding (FR-04/16), proposal -> kemitraan ->
 * kesepakatan dua pihak -> progres -> selesai (FR-12, FR-17, FR-24, FR-25, FR-30).
 */
import assert from "node:assert/strict";
import { after, before, describe, it } from "node:test";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { createTRPCClient, httpBatchLink, TRPCClientError } from "@trpc/client";
import type { NestFastifyApplication } from "@nestjs/platform-fastify";
import { eq } from "drizzle-orm";
import { drizzle } from "drizzle-orm/postgres-js";
import { migrate } from "drizzle-orm/postgres-js/migrator";
import postgres from "postgres";
import superjson from "superjson";
import { createNestApp } from "../src/app.bootstrap.js";
import { DbService } from "../src/db/db.service.js";
import { users } from "../src/db/schema/index.js";
import type { AppRouter } from "../src/contract.js";

const dbUrl = process.env.TEST_DATABASE_URL || process.env.DATABASE_URL || "";
const isLocalTestDb =
  dbUrl.includes("localhost") || dbUrl.includes("127.0.0.1") || dbUrl.includes("@postgres:");
const here = path.dirname(fileURLToPath(import.meta.url));
// test dikompilasi ke dist/test; folder migrasi ada di apps/server/drizzle.
const migrationsFolder = path.resolve(here, "../../drizzle");

const isCode = (code: string) => (err: unknown) =>
  err instanceof TRPCClientError && err.data?.code === code;

describe("Integrasi alur inti KONEKSA (PostgreSQL)", { skip: !isLocalTestDb }, () => {
  let app: NestFastifyApplication;
  let baseUrl: string;

  before(async () => {
    process.env.NODE_ENV = "test";
    const sql = postgres(dbUrl, { max: 1, onnotice: () => {} });
    await sql.unsafe(
      "DROP SCHEMA IF EXISTS public CASCADE; DROP SCHEMA IF EXISTS drizzle CASCADE; CREATE SCHEMA public;"
    );
    await migrate(drizzle(sql), { migrationsFolder });
    await sql.end();

    app = await createNestApp({ logger: false });
    await app.listen(0, "127.0.0.1");
    const address = app.getHttpServer().address();
    const port = typeof address === "object" && address ? address.port : 4002;
    baseUrl = `http://127.0.0.1:${port}`;
  });

  after(async () => {
    await app?.close();
  });

  async function signUp(email: string, role: string) {
    const res = await fetch(`${baseUrl}/api/auth/sign-up/email`, {
      method: "POST",
      headers: { "Content-Type": "application/json", Origin: "http://localhost:3000" },
      body: JSON.stringify({ name: email.split("@")[0], email, password: "Password123!", role }),
    });
    return res;
  }

  function client(cookie: string) {
    return createTRPCClient<AppRouter>({
      links: [
        httpBatchLink({
          url: `${baseUrl}/trpc`,
          transformer: superjson,
          headers: () => (cookie ? { cookie } : {}),
        }),
      ],
    });
  }

  async function userWithCookie(email: string, role: "umkm" | "mitra") {
    const res = await signUp(email, role);
    assert.equal(res.status, 200);
    const cookie = res.headers
      .getSetCookie()
      .map((c) => c.split(";")[0])
      .join("; ");
    // Seolah tautan verifikasi sudah dibuka.
    await app
      .get(DbService)
      .db.update(users)
      .set({ emailVerified: true })
      .where(eq(users.email, email));
    return client(cookie);
  }

  it("menolak registrasi publik dengan role istimewa (FR-01.1)", async () => {
    const res = await signUp("escalate@koneksa.test", "admin");
    assert.equal(res.status, 400);
    const res2 = await signUp("escalate2@koneksa.test", "pemda");
    assert.equal(res2.status, 400);
  });

  it("menjalankan siklus kemitraan lengkap dengan persetujuan dua pihak", async () => {
    const umkm = await userWithCookie("umkm@koneksa.test", "umkm");
    const mitra = await userWithCookie("mitra@koneksa.test", "mitra");

    // RBAC: UMKM tidak bisa membuka monitoring Pemda.
    await assert.rejects(() => umkm.monitoring.summary.query(), isCode("FORBIDDEN"));
    // Sebelum onboarding, fitur organisasi terkunci.
    await assert.rejects(() => umkm.product.list.query(), isCode("PRECONDITION_FAILED"));

    const umkmOrg = await umkm.organization.upsertProfile.mutate({
      name: "Keripik Uji",
      category: "Kuliner",
      city: "Kota Bandung",
      description: "Keripik tempe renyah untuk pengujian integrasi.",
      supportTypes: [],
    });
    await umkm.product.create.mutate({
      name: "Keripik 200 g",
      priceIdr: 18000,
      unit: "bungkus",
      description: "",
    });
    const need = await umkm.need.create.mutate({
      type: "distribusi",
      title: "Distributor minimarket",
      description: "Mencari distributor ke minimarket.",
    });
    await umkm.organization.setPublished.mutate({ published: true });

    await mitra.organization.upsertProfile.mutate({
      name: "Distributor Uji",
      category: "Lainnya",
      city: "Kota Bandung",
      description: "Distributor FMCG untuk pengujian integrasi.",
      partnerKind: "distributor",
      supportTypes: ["distribusi"],
    });
    await mitra.organization.setPublished.mutate({ published: true });

    // Mitra hanya boleh membuat produk? Tidak: produk khusus UMKM.
    await assert.rejects(
      () =>
        mitra.product.create.mutate({
          name: "X produk",
          priceIdr: 1,
          unit: "pcs",
          description: "",
        }),
      isCode("FORBIDDEN")
    );

    // Direktori publik memuat UMKM terpublikasi dengan filter kebutuhan (FR-10, FR-23.2).
    const anon = client("");
    const dir = await anon.directory.search.query({ needType: "distribusi" });
    assert.equal(dir.total, 1);
    assert.equal(dir.items[0]!.id, umkmOrg.id);
    assert.equal("contactPhone" in dir.items[0]!, false);

    const proposal = await mitra.proposal.send.mutate({
      receiverOrgId: umkmOrg.id,
      needId: need.id,
      type: "distribusi",
      title: "Distribusi ke 60 gerai",
      message: "Kami ingin mendistribusikan produk Anda ke 60 gerai minimarket.",
    });
    // Duplikat pending ditolak.
    await assert.rejects(
      () =>
        mitra.proposal.send.mutate({
          receiverOrgId: umkmOrg.id,
          needId: need.id,
          type: "distribusi",
          title: "Distribusi ke 60 gerai",
          message: "Kami ingin mendistribusikan produk Anda ke 60 gerai minimarket.",
        }),
      isCode("CONFLICT")
    );
    // Pengirim tidak bisa merespons proposalnya sendiri (FR-12.2).
    await assert.rejects(
      () => mitra.proposal.respond.mutate({ id: proposal.id, decision: "accepted" }),
      isCode("FORBIDDEN")
    );
    const accepted = await umkm.proposal.respond.mutate({ id: proposal.id, decision: "accepted" });
    assert.ok(accepted.partnershipId);
    const pid = accepted.partnershipId!;

    // Progres tidak bisa dicatat sebelum berjalan.
    await assert.rejects(
      () =>
        umkm.partnership.addProgress.mutate({
          partnershipId: pid,
          title: "Kirim",
          note: "Kirim awal",
          progressPct: 10,
        }),
      isCode("CONFLICT")
    );

    const v1 = await mitra.partnership.proposeAgreement.mutate({
      partnershipId: pid,
      summary: "Distribusi ke 60 gerai minimarket.",
      scope: "Bekasi dan Depok, beli putus.",
      targets: "1.000 bungkus/minggu",
      startDate: "2026-12-01",
      endDate: "2027-05-31",
    });
    assert.equal(v1.version, 1);
    // Revisi dari UMKM -> versi 2; persetujuan Mitra di versi 1 tidak berlaku lagi.
    const v2 = await umkm.partnership.proposeAgreement.mutate({
      partnershipId: pid,
      summary: "Distribusi ke 60 gerai, tempo 30 hari.",
      scope: "Bekasi dan Depok, beli putus.",
      targets: "1.000 bungkus/minggu",
      startDate: "2026-12-01",
      endDate: "2027-05-31",
    });
    assert.equal(v2.version, 2);
    await assert.rejects(
      () => mitra.partnership.approveAgreement.mutate({ id: pid, version: 1 }),
      isCode("CONFLICT")
    );
    const approved = await mitra.partnership.approveAgreement.mutate({ id: pid, version: 2 });
    assert.equal(approved.status, "ongoing");

    await umkm.partnership.addProgress.mutate({
      partnershipId: pid,
      title: "Kirim perdana",
      note: "1.000 bungkus terkirim",
      progressPct: 30,
    });
    await umkm.partnership.requestCompletion.mutate({
      partnershipId: pid,
      summary: "Target distribusi tercapai.",
      realization: "60 gerai aktif.",
      declaredValueIdr: 50_000_000,
    });
    // Peminta tidak bisa menyetujui sendiri.
    await assert.rejects(
      () => umkm.partnership.approveCompletion.mutate({ id: pid }),
      isCode("FORBIDDEN")
    );
    await mitra.partnership.approveCompletion.mutate({ id: pid });

    const detail = await umkm.partnership.get.query({ id: pid });
    assert.equal(detail.status, "completed");
    assert.equal(detail.versions.length, 2);
    assert.ok(detail.timeline.length >= 6);

    // Pihak luar tidak bisa membaca kemitraan.
    const other = await userWithCookie("lain@koneksa.test", "umkm");
    await other.organization.upsertProfile.mutate({
      name: "UMKM Lain",
      category: "Kriya",
      city: "Kota Cimahi",
      description: "UMKM lain yang bukan pihak kemitraan.",
      supportTypes: [],
    });
    await assert.rejects(() => other.partnership.get.query({ id: pid }), isCode("NOT_FOUND"));
  });
});
